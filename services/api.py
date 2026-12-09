import os
import re
import secrets
import uuid
from pathlib import Path

import boto3
from botocore.exceptions import BotoCoreError, ClientError
from dotenv import load_dotenv
from fastapi import FastAPI, Header, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware

from schemas import PresignRequest, PresignResponse

load_dotenv()

ALLOWED_EXTENSIONS = {".pdf", ".docx", ".txt", ".csv", ".png", ".jpg", ".jpeg"}
ALLOWED_CONTENT_TYPES = {
    "application/pdf",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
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


def _get_s3_client():
    region = os.environ.get("AWS_REGION")
    if not region:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="AWS_REGION is not configured.",
        )
    return boto3.client("s3", region_name=region)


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
    expected_secret = os.environ.get("INTERNAL_API_SECRET")
    if not expected_secret:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="INTERNAL_API_SECRET is not configured.",
        )

    if not internal_secret or not secrets.compare_digest(internal_secret, expected_secret):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid internal API secret.",
        )

    bucket = os.environ.get("S3_BUCKET_NAME")
    if not bucket:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="S3_BUCKET_NAME is not configured.",
        )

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
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Failed to generate presigned URL: {exc}",
        ) from exc

    return PresignResponse(upload_url=upload_url, s3_key=s3_key)
