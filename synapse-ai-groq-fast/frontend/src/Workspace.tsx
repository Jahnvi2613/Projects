import AIResponse from "./components/AIResponse";
import React, { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Graph from "./Graph";

// ==================================================
// ICONS
// ==================================================

function Icon({ name, size = 22 }: {
    name: string;
    size?: number;
}) {
    const paths: Record<string, React.ReactNode> = {
        Home: <><path d="m3 10 9-7 9 7v11H3z"/><path d="M9 21v-8h6v8"/></>,
        Library: <><rect x="3" y="4" width="5" height="16" rx="1"/><rect x="10" y="4" width="4" height="16" rx="1"/><path d="m16 5 4-1 4 15-4 1z"/></>,
        Overview: <><rect x="3" y="4" width="18" height="16" rx="3"/><path d="m10 8 6 4-6 4z"/></>,
        "AI Tutor": <path d="M12 2l2.8 7.2L22 12l-7.2 2.8L12 22l-2.8-7.2L2 12l7.2-2.8z"/>,
        Notes: <><rect x="5" y="3" width="15" height="18" rx="2"/><path d="M9 8h7M9 12h7M9 16h5"/></>,
        Knowledge: <><circle cx="12" cy="12" r="3"/><circle cx="4" cy="5" r="2"/><circle cx="20" cy="5" r="2"/><circle cx="12" cy="21" r="2"/><path d="m6 7 4 3m8-3-4 3m-2 5v4"/></>,
        Flashcards: <><rect x="6" y="3" width="15" height="16" rx="3"/><path d="M3 7v12a3 3 0 0 0 3 3h11M10 8h7M10 12h5"/></>,
        Quiz: <path d="m13 2-9 12h7l-1 8 10-12h-7z"/>,
        Analytics: <path d="M3 3v18h18M7 17v-5m5 5V7m5 10V3"/>,
        Search: <><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></>,
        Plus: <path d="M12 5v14M5 12h14"/>,
        Arrow: <path d="M4 12h16m-6-6 6 6-6 6"/>,
        Clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l4 2"/></>,
        Check: <path d="m5 12 4 4L19 6"/>,
        Menu: <path d="M4 6h16M4 12h16M4 18h16"/>,
        Close: <path d="m6 6 12 12M18 6 6 18"/>,
        Logout: <path d="M10 3H4v18h6M9 12h12m-5-5 5 5-5 5"/>,
        Send: <path d="m3 3 19 9-19 9 4-9zM7 12h15"/>,
        Link: <path d="m10 13 4-4M8 16l-2 2a4 4 0 0 1-6-6l5-5a4 4 0 0 1 6 0m2 1 2-2a4 4 0 0 1 6 6l-5 5a4 4 0 0 1-6 0"/>,
        Copy: <><rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V3H3v13h5"/></>,
        Trash: <path d="M3 6h18M8 6V3h8v3M6 6l1 15h10l1-15M10 10v7m4-7v7"/>,
        Refresh: <path d="M20 7a9 9 0 1 0 1 8M20 2v6h-6"/>,
        Chevron: <path d="m9 5 7 7-7 7"/>,
        Play: <path d="m8 4 13 8-13 8z"/>,
        User: <><circle cx="12" cy="8" r="4"/><path d="M4 22v-3a8 8 0 0 1 16 0v3"/></>,
        Spark: <path d="M12 2v20M2 12h20M5 5l14 14M19 5 5 19"/>,
        Shield: <><path d="m12 2 9 4v6c0 5-5 9-9 10-4-1-9-5-9-10V6z"/><path d="m8 12 3 3 5-6"/></>
    };

    return (
        <svg width={size} height={size}
            viewBox="0 0 24 24" fill="none"
            stroke="currentColor" strokeWidth="1.7"
            strokeLinecap="round" strokeLinejoin="round"
            aria-hidden="true">
            {paths[name] || paths.Spark}
        </svg>
    );
}

// ==================================================
// API SERVICE
// ==================================================

export async function request(
    path: string,
    method = "GET",
    body?: any
) {
    const response = await fetch("/api" + path, {
        method,
        headers: {
            Authorization: "Bearer " + sessionStorage.getItem("token"),
            "Content-Type": "application/json"
        },
        body: body === undefined
            ? undefined
            : JSON.stringify(body)
    });

    const raw = await response.text();

    let data: any;

    try {
        data = raw ? JSON.parse(raw) : {};
    } catch {
        throw new Error("Invalid backend response: " + response.status);
    }

    if (!response.ok) {
        throw new Error(
            typeof data.detail === "string"
                ? data.detail
                : data.detail
                    ? JSON.stringify(data.detail)
                    : "Request failed: " + response.status
        );
    }

    return data;
}

// ==================================================
// UTILITIES
// ==================================================

const time = (seconds = 0) => {
    const value = Math.max(0, Math.floor(Number(seconds) || 0));
    const hours = Math.floor(value / 3600);
    const minutes = Math.floor((value % 3600) / 60);
    const secs = String(value % 60).padStart(2, "0");

    return hours
        ? `${hours}:${String(minutes).padStart(2, "0")}:${secs}`
        : `${minutes}:${secs}`;
};

const errorText = (error: unknown) =>
    error instanceof Error ? error.message : String(error);

const array = (value: any): any[] =>
    Array.isArray(value) ? value : [];

const progressValue = (value: any) =>
    Math.min(100, Math.max(0, Number(value) || 0));

const navigation = [
    "Home", "Library", "Overview", "AI Tutor",
    "Notes", "Knowledge", "Flashcards", "Quiz", "Analytics"
];

const stages = [
    ["QUEUED", "Preparing"],
    ["PROCESSING", "Video metadata"],
    ["TRANSCRIBING", "Transcript retrieval"],
    ["ANALYZING", "Groq AI generation"],
    ["INDEXING", "Knowledge indexing"],
    ["READY", "Knowledge ready"]
];

const features = [
    {
        title: "AI Tutor",
        description: "Get instant answers and personalized explanations.",
        color: "cyan"
    },
    {
        title: "Notes",
        description: "Transform complex lectures into structured notes.",
        color: "green"
    },
    {
        title: "Knowledge",
        description: "Discover relationships between important concepts.",
        color: "blue"
    },
    {
        title: "Flashcards",
        description: "Master concepts through intelligent active recall.",
        color: "violet"
    },
    {
        title: "Quiz",
        description: "Challenge yourself and test your understanding.",
        color: "amber"
    },
    {
        title: "Analytics",
        description: "Track your progress and learning performance.",
        color: "teal"
    }
];

type ChatMessage = {
    role: "user" | "assistant";
    text: string;
    sources?: any[];
};

// ==================================================
// REUSABLE COMPONENTS
// ==================================================

function Progress({ value }: { value: number }) {
    return (
        <div className="progress-track"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progressValue(value)}>
            <motion.div
                className="progress-fill"
                animate={{ width: `${progressValue(value)}%` }}
                transition={{ duration: 0.4 }}
            />
        </div>
    );
}

function TranscriptInput({
    value,
    onChange,
    disabled = false
}: {
    value: string;
    onChange: (value: string) => void;
    disabled?: boolean;
}) {
    const [fileError, setFileError] = useState("");

    const readCaptionFile = async (
        event: React.ChangeEvent<HTMLInputElement>
    ) => {
        const file = event.target.files?.[0];

        if (!file) return;

        setFileError("");

        try {
            if (!/\.(srt|vtt|json|txt)$/i.test(file.name)) {
                throw new Error(
                    "Select an SRT, VTT, JSON or TXT file."
                );
            }

            if (file.size > 2000000) {
                throw new Error(
                    "Caption file must be smaller than 2 MB."
                );
            }

            const content = await file.text();

            if (!content.trim()) {
                throw new Error("The caption file is empty.");
            }

            if (content.length > 2000000) {
                throw new Error("Transcript is too long.");
            }

            onChange(content);

        } catch (err) {
            setFileError(errorText(err));
        } finally {
            event.target.value = "";
        }
    };

    return (
        <div className="transcript-input-panel">

            <div className="transcript-heading">
                <Icon name="Notes" size={22}/>

                <div>
                    <strong>Video Transcript</strong>
                    <p>
                        Paste timestamped captions or upload
                        a caption file.
                    </p>
                </div>
            </div>

            <textarea
                className="transcript-textarea"
                value={value}
                disabled={disabled}
                maxLength={2000000}
                aria-label="Video transcript"
                placeholder={
                    "Paste your timestamped transcript here..."
                }
                onChange={event =>
                    onChange(event.target.value)
                }
            />

            <div className="transcript-toolbar">

                <label className="transcript-upload">
                    <Icon name="Plus" size={17}/>

                    Upload Captions

                    <input
                        type="file"
                        accept=".srt,.vtt,.json,.txt"
                        disabled={disabled}
                        onChange={event =>
                            void readCaptionFile(event)
                        }
                    />
                </label>

                <button
                    type="button"
                    className="secondary-button"
                    disabled={disabled || !value}
                    onClick={() => onChange("")}>
                    Clear
                </button>

                <small>
                    {value.length.toLocaleString()} characters
                </small>

            </div>

            {fileError && (
                <p className="transcript-error" role="alert">
                    {fileError}
                </p>
            )}

            <small className="transcript-hint">
                Use captions from the same video.
                Timestamped captions provide more accurate
                lecture references.
            </small>

        </div>
    );
}

function StatCard({
    label, value, icon, color = "cyan"
}: {
    label: string;
    value: string | number;
    icon: string;
    color?: string;
}) {
    return (
        <motion.div
            className={`stat-card accent-${color}`}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            whileHover={{ y: -4 }}>
            <div className="stat-top">
                <div className="stat-icon">
                    <Icon name={icon}/>
                </div>
                <Icon name="Arrow" size={15}/>
            </div>
            <h2>{value}</h2>
            <small>{label}</small>
        </motion.div>
    );
}

function PageHeading({
    title, description, icon, children
}: {
    title: string;
    description: string;
    icon: string;
    children?: React.ReactNode;
}) {
    return (
        <div className="page-heading">
            <div className="page-heading-main">
                <div className="page-icon">
                    <Icon name={icon} size={28}/>
                </div>
                <div>
                    <h1>{title}</h1>
                    <p>{description}</p>
                </div>
            </div>
            {children && (
                <div className="heading-actions">
                    {children}
                </div>
            )}
        </div>
    );
}

function EmptyState({
    title, description, icon = "Library", children
}: {
    title: string;
    description?: string;
    icon?: string;
    children?: React.ReactNode;
}) {
    return (
        <div className="empty-state">
            <div className="empty-icon">
                <Icon name={icon} size={34}/>
            </div>
            <h2>{title}</h2>
            {description && <p>{description}</p>}
            {children}
        </div>
    );
}

// ==================================================
// ANIMATED HERO
// ==================================================

function HeroArtwork() {
    return (
        <div className="hero-artwork" aria-hidden="true">
            <div className="art-glow"/>

            <svg className="wave-art"
                viewBox="0 0 600 350"
                preserveAspectRatio="xMidYMid slice">

                <defs>
                    <linearGradient id="waveGradient">
                        <stop offset="0%" stopColor="#0e7490" stopOpacity="0"/>
                        <stop offset="45%" stopColor="#22d3ee"/>
                        <stop offset="75%" stopColor="#34d399"/>
                        <stop offset="100%" stopColor="#0e7490" stopOpacity="0"/>
                    </linearGradient>
                </defs>

                {Array.from({ length: 24 }, (_, i) => (
                    <path
                        key={i}
                        d={`M -40 ${180 + i * 7}
                            C 110 ${-10 + i * 8},
                            230 ${330 - i * 3},
                            360 ${120 + i * 5}
                            S 560 ${30 + i * 9},
                            660 ${180 + i * 5}`}
                        fill="none"
                        stroke="url(#waveGradient)"
                        strokeWidth="1"
                        opacity={0.12 + i * 0.018}
                    />
                ))}
            </svg>

            <div className="orbit orbit-one"/>
            <div className="orbit orbit-two"/>
            <div className="orbit orbit-three"/>

            <motion.div
                className="floating-video"
                animate={{ y: [0, -12, 0] }}
                transition={{
                    duration: 6,
                    repeat: Infinity,
                    ease: "easeInOut"
                }}>

                <div className="floating-video-header">
                    <span/><span/><span/>
                </div>

                <div className="floating-video-screen">
                    <div className="hero-play">
                        <Icon name="Play" size={30}/>
                    </div>

                    <div className="video-wave">
                        {Array.from({ length: 24 }, (_, i) => (
                            <i key={i} style={{
                                height: `${12 + Math.sin(i * 1.4) ** 2 * 32}px`,
                                animationDelay: `${i * 0.07}s`
                            }}/>
                        ))}
                    </div>
                </div>

                <div className="floating-video-bottom">
                    <span>AI VIDEO ANALYSIS</span>
                    <Icon name="Check" size={16}/>
                </div>
            </motion.div>

            <motion.div
                className="floating-widget widget-notes"
                animate={{ y: [0, 10, 0] }}
                transition={{ duration: 5, repeat: Infinity }}>
                <div className="widget-icon">
                    <Icon name="Notes"/>
                </div>
                <div>
                    <strong>Smart Notes</strong>
                    <small>Knowledge extracted</small>
                </div>
            </motion.div>

            <motion.div
                className="floating-widget widget-ai"
                animate={{ y: [0, -9, 0] }}
                transition={{ duration: 4, repeat: Infinity }}>
                <div className="widget-icon">
                    <Icon name="AI Tutor"/>
                </div>
                <div>
                    <strong>AI Intelligence</strong>
                    <small>Ready to learn</small>
                </div>
            </motion.div>
        </div>
    );
}

// ==================================================
// MAIN WORKSPACE COMPONENT
// ==================================================

export default function Workspace({
    name
}: {
    name: string;
}): React.JSX.Element {

    // ==============================================
    // STATE
    // ==============================================

    const [list, L] = useState<any[]>([]);
    const [id, I] = useState("");
    const [v, V] = useState<any>(null);
    const [tab, T] = useState("Home");

    const [error, E] = useState("");
    const [busy, B] = useState(false);

    const [retryingIds, setRetryingIds] = useState<string[]>([]);
    const retryLocks = useRef(new Set<string>());

    const [videoLink, setVideoLink] = useState("");
    const [importCaptions, setImportCaptions] = useState("");
    const [retryCaptions, setRetryCaptions] = useState("");
    const [showImportCaptions, setShowImportCaptions] = useState(false);
    const [seekSeconds, setSeekSeconds] = useState(0);
    const [playerVersion, setPlayerVersion] = useState(0);
    const [url, U] = useState("");

    const [globalSearch, setGlobalSearch] = useState("");
    const [searchOpen, setSearchOpen] = useState(false);
    const [sidebarOpen, setSidebarOpen] = useState(false);

    const [question, setQuestion] = useState("");
    const [chatBusy, setChatBusy] = useState(false);
    const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
    const [mode, setMode] = useState("beginner");

    const [quizIndex, setQuizIndex] = useState(0);
    const [selectedAnswer, setSelectedAnswer] = useState("");
    const [quizResult, setQuizResult] = useState<any>(null);
    const [quizBusy, setQuizBusy] = useState(false);
    const [quizScore, setQuizScore] = useState(0);
    const [quizAttempts, setQuizAttempts] = useState(0);

    const [flashIndex, setFlashIndex] = useState(0);
    const [flipped, setFlipped] = useState(false);
    const [reviewMessage, setReviewMessage] = useState("");
    const [reviewBusy, setReviewBusy] = useState(false);

    const [analytics, setAnalytics] = useState<any>(null);
    const [analyticsBusy, setAnalyticsBusy] = useState(false);

    const [noteSearch, setNoteSearch] = useState("");
    const [graphSearch, setGraphSearch] = useState("");
    const [librarySearch, setLibrarySearch] = useState("");
    const [libraryFilter, setLibraryFilter] = useState("All");
    const [selectedConcept, setSelectedConcept] = useState<any>(null);

    const player = useRef<HTMLVideoElement>(null);
    const chatEnd = useRef<HTMLDivElement>(null);
    const activeLesson = useRef("");
    const globalSearchRef = useRef<HTMLInputElement>(null);
    const importRef = useRef<HTMLInputElement>(null);

    // ==============================================
    // DERIVED DATA
    // ==============================================

    const readyVideos = list.filter(
        item => item.status === "READY"
    );

    const processingVideos = list.filter(
        item => !["READY", "FAILED"].includes(item.status)
    );

    const failedVideos = list.filter(
        item => item.status === "FAILED"
    );

    const totalDuration = readyVideos.reduce(
        (sum, item) => sum + Number(item.duration || 0), 0
    );

    const generated = v?.generated &&
        typeof v.generated === "object"
        ? v.generated
        : {};

    const notes = array(v?.notes ?? generated.notes);
    const chapters = array(v?.chapters ?? generated.chapters);
    const cards = array(v?.cards ?? generated.cards);
    const revisionQuestions = array(v?.questions ?? generated.questions);

    const rawFlashcards = array(
        v?.flashcards ?? generated.flashcards
    );

    const flashcards = rawFlashcards.length
        ? rawFlashcards
        : cards;

    const nodes = array(v?.nodes ?? generated.nodes);
    const edges = array(v?.edges ?? generated.edges);

    const currentCard = cards[quizIndex];
    const currentFlashcard = flashcards[flashIndex];

    const isReady = v?.status === "READY";

    const isProcessing = Boolean(
        v && !["READY", "FAILED"].includes(v.status)
    );

    const topics = array(analytics?.topics);

    const totalAttempts = topics.reduce(
        (sum, item) => sum + Number(item.attempts || 0), 0
    );

    const totalCorrect = topics.reduce(
        (sum, item) => sum + Number(item.correct || 0), 0
    );

    const accuracy = totalAttempts
        ? Math.round(totalCorrect * 100 / totalAttempts)
        : 0;

    const readiness = list.length
        ? Math.round(readyVideos.length * 100 / list.length)
        : 0;

    // ==============================================
    // API LOADERS
    // ==============================================

    const loadVideos = async () => {
        try {
            const data = await request("/videos");
            L(array(Array.isArray(data) ? data : data.videos));
        } catch (err) {
            E(errorText(err));
        }
    };

    const loadVideo = async (videoId: string) => {
        if (!videoId) return;

        try {
            const data = await request("/videos/" + videoId);

            if (activeLesson.current === videoId) {
                V(data);
            }
        } catch (err) {
            if (activeLesson.current === videoId) {
                E(errorText(err));
            }
        }
    };

    const loadAnalytics = async () => {
        setAnalyticsBusy(true);

        try {
            setAnalytics(await request("/analytics"));
        } catch (err) {
            E(errorText(err));
        } finally {
            setAnalyticsBusy(false);
        }
    };

    useEffect(() => {
        void loadVideos();
        void loadAnalytics();
    }, []);

    // ==============================================
    // KEYBOARD SHORTCUTS
    // ==============================================

    useEffect(() => {
        const handler = (event: KeyboardEvent) => {
            if (
                (event.ctrlKey || event.metaKey) &&
                event.key.toLowerCase() === "k"
            ) {
                event.preventDefault();
                setSearchOpen(true);
                globalSearchRef.current?.focus();
            }

            if (event.key === "Escape") {
                setSearchOpen(false);
                setSidebarOpen(false);
            }
        };

        window.addEventListener("keydown", handler);

        return () => {
            window.removeEventListener("keydown", handler);
        };
    }, []);

    // ==============================================
    // LESSON CHANGE
    // ==============================================

    useEffect(() => {
        activeLesson.current = id;

        V(null);
        U("");

        setSeekSeconds(0);
        setPlayerVersion(0);
        setChatMessages([]);
        setQuestion("");
        setQuizIndex(0);
        setQuizScore(0);
        setQuizAttempts(0);
        setQuizResult(null);
        setSelectedAnswer("");
        setFlashIndex(0);
        setFlipped(false);
        setReviewMessage("");
        setSelectedConcept(null);
        setNoteSearch("");
        setGraphSearch("");
        setRetryCaptions("");

        if (id) {
            void loadVideo(id);
        }
    }, [id]);

    // ==============================================
    // AUTOMATIC POLLING
    // ==============================================

    useEffect(() => {
        let cancelled = false;
        let polling = false;

        const timer = window.setInterval(async () => {
            if (polling) return;

            polling = true;

            try {
                const response = await request("/videos");

                const data = array(
                    Array.isArray(response)
                        ? response
                        : response.videos
                );

                if (cancelled) return;

                L(data);

                const selected = data.find(
                    item => item.id === id
                );

                if (
                    selected &&
                    (
                        selected.status !== "READY" ||
                        v?.status !== "READY"
                    )
                ) {
                    await loadVideo(id);
                }

            } catch {
                // Temporary connection errors are retried.
            } finally {
                polling = false;
            }
        }, 2500);

        return () => {
            cancelled = true;
            window.clearInterval(timer);
        };
    }, [id, v?.status]);

    // ==============================================
    // LOCAL VIDEO
    // ==============================================

    useEffect(() => {
        if (!id || !v || v.status !== "READY" || v.video_id) {
            return;
        }

        let cancelled = false;
        let objectUrl = "";

        const controller = new AbortController();

        const loadMedia = async () => {
            try {
                const response = await fetch(
                    "/api/videos/" + id + "/media",
                    {
                        headers: {
                            Authorization:
                                "Bearer " +
                                sessionStorage.getItem("token")
                        },
                        signal: controller.signal
                    }
                );

                if (!response.ok) return;

                objectUrl = URL.createObjectURL(
                    await response.blob()
                );

                if (cancelled) {
                    URL.revokeObjectURL(objectUrl);
                } else {
                    U(objectUrl);
                }

            } catch {
                // Video playback is optional for generated lessons.
            }
        };

        void loadMedia();

        return () => {
            cancelled = true;
            controller.abort();

            if (objectUrl) {
                URL.revokeObjectURL(objectUrl);
            }
        };
    }, [id, v?.status, v?.video_id]);

    useEffect(() => {
        if (tab === "AI Tutor") {
            chatEnd.current?.scrollIntoView({
                behavior: "smooth",
                block: "nearest"
            });
        }
    }, [chatMessages, chatBusy, tab]);

    // ==============================================
    // NAVIGATION
    // ==============================================

    const navigate = (destination: string) => {
        if (
            !["Home", "Library", "Analytics"].includes(destination) &&
            !id &&
            readyVideos.length
        ) {
            activeLesson.current = readyVideos[0].id;
            I(readyVideos[0].id);
        }

        T(destination);
        setSidebarOpen(false);
        setSearchOpen(false);

        if (destination === "Analytics") {
            void loadAnalytics();
        }
    };

    const openLesson = (
        videoId: string,
        destination = "Overview"
    ) => {
        E("");
        activeLesson.current = videoId;
        I(videoId);
        T(destination);
        setSidebarOpen(false);
        setSearchOpen(false);
    };

    const focusImport = () => {
        navigate("Home");

        window.setTimeout(() => {
            importRef.current?.focus();
        }, 100);
    };

    // ==============================================
    // IMPORT VIDEO
    // ==============================================

        const importVideo = async () => {
        const link = videoLink.trim();

        if (!link || busy) return;

        if (!link.startsWith("https://")) {
            E("Enter a valid HTTPS YouTube URL.");
            return;
        }

        B(true);
        E("");

        try {
            const data = await request(
                "/videos/url",
                "POST",
                {
                    url: link,
                    captions: importCaptions.trim()
                }
            );

            openLesson(data.id);

            setVideoLink("");
            setImportCaptions("");
            setShowImportCaptions(false);

            await loadVideos();

        } catch (err) {
            E(errorText(err));
        } finally {
            B(false);
        }
    };

    // ==============================================
    // RETRY FAILED ANALYSIS
    // ==============================================

        const retryLesson = async (
        videoId: string,
        captions = ""
    ) => {
        if (retryLocks.current.has(videoId)) return;

        retryLocks.current.add(videoId);

        setRetryingIds(old => [...old, videoId]);

        E("");

        try {
            const response = await request(
                "/videos/" + videoId + "/retry",
                "POST",
                {
                    captions: captions.trim()
                }
            );

            const queued = {
                status: "QUEUED",
                progress: 0,
                message: response.message ||
                    "Resuming video analysis..."
            };

            L(old => old.map(item =>
                item.id === videoId
                    ? { ...item, ...queued }
                    : item
            ));

            if (activeLesson.current === videoId) {
                V((old: any) =>
                    old ? { ...old, ...queued } : old
                );

                setRetryCaptions("");
            }

            openLesson(videoId);

            await loadVideos();
            await loadVideo(videoId);

        } catch (err) {
            E(errorText(err));

        } finally {
            retryLocks.current.delete(videoId);

            setRetryingIds(old =>
                old.filter(item => item !== videoId)
            );
        }
    };

    // ==============================================
    // DELETE VIDEO
    // ==============================================

    const deleteLesson = async (videoId: string) => {
        if (!window.confirm(
            "Delete this lesson and its learning history?"
        )) return;

        try {
            await request("/videos/" + videoId, "DELETE");

            if (id === videoId) {
                activeLesson.current = "";
                I("");
                V(null);
                T("Home");
            }

            await loadVideos();
            await loadAnalytics();

        } catch (err) {
            E(errorText(err));
        }
    };

    // ==============================================
    // VIDEO TIMESTAMPS
    // ==============================================

    const seek = (seconds: number) => {
        const value = Math.max(
            0, Math.floor(Number(seconds) || 0)
        );

        setSeekSeconds(value);
        setPlayerVersion(old => old + 1);
        T("Overview");

        if (player.current) {
            player.current.currentTime = value;
            void player.current.play().catch(() => {});
        }
    };

    // ==============================================
    // AI TUTOR
    // ==============================================

    const ask = async (customQuestion?: string) => {
        const text = (customQuestion || question).trim();

        if (!text || !id || chatBusy || !isReady) return;

        const lessonId = id;

        setQuestion("");
        setChatBusy(true);
        E("");

        setChatMessages(old => [
            ...old,
            { role: "user", text }
        ]);

        try {
            const data = await request(
                "/videos/" + lessonId + "/chat",
                "POST",
                {
                    question: text,
                    mode,
                    timestamp:
                        player.current?.currentTime ?? seekSeconds
                }
            );

            if (activeLesson.current === lessonId) {
                setChatMessages(old => [
                    ...old,
                    {
                        role: "assistant",
                        text: data.answer || "No answer returned.",
                        sources: array(data.sources)
                    }
                ]);
            }

        } catch (err) {
            if (activeLesson.current === lessonId) {
                setChatMessages(old => [
                    ...old,
                    {
                        role: "assistant",
                        text: errorText(err)
                    }
                ]);
            }

        } finally {
            setChatBusy(false);
        }
    };

    // ==============================================
    // QUIZ FUNCTIONS
    // ==============================================

    const submitQuiz = async () => {
        if (
            !currentCard ||
            !selectedAnswer.trim() ||
            quizResult ||
            quizBusy
        ) return;

        setQuizBusy(true);
        E("");

        const lessonId = id;

        try {
            const data = await request(
                "/videos/" + lessonId + "/quiz",
                "POST",
                {
                    card: currentCard.id ?? quizIndex,
                    answer: selectedAnswer
                }
            );

            if (activeLesson.current !== lessonId) return;

            setQuizResult(data);
            setQuizAttempts(old => old + 1);

            if (data.correct) {
                setQuizScore(old => old + 1);
            }

            await loadAnalytics();

        } catch (err) {
            E(errorText(err));
        } finally {
            setQuizBusy(false);
        }
    };

    const nextQuiz = () => {
        setSelectedAnswer("");
        setQuizResult(null);
        setQuizIndex(old => old + 1);
    };

    const restartQuiz = () => {
        setQuizIndex(0);
        setQuizScore(0);
        setQuizAttempts(0);
        setSelectedAnswer("");
        setQuizResult(null);
    };

    // ==============================================
    // FLASHCARD REVIEW
    // ==============================================

    const reviewCard = async (rating: number) => {
        if (!currentFlashcard || reviewBusy) return;

        const lessonId = id;

        setReviewBusy(true);

        try {
            const data = await request(
                "/videos/" + lessonId + "/review",
                "POST",
                {
                    card: currentFlashcard.id ?? flashIndex,
                    rating
                }
            );

            if (activeLesson.current !== lessonId) return;

            setReviewMessage(
                data.interval == null
                    ? "Review saved"
                    : data.interval === 0
                        ? "Review again today"
                        : `Next review in ${data.interval} day(s)`
            );

            setFlipped(false);

            setFlashIndex(old =>
                (old + 1) % Math.max(flashcards.length, 1)
            );

            await loadAnalytics();

        } catch (err) {
            E(errorText(err));
        } finally {
            setReviewBusy(false);
        }
    };

    const copyText = async (text: string) => {
        try {
            await navigator.clipboard.writeText(text);
        } catch (err) {
            E(errorText(err));
        }
    };

    const logout = () => {
        sessionStorage.removeItem("token");
        window.location.reload();
    };

    // ==============================================
    // IMPORT COMPONENT
    // ==============================================

    
    const renderImport = () => (
        <div className="automatic-import">

            <div className="url-import-row">

                <div className="url-input-wrap">

                    <Icon name="Link" size={20}/>

                    <input
                        ref={importRef}
                        value={videoLink}
                        onChange={e =>
                            setVideoLink(e.target.value)
                        }
                        placeholder="Paste a YouTube video URL..."
                        onKeyDown={e => {
                            if (e.key === "Enter") {
                                void importVideo();
                            }
                        }}
                    />

                </div>

                <button
                    className="generate-button"
                    disabled={busy || !videoLink.trim()}
                    onClick={() => void importVideo()}>

                    <Icon name="Spark" size={20}/>

                    {busy
                        ? "Importing..."
                        : "Generate Learning"}

                    <Icon name="Arrow" size={18}/>

                </button>

            </div>

            <small>
                Automatic transcript retrieval and
                AI-powered analysis.
            </small>

            <button
                type="button"
                className="transcript-toggle"
                disabled={busy}
                aria-expanded={showImportCaptions}
                onClick={() =>
                    setShowImportCaptions(old => !old)
                }>

                <Icon
                    name={showImportCaptions ? "Close" : "Notes"}
                    size={17}
                />

                {showImportCaptions
                    ? "Hide manual transcript"
                    : "Add transcript manually (optional)"}

            </button>

            <AnimatePresence>
                {showImportCaptions && (
                    <motion.div
                        initial={{ opacity: 0, y: -8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}>

                        <TranscriptInput
                            value={importCaptions}
                            onChange={setImportCaptions}
                            disabled={busy}
                        />

                    </motion.div>
                )}
            </AnimatePresence>

        </div>
    );


    // ==============================================
    // COURSE CARD
    // ==============================================

    const renderCourse = (item: any) => {
        const retrying = retryingIds.includes(item.id);

        const processing =
            !["READY", "FAILED"].includes(item.status);

        const progress = progressValue(item.progress);

        const demo = String(item.id).startsWith("demo");

        return (
            <motion.article
                key={item.id}
                className="course-card"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                whileHover={{ y: -4 }}>

                <div className="course-thumbnail">
                    {item.video_id ? (
                        <img
                            src={`https://i.ytimg.com/vi/${item.video_id}/hqdefault.jpg`}
                            alt={item.title || "Video lesson"}
                        />
                    ) : (
                        <div className="course-thumbnail-placeholder">
                            <Icon name="Play" size={40}/>
                        </div>
                    )}

                    <span className={`status-badge status-${String(
                        item.status || "QUEUED"
                    ).toLowerCase()}`}>
                        {item.status}
                    </span>

                    <span className="course-duration">
                        {time(item.duration)}
                    </span>
                </div>

                <div className="course-body">
                    <h3>{item.title || "Untitled lesson"}</h3>

                    <p>
                        {item.message || "AI-powered interactive learning"}
                    </p>

                    {processing && (
                        <div className="course-progress">
                            <Progress value={progress}/>
                            <small>{progress}% complete</small>
                        </div>
                    )}

                    <div className="course-actions">
                        <button
                            className="primary-button"
                            onClick={() => openLesson(item.id)}>
                            <Icon name="Play" size={17}/>

                            {item.status === "READY"
                                ? "Open Lesson"
                                : "View Status"}
                        </button>

                        {item.status === "FAILED" && !demo && (
                            <button
                                className="secondary-button"
                                disabled={retrying}
                                onClick={() => void retryLesson(item.id)}>

                                <motion.span
                                    animate={{ rotate: retrying ? 360 : 0 }}
                                    transition={{
                                        duration: 1,
                                        repeat: retrying ? Infinity : 0,
                                        ease: "linear"
                                    }}>
                                    <Icon name="Refresh" size={18}/>
                                </motion.span>

                                {retrying ? "Retrying..." : "Retry"}
                            </button>
                        )}

                        {item.status === "READY" && (
                            <button
                                className="icon-button"
                                title="Start quiz"
                                onClick={() => openLesson(item.id, "Quiz")}>
                                <Icon name="Quiz" size={19}/>
                            </button>
                        )}

                        {!demo && !processing && (
                            <button
                                className="icon-button danger-button"
                                title="Delete lesson"
                                onClick={() => void deleteLesson(item.id)}>
                                <Icon name="Trash" size={18}/>
                            </button>
                        )}
                    </div>
                </div>
            </motion.article>
        );
    };

    // ==============================================
    // FEATURES
    // ==============================================

    const renderFeatures = () => (
        <div className="feature-grid">
            {features.map((feature, index) => (
                <motion.button
                    key={feature.title}
                    className={`feature-card accent-${feature.color}`}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.04 }}
                    whileHover={{ y: -5 }}
                    onClick={() => navigate(feature.title)}>

                    <div className="feature-icon">
                        <Icon name={feature.title} size={27}/>
                    </div>

                    <h3>{feature.title}</h3>
                    <p>{feature.description}</p>

                    <div className="feature-link">
                        Explore
                        <Icon name="Arrow" size={16}/>
                    </div>
                </motion.button>
            ))}
        </div>
    );

    // ==============================================
    // HOME PAGE
    // ==============================================

    const renderHome = () => (
        <div className="home-page">

            <motion.section
                className="dashboard-hero"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}>

                <div className="hero-content">
                    <div className="eyebrow">
                        <span className="live-dot"/>
                        NEXT GENERATION LEARNING
                    </div>

                    <h1>
                        Transform videos into
                        <br/>
                        <span className="gradient-text">
                            limitless knowledge.
                        </span>
                    </h1>

                    <p>
                        Welcome back, {name}. Transform educational
                        videos into interactive learning experiences.
                    </p>

                    {renderImport()}
                </div>

                <HeroArtwork/>
            </motion.section>

            <div className="stats-grid">
                <StatCard
                    label="Total Lessons"
                    value={list.length}
                    icon="Library"
                    color="cyan"
                />
                <StatCard
                    label="Ready to Learn"
                    value={readyVideos.length}
                    icon="Check"
                    color="green"
                />
                <StatCard
                    label="Learning Content"
                    value={time(totalDuration)}
                    icon="Clock"
                    color="violet"
                />
                <StatCard
                    label="Quiz Accuracy"
                    value={`${accuracy}%`}
                    icon="Analytics"
                    color="amber"
                />
            </div>

            {processingVideos.length > 0 && (
                <section className="dashboard-section">
                    <div className="section-heading">
                        <h2>Currently Processing</h2>
                        <span className="live-dot"/>
                    </div>

                    <div className="course-grid">
                        {processingVideos.map(renderCourse)}
                    </div>
                </section>
            )}

            {failedVideos.length > 0 && (
                <section className="dashboard-section">
                    <div className="section-heading">
                        <h2>Lessons Requiring Attention</h2>
                    </div>

                    <div className="course-grid">
                        {failedVideos.map(renderCourse)}
                    </div>
                </section>
            )}

            <section className="dashboard-section">
                <div className="section-heading">
                    <div>
                        <h2>Your Learning Library</h2>
                        <p>Continue where you left off.</p>
                    </div>

                    <button
                        className="text-button"
                        onClick={() => navigate("Library")}>
                        View All
                        <Icon name="Arrow" size={17}/>
                    </button>
                </div>

                {readyVideos.length ? (
                    <div className="course-grid">
                        {readyVideos.slice(0, 6).map(renderCourse)}
                    </div>
                ) : (
                    <EmptyState
                        title="Your learning journey starts here"
                        description="Import a YouTube video to create your first lesson.">
                        <button
                            className="primary-button"
                            onClick={focusImport}>
                            <Icon name="Plus" size={18}/>
                            Import Video
                        </button>
                    </EmptyState>
                )}
            </section>

            <section className="dashboard-section">
                <div className="section-heading">
                    <div>
                        <h2>Intelligent Learning Tools</h2>
                        <p>Understand, practice and remember.</p>
                    </div>
                </div>

                {renderFeatures()}
            </section>
        </div>
    );

    // ==============================================
    // LIBRARY PAGE
    // ==============================================

    const renderLibrary = () => {
        const filtered = list.filter(item => {
            const matchesSearch = String(item.title || "")
                .toLowerCase()
                .includes(librarySearch.toLowerCase());

            const matchesFilter =
                libraryFilter === "All" ||
                (libraryFilter === "Ready" &&
                    item.status === "READY") ||
                (libraryFilter === "Processing" &&
                    !["READY", "FAILED"].includes(item.status)) ||
                (libraryFilter === "Failed" &&
                    item.status === "FAILED");

            return matchesSearch && matchesFilter;
        });

        return (
            <div className="library-page">
                <PageHeading
                    title="Learning Library"
                    description="Manage and revisit your AI-powered lessons."
                    icon="Library">
                    <button
                        className="primary-button"
                        onClick={focusImport}>
                        <Icon name="Plus" size={18}/>
                        New Lesson
                    </button>
                </PageHeading>

                <div className="library-toolbar">
                    <div className="search-input">
                        <Icon name="Search" size={19}/>
                        <input
                            value={librarySearch}
                            onChange={e =>
                                setLibrarySearch(e.target.value)
                            }
                            placeholder="Search your lessons..."
                        />
                    </div>

                    <div className="filter-tabs">
                        {["All", "Ready", "Processing", "Failed"]
                            .map(filter => (
                                <button
                                    key={filter}
                                    className={
                                        libraryFilter === filter
                                            ? "active" : ""
                                    }
                                    onClick={() => setLibraryFilter(filter)}>
                                    {filter}
                                </button>
                            ))}
                    </div>
                </div>

                {filtered.length ? (
                    <div className="course-grid">
                        {filtered.map(renderCourse)}
                    </div>
                ) : (
                    <EmptyState
                        title="No lessons found"
                        description="Try another search or import a new video."
                    />
                )}
            </div>
        );
    };

    // ==============================================
    // PROCESSING PAGE
    // ==============================================

    const renderProcessing = () => {
        const message = String(
            v?.message || "Preparing your lesson..."
        );

        const waiting =
            v?.status === "WAITING" ||
            /Waiting for Groq AI capacity|Retrying in \d+s/i.test(message);

        const countdownMatch =
            message.match(/Retrying in\s+(\d+)s/i);

        const countdown = countdownMatch
            ? Number(countdownMatch[1])
            : null;

        const progress = progressValue(v?.progress);

        const currentStage = waiting
            ? "ANALYZING"
            : v?.status || "QUEUED";

        const stageIndex = Math.max(
            0,
            stages.findIndex(([status]) => status === currentStage)
        );

        const accent = waiting ? "#f59e0b" : "#22d3ee";

        return (
            <motion.section
                className="processing-panel"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                style={{
                    borderColor: waiting
                        ? "rgba(245,158,11,0.35)"
                        : undefined
                }}>

                <div className="processing-orb">
                    <div className="processing-orbit"/>
                    <div className="processing-orbit second"/>

                    <motion.div
                        animate={{ scale: [1, 1.12, 1] }}
                        transition={{ duration: 2, repeat: Infinity }}
                        style={{ color: accent }}>
                        <Icon
                            name={waiting ? "Clock" : "AI Tutor"}
                            size={52}
                        />
                    </motion.div>
                </div>

                <div className="eyebrow" style={{ color: accent }}>
                    <span className="live-dot"
                        style={{ background: accent }}/>

                    {waiting
                        ? "WAITING FOR AI CAPACITY"
                        : "AI ANALYSIS IN PROGRESS"}
                </div>

                <AnimatePresence mode="wait">
                    <motion.h1
                        key={waiting ? "waiting" : "processing"}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}>

                        {waiting
                            ? "AI capacity temporarily reached"
                            : "Building your knowledge universe"}
                    </motion.h1>
                </AnimatePresence>

                <p aria-live="polite">{message}</p>

                {waiting && (
                    <div style={{
                        padding: 18,
                        margin: "20px 0",
                        borderRadius: 14,
                        background: "rgba(245,158,11,0.08)",
                        border: "1px solid rgba(245,158,11,0.25)",
                        color: "#fbbf24"
                    }}>
                        <Icon name="Clock" size={24}/>

                        <h3>
                            {countdown !== null
                                ? `Retrying in ${countdown}s`
                                : "Waiting for available capacity"}
                        </h3>

                        <p>
                            Previously completed sections can be reused.
                            The server is handling the retry.
                        </p>
                    </div>
                )}

                <div
                    className="processing-percent"
                    style={{ color: accent }}>
                    {Math.round(progress)}%
                </div>

                <Progress value={progress}/>

                <div className="processing-stages">
                    {stages.map(([status, label], index) => {
                        const complete = index < stageIndex;
                        const active = index === stageIndex;

                        return (
                            <div
                                key={status}
                                className={`processing-stage ${
                                    complete ? "complete"
                                        : active ? "active" : ""
                                }`}>

                                <div className="stage-icon">
                                    <Icon
                                        name={complete ? "Check"
                                            : active ? "Spark" : "Chevron"}
                                        size={18}
                                    />
                                </div>

                                <span>{label}</span>

                                <small>
                                    {complete ? "Completed"
                                        : active
                                            ? waiting ? "Waiting" : "In progress"
                                            : "Pending"}
                                </small>
                            </div>
                        );
                    })}
                </div>

                <button
                    className="secondary-button"
                    onClick={() => navigate("Library")}>
                    <Icon name="Library" size={18}/>
                    Return to Library
                </button>

                <small>
                    Analysis runs on the server. You can continue
                    using your other lessons.
                </small>
            </motion.section>
        );
    };

    // ==============================================
    // FAILED ANALYSIS PAGE
    // ==============================================

    
    const renderFailed = () => {
        const retrying = retryingIds.includes(id);

        const message = String(
            v?.message ||
            "An unexpected error interrupted video analysis."
        );

        const transcriptFailure =
            /transcript|caption|subtitle|ip.block|blocking/i
                .test(message);

        const demo = String(id).startsWith("demo");

        return (
            <motion.section
                className="processing-panel error-panel"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}>

                <div
                    className="processing-orb"
                    style={{ color: "#fb7185" }}>

                    <motion.div
                        animate={{
                            rotate: retrying ? 360 : 0
                        }}
                        transition={{
                            duration: 1.5,
                            repeat: retrying ? Infinity : 0,
                            ease: "linear"
                        }}>

                        <Icon name="Refresh" size={48}/>

                    </motion.div>

                </div>

                <div
                    className="eyebrow"
                    style={{ color: "#fb7185" }}>

                    ANALYSIS INTERRUPTED

                </div>

                <h1>
                    {transcriptFailure
                        ? "Transcript retrieval unavailable"
                        : "Video analysis could not finish"}
                </h1>

                <p>{message}</p>

                <div className="processing-percent">
                    {Math.round(progressValue(v?.progress))}%
                </div>

                <Progress value={progressValue(v?.progress)}/>

                {transcriptFailure && !demo && (

                    <div className="transcript-recovery">

                        <div className="transcript-notice">

                            <Icon name="Notes" size={24}/>

                            <div>
                                <h3>Continue with a transcript</h3>

                                <p>
                                    Automatic captions could not be
                                    retrieved. You can still generate
                                    learning materials by supplying
                                    the video's transcript.
                                </p>
                            </div>

                        </div>

                        <div className="transcript-instructions">

                            <strong>How to get the transcript</strong>

                            <ol>
                                <li>
                                    Open the original YouTube video.
                                </li>

                                <li>
                                    Expand the video description and
                                    select Show transcript, if available.
                                </li>

                                <li>
                                    Copy the transcript with timestamps.
                                </li>

                                <li>
                                    Paste it below or upload a caption file.
                                </li>
                            </ol>

                            {v?.video_id && (
                                <a
                                    className="secondary-button"
                                    href={
                                        "https://www.youtube.com/watch?v=" +
                                        encodeURIComponent(v.video_id)
                                    }
                                    target="_blank"
                                    rel="noopener noreferrer">

                                    <Icon name="Play" size={17}/>
                                    Open YouTube Video

                                </a>
                            )}

                        </div>

                        <TranscriptInput
                            key={id}
                            value={retryCaptions}
                            onChange={setRetryCaptions}
                            disabled={retrying}
                        />

                        <button
                            className="generate-button"
                            disabled={
                                retrying || !retryCaptions.trim()
                            }
                            onClick={() =>
                                void retryLesson(id, retryCaptions)
                            }>

                            <Icon name="Spark" size={20}/>

                            {retrying
                                ? "Restarting Analysis..."
                                : "Generate from Transcript"}

                        </button>

                    </div>
                )}

                <div style={{
                    display: "flex",
                    justifyContent: "center",
                    flexWrap: "wrap",
                    gap: 12,
                    marginTop: 24
                }}>

                    {!demo && (
                        <button
                            className={
                                transcriptFailure
                                    ? "secondary-button"
                                    : "primary-button"
                            }
                            disabled={retrying}
                            onClick={() => void retryLesson(id)}>

                            <Icon name="Refresh" size={19}/>

                            {retrying
                                ? "Restarting Analysis..."
                                : "Retry Automatic Analysis"}

                        </button>
                    )}

                    <button
                        className="secondary-button"
                        onClick={() => navigate("Library")}>

                        <Icon name="Library" size={19}/>

                        Back to Library

                    </button>

                </div>

                <small>
                    Retrying can reuse previously retrieved
                    transcripts and cached AI-generated sections
                    when available.
                </small>

            </motion.section>
        );
    };


    // ==============================================
    // VIDEO PLAYER
    // ==============================================

    const renderPlayer = () => (
        <div className="video-player">
            {v?.video_id ? (
                <iframe
                    key={`${v.video_id}-${playerVersion}`}
                    src={
                        `https://www.youtube-nocookie.com/embed/` +
                        `${encodeURIComponent(v.video_id)}` +
                        `?start=${seekSeconds}` +
                        `&autoplay=${playerVersion > 0 ? 1 : 0}&rel=0`
                    }
                    title={v.title || "Video lesson"}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowFullScreen
                    referrerPolicy="strict-origin-when-cross-origin"
                    style={{
                        width: "100%",
                        aspectRatio: "16 / 9",
                        border: 0
                    }}
                />
            ) : url ? (
                <video
                    ref={player}
                    src={url}
                    controls
                    playsInline
                    onLoadedMetadata={() => {
                        if (player.current) {
                            player.current.currentTime = seekSeconds;
                        }
                    }}
                    style={{ width: "100%" }}
                />
            ) : (
                <div className="video-placeholder">
                    <Icon name="Play" size={45}/>
                    <p>Video playback unavailable</p>
                </div>
            )}
        </div>
    );

    // ==============================================
    // OVERVIEW PAGE
    // ==============================================

    const renderOverview = () => (
        <div className="overview-page">
            <PageHeading
                title={v?.title || "Lesson Overview"}
                description="Explore your video and generated learning materials."
                icon="Overview">

                <button
                    className="secondary-button"
                    onClick={() => navigate("Library")}>
                    <Icon name="Library" size={18}/>
                    Library
                </button>
            </PageHeading>

            <div className="overview-grid">
                <section className="video-panel">
                    {renderPlayer()}

                    <div className="video-details">
                        <h2>{v?.title}</h2>

                        <div className="video-meta">
                            <span>
                                <Icon name="Clock" size={16}/>
                                {time(v?.duration)}
                            </span>
                            <span>
                                <Icon name="Check" size={16}/>
                                Analysis complete
                            </span>
                        </div>
                    </div>
                </section>

                <section className="chapters-panel">
                    <h2>Video Chapters</h2>

                    {chapters.length ? chapters.map((chapter, index) => (
                        <button
                            key={index}
                            className="chapter-item"
                            onClick={() => seek(
                                Number(chapter.start ?? chapter.timestamp ?? 0)
                            )}>

                            <span className="chapter-number">
                                {String(index + 1).padStart(2, "0")}
                            </span>

                            <div>
                                <strong>
                                    {chapter.title || `Chapter ${index + 1}`}
                                </strong>
                                <p>
                                    {chapter.summary ||
                                        chapter.description || ""}
                                </p>
                            </div>

                            <span className="timestamp">
                                {time(chapter.start ?? chapter.timestamp ?? 0)}
                            </span>
                        </button>
                    )) : <p>No chapters available.</p>}
                </section>
            </div>

            <div className="stats-grid">
                <StatCard
                    label="Study Notes"
                    value={notes.length}
                    icon="Notes"
                    color="cyan"
                />
                <StatCard
                    label="Flashcards"
                    value={flashcards.length}
                    icon="Flashcards"
                    color="violet"
                />
                <StatCard
                    label="Quiz Questions"
                    value={cards.length}
                    icon="Quiz"
                    color="amber"
                />
                <StatCard
                    label="Knowledge Concepts"
                    value={nodes.length}
                    icon="Knowledge"
                    color="green"
                />
            </div>

            <section className="dashboard-section">
                <div className="section-heading">
                    <h2>Explore This Lesson</h2>
                </div>
                {renderFeatures()}
            </section>
        </div>
    );

    // ==============================================
    // AI TUTOR PAGE
    // ==============================================

    const renderTutor = () => (
        <div className="tutor-page">
            <PageHeading
                title="AI Tutor"
                description="Ask questions and explore concepts from your lesson."
                icon="AI Tutor">

                <select
                    value={mode}
                    onChange={e => setMode(e.target.value)}
                    className="mode-select">
                    <option value="beginner">Beginner</option>
                    <option value="intermediate">Intermediate</option>
                    <option value="advanced">Advanced</option>
                </select>
            </PageHeading>

            <div className="tutor-layout">
                <section className="chat-panel">
                    <div className="chat-header">
                        <div className="assistant-avatar">
                            <Icon name="AI Tutor" size={24}/>
                        </div>

                        <div>
                            <strong>Synapse AI Tutor</strong>
                            <small>
                                <span className="live-dot"/>
                                Ready to assist
                            </small>
                        </div>

                        <button
                            className="icon-button"
                            disabled={chatBusy}
                            title="Clear conversation"
                            onClick={() => setChatMessages([])}>
                            <Icon name="Trash" size={18}/>
                        </button>
                    </div>

                    <div className="chat-messages">
                        {!chatMessages.length && (
                            <div className="chat-welcome">
                                <Icon name="AI Tutor" size={42}/>

                                <h2>What would you like to learn?</h2>

                                <p>
                                    Ask questions about your current video.
                                </p>

                                <div className="suggested-questions">
                                    {[
                                        "Summarize this lesson.",
                                        "Explain the main concepts.",
                                        "Give me practical examples.",
                                        "What are the important interview questions?"
                                    ].map(text => (
                                        <button
                                            key={text}
                                            className="suggestion-button"
                                            disabled={chatBusy}
                                            onClick={() => void ask(text)}>
                                            <Icon name="Spark" size={17}/>
                                            {text}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}

                        {chatMessages.map((message, index) => (
                            <motion.div
                                key={index}
                                className={`chat-message ${message.role}`}
                                initial={{ opacity: 0, y: 8 }}
                                animate={{ opacity: 1, y: 0 }}>

                                <div className="message-avatar">
                                    <Icon
                                        name={message.role === "user"
                                            ? "User" : "AI Tutor"}
                                        size={20}
                                    />
                                </div>

                                <div className="message-content">
                                    <strong>
                                        {message.role === "user"
                                            ? "You" : "Synapse AI"}
                                    </strong>

                                    {message.role === "assistant" ? (
    <AIResponse content={message.text} />
) : (
    <div style={{
        whiteSpace: "pre-wrap",
        overflowWrap: "anywhere"
    }}>
        {message.text}
    </div>
)}

                                    {!!message.sources?.length && (
                                        <div className="message-sources">
                                            <small>Video references</small>

                                            {message.sources.map((source, i) => (
                                                <button
                                                    key={i}
                                                    className="timestamp"
                                                    onClick={() => seek(
                                                        Number(source.start ??
                                                            source.timestamp ?? 0)
                                                    )}>
                                                    <Icon name="Clock" size={14}/>
                                                    {time(source.start ??
                                                        source.timestamp ?? 0)}
                                                </button>
                                            ))}
                                        </div>
                                    )}

                                    {message.role === "assistant" && (
                                        <button
                                            className="icon-button"
                                            title="Copy answer"
                                            onClick={() =>
                                                void copyText(message.text)
                                            }>
                                            <Icon name="Copy" size={16}/>
                                        </button>
                                    )}
                                </div>
                            </motion.div>
                        ))}

                        {chatBusy && (
                            <div className="chat-message assistant">
                                <div className="message-avatar">
                                    <Icon name="AI Tutor" size={20}/>
                                </div>

                                <div className="typing-indicator">
                                    <span/><span/><span/>
                                </div>
                            </div>
                        )}

                        <div ref={chatEnd}/>
                    </div>

                    <form
                        className="chat-input-row"
                        onSubmit={e => {
                            e.preventDefault();
                            void ask();
                        }}>

                        <input
                            value={question}
                            onChange={e => setQuestion(e.target.value)}
                            placeholder="Ask a question about this lesson..."
                            disabled={chatBusy}
                        />

                        <button
                            type="submit"
                            className="primary-button"
                            disabled={chatBusy || !question.trim()}>
                            <Icon name="Send" size={20}/>
                        </button>
                    </form>
                </section>

                <aside className="tutor-context">
                    <h3>Current Lesson</h3>
                    <p>{v?.title}</p>

                    <div className="context-stat">
                        <Icon name="Notes" size={19}/>
                        {notes.length} study notes
                    </div>

                    <div className="context-stat">
                        <Icon name="Knowledge" size={19}/>
                        {nodes.length} concepts
                    </div>

                    <h3>Revision Questions</h3>

                    {revisionQuestions.slice(0, 8).map((item, index) => {
                        const text = typeof item === "string"
                            ? item
                            : item.question || item.text || "";

                        return (
                            <button
                                key={index}
                                className="context-question"
                                disabled={chatBusy || !text}
                                onClick={() => void ask(text)}>
                                {text}
                                <Icon name="Arrow" size={15}/>
                            </button>
                        );
                    })}
                </aside>
            </div>
        </div>
    );

    // ==============================================
    // NOTES PAGE
    // ==============================================

    const renderNotes = () => {
        const filtered = notes.filter(note =>
            JSON.stringify(note)
                .toLowerCase()
                .includes(noteSearch.toLowerCase())
        );

        const getContent = (note: any) =>
            typeof note === "string"
                ? note
                : note.content ??
                  note.summary ??
                  note.text ??
                  note.points ??
                  note.bullets ??
                  "";

        return (
            <div className="notes-page">
                <PageHeading
                    title="Smart Study Notes"
                    description="Structured knowledge extracted from your video."
                    icon="Notes">

                    <button
                        className="secondary-button"
                        onClick={() => void copyText(
                            notes.map(note => {
                                const content = getContent(note);

                                return `${note.title || note.heading || ""}\n` +
                                    (Array.isArray(content)
                                        ? content.map(String).join("\n")
                                        : String(content));
                            }).join("\n\n")
                        )}>
                        <Icon name="Copy" size={18}/>
                        Copy Notes
                    </button>
                </PageHeading>

                <div className="search-input">
                    <Icon name="Search" size={19}/>

                    <input
                        value={noteSearch}
                        onChange={e => setNoteSearch(e.target.value)}
                        placeholder="Search within your notes..."
                    />
                </div>

                <div className="notes-grid">
                    {filtered.map((note, index) => {
                        const content = getContent(note);
                        const timestamp = note.start ?? note.timestamp;

                        const title =
                            note.title ||
                            note.heading ||
                            note.topic ||
                            `Note ${index + 1}`;

                        return (
                            <motion.article
                                key={index}
                                className="note-card"
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}>

                                <div className="note-header">
                                    <span className="note-number">
                                        {String(index + 1).padStart(2, "0")}
                                    </span>

                                    <h3>{title}</h3>

                                    {timestamp != null && (
                                        <button
                                            className="timestamp"
                                            onClick={() => seek(Number(timestamp))}>
                                            <Icon name="Clock" size={14}/>
                                            {time(timestamp)}
                                        </button>
                                    )}
                                </div>

                                {Array.isArray(content) ? (
                                    <ul>
                                        {content.map((point, i) => (
                                            <li key={i}>
                                                {typeof point === "string"
                                                    ? point
                                                    : point.text ||
                                                        JSON.stringify(point)}
                                            </li>
                                        ))}
                                    </ul>
                                ) : (
                                    <p style={{ whiteSpace: "pre-wrap" }}>
                                        {String(content)}
                                    </p>
                                )}

                                <button
                                    className="text-button"
                                    onClick={() => {
                                        T("AI Tutor");
                                        void ask(`Explain ${title} in detail.`);
                                    }}>
                                    <Icon name="AI Tutor" size={16}/>
                                    Explain with AI
                                </button>
                            </motion.article>
                        );
                    })}
                </div>

                {!filtered.length && (
                    <EmptyState
                        title="No matching notes"
                        description="Try searching for another concept."
                        icon="Notes"
                    />
                )}
            </div>
        );
    };

    // ==============================================
    // KNOWLEDGE GRAPH PAGE
    // ==============================================

    const renderKnowledge = () => {
        const KnowledgeGraph = Graph as React.ComponentType<any>;

        const filtered = nodes.filter(node =>
            String(node.label || node.name || node.id || "")
                .toLowerCase()
                .includes(graphSearch.toLowerCase())
        );

        return (
            <div className="knowledge-page">
                <PageHeading
                    title="Knowledge Graph"
                    description="Visualize relationships between important concepts."
                    icon="Knowledge"
                />

                <div className="knowledge-toolbar">
                    <div className="search-input">
                        <Icon name="Search" size={19}/>

                        <input
                            value={graphSearch}
                            onChange={e => setGraphSearch(e.target.value)}
                            placeholder="Find a concept..."
                        />
                    </div>

                    <span>{nodes.length} concepts</span>
                    <span>{edges.length} connections</span>
                </div>

                {nodes.length ? (
                    <div className="knowledge-layout">
                        <div className="graph-panel"
                            style={{ minHeight: 420 }}>

                            <KnowledgeGraph
                                nodes={nodes}
                                edges={edges}
                                search={graphSearch}
                                onSelect={setSelectedConcept}
                            />
                        </div>

                        <aside className="concept-panel">
                            <h3>Explore Concepts</h3>

                            {selectedConcept && (
                                <div className="selected-concept">
                                    <h3>
                                        {selectedConcept.label ||
                                            selectedConcept.name ||
                                            selectedConcept.id ||
                                            String(selectedConcept)}
                                    </h3>

                                    <p>
                                        {selectedConcept.description ||
                                            selectedConcept.summary ||
                                            "Explore this concept with your AI tutor."}
                                    </p>

                                    <button
                                        className="primary-button"
                                        onClick={() => {
                                            T("AI Tutor");

                                            void ask(
                                                `Explain ${
                                                    selectedConcept.label ||
                                                    selectedConcept.name ||
                                                    selectedConcept.id ||
                                                    String(selectedConcept)
                                                }.`
                                            );
                                        }}>
                                        <Icon name="AI Tutor" size={18}/>
                                        Explain Concept
                                    </button>
                                </div>
                            )}

                            <div className="concept-list">
                                {filtered.map((node, index) => (
                                    <button
                                        key={node.id || index}
                                        className="concept-item"
                                        onClick={() => setSelectedConcept(node)}>
                                        <Icon name="Knowledge" size={17}/>
                                        {node.label || node.name || node.id}
                                        <Icon name="Chevron" size={15}/>
                                    </button>
                                ))}
                            </div>
                        </aside>
                    </div>
                ) : (
                    <EmptyState
                        title="No knowledge graph available"
                        icon="Knowledge"
                    />
                )}
            </div>
        );
    };

    // ==============================================
    // FLASHCARDS PAGE
    // ==============================================

    const renderFlashcards = () => {
        if (!currentFlashcard) {
            return (
                <EmptyState
                    title="No flashcards available"
                    icon="Flashcards"
                />
            );
        }

        const front =
            currentFlashcard.front ||
            currentFlashcard.question ||
            currentFlashcard.term ||
            "Flashcard";

        const back =
            currentFlashcard.back ||
            currentFlashcard.answer ||
            currentFlashcard.definition ||
            currentFlashcard.explanation ||
            "No answer available.";

        const move = (direction: number) => {
            setFlipped(false);

            setFlashIndex(old =>
                (old + direction + flashcards.length) %
                flashcards.length
            );
        };

        return (
            <div className="flashcards-page">
                <PageHeading
                    title="Intelligent Flashcards"
                    description="Strengthen your memory through active recall."
                    icon="Flashcards"
                />

                <div className="flashcard-container">
                    <div className="flashcard-counter">
                        Card {flashIndex + 1} of {flashcards.length}
                    </div>

                    <Progress value={
                        ((flashIndex + 1) / flashcards.length) * 100
                    }/>

                    <AnimatePresence mode="wait">
                        <motion.button
                            key={`${flashIndex}-${flipped}`}
                            className={`flashcard ${flipped ? "flipped" : ""}`}
                            initial={{ opacity: 0, rotateY: -12 }}
                            animate={{ opacity: 1, rotateY: 0 }}
                            exit={{ opacity: 0, rotateY: 12 }}
                            transition={{ duration: 0.2 }}
                            onClick={() => setFlipped(old => !old)}>

                            <div className="flashcard-label">
                                <Icon name="Flashcards" size={23}/>
                                {flipped ? "ANSWER" : "QUESTION"}
                            </div>

                            <h2>{String(flipped ? back : front)}</h2>

                            <small>
                                Click to {flipped ? "see question" : "reveal answer"}
                            </small>
                        </motion.button>
                    </AnimatePresence>

                    <div className="flashcard-navigation">
                        <button
                            className="secondary-button"
                            disabled={reviewBusy}
                            onClick={() => move(-1)}>
                            Previous
                        </button>

                        <button
                            className="secondary-button"
                            onClick={() => setFlipped(old => !old)}>
                            <Icon name="Refresh" size={18}/>
                            Flip Card
                        </button>

                        <button
                            className="secondary-button"
                            disabled={reviewBusy}
                            onClick={() => move(1)}>
                            Next
                            <Icon name="Arrow" size={18}/>
                        </button>
                    </div>

                    {flipped && (
                        <div className="review-panel">
                            <h3>How well did you remember?</h3>

                            <div className="review-buttons">
                                {[
                                    ["Again", 1, "#ef4444"],
                                    ["Hard", 2, "#f59e0b"],
                                    ["Good", 3, "#22d3ee"],
                                    ["Easy", 4, "#34d399"]
                                ].map(([label, rating, color]) => (
                                    <button
                                        key={String(label)}
                                        className="secondary-button"
                                        disabled={reviewBusy}
                                        style={{ color: String(color) }}
                                        onClick={() =>
                                            void reviewCard(Number(rating))
                                        }>
                                        {label}
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    {reviewMessage && (
                        <p className="review-message">
                            {reviewMessage}
                        </p>
                    )}
                </div>
            </div>
        );
    };

    // ==============================================
    // QUIZ PAGE
    // ==============================================

    const renderQuiz = () => {
        if (!cards.length) {
            return (
                <EmptyState
                    title="No quiz available"
                    icon="Quiz"
                />
            );
        }

        if (quizIndex >= cards.length) {
            const percentage = quizAttempts
                ? Math.round(quizScore * 100 / quizAttempts)
                : 0;

            return (
                <div className="quiz-page">
                    <PageHeading
                        title="Quiz Results"
                        description="Review your performance."
                        icon="Quiz"
                    />

                    <motion.div
                        className="quiz-results"
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}>

                        <div className="result-icon">
                            <Icon name="Check" size={45}/>
                        </div>

                        <h1>Assessment Complete</h1>

                        <div className="result-score">
                            {percentage}%
                        </div>

                        <p>
                            You answered {quizScore} out of{" "}
                            {quizAttempts} questions correctly.
                        </p>

                        <button
                            className="primary-button"
                            onClick={restartQuiz}>
                            <Icon name="Refresh" size={18}/>
                            Retake Quiz
                        </button>

                        <button
                            className="secondary-button"
                            onClick={() => navigate("Notes")}>
                            Review Study Notes
                        </button>
                    </motion.div>
                </div>
            );
        }

        if (!currentCard) {
            return <EmptyState title="Question unavailable" icon="Quiz"/>;
        }

        const options = Array.isArray(currentCard.options)
            ? currentCard.options
            : currentCard.options &&
              typeof currentCard.options === "object"
                ? Object.values(currentCard.options)
                : [];

        return (
            <div className="quiz-page">
                <PageHeading
                    title="Knowledge Assessment"
                    description="Test your understanding of the lesson."
                    icon="Quiz">

                    <button
                        className="secondary-button"
                        disabled={quizBusy}
                        onClick={restartQuiz}>
                        <Icon name="Refresh" size={18}/>
                        Restart
                    </button>
                </PageHeading>

                <div className="quiz-container">
                    <div className="quiz-top">
                        <span>
                            Question {quizIndex + 1} of {cards.length}
                        </span>

                        <span>
                            Score: {quizScore}/{quizAttempts}
                        </span>
                    </div>

                    <Progress value={
                        quizIndex * 100 / cards.length
                    }/>

                    <motion.section
                        key={quizIndex}
                        className="quiz-card"
                        initial={{ opacity: 0, x: 12 }}
                        animate={{ opacity: 1, x: 0 }}>

                        <div className="eyebrow">
                            KNOWLEDGE CHECK
                        </div>

                        <h2>
                            {currentCard.question ||
                                currentCard.front ||
                                currentCard.text}
                        </h2>

                        {options.length ? (
                            <div className="quiz-options">
                                {options.map((option: any, index: number) => {
                                    const text = typeof option === "string"
                                        ? option
                                        : option.text ||
                                          option.label ||
                                          String(option.value ?? "");

                                    const selected = selectedAnswer === text;

                                    return (
                                        <button
                                            key={index}
                                            className={`quiz-option ${
                                                selected ? "selected" : ""
                                            }`}
                                            disabled={!!quizResult || quizBusy}
                                            onClick={() => setSelectedAnswer(text)}>

                                            <span className="option-letter">
                                                {String.fromCharCode(65 + index)}
                                            </span>

                                            <span>{text}</span>

                                            {selected && (
                                                <Icon name="Check" size={19}/>
                                            )}
                                        </button>
                                    );
                                })}
                            </div>
                        ) : (
                            <textarea
                                className="quiz-answer-input"
                                value={selectedAnswer}
                                onChange={e => setSelectedAnswer(e.target.value)}
                                placeholder="Write your answer..."
                                disabled={!!quizResult || quizBusy}
                                rows={5}
                            />
                        )}

                        {quizResult && (
                            <div className={`quiz-feedback ${
                                quizResult.correct ? "correct" : "incorrect"
                            }`}>

                                <h3>
                                    {quizResult.correct
                                        ? "Correct Answer"
                                        : "Not Quite Right"}
                                </h3>

                                <p>
                                    {quizResult.explanation ||
                                        quizResult.feedback ||
                                        currentCard.explanation || ""}
                                </p>

                                {!quizResult.correct && (
                                    <p>
                                        Correct answer:{" "}
                                        {String(
                                            quizResult.correct_answer ||
                                            currentCard.answer || ""
                                        )}
                                    </p>
                                )}
                            </div>
                        )}

                        <div className="quiz-actions">
                            {quizResult ? (
                                <button
                                    className="primary-button"
                                    onClick={nextQuiz}>
                                    {quizIndex === cards.length - 1
                                        ? "View Results"
                                        : "Next Question"}
                                    <Icon name="Arrow" size={18}/>
                                </button>
                            ) : (
                                <button
                                    className="primary-button"
                                    disabled={!selectedAnswer.trim() || quizBusy}
                                    onClick={() => void submitQuiz()}>
                                    {quizBusy ? "Evaluating..." : "Submit Answer"}
                                    <Icon name="Check" size={18}/>
                                </button>
                            )}
                        </div>
                    </motion.section>
                </div>
            </div>
        );
    };

    // ==============================================
    // ANALYTICS PAGE
    // ==============================================

    const renderAnalytics = () => (
        <div className="analytics-page">
            <PageHeading
                title="Learning Analytics"
                description="Track your progress and performance."
                icon="Analytics">

                <button
                    className="secondary-button"
                    disabled={analyticsBusy}
                    onClick={() => void loadAnalytics()}>
                    <Icon name="Refresh" size={18}/>
                    {analyticsBusy ? "Refreshing..." : "Refresh"}
                </button>
            </PageHeading>

            <div className="stats-grid">
                <StatCard
                    label="Lessons Completed"
                    value={readyVideos.length}
                    icon="Library"
                    color="cyan"
                />
                <StatCard
                    label="Quiz Accuracy"
                    value={`${accuracy}%`}
                    icon="Quiz"
                    color="green"
                />
                <StatCard
                    label="Questions Attempted"
                    value={totalAttempts}
                    icon="Check"
                    color="violet"
                />
                <StatCard
                    label="Library Readiness"
                    value={`${readiness}%`}
                    icon="Analytics"
                    color="amber"
                />
            </div>

            <div className="analytics-grid">
                <section className="analytics-card">
                    <h2>Overall Performance</h2>

                    <div className="analytics-ring" style={{
                        width: 170,
                        height: 170,
                        margin: "25px auto",
                        borderRadius: "50%",
                        background: `conic-gradient(
                            #22d3ee ${progressValue(accuracy)}%,
                            rgba(148,163,184,0.12) ${progressValue(accuracy)}%
                        )`,
                        display: "grid",
                        placeItems: "center"
                    }}>
                        <div style={{
                            width: 142,
                            height: 142,
                            borderRadius: "50%",
                            background: "#101827",
                            display: "grid",
                            placeItems: "center"
                        }}>
                            <h1>{accuracy}%</h1>
                        </div>
                    </div>

                    <p>
                        {totalCorrect} correct answers out of{" "}
                        {totalAttempts} attempts.
                    </p>
                </section>

                <section className="analytics-card">
                    <h2>Topic Performance</h2>

                    {topics.length ? topics.map((topic, index) => {
                        const attempts = Number(topic.attempts || 0);
                        const correct = Number(topic.correct || 0);

                        const percent = attempts
                            ? Math.round(correct * 100 / attempts)
                            : 0;

                        return (
                            <div className="topic-performance" key={index}>
                                <div className="topic-heading">
                                    <strong>
                                        {topic.topic ||
                                            topic.name ||
                                            `Topic ${index + 1}`}
                                    </strong>
                                    <span>{percent}%</span>
                                </div>

                                <Progress value={percent}/>

                                <small>
                                    {correct}/{attempts} correct
                                </small>
                            </div>
                        );
                    }) : (
                        <EmptyState
                            title="No assessment history"
                            description="Complete quizzes to see your performance."
                            icon="Analytics"
                        />
                    )}
                </section>
            </div>

            <section className="dashboard-section">
                <div className="section-heading">
                    <h2>Continue Learning</h2>
                </div>

                <div className="course-grid">
                    {readyVideos.slice(0, 3).map(renderCourse)}
                </div>
            </section>
        </div>
    );

    // ==============================================
    // PAGE ROUTER
    // ==============================================

    const renderContent = (): React.JSX.Element => {
        if (tab === "Home") return renderHome();
        if (tab === "Library") return renderLibrary();
        if (tab === "Analytics") return renderAnalytics();

        if (!id) {
            return (
                <EmptyState
                    title="Select a lesson"
                    description="Choose a video from your learning library.">

                    <button
                        className="primary-button"
                        onClick={() => navigate("Library")}>
                        Open Library
                        <Icon name="Arrow" size={18}/>
                    </button>
                </EmptyState>
            );
        }

        if (!v) {
            return (
                <div className="processing-panel">
                    <motion.div
                        animate={{ rotate: 360 }}
                        transition={{
                            duration: 2,
                            repeat: Infinity,
                            ease: "linear"
                        }}>
                        <Icon name="Refresh" size={38}/>
                    </motion.div>

                    <h2>Loading your lesson...</h2>

                    <button
                        className="secondary-button"
                        onClick={() => void loadVideo(id)}>
                        Refresh
                    </button>
                </div>
            );
        }

        if (v.status === "FAILED") return renderFailed();

        if (isProcessing) return renderProcessing();

        switch (tab) {
            case "Overview":
                return renderOverview();

            case "AI Tutor":
                return renderTutor();

            case "Notes":
                return renderNotes();

            case "Knowledge":
                return renderKnowledge();

            case "Flashcards":
                return renderFlashcards();

            case "Quiz":
                return renderQuiz();

            default:
                return renderOverview();
        }
    };

    // ==============================================
    // GLOBAL SEARCH
    // ==============================================

    const searchResults = list.filter(item =>
        String(item.title || "")
            .toLowerCase()
            .includes(globalSearch.toLowerCase())
    ).slice(0, 8);

    const renderNav = (items: string[]) => (
        <nav className="sidebar-navigation">
            {items.map(destination => (
                <button
                    key={destination}
                    className={`sidebar-link ${
                        tab === destination ? "active" : ""
                    }`}
                    onClick={() => navigate(destination)}>

                    <Icon name={destination} size={21}/>

                    <span>{destination}</span>

                    {tab === destination && (
                        <span className="active-indicator"/>
                    )}
                </button>
            ))}
        </nav>
    );

    // ==============================================
    // FINAL WORKSPACE JSX RETURN
    // ==============================================

    return (
        <div className="workspace-shell">

            <AnimatePresence>
                {sidebarOpen && (
                    <motion.div
                        className="sidebar-overlay"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={() => setSidebarOpen(false)}
                    />
                )}
            </AnimatePresence>

            <aside className={`workspace-sidebar ${
                sidebarOpen ? "open" : ""
            }`}>

                <div className="sidebar-brand">
                    <button
                        className="brand-logo"
                        aria-label="Synapse AI Home"
                        onClick={() => navigate("Home")}>
                        <Icon name="Knowledge" size={29}/>
                    </button>

                    <div>
                        <strong>Synapse AI</strong>
                        <small>INTELLIGENT LEARNING</small>
                    </div>

                    <button
                        className="mobile-close icon-button"
                        onClick={() => setSidebarOpen(false)}
                        aria-label="Close sidebar">
                        <Icon name="Close" size={20}/>
                    </button>
                </div>

                <div className="sidebar-section">
                    <small className="sidebar-label">
                        WORKSPACE
                    </small>

                    {renderNav(navigation.slice(0, 2))}
                </div>

                <div className="sidebar-section">
                    <small className="sidebar-label">
                        LEARNING TOOLS
                    </small>

                    {renderNav(navigation.slice(2))}
                </div>

                <div className="sidebar-bottom">
                    <div className="ai-status-card">
                        <div className="ai-status-icon">
                            <Icon name="Spark" size={22}/>
                        </div>

                        <div>
                            <strong>Groq AI Engine</strong>
                            <small>Transcript-first learning</small>
                        </div>
                    </div>

                    <div className="sidebar-profile">
                        <div className="profile-avatar">
                            {String(name || "U").charAt(0).toUpperCase()}
                        </div>

                        <div className="profile-info">
                            <strong>{name || "Learner"}</strong>
                            <small>Personal Workspace</small>
                        </div>

                        <button
                            className="icon-button"
                            title="Logout"
                            onClick={logout}>
                            <Icon name="Logout" size={20}/>
                        </button>
                    </div>
                </div>
            </aside>

            <main className="workspace-main">

                <header className="workspace-header">
                    <div className="header-left">

                        <button
                            className="mobile-menu icon-button"
                            aria-label="Open navigation"
                            onClick={() => setSidebarOpen(true)}>
                            <Icon name="Menu" size={23}/>
                        </button>

                        <div className="breadcrumbs">
                            <button
                                className="text-button"
                                onClick={() => navigate("Home")}>
                                Workspace
                            </button>

                            <Icon name="Chevron" size={15}/>

                            <strong>{tab}</strong>
                        </div>
                    </div>

                    <div className="header-right">

                        <div className="global-search">
                            <Icon name="Search" size={19}/>

                            <input
                                ref={globalSearchRef}
                                value={globalSearch}
                                placeholder="Search lessons..."
                                onFocus={() => setSearchOpen(true)}
                                onChange={e => {
                                    setGlobalSearch(e.target.value);
                                    setSearchOpen(true);
                                }}
                            />

                            <kbd>Ctrl K</kbd>

                            <AnimatePresence>
                                {searchOpen && (
                                    <motion.div
                                        className="global-search-results"
                                        initial={{ opacity: 0, y: -5 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0, y: -5 }}>

                                        <div className="search-results-header">
                                            <small>YOUR LESSONS</small>

                                            <button
                                                className="icon-button"
                                                onClick={() => setSearchOpen(false)}>
                                                <Icon name="Close" size={16}/>
                                            </button>
                                        </div>

                                        {searchResults.length
                                            ? searchResults.map(item => (
                                                <button
                                                    key={item.id}
                                                    className="search-result"
                                                    onClick={() => {
                                                        openLesson(item.id);
                                                        setGlobalSearch("");
                                                        setSearchOpen(false);
                                                    }}>

                                                    <Icon name="Play" size={18}/>

                                                    <div>
                                                        <strong>
                                                            {item.title || "Untitled lesson"}
                                                        </strong>
                                                        <small>{item.status}</small>
                                                    </div>

                                                    <Icon name="Arrow" size={16}/>
                                                </button>
                                            ))
                                            : <p>No lessons found.</p>}
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>

                        <button
                            className="primary-button header-import"
                            onClick={focusImport}>
                            <Icon name="Plus" size={18}/>
                            New Lesson
                        </button>

                        <div className="header-avatar">
                            {String(name || "U").charAt(0).toUpperCase()}
                        </div>
                    </div>
                </header>

                <AnimatePresence>
                    {error && (
                        <motion.div
                            className="error-banner"
                            role="alert"
                            initial={{ opacity: 0, y: -8 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -8 }}>

                            <Icon name="Shield" size={20}/>

                            <span>{error}</span>

                            <button
                                className="icon-button"
                                aria-label="Dismiss error"
                                onClick={() => E("")}>
                                <Icon name="Close" size={18}/>
                            </button>
                        </motion.div>
                    )}
                </AnimatePresence>

                <div className="workspace-content">
                    <AnimatePresence mode="wait">
                        <motion.div
                            key={`${tab}-${id}`}
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -5 }}
                            transition={{ duration: 0.18 }}
                            className="page-content">

                            {renderContent()}

                        </motion.div>
                    </AnimatePresence>
                </div>

                <footer className="workspace-footer">
                    <span>
                        Synapse AI · Intelligent Learning Platform
                    </span>
                    <span>Powered by Groq</span>
                </footer>

            </main>
        </div>
    );
}