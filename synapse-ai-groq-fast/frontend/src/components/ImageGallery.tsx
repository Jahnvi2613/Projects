import { useEffect, useState } from "react";

interface ImageResult {
    title: string;
    url: string;
    source: string;
    author: string;
    license: string;
}

interface ImageGalleryProps {
    query: string;
}

const imageCache = new Map<string, ImageResult[]>();

function isValidImage(image: ImageResult) {
    try {
        const url = new URL(image.url);
        const source = new URL(image.source);

        return (
            url.protocol === "https:" &&
            url.hostname === "upload.wikimedia.org" &&
            source.protocol === "https:" &&
            source.hostname === "commons.wikimedia.org"
        );

    } catch {
        return false;
    }
}

export default function ImageGallery({
    query,
}: ImageGalleryProps) {

    const [images, setImages] =
        useState<ImageResult[]>([]);

    const [loading, setLoading] = useState(true);

    const [error, setError] = useState("");

    const [selected, setSelected] =
        useState<ImageResult | null>(null);

    useEffect(() => {

        const controller = new AbortController();

        const searchQuery = query.trim().slice(0, 150);

        async function loadImages() {

            setLoading(true);
            setError("");
            setImages([]);
            setSelected(null);

            if (searchQuery.length < 3) {
                setLoading(false);
                return;
            }

            const cached = imageCache.get(searchQuery);

            if (cached) {
                setImages(cached);
                setLoading(false);
                return;
            }

            try {

                const response = await fetch(
                    "/api/images/search?q=" +
                    encodeURIComponent(searchQuery),
                    {
                        signal: controller.signal,

                        headers: {
                            Authorization:
                                "Bearer " +
                                sessionStorage.getItem("token"),
                        },
                    }
                );

                if (!response.ok) {
                    throw new Error("Image search failed");
                }

                const data = await response.json();

                if (controller.signal.aborted) {
                    return;
                }

                const results: ImageResult[] =
                    Array.isArray(data.images)
                        ? data.images
                            .filter(isValidImage)
                            .slice(0, 3)
                        : [];

                if (results.length) {

                    if (imageCache.size >= 100) {
                        imageCache.clear();
                    }

                    imageCache.set(searchQuery, results);
                }

                setImages(results);

                if (!results.length) {
                    setError(
                        data.message ||
                        "No suitable illustrations found."
                    );
                }

            } catch {

                if (!controller.signal.aborted) {
                    setError(
                        "Educational images are temporarily unavailable."
                    );
                }

            } finally {

                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        }

        void loadImages();

        return () => controller.abort();

    }, [query]);

    useEffect(() => {

        if (!selected) {
            return;
        }

        function handleEscape(event: KeyboardEvent) {
            if (event.key === "Escape") {
                setSelected(null);
            }
        }

        window.addEventListener("keydown", handleEscape);

        return () => {
            window.removeEventListener(
                "keydown",
                handleEscape
            );
        };

    }, [selected]);

    if (loading) {
        return (
            <div className="ai-visual-loading">
                Finding educational illustrations...
            </div>
        );
    }

    if (!images.length) {
        return error ? (
            <div className="ai-image-notice">
                {error}
            </div>
        ) : null;
    }

    return (

        <div className="ai-image-gallery">

            <div className="ai-visual-header">

                <span>Visual References</span>

                <small>Wikimedia Commons</small>

            </div>

            <div className="ai-image-grid">

                {images.map((image) => (

                    <figure key={image.url}>

                        <button
                            type="button"
                            className="ai-image-button"
                            onClick={() => setSelected(image)}
                        >

                            <img
                                src={image.url}
                                alt={image.title}
                                loading="lazy"
                                referrerPolicy="no-referrer"
                            />

                        </button>

                        <figcaption>

                            <a
                                href={image.source}
                                target="_blank"
                                rel="noopener noreferrer"
                            >
                                {image.title}
                            </a>

                            <small>
                                {image.author || "See source"}
                                {" · "}
                                {image.license}
                            </small>

                        </figcaption>

                    </figure>

                ))}

            </div>

            {selected && (

                <div
                    className="ai-image-modal"
                    onClick={() => setSelected(null)}
                >

                    <div
                        className="ai-image-modal-content"
                        role="dialog"
                        aria-modal="true"
                        aria-label={selected.title}
                        onClick={(event) =>
                            event.stopPropagation()
                        }
                    >

                        <button
                            type="button"
                            autoFocus
                            onClick={() => setSelected(null)}
                        >
                            Close
                        </button>

                        <img
                            src={selected.url}
                            alt={selected.title}
                            referrerPolicy="no-referrer"
                        />

                        <h3>{selected.title}</h3>

                        <small>
                            {selected.author}
                            {" · "}
                            {selected.license}
                        </small>

                        <a
                            href={selected.source}
                            target="_blank"
                            rel="noopener noreferrer"
                        >
                            View original source
                        </a>

                    </div>

                </div>

            )}

        </div>
    );
}