
import hashlib
import json
import os
import tempfile

from pathlib import Path


CACHE_VERSION = "synapse-groq-fast-v2"


def cache_key(video_id, chunks, owner):

    payload = [
        CACHE_VERSION,
        video_id,
        chunks,
        owner,
        os.getenv("GROQ_MODEL")
    ]

    encoded = json.dumps(
        payload,
        sort_keys=True,
        ensure_ascii=False
    ).encode("utf-8")

    return hashlib.sha256(encoded).hexdigest()


def path(key):

    directory = (
        Path(os.getenv("DATA_DIR", "data"))
        / "ai_cache"
    )

    directory.mkdir(
        parents=True,
        exist_ok=True
    )

    return directory / (key + ".json")


def get_cache(key):

    try:

        return json.loads(
            path(key).read_text(
                encoding="utf-8"
            )
        )

    except (OSError, ValueError):

        return None


def save_cache(key, data):

    destination = path(key)

    temporary = None

    try:

        with tempfile.NamedTemporaryFile(
            dir=destination.parent,
            mode="w",
            encoding="utf-8",
            delete=False
        ) as file:

            temporary = Path(file.name)

            json.dump(
                data,
                file,
                ensure_ascii=False
            )

        os.replace(
            temporary,
            destination
        )

    finally:

        if temporary:

            temporary.unlink(
                missing_ok=True
            )
