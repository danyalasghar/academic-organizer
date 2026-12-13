from pydantic import BaseModel, Field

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
