
import json
import re
import html
import math


# ==================================================
# CONFIGURATION
# ==================================================

MAX_TRANSCRIPT_LENGTH = 2000000
MAX_TIMESTAMP = 43200
MAX_CHUNK_DURATION = 45
MAX_CHUNK_LENGTH = 4000

WORDS_PER_MINUTE = 150


# ==================================================
# TIMESTAMP CONVERSION
# ==================================================

def seconds(value):

    if isinstance(value, (int, float)):
        return float(value)

    value = str(value).strip().replace(",", ".")

    result = 0.0

    for part in value.split(":"):
        result = result * 60 + float(part)

    return result


# ==================================================
# TEXT CLEANING
# ==================================================

def clean_text(value):

    text = str(value or "")

    text = re.sub(
        r"<[^>]+>",
        "",
        text
    )

    text = html.unescape(text)

    return " ".join(text.split())


# ==================================================
# JSON CAPTIONS
# ==================================================

def parse_json_captions(raw):

    data = json.loads(raw)

    if isinstance(data, dict):

        data = (
            data.get("transcript")
            or data.get("segments")
            or data.get("captions")
            or []
        )

    if not isinstance(data, list):
        raise ValueError(
            "Invalid JSON caption format."
        )

    rows = []

    for item in data:

        if not isinstance(item, dict):
            continue

        start = seconds(item.get("start", 0))

        if item.get("end") is not None:

            end = seconds(item["end"])

        else:

            end = start + float(
                item.get("duration", 0)
            )

        rows.append({
            "start": start,
            "end": end,
            "text": item.get("text", "")
        })

    return rows


# ==================================================
# SRT AND VTT CAPTIONS
# ==================================================

def parse_subtitle_captions(raw):

    pattern = (
        r"((?:\d+:)?\d{2}:\d{2}[.,]\d{3})"
        r"\s*-->\s*"
        r"((?:\d+:)?\d{2}:\d{2}[.,]\d{3})"
        r"[^\n]*\n"
        r"(.*?)"
        r"(?=\n\s*\n|\Z)"
    )

    matches = re.findall(
        pattern,
        raw,
        re.S
    )

    rows = []

    for start, end, text in matches:

        rows.append({
            "start": seconds(start),
            "end": seconds(end),
            "text": text
        })

    return rows


# ==================================================
# COPIED YOUTUBE TRANSCRIPTS
# ==================================================

def parse_youtube_transcript(raw):

    pattern = re.compile(
        r"^\s*\[?"
        r"((?:\d{1,3}:)?\d{1,3}:\d{2}"
        r"(?:[.,]\d{1,3})?)"
        r"\]?(?:\s+|$)(.*)$"
    )

    segments = []

    current_start = None
    current_text = []

    for line in raw.splitlines():

        line = line.strip()

        if not line:
            continue

        match = pattern.match(line)

        if match:

            if current_start is not None:

                segments.append({
                    "start": current_start,
                    "text": " ".join(current_text)
                })

            current_start = seconds(
                match.group(1)
            )

            current_text = []

            inline_text = match.group(2).strip()

            if inline_text:
                current_text.append(inline_text)

        elif current_start is not None:

            current_text.append(line)

    if current_start is not None:

        segments.append({
            "start": current_start,
            "text": " ".join(current_text)
        })

    rows = []

    for index, segment in enumerate(segments):

        start = segment["start"]

        text = clean_text(segment["text"])

        if not text:
            continue

        if index + 1 < len(segments):

            end = segments[index + 1]["start"]

            if end <= start:
                end = start + 1

        else:

            estimated_duration = (
                len(text.split())
                / WORDS_PER_MINUTE
                * 60
            )

            end = start + max(
                2,
                estimated_duration
            )

        rows.append({
            "start": start,
            "end": end,
            "text": text
        })

    return rows


# ==================================================
# PLAIN TEXT FALLBACK
# ==================================================

def parse_plain_text(raw):

    text = clean_text(raw)

    if not text:
        return []

    words = text.split()

    words_per_chunk = max(
        1,
        int(
            WORDS_PER_MINUTE
            * MAX_CHUNK_DURATION
            / 60
        )
    )

    rows = []

    current_time = 0.0

    for index in range(
        0,
        len(words),
        words_per_chunk
    ):

        chunk_words = words[
            index:index + words_per_chunk
        ]

        chunk_text = " ".join(chunk_words)

        duration = max(
            1,
            len(chunk_words)
            / WORDS_PER_MINUTE
            * 60
        )

        end = current_time + duration

        rows.append({
            "start": current_time,
            "end": end,
            "text": chunk_text,
            "estimated": True
        })

        current_time = end

    return rows


# ==================================================
# VALIDATE AND NORMALIZE CAPTIONS
# ==================================================

def normalize_captions(rows):

    chunks = []

    for row in rows:

        try:

            start = float(row["start"])
            end = float(row["end"])

            text = clean_text(
                row.get("text", "")
            )

        except (
            ValueError,
            TypeError,
            KeyError
        ):

            raise ValueError(
                "Invalid caption data."
            )

        if not (
            math.isfinite(start)
            and math.isfinite(end)
            and 0 <= start <= end <= MAX_TIMESTAMP
        ):

            raise ValueError(
                "Invalid caption timestamp."
            )

        if not text:
            continue

        if end == start:

            end = min(
                start + 1,
                MAX_TIMESTAMP
            )

        if end <= start:
            continue

        chunk = {
            "start": round(start, 3),
            "end": round(end, 3),
            "text": text,
            "type": "transcript"
        }

        if row.get("estimated"):
            chunk["estimated"] = True

        chunks.append(chunk)

    return sorted(
        chunks,
        key=lambda item: item["start"]
    )


# ==================================================
# MERGE SMALL CAPTION SEGMENTS
# ==================================================

def merge_captions(chunks):

    merged = []

    for chunk in chunks:

        if merged:

            previous = merged[-1]

            combined_duration = (
                max(previous["end"], chunk["end"])
                - previous["start"]
            )

            combined_length = (
                len(previous["text"])
                + len(chunk["text"])
                + 1
            )

            same_timestamp_type = (
                bool(previous.get("estimated"))
                == bool(chunk.get("estimated"))
            )

            if (
                combined_duration <= MAX_CHUNK_DURATION
                and combined_length <= MAX_CHUNK_LENGTH
                and same_timestamp_type
            ):

                previous["text"] += (
                    " " + chunk["text"]
                )

                previous["end"] = max(
                    previous["end"],
                    chunk["end"]
                )

                continue

        merged.append(dict(chunk))

    return merged


# ==================================================
# MAIN TRANSCRIPT PARSER
# ==================================================

def parse_captions(raw):

    if not isinstance(raw, str):

        raise ValueError(
            "Transcript must be a text string."
        )

    raw = (
        raw.strip()
        .lstrip("\ufeff")
        .replace("\r\n", "\n")
        .replace("\r", "\n")
        .strip()
    )

    if not raw:

        raise ValueError(
            "The supplied transcript is empty."
        )

    if len(raw) > MAX_TRANSCRIPT_LENGTH:

        raise ValueError(
            "Transcript exceeds the maximum size."
        )

    # JSON caption format

    if raw.startswith(("[", "{")):

        # A bracketed timestamp such as [00:15]
        # is not necessarily JSON.

        try:

            json.loads(raw)

        except json.JSONDecodeError:

            if re.match(
                r"^\[\d+:\d{2}(?::\d{2})?\]",
                raw
            ):

                rows = parse_youtube_transcript(raw)

            else:

                raise ValueError(
                    "Invalid JSON caption format."
                )

        else:

            rows = parse_json_captions(raw)

    # SRT or WebVTT

    elif "-->" in raw or raw.startswith("WEBVTT"):

        rows = parse_subtitle_captions(raw)

        if not rows:

            raise ValueError(
                "Invalid SRT or VTT caption format."
            )

    # Copied YouTube transcript or plain text

    else:

        rows = parse_youtube_transcript(raw)

        if not rows:

            rows = parse_plain_text(raw)

    chunks = normalize_captions(rows)

    if not chunks:

        raise ValueError(
            "The supplied transcript contains "
            "no usable captions."
        )

    return merge_captions(chunks)
