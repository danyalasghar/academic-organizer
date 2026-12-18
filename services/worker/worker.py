import logging
import os
import socket
import time
import uuid
from functools import lru_cache
from pathlib import Path
from typing import Any

import boto3
from dotenv import load_dotenv
from redis import Redis
from redis.exceptions import RedisError, ResponseError
from supabase import Client, create_client

from gemini import extract_assessments_with_gemini, verify_syllabus_with_gemini

load_dotenv(Path(__file__).resolve().with_name(".env"))

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger("bulk-import-worker")

BULK_IMPORT_STREAM = "bulk_imports"
CONSUMER_GROUP = "assessment_extractors"
CONSUMER_NAME = f"{socket.gethostname()}-{os.getpid()}"
GEMINI_RATE_LIMIT_KEY = "ratelimit:gemini:rpm"
GEMINI_WINDOW_MS = 60_000
RATE_LIMIT_LUA_SCRIPT = Path(__file__).resolve().with_name("rate_limit.lua").read_text(
    encoding="utf-8"
)

EXTENSION_TO_MIME = {
    ".pdf": "application/pdf",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".txt": "text/plain",
    ".csv": "text/csv",
}
INTERNAL_SERVER_ERROR = "Internal server error. Please try again later."


class FileValidationError(Exception):
    pass


def _require_env(name: str) -> str:
    value = os.environ.get(name)
    if not value:
        raise RuntimeError(f"Missing required environment variable: {name}")
    return value


@lru_cache(maxsize=1)
def _get_s3_client():
    return boto3.client("s3", region_name=_require_env("AWS_REGION"))


@lru_cache(maxsize=1)
def _get_redis_client() -> Redis:
    return Redis.from_url(
        _require_env("REDIS_URL"),
        decode_responses=True,
        socket_connect_timeout=5,
        socket_timeout=15,
    )


@lru_cache(maxsize=1)
def _get_supabase_client() -> Client:
    return create_client(
        _require_env("SUPABASE_URL"),
        _require_env("SUPABASE_SERVICE_ROLE_KEY"),
    )


def _ensure_consumer_group(redis_client: Redis) -> None:
    try:
        redis_client.xgroup_create(
            name=BULK_IMPORT_STREAM,
            groupname=CONSUMER_GROUP,
            id="0",
            mkstream=True,
        )
        logger.info("Created consumer group %s on stream %s", CONSUMER_GROUP, BULK_IMPORT_STREAM)
    except ResponseError as exc:
        if "BUSYGROUP" not in str(exc):
            raise


def _update_job(job_id: str, payload: dict[str, Any]) -> None:
    _get_supabase_client().table("bulk_upload_jobs").update(payload).eq("id", job_id).execute()


def _set_job_status(job_id: str, status: str) -> None:
    _update_job(job_id, {"status": status})


def _fail_job(job_id: str, error_message: str, failed_step: str) -> None:
    _update_job(
        job_id,
        {
            "status": "failed",
            "error_message": error_message,
            "failed_step": failed_step,
        },
    )


def _download_from_s3(s3_key: str) -> bytes:
    bucket = _require_env("S3_BUCKET_NAME")
    response = _get_s3_client().get_object(Bucket=bucket, Key=s3_key)
    return response["Body"].read()


def _verify_file_bytes(s3_key: str, file_bytes: bytes) -> str:
    if not file_bytes:
        raise FileValidationError("Uploaded file is empty.")

    ext = Path(s3_key).suffix.lower()
    mime_type = EXTENSION_TO_MIME.get(ext)
    if not mime_type:
        raise FileValidationError(f"Unsupported file type: {ext or 'unknown'}")

    if ext == ".pdf" and not file_bytes.startswith(b"%PDF-"):
        raise FileValidationError("File does not appear to be a valid PDF.")
    if ext == ".png" and not file_bytes.startswith(b"\x89PNG\r\n\x1a\n"):
        raise FileValidationError("File does not appear to be a valid PNG.")
    if ext in {".jpg", ".jpeg"} and not file_bytes.startswith(b"\xff\xd8\xff"):
        raise FileValidationError("File does not appear to be a valid JPEG.")
    if ext in {".txt", ".csv"}:
        if b"\x00" in file_bytes:
            raise FileValidationError("Text file contains invalid binary data.")
        if not file_bytes.decode("utf-8", errors="replace").strip():
            raise FileValidationError("Uploaded text file is empty.")

    return mime_type


def _wait_for_gemini_rate_limit() -> None:
    rpm_limit = int(_require_env("GEMINI_RPM_LIMIT"))
    script = _get_redis_client().register_script(RATE_LIMIT_LUA_SCRIPT)
    while True:
        wait_ms = int(
            script(
                keys=[GEMINI_RATE_LIMIT_KEY],
                args=[GEMINI_WINDOW_MS, rpm_limit, str(uuid.uuid4())],
            )
        )
        if wait_ms <= 0:
            return

        sleep_seconds = wait_ms / 1000.0
        logger.info(
            "Gemini RPM limit (%d) reached; waiting %.2fs",
            rpm_limit,
            sleep_seconds,
        )
        time.sleep(sleep_seconds)


def process_bulk_import_job(fields: dict[str, str]) -> None:
    job_id = fields.get("job_id")
    user_id = fields.get("user_id")
    course_id = fields.get("course_id")
    s3_key = fields.get("s3_key")

    if not job_id:
        logger.error("Skipping malformed stream message (missing job_id): %s", fields)
        return

    if not s3_key:
        logger.error("Malformed stream message for job %s (missing s3_key): %s", job_id, fields)
        _fail_job(job_id, INTERNAL_SERVER_ERROR, failed_step="queued")
        return

    logger.info(
        "Processing bulk import job %s (user=%s, course=%s, key=%s)",
        job_id,
        user_id,
        course_id,
        s3_key,
    )

    current_step = "verifying"
    try:
        _set_job_status(job_id, current_step)
        file_bytes = _download_from_s3(s3_key)
        mime_type = _verify_file_bytes(s3_key, file_bytes)
        _wait_for_gemini_rate_limit()
        verification = verify_syllabus_with_gemini(file_bytes, mime_type)

        if not verification.is_syllabus:
            _fail_job(
                job_id,
                verification.rejection_reason
                or "File does not appear to be a course syllabus or schedule.",
                failed_step=current_step,
            )
            return

        current_step = "processing"
        _set_job_status(job_id, current_step)
        _wait_for_gemini_rate_limit()
        extraction = extract_assessments_with_gemini(file_bytes, mime_type)

        current_step = "ready"
        results = [item.model_dump() for item in extraction.assessments]
        _update_job(job_id, {"status": current_step, "results": results})
        
        logger.info("Completed bulk import job %s (%d assessments)", job_id, len(results))
    except FileValidationError as exc:
        logger.warning("Verification failed for job %s: %s", job_id, exc)
        _fail_job(job_id, str(exc), failed_step=current_step)
    except Exception:
        logger.exception("Failed processing bulk import job %s", job_id)
        _fail_job(job_id, INTERNAL_SERVER_ERROR, failed_step=current_step)


def run_worker() -> None:
    redis_client = _get_redis_client()
    _ensure_consumer_group(redis_client)

    logger.info(
        "Worker %s listening on stream %s (group=%s)",
        CONSUMER_NAME,
        BULK_IMPORT_STREAM,
        CONSUMER_GROUP,
    )

    while True:
        try:
            entries = redis_client.xreadgroup(
                groupname=CONSUMER_GROUP,
                consumername=CONSUMER_NAME,
                streams={BULK_IMPORT_STREAM: ">"},
                count=1,
                block=5000,
            )
            if not entries:
                continue

            _, messages = entries[0]
            for message_id, fields in messages:
                try:
                    process_bulk_import_job(fields)
                except Exception:
                    logger.exception(
                        "Unhandled error processing message %s (job_id=%s)",
                        message_id,
                        fields.get("job_id"),
                    )
                finally:
                    redis_client.xack(BULK_IMPORT_STREAM, CONSUMER_GROUP, message_id)
        except KeyboardInterrupt:
            logger.info("Worker shutting down.")
            break
        except RedisError:
            logger.exception("Redis error while reading stream; retrying in 2s...")
            time.sleep(2)


if __name__ == "__main__":
    run_worker()
