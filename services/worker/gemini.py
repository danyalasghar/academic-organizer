import os
from functools import lru_cache
from typing import TypeVar

from google import genai
from google.genai import types
from pydantic import BaseModel, Field

VERIFY_SYLLABUS_PROMPT = (
    "Determine whether this document is a course syllabus, course outline, or "
    "assessment schedule. Set is_syllabus=true if it contains course assessment, "
    "grading, or schedule information. Otherwise set is_syllabus=false and provide "
    "a brief rejection_reason."
)

EXTRACT_ASSESSMENTS_PROMPT = (
    "You are an academic syllabus parser. Extract every graded assessment "
    "(assignments, quizzes, labs, midterms, finals, projects, participation) "
    "with title, due_date (ISO YYYY-MM-DD if known, otherwise null), "
    "weight_percentage (number 0-100 if known, otherwise null), and category."
)


class SyllabusVerificationResult(BaseModel):
    is_syllabus: bool
    rejection_reason: str | None = None


class ExtractedAssessment(BaseModel):
    title: str
    due_date: str | None = None
    weight_percentage: float | None = None
    category: str | None = None


class SyllabusExtractionResult(BaseModel):
    assessments: list[ExtractedAssessment] = Field(default_factory=list)


SchemaT = TypeVar("SchemaT", bound=BaseModel)


def _require_env(name: str) -> str:
    value = os.environ.get(name)
    if not value:
        raise RuntimeError(f"Missing required environment variable: {name}")
    return value


@lru_cache(maxsize=1)
def _get_gemini_client() -> genai.Client:
    return genai.Client(api_key=_require_env("GEMINI_API_KEY"))


def _call_gemini(
    file_bytes: bytes,
    mime_type: str,
    prompt: str,
    response_schema: type[SchemaT],
) -> SchemaT:
    response = _get_gemini_client().models.generate_content(
        model=_require_env("GEMINI_MODEL"),
        contents=[
            types.Part.from_bytes(data=file_bytes, mime_type=mime_type),
            prompt,
        ],
        config=types.GenerateContentConfig(
            response_mime_type="application/json",
            response_schema=response_schema,
            temperature=0.1,
        ),
    )

    if response.parsed is None:
        raise RuntimeError("Gemini returned an empty or unparseable response.")

    return response_schema.model_validate(response.parsed)


def verify_syllabus_with_gemini(
    file_bytes: bytes, mime_type: str
) -> SyllabusVerificationResult:
    return _call_gemini(
        file_bytes,
        mime_type,
        VERIFY_SYLLABUS_PROMPT,
        SyllabusVerificationResult,
    )


def extract_assessments_with_gemini(
    file_bytes: bytes, mime_type: str
) -> SyllabusExtractionResult:
    return _call_gemini(
        file_bytes,
        mime_type,
        EXTRACT_ASSESSMENTS_PROMPT,
        SyllabusExtractionResult,
    )
