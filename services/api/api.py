import logging
import os
import re
import secrets
import uuid
from functools import lru_cache
from pathlib import Path

import boto3
from botocore.exceptions import BotoCoreError, ClientError
from dotenv import load_dotenv
from fastapi import FastAPI, Header, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from redis import Redis
from redis.exceptions import RedisError

load_dotenv()

logger = logging.getLogger("uvicorn.error")

INTERNAL_SERVER_ERROR = "Internal server error."
BULK_IMPORT_STREAM = "bulk_imports"
MAX_IMPORT_FILE_SIZE_BYTES = 10 * 1024 * 1024


class PresignRequest(BaseModel):
    user_id: str = Field(min_length=1)
    course_id: str = Field(min_length=1)
    filename: str = Field(min_length=1, max_length=255)
    content_type: str = Field(min_length=1, max_length=255)
    file_size: int = Field(gt=0, le=MAX_IMPORT_FILE_SIZE_BYTES)


class PresignResponse(BaseModel):
    upload_url: str
    s3_key: str


class EnqueueRequest(BaseModel):
    job_id: str = Field(min_length=1)
    user_id: str = Field(min_length=1)
    course_id: str = Field(min_length=1)
    s3_key: str = Field(min_length=1)


class EnqueueResponse(BaseModel):
    job_id: str
    status: str

ALLOWED_EXTENSIONS = {".pdf", ".txt", ".csv", ".png", ".jpg", ".jpeg"}
ALLOWED_CONTENT_TYPES = {
    "application/pdf",
    "text/plain",
    "text/csv",
    "application/csv",
    "application/vnd.ms-excel",
    "image/png",
    "image/jpeg",
    "application/octet-stream",
}

app = FastAPI(title="Academic Organizer Import API")

frontend_url = os.environ.get("FRONTEND_URL", "http://localhost:3000")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[frontend_url],
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)


def _require_env(name: str) -> str:
    value = os.environ.get(name)
    if not value:
        logger.error("%s is not configured.", name)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=INTERNAL_SERVER_ERROR,
        )
    return value


@lru_cache(maxsize=1)
def _get_s3_client():
    return boto3.client("s3", region_name=_require_env("AWS_REGION"))


@lru_cache(maxsize=1)
def _get_redis_client() -> Redis:
    return Redis.from_url(_require_env("REDIS_URL"), decode_responses=True)


def _verify_internal_secret(internal_secret: str | None, endpoint: str) -> None:
    expected_secret = _require_env("INTERNAL_API_SECRET")
    if not internal_secret or not secrets.compare_digest(internal_secret, expected_secret):
        logger.error("Rejected %s request: invalid Internal-Secret header.", endpoint)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Unauthorized.",
        )


def _validate_s3_key_prefix(s3_key: str, user_id: str, course_id: str) -> None:
    expected_prefix = f"imports/{user_id}/{course_id}/"
    if not s3_key.startswith(expected_prefix):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid S3 key for user and course.",
        )


def _sanitize_filename(filename: str) -> str:
    base = Path(filename).name
    sanitized = re.sub(r"[^A-Za-z0-9._-]", "_", base)
    return sanitized or "upload"


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/imports/presign", response_model=PresignResponse)
def create_presigned_url(
    body: PresignRequest,
    internal_secret: str | None = Header(default=None),
):
    _verify_internal_secret(internal_secret, "/imports/presign")

    bucket = _require_env("S3_BUCKET_NAME")

    safe_name = _sanitize_filename(body.filename)
    extension = Path(safe_name).suffix.lower()
    if extension not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported file type: {extension or 'unknown'}",
        )

    normalized_content_type = body.content_type.split(";")[0].strip().lower()
    if normalized_content_type not in ALLOWED_CONTENT_TYPES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported content type: {body.content_type}",
        )

    s3_key = f"imports/{body.user_id}/{body.course_id}/{uuid.uuid4()}-{safe_name}"

    try:
        s3 = _get_s3_client()
        upload_url = s3.generate_presigned_url(
            ClientMethod="put_object",
            Params={
                "Bucket": bucket,
                "Key": s3_key,
                "ContentType": body.content_type,
                "ContentLength": body.file_size,
            },
            ExpiresIn=60,
        )
    except (BotoCoreError, ClientError) as exc:
        logger.exception("Failed to generate S3 presigned URL for key %s", s3_key)
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=INTERNAL_SERVER_ERROR,
        ) from exc

    return PresignResponse(upload_url=upload_url, s3_key=s3_key)


@app.post("/imports/enqueue", response_model=EnqueueResponse)
def enqueue_import_job(
    body: EnqueueRequest,
    internal_secret: str | None = Header(default=None),
):
    _verify_internal_secret(internal_secret, "/imports/enqueue")
    _validate_s3_key_prefix(body.s3_key, body.user_id, body.course_id)

    try:
        redis_client = _get_redis_client()
        message_id = redis_client.xadd(
            BULK_IMPORT_STREAM,
            {
                "job_id": body.job_id,
                "user_id": body.user_id,
                "course_id": body.course_id,
                "s3_key": body.s3_key,
            },
        )
    except RedisError as exc:
        logger.exception("Failed to enqueue bulk import job %s", body.job_id)
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=INTERNAL_SERVER_ERROR,
        ) from exc

    logger.info(
        "Enqueued bulk import job %s (stream_id=%s) for key %s",
        body.job_id,
        message_id,
        body.s3_key,
    )

    return EnqueueResponse(job_id=body.job_id, status="queued")
