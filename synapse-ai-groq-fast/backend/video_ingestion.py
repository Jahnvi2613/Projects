
import re
import json
import httpx
import logging

from urllib.parse import urlparse, parse_qs
from youtube_transcript_api import YouTubeTranscriptApi
from transcript_engine import parse_captions


def extract_video_id(url):

    p = urlparse(url.strip())

    if (
        p.scheme != "https"
        or p.username
        or p.password
        or p.port not in (None, 443)
    ):
        raise ValueError("Use a valid HTTPS YouTube URL")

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

        raise ValueError("Invalid YouTube video URL")

    return video_id


def validate_video_url(url):

    return (
        "https://www.youtube.com/watch?v="
        + extract_video_id(url)
    )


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
        )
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

        logging.exception(
            "Could not retrieve video metadata"
        )

    return metadata


def fetch_transcript(url):

    video_id = extract_video_id(url)

    api = YouTubeTranscriptApi()

    transcripts = api.list(video_id)

    try:

        transcript = transcripts.find_transcript(
            ["en", "en-US", "en-GB", "hi"]
        )

    except Exception:

        transcript = next(
            iter(transcripts),
            None
        )

        if transcript is None:

            raise RuntimeError(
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

    if not rows:

        raise RuntimeError(
            "The video transcript is empty."
        )

    return parse_captions(
        json.dumps(rows)
    )


def ingest_video(url):

    metadata = get_video_metadata(url)

    chunks = fetch_transcript(url)

    return {
        **metadata,
        "chunks": chunks,
        "duration": max(
            chunk["end"]
            for chunk in chunks
        ),
        "transcript_source": "youtube_captions"
    }
