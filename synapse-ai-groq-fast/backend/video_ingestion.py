
import os
import re
import json
import httpx
import logging

from urllib.parse import urlparse, parse_qs

from youtube_transcript_api import YouTubeTranscriptApi

from youtube_transcript_api._errors import (
    IpBlocked,
    RequestBlocked,
    TranscriptsDisabled,
    NoTranscriptFound
)

from transcript_engine import parse_captions


logger = logging.getLogger(__name__)


# ==========================================
# CUSTOM EXCEPTIONS
# ==========================================

class TranscriptUnavailableError(RuntimeError):
    pass


# ==========================================
# YOUTUBE URL VALIDATION
# ==========================================

def extract_video_id(url):

    p = urlparse(url.strip())

    if (
        p.scheme != "https"
        or p.username
        or p.password
        or p.port not in (None, 443)
    ):
        raise ValueError(
            "Use a valid HTTPS YouTube URL"
        )

    host = p.hostname
    video_id = None

    if host == "youtu.be":

        video_id = p.path.strip("/").split("/")[0]

    elif host in (
        "youtube.com",
        "www.youtube.com",
        "m.youtube.com"
    ):

        if p.path == "/watch":

            video_id = parse_qs(
                p.query
            ).get("v", [""])[0]

        elif p.path.startswith(
            ("/shorts/", "/embed/", "/live/")
        ):

            video_id = p.path.split("/")[2]

    if not video_id or not re.fullmatch(
        r"[A-Za-z0-9_-]{11}",
        video_id
    ):

        raise ValueError(
            "Invalid YouTube video URL"
        )

    return video_id


def validate_video_url(url):

    return (
        "https://www.youtube.com/watch?v="
        + extract_video_id(url)
    )


# ==========================================
# VIDEO METADATA
# ==========================================

def get_video_metadata(url):

    video_id = extract_video_id(url)
    url = validate_video_url(url)

    metadata = {
        "video_id": video_id,
        "source_url": url,
        "title": "YouTube Lecture",
        "thumbnail": (
            f"https://i.ytimg.com/vi/"
            f"{video_id}/hqdefault.jpg"
        ),
        "author": ""
    }

    try:

        response = httpx.get(
            "https://www.youtube.com/oembed",
            params={
                "url": url,
                "format": "json"
            },
            timeout=10
        )

        response.raise_for_status()

        data = response.json()

        metadata["title"] = data.get(
            "title",
            metadata["title"]
        )

        metadata["author"] = data.get(
            "author_name",
            ""
        )

    except Exception:

        logger.warning(
            "Could not retrieve video metadata for %s",
            video_id
        )

    return metadata


# ==========================================
# TRANSCRIPT NORMALIZATION
# ==========================================

def normalize_transcript(rows):

    normalized = []

    for item in rows:

        try:

            text = str(
                item.get("text", "")
            ).strip()

            start = float(
                item.get("start", 0)
            )

            if "end" in item:

                end = float(item["end"])

            else:

                end = start + float(
                    item.get("duration", 0)
                )

            if not text or start < 0 or end <= start:
                continue

            normalized.append({
                "text": text,
                "start": start,
                "end": end
            })

        except (ValueError, TypeError, AttributeError):

            continue

    if not normalized:

        raise TranscriptUnavailableError(
            "No valid transcript segments were found."
        )

    normalized.sort(
        key=lambda item: item["start"]
    )

    return parse_captions(
        json.dumps(normalized)
    )


# ==========================================
# PRIMARY TRANSCRIPT PROVIDER
# ==========================================

def fetch_youtube_transcript(video_id):

    logger.info(
        "Attempting YouTube transcript for %s",
        video_id
    )

    api = YouTubeTranscriptApi()

    transcripts = api.list(video_id)

    try:

        transcript = transcripts.find_transcript(
            ["en", "en-US", "en-GB", "hi"]
        )

    except NoTranscriptFound:

        transcript = next(
            iter(transcripts),
            None
        )

        if transcript is None:

            raise TranscriptUnavailableError(
                "No captions available for this video."
            )

    fetched = transcript.fetch()

    rows = []

    for item in fetched:

        rows.append({
            "text": item.text,
            "start": item.start,
            "end": item.start + item.duration
        })

    chunks = normalize_transcript(rows)

    logger.info(
        "YouTube transcript retrieved successfully"
    )

    return chunks


# ==========================================
# OPTIONAL EXTERNAL TRANSCRIPT PROVIDER
# ==========================================

def fetch_external_transcript(video_id):

    endpoint = os.getenv(
        "TRANSCRIPT_API_URL", ""
    ).strip()

    api_key = os.getenv(
        "TRANSCRIPT_API_KEY", ""
    ).strip()

    if not endpoint:

        raise TranscriptUnavailableError(
            "External transcript provider is not configured."
        )

    if urlparse(endpoint).scheme != "https":

        raise TranscriptUnavailableError(
            "Transcript provider must use HTTPS."
        )

    headers = {
        "Accept": "application/json"
    }

    if api_key:

        headers["Authorization"] = (
            f"Bearer {api_key}"
        )

    logger.info(
        "Attempting external transcript provider"
    )

    with httpx.Client(timeout=30) as client:

        response = client.get(
            endpoint,
            params={
                "video_id": video_id
            },
            headers=headers
        )

        response.raise_for_status()

        data = response.json()

    if isinstance(data, list):

        rows = data

    elif isinstance(data, dict):

        rows = (
            data.get("transcript")
            or data.get("segments")
            or data.get("captions")
            or []
        )

    else:

        rows = []

    if not isinstance(rows, list):

        raise TranscriptUnavailableError(
            "Unsupported transcript provider response."
        )

    return normalize_transcript(rows)


# ==========================================
# HYBRID TRANSCRIPT RETRIEVAL
# ==========================================

def fetch_transcript(url):

    video_id = extract_video_id(url)

    primary_error = None

    # Method 1: Direct YouTube captions

    try:

        return fetch_youtube_transcript(video_id)

    except (IpBlocked, RequestBlocked) as exc:

        primary_error = exc

        logger.warning(
            "YouTube blocked transcript requests "
            "from the server IP."
        )

    except TranscriptsDisabled as exc:

        primary_error = exc

        logger.warning(
            "Captions are disabled for this video."
        )

    except Exception as exc:

        primary_error = exc

        logger.warning(
            "Primary transcript retrieval failed: %s",
            type(exc).__name__
        )

    # Method 2: Configured external provider

    if os.getenv("TRANSCRIPT_API_URL", "").strip():

        try:

            return fetch_external_transcript(
                video_id
            )

        except Exception as exc:

            logger.warning(
                "External transcript retrieval failed: %s",
                type(exc).__name__
            )

    # Method 3: Return an actionable error

    if isinstance(
        primary_error,
        (IpBlocked, RequestBlocked)
    ):

        raise TranscriptUnavailableError(
            "YouTube is blocking requests from the "
            "hosting server. Please provide a transcript "
            "or upload a caption file."
        ) from primary_error

    raise TranscriptUnavailableError(
        "Automatic transcript retrieval failed. "
        "Please provide accessible captions."
    ) from primary_error


# ==========================================
# MANUAL CAPTION PROCESSING
# ==========================================

def process_manual_transcript(caption_text):

    if not caption_text or not caption_text.strip():

        raise ValueError(
            "Transcript cannot be empty."
        )

    chunks = parse_captions(caption_text)

    if not chunks:

        raise TranscriptUnavailableError(
            "Could not process the supplied captions."
        )

    return chunks


# ==========================================
# COMPLETE VIDEO INGESTION
# ==========================================

def ingest_video(url, caption_text=None):

    metadata = get_video_metadata(url)

    if caption_text:

        chunks = process_manual_transcript(
            caption_text
        )

        source = "manual_captions"

    else:

        chunks = fetch_transcript(url)

        source = "automatic_captions"

    return {
        **metadata,
        "chunks": chunks,
        "duration": max(
            chunk["end"]
            for chunk in chunks
        ),
        "transcript_source": source
    }
