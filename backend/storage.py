import os
import uuid

from supabase import create_client

SUPABASE_URL = os.getenv("SUPABASE_URL", "").strip()
SUPABASE_SERVICE_ROLE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY", "").strip()
SUPABASE_UPLOADS_BUCKET = os.getenv("SUPABASE_UPLOADS_BUCKET", "uploads").strip()
SUPABASE_RESULTS_BUCKET = os.getenv("SUPABASE_RESULTS_BUCKET", "results").strip()

if not SUPABASE_URL:
    raise RuntimeError("SUPABASE_URL is required for Supabase Storage mode.")
if not SUPABASE_SERVICE_ROLE_KEY:
    raise RuntimeError("SUPABASE_SERVICE_ROLE_KEY is required for Supabase Storage mode.")

_client = create_client(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)


def _build_uri(bucket: str, key: str) -> str:
    return f"supabase://{bucket}/{key}"


def parse_supabase_uri(uri: str) -> tuple[str, str]:
    if not uri.startswith("supabase://"):
        raise ValueError("Expected supabase:// URI")
    rest = uri[len("supabase://"):]
    parts = rest.split("/", 1)
    if len(parts) != 2 or not parts[0] or not parts[1]:
        raise ValueError("Invalid supabase:// URI")
    return parts[0], parts[1]


def upload_input_video(user_id: int, ext: str, data: bytes, content_type: str | None) -> str:
    key = f"{user_id}/{uuid.uuid4()}{ext}"
    _client.storage.from_(SUPABASE_UPLOADS_BUCKET).upload(
        key,
        data,
        {"content-type": content_type or "application/octet-stream", "upsert": "false"},
    )
    return _build_uri(SUPABASE_UPLOADS_BUCKET, key)


def download_video_from_uri(video_uri: str) -> bytes:
    bucket, key = parse_supabase_uri(video_uri)
    return _client.storage.from_(bucket).download(key)


def upload_result_thumbnail(user_id: int, session_id: int, filename: str, data: bytes) -> str:
    key = f"{user_id}/{session_id}/{filename}"
    _client.storage.from_(SUPABASE_RESULTS_BUCKET).upload(
        key,
        data,
        {"content-type": "image/jpeg", "upsert": "true"},
    )
    return key


def download_result_thumbnail(user_id: int, session_id: int, filename: str) -> bytes:
    key = f"{user_id}/{session_id}/{filename}"
    return _client.storage.from_(SUPABASE_RESULTS_BUCKET).download(key)
