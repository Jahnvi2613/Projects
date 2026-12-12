import os
import re
import html
import time
import asyncio
import logging

import httpx

from fastapi import APIRouter, Query
from urllib.parse import urlparse


router = APIRouter()

logger = logging.getLogger("uvicorn.error")

COMMONS_API = "https://commons.wikimedia.org/w/api.php"

MAX_IMAGES = 3
MAX_RETRIES = 3
REQUEST_TIMEOUT = 30.0

CACHE_TTL = 3600
MAX_CACHE_SIZE = 200

IMAGE_CACHE = {}

SUPPORTED_MIME_TYPES = {
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/svg+xml",
    "image/gif",
}


# ==========================================
# TEXT CLEANING
# ==========================================

def clean_text(value):

    text = re.sub(
        r"<[^>]*>",
        "",
        str(value or "")
    )

    text = html.unescape(text)

    return re.sub(r"\s+", " ", text).strip()


# ==========================================
# URL VALIDATION
# ==========================================

def valid_image_url(value):

    try:

        parsed = urlparse(value or "")

        return (
            parsed.scheme == "https"
            and parsed.hostname == "upload.wikimedia.org"
        )

    except ValueError:

        return False


def valid_source_url(value):

    try:

        parsed = urlparse(value or "")

        return (
            parsed.scheme == "https"
            and parsed.hostname == "commons.wikimedia.org"
        )

    except ValueError:

        return False


# ==========================================
# IMAGE CACHE
# ==========================================

def get_cached_images(query):

    cached = IMAGE_CACHE.get(query)

    if not cached:
        return None

    if time.time() - cached["timestamp"] > CACHE_TTL:

        IMAGE_CACHE.pop(query, None)

        return None

    return cached["images"]


def save_cached_images(query, images):

    if not images:
        return

    if len(IMAGE_CACHE) >= MAX_CACHE_SIZE:

        oldest_key = min(
            IMAGE_CACHE,
            key=lambda key: IMAGE_CACHE[key]["timestamp"]
        )

        IMAGE_CACHE.pop(oldest_key, None)

    IMAGE_CACHE[query] = {
        "timestamp": time.time(),
        "images": images
    }


# ==========================================
# WIKIMEDIA HEADERS
# ==========================================

def get_headers():

    user_agent = os.getenv(
        "WIKIMEDIA_USER_AGENT",
        "SynapseAI/1.0 (Educational visual learning application)"
    )

    return {
        "User-Agent": user_agent,
        "Accept": "application/json",
    }


# ==========================================
# IMAGE SEARCH REQUEST
# ==========================================

async def request_wikimedia(query):

    params = {
        "action": "query",
        "generator": "search",

        "gsrsearch": query,
        "gsrnamespace": 6,
        "gsrlimit": 15,

        "prop": "imageinfo",

        "iiprop": "url|mime|extmetadata|size",

        "iiurlwidth": 800,

        "format": "json",
        "formatversion": 2,

        "maxlag": 5,
    }

    async with httpx.AsyncClient(
        timeout=REQUEST_TIMEOUT,
        headers=get_headers(),
        follow_redirects=True
    ) as client:

        for attempt in range(MAX_RETRIES):

            try:

                logger.info(
                    "Wikimedia image search: %s | Attempt %s",
                    query,
                    attempt + 1
                )

                response = await client.get(
                    COMMONS_API,
                    params=params
                )

                logger.info(
                    "Wikimedia HTTP status: %s",
                    response.status_code
                )

                response.raise_for_status()

                data = response.json()

                if "error" in data:

                    api_error = data["error"]

                    logger.warning(
                        "Wikimedia API error: %s",
                        api_error
                    )

                    if (
                        api_error.get("code") in {
                            "maxlag",
                            "ratelimited",
                            "readonly"
                        }
                        and attempt < MAX_RETRIES - 1
                    ):

                        await asyncio.sleep(
                            2 ** (attempt + 1)
                        )

                        continue

                    raise ValueError(
                        api_error.get(
                            "info",
                            "Wikimedia API error"
                        )
                    )

                return data

            except httpx.HTTPStatusError as error:

                status = error.response.status_code

                logger.error(
                    "WIKIMEDIA STATUS: %s",
                    status
                )

                logger.error(
                    "WIKIMEDIA RESPONSE: %s",
                    error.response.text[:1000]
                )

                retryable = status in {
                    429,
                    500,
                    502,
                    503,
                    504
                }

                if (
                    retryable
                    and attempt < MAX_RETRIES - 1
                ):

                    retry_after = error.response.headers.get(
                        "Retry-After",
                        ""
                    )

                    try:

                        delay = max(
                            1.0,
                            float(retry_after)
                        )

                    except ValueError:

                        delay = 2 ** (attempt + 1)

                    # Avoid excessively long tutor requests.
                    if delay > 15:

                        raise

                    logger.warning(
                        "Retrying Wikimedia in %s seconds",
                        delay
                    )

                    await asyncio.sleep(delay)

                    continue

                raise

            except httpx.RequestError as error:

                logger.error(
                    "WIKIMEDIA CONNECTION ERROR: %r",
                    error
                )

                if attempt < MAX_RETRIES - 1:

                    await asyncio.sleep(
                        2 ** (attempt + 1)
                    )

                    continue

                raise

    raise RuntimeError(
        "Wikimedia retry attempts exhausted"
    )


# ==========================================
# EXTRACT EDUCATIONAL IMAGES
# ==========================================

def extract_images(data):

    pages = data.get(
        "query",
        {}
    ).get(
        "pages",
        []
    )

    if not isinstance(pages, list):

        return []

    pages = sorted(
        pages,
        key=lambda page: page.get("index", 999)
    )

    images = []

    seen_urls = set()

    for page in pages:

        info_list = page.get("imageinfo", [])

        if not info_list:

            continue

        info = info_list[0]

        mime_type = info.get("mime", "")

        if mime_type not in SUPPORTED_MIME_TYPES:

            continue

        width = info.get("width", 0)
        height = info.get("height", 0)

        # Ignore very small icons and thumbnails.
        if width and height:

            if width < 150 or height < 100:

                continue

        image_url = (
            info.get("thumburl")
            or info.get("url")
            or ""
        )

        source_url = info.get(
            "descriptionurl",
            ""
        )

        if not valid_image_url(image_url):

            continue

        if not valid_source_url(source_url):

            continue

        if image_url in seen_urls:

            continue

        metadata = info.get(
            "extmetadata",
            {}
        )

        license_name = clean_text(
            metadata.get(
                "LicenseShortName",
                {}
            ).get("value", "")
        )

        license_url = clean_text(
            metadata.get(
                "LicenseUrl",
                {}
            ).get("value", "")
        )

        author = clean_text(
            metadata.get(
                "Artist",
                {}
            ).get("value", "")
        )

        description = clean_text(
            metadata.get(
                "ImageDescription",
                {}
            ).get("value", "")
        )

        if not license_name:

            continue

        title = page.get(
            "title",
            "Educational illustration"
        )

        title = re.sub(
            r"^File:",
            "",
            title
        )

        title = re.sub(
            r"\.(svg|png|jpg|jpeg|webp|gif)$",
            "",
            title,
            flags=re.IGNORECASE
        )

        title = title.replace("_", " ").strip()

        images.append({

            "title": title,

            "url": image_url,

            "source": source_url,

            "author": author or "See original source",

            "license": license_name,

            "license_url": license_url,

            "description": description[:300],

            "width": width,

            "height": height,

            "mime": mime_type

        })

        seen_urls.add(image_url)

        if len(images) >= MAX_IMAGES:

            break

    return images


# ==========================================
# FALLBACK SEARCH QUERY
# ==========================================

def simplify_query(query):

    query = re.sub(
        r"\b("
        r"educational|"
        r"detailed|"
        r"illustration|"
        r"illustrations|"
        r"diagram|"
        r"diagrams|"
        r"pictures|"
        r"images|"
        r"visualization"
        r")\b",
        "",
        query,
        flags=re.IGNORECASE
    )

    query = re.sub(
        r"\s+",
        " ",
        query
    ).strip()

    return query


# ==========================================
# IMAGE SEARCH API ENDPOINT
# ==========================================

@router.get("/images/search")
async def search_images(

    q: str = Query(
        ...,
        min_length=3,
        max_length=150
    )

):

    query = re.sub(
        r"\s+",
        " ",
        q.strip()
    )

    if len(query) < 3:

        return {
            "images": [],
            "message": "Enter a valid image search query."
        }

    cache_key = query.casefold()

    cached_images = get_cached_images(cache_key)

    if cached_images is not None:

        logger.info(
            "Image cache hit: %s",
            query
        )

        return {
            "images": cached_images,
            "cached": True,
            "provider": "Wikimedia Commons"
        }

    try:

        # First attempt: original AI-generated query.
        data = await request_wikimedia(query)

        images = extract_images(data)

        # Second attempt: simplified search query.
        if not images:

            fallback_query = simplify_query(query)

            if (
                fallback_query
                and fallback_query != query
            ):

                logger.info(
                    "Trying simplified image query: %s",
                    fallback_query
                )

                data = await request_wikimedia(
                    fallback_query
                )

                images = extract_images(data)

        if images:

            save_cached_images(
                cache_key,
                images
            )

            logger.info(
                "Found %s educational images for: %s",
                len(images),
                query
            )

            return {
                "images": images,
                "cached": False,
                "provider": "Wikimedia Commons"
            }

        logger.warning(
            "No educational images found for: %s",
            query
        )

        return {
            "images": [],
            "message": (
                "No suitable educational images were found."
            )
        }

    except httpx.HTTPStatusError as error:

        status = error.response.status_code

        if status == 403:

            message = (
                "Image provider denied access. "
                "Check the Wikimedia User-Agent configuration."
            )

        elif status == 429:

            message = (
                "Image search rate limit reached. "
                "Please try again later."
            )

        elif status >= 500:

            message = (
                "The image provider is temporarily unavailable."
            )

        else:

            message = (
                "The image provider returned an error."
            )

        return {
            "images": [],
            "message": message
        }

    except httpx.TimeoutException as error:

        logger.error(
            "WIKIMEDIA TIMEOUT: %r",
            error
        )

        return {
            "images": [],
            "message": (
                "Image search timed out. Please try again."
            )
        }

    except httpx.RequestError as error:

        logger.error(
            "WIKIMEDIA NETWORK ERROR: %r",
            error
        )

        return {
            "images": [],
            "message": (
                "Unable to connect to the image provider."
            )
        }

    except ValueError as error:

        logger.error(
            "WIKIMEDIA RESPONSE ERROR: %r",
            error
        )

        return {
            "images": [],
            "message": (
                "The image provider returned an invalid response."
            )
        }

    except Exception:

        logger.exception(
            "Unexpected image search error"
        )

        return {
            "images": [],
            "message": (
                "Educational images are temporarily unavailable."
            )
        }