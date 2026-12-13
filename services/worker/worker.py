import logging
import os
import socket
import time
from functools import lru_cache

import boto3
from dotenv import load_dotenv
from redis import Redis
from redis.exceptions import RedisError, ResponseError

load_dotenv()

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger("bulk-import-worker")

BULK_IMPORT_STREAM = "bulk_imports"
CONSUMER_GROUP = "assessment_extractors"
CONSUMER_NAME = f"{socket.gethostname()}-{os.getpid()}"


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
    return Redis.from_url(_require_env("REDIS_URL"), decode_responses=True)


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


def process_bulk_import_job(fields: dict[str, str]) -> None:
    job_id = fields.get("job_id")
    user_id = fields.get("user_id")
    course_id = fields.get("course_id")
    s3_key = fields.get("s3_key")

    logger.info(
        "Processing bulk import job %s (user=%s, course=%s, key=%s)",
        job_id,
        user_id,
        course_id,
        s3_key,
    )

    # TODO:
    # 1. Update bulk_upload_jobs.status -> "verifying", download from S3, verify file.
    # 2. Update bulk_upload_jobs.status -> "processing", extract assessments via Gemini.
    # 3. Update bulk_upload_jobs.status -> "saving", save results, then set status -> "ready".
    #    On failure, set status -> "failed" and error_message.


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
