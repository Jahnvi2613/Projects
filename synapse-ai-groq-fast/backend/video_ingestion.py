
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

    api_key = os.getenv(
        "SUPADATA_API_KEY", ""
    ).strip()

    if not api_key:
        raise TranscriptUnavailableError(
            "Supadata API key is not configured."
        )

    endpoint = "https://api.supadata.ai/v1/transcript"

    video_url = (
        "https://www.youtube.com/watch?v="
        + video_id
    )

    headers = {
        "x-api-key": api_key,
        "Accept": "application/json"
    }

    params = {
        "url": video_url,
        "text": "false",
        "mode": "native"
    }

    logger.info(
        "Attempting Supadata transcript for %s",
        video_id
    )

    try:
        response = httpx.get(
            endpoint,
            params=params,
            headers=headers,
            timeout=httpx.Timeout(
                25.0,
                connect=5.0
            )
        )

    except httpx.RequestError as exc:
        raise TranscriptUnavailableError(
            "Supadata connection failed."
        ) from exc

    if response.status_code in (402, 429):
        raise TranscriptUnavailableError(
            "Supadata quota or rate limit reached."
        )

    if response.status_code in (401, 403):
        raise TranscriptUnavailableError(
            "Supadata authentication failed."
        )

    if response.status_code == 202:
        raise TranscriptUnavailableError(
            "Supadata returned an asynchronous job."
        )

    if response.status_code != 200:
        raise TranscriptUnavailableError(
            f"Supadata returned HTTP "
            f"{response.status_code}."
        )

    data = response.json()

    if not isinstance(data, dict):
        raise TranscriptUnavailableError(
            "Invalid Supadata response."
        )

    content = data.get("content")

    if not isinstance(content, list) or not content:
        raise TranscriptUnavailableError(
            "No timestamped captions returned."
        )

    rows = []

    for item in content:

        try:
            text = str(
                item.get("text", "")
            ).strip()

            start = float(
                item["offset"]
            ) / 1000.0

            duration = float(
                item["duration"]
            ) / 1000.0

            if not text or start < 0 or duration <= 0:
                continue

            rows.append({
                "text": text,
                "start": start,
                "end": start + duration
            })

        except (
            KeyError,
            ValueError,
            TypeError,
            AttributeError
        ):
            continue

    chunks = normalize_transcript(rows)

    if not chunks:
        raise TranscriptUnavailableError(
            "Supadata returned no usable captions."
        )

    logger.info(
        "Supadata transcript retrieved successfully | "
        "Video: %s | Chunks: %s",
        video_id,
        len(chunks)
    )

    return chunks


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

    if os.getenv("SUPADATA_API_KEY", "").strip():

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
