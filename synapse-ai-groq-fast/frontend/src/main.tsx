import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
    motion,
    AnimatePresence,
    MotionConfig
} from "framer-motion";

import {
    BrainCircuit,
    ArrowUpRight,
    ArrowRight,
    ArrowLeft,
    Sparkles,
    Network,
    BookOpen,
    Video,
    MessageSquare,
    BarChart3,
    Layers,
    ShieldCheck,
    Zap,
    Play,
    Mail,
    LockKeyhole,
    UserRound,
    Eye,
    EyeOff,
    LoaderCircle,
    LogOut,
    Menu,
    X,
    CheckCircle2
} from "lucide-react";

import Workspace from "./Workspace";
import Graph from "./Graph";
import "./style.css";

type Page =
    | "home"
    | "login"
    | "register"
    | "demo"
    | "dashboard";

type User = {
    id?: string;
    name: string;
    email: string;
};

// =====================================================
// BACKEND API
// =====================================================

async function api(
    path: string,
    method = "GET",
    body?: unknown
) {
    const token = sessionStorage.getItem("token");

    const response = await fetch("/api" + path, {
        method,
        headers: {
            "Content-Type": "application/json",
            ...(token
                ? { Authorization: `Bearer ${token}` }
                : {})
        },
        body:
            body === undefined
                ? undefined
                : JSON.stringify(body)
    });

    const raw = await response.text();

    if (!raw) {
        if (response.ok) return {};

        throw new Error(
            `Backend returned an empty response (${response.status}).`
        );
    }

    let data;

    try {
        data = JSON.parse(raw);
    } catch {
        throw new Error(
            "Invalid backend response. Check whether the backend is running."
        );
    }

    if (!response.ok) {
        if (typeof data.detail === "string") {
            throw new Error(data.detail);
        }

        if (Array.isArray(data.detail)) {
            throw new Error(
                data.detail
                    .map(
                        (item: { msg?: string }) =>
                            item.msg || "Invalid input"
                    )
                    .join(", ")
            );
        }

        throw new Error(
            `Request failed (${response.status}).`
        );
    }

    return data;
}

// =====================================================
// ANIMATION CONFIGURATION
// =====================================================

const ease = [0.22, 1, 0.36, 1] as const;

const fadeUp = {
    hidden: {
        opacity: 0,
        y: 24
    },
    visible: {
        opacity: 1,
        y: 0,
        transition: {
            duration: 0.65,
            ease
        }
    }
};

const stagger = {
    hidden: {},
    visible: {
        transition: {
            staggerChildren: 0.09
        }
    }
};

// =====================================================
// DEMO KNOWLEDGE GRAPH
// =====================================================

const demoNodes = [
    { name: "Artificial Intelligence", count: 8, start: 0 },
    { name: "Machine Learning", count: 6, start: 0 },
    { name: "Deep Learning", count: 5, start: 0 },
    { name: "Generative AI", count: 5, start: 0 },
    { name: "Neural Networks", count: 4, start: 0 },
    { name: "Transformers", count: 4, start: 0 },
    { name: "RAG", count: 3, start: 0 },
    { name: "Embeddings", count: 3, start: 0 },
    { name: "Vector Database", count: 3, start: 0 },
    { name: "Knowledge Retrieval", count: 2, start: 0 }
];

const demoEdges = [
    ["Artificial Intelligence", "Machine Learning"],
    ["Artificial Intelligence", "Generative AI"],
    ["Machine Learning", "Deep Learning"],
    ["Deep Learning", "Neural Networks"],
    ["Deep Learning", "Transformers"],
    ["Neural Networks", "Transformers"],
    ["Transformers", "Generative AI"],
    ["Generative AI", "RAG"],
    ["RAG", "Embeddings"],
    ["RAG", "Knowledge Retrieval"],
    ["Embeddings", "Vector Database"],
    ["Vector Database", "Knowledge Retrieval"]
];

function Universe() {
    return (
        <div className="universe">
            <Graph
                nodes={demoNodes}
                edges={demoEdges}
                search=""
                onSelect={() => {}}
            />
        </div>
    );
}

// =====================================================
// FEATURES
// =====================================================

const features = [
    {
        icon: Video,
        color: "#22d3ee",
        title: "Video Intelligence",
        description:
            "Transform educational video transcripts into structured, interactive learning experiences."
    },
    {
        icon: MessageSquare,
        color: "#2dd4bf",
        title: "Contextual AI Tutor",
        description:
            "Ask questions and receive intelligent explanations grounded in your lecture content."
    },
    {
        icon: BookOpen,
        color: "#60a5fa",
        title: "Smart Notes",
        description:
            "Generate organized study notes, summaries and important concepts automatically."
    },
    {
        icon: Network,
        color: "#818cf8",
        title: "Knowledge Universe",
        description:
            "Explore connections between ideas using interactive knowledge graphs."
    },
    {
        icon: Layers,
        color: "#fbbf24",
        title: "Intelligent Revision",
        description:
            "Strengthen your understanding with generated flashcards and interactive quizzes."
    },
    {
        icon: BarChart3,
        color: "#34d399",
        title: "Learning Analytics",
        description:
            "Track your activity, quiz performance and progress across your learning workspace."
    }
];

// =====================================================
// BRAND COMPONENT
// =====================================================

function Brand({
    onClick
}: {
    onClick: () => void;
}) {
    return (
        <button
            className="brand"
            onClick={onClick}
            aria-label="Synapse AI home"
            style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 12
            }}
        >
            <motion.div
                whileHover={{ rotate: 12 }}
                style={{
                    width: 42,
                    height: 42,
                    borderRadius: 13,
                    display: "grid",
                    placeItems: "center",
                    background:
                        "linear-gradient(145deg, #22d3ee, #2563eb)",
                    color: "#ffffff",
                    boxShadow:
                        "0 0 25px rgba(34,211,238,.2)"
                }}
            >
                <BrainCircuit size={25} />
            </motion.div>

            <span>
                SYNAPSE{" "}
                <span style={{ color: "#22d3ee" }}>
                    AI
                </span>
            </span>
        </button>
    );
}

// =====================================================
// AMBIENT BACKGROUND
// =====================================================

function AmbientBackground() {
    return (
        <div
            aria-hidden="true"
            style={{
                position: "fixed",
                inset: 0,
                overflow: "hidden",
                pointerEvents: "none",
                zIndex: -1
            }}
        >
            <motion.div
                animate={{
                    x: [0, 100, 0],
                    y: [0, 60, 0],
                    scale: [1, 1.2, 1]
                }}
                transition={{
                    duration: 22,
                    repeat: Infinity,
                    ease: "easeInOut"
                }}
                style={{
                    position: "absolute",
                    width: 650,
                    height: 650,
                    top: -300,
                    right: -180,
                    borderRadius: "50%",
                    background:
                        "radial-gradient(circle, rgba(34,211,238,.12), transparent 70%)"
                }}
            />

            <motion.div
                animate={{
                    x: [0, -80, 0],
                    y: [0, 100, 0]
                }}
                transition={{
                    duration: 28,
                    repeat: Infinity,
                    ease: "easeInOut"
                }}
                style={{
                    position: "absolute",
                    width: 700,
                    height: 700,
                    bottom: -350,
                    left: -250,
                    borderRadius: "50%",
                    background:
                        "radial-gradient(circle, rgba(37,99,235,.13), transparent 70%)"
                }}
            />
        </div>
    );
}

// =====================================================
// LOADING SCREEN
// =====================================================

function LoadingScreen() {
    return (
        <section
            style={{
                minHeight: "70vh",
                display: "grid",
                placeItems: "center"
            }}
        >
            <motion.div
                className="processing-panel"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                style={{ textAlign: "center" }}
            >
                <div className="processing-orb">
                    <div className="orb-ring ring-one" />
                    <div className="orb-ring ring-two" />
                    <div className="orb-ring ring-three" />

                    <div className="orb-core">
                        <BrainCircuit size={36} />
                    </div>
                </div>

                <div className="eyebrow">
                    SYNAPSE INTELLIGENCE
                </div>

                <h2>Preparing your workspace</h2>

                <p>
                    Connecting to your personal learning environment.
                </p>

                <motion.div
                    animate={{ opacity: [0.4, 1, 0.4] }}
                    transition={{
                        duration: 1.5,
                        repeat: Infinity
                    }}
                    style={{
                        color: "#22d3ee",
                        marginTop: 20
                    }}
                >
                    Establishing connection...
                </motion.div>
            </motion.div>
        </section>
    );
}

// =====================================================
// LANDING PAGE
// =====================================================

function Landing({
    user,
    go
}: {
    user: User | null;
    go: (page: Page) => void;
}) {
    const start = () =>
        go(user ? "dashboard" : "register");

    return (
        <>
            <section className="hero">
                <motion.div
                    variants={stagger}
                    initial="hidden"
                    animate="visible"
                >
                    <motion.div
                        variants={fadeUp}
                        className="eyebrow"
                        style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 8
                        }}
                    >
                        <Sparkles size={15} />
                        THE FUTURE OF LEARNING
                    </motion.div>

                    <motion.h1
                        variants={fadeUp}
                        style={{
                            fontSize:
                                "clamp(48px, 6.5vw, 92px)",
                            lineHeight: 1.04,
                            letterSpacing: "-0.055em",
                            margin: "24px 0"
                        }}
                    >
                        Learn beyond
                        <br />

                        <span
                            style={{
                                background:
                                    "linear-gradient(100deg, #67e8f9, #2dd4bf, #60a5fa)",
                                WebkitBackgroundClip: "text",
                                WebkitTextFillColor: "transparent"
                            }}
                        >
                            boundaries.
                        </span>
                    </motion.h1>

                    <motion.p
                        variants={fadeUp}
                        style={{
                            fontSize: 18,
                            lineHeight: 1.8,
                            maxWidth: 590
                        }}
                    >
                        Turn educational videos into a connected
                        world of knowledge. Learn faster with
                        intelligent notes, contextual AI tutoring,
                        interactive quizzes and visual knowledge graphs.
                    </motion.p>

                    <motion.div
                        variants={fadeUp}
                        style={{
                            display: "flex",
                            flexWrap: "wrap",
                            gap: 14,
                            marginTop: 30
                        }}
                    >
                        <motion.button
                            className="primary"
                            whileHover={{ scale: 1.035 }}
                            whileTap={{ scale: 0.97 }}
                            onClick={start}
                            style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: 10
                            }}
                        >
                            {user
                                ? "Open workspace"
                                : "Start learning"}

                            <ArrowUpRight size={19} />
                        </motion.button>

                        <motion.button
                            whileHover={{ scale: 1.035 }}
                            whileTap={{ scale: 0.97 }}
                            onClick={() => go("demo")}
                            style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: 10
                            }}
                        >
                            <Play size={17} />
                            Explore demo
                        </motion.button>
                    </motion.div>

                    <motion.div
                        variants={fadeUp}
                        className="supported-platforms"
                        style={{
                            display: "flex",
                            flexWrap: "wrap",
                            gap: 20,
                            marginTop: 32
                        }}
                    >
                        <span>
                            <Zap size={15} />
                            Groq-powered AI
                        </span>

                        <span>
                            <ShieldCheck size={15} />
                            Personal workspace
                        </span>

                        <span>
                            <Network size={15} />
                            Connected knowledge
                        </span>
                    </motion.div>
                </motion.div>

                <motion.div
                    initial={{
                        opacity: 0,
                        scale: 0.94,
                        x: 20
                    }}
                    animate={{
                        opacity: 1,
                        scale: 1,
                        x: 0
                    }}
                    transition={{
                        duration: 0.9,
                        ease
                    }}
                    style={{
                        position: "relative",
                        minWidth: 0
                    }}
                >
                    <div
                        style={{
                            position: "absolute",
                            inset: "-10%",
                            background:
                                "radial-gradient(ellipse, rgba(34,211,238,.09), transparent 65%)",
                            pointerEvents: "none"
                        }}
                    />

                    <Universe />

                    <motion.div
                        animate={{ y: [0, -9, 0] }}
                        transition={{
                            duration: 5,
                            repeat: Infinity,
                            ease: "easeInOut"
                        }}
                        style={{
                            position: "absolute",
                            right: 16,
                            top: 16,
                            padding: "12px 18px",
                            borderRadius: 14,
                            background: "rgba(15,23,42,.85)",
                            backdropFilter: "blur(20px)",
                            border:
                                "1px solid rgba(34,211,238,.2)",
                            display: "flex",
                            alignItems: "center",
                            gap: 10,
                            color: "#e2e8f0"
                        }}
                    >
                        <Network
                            size={19}
                            color="#22d3ee"
                        />

                        <div>
                            <strong>Knowledge Universe</strong>

                            <div
                                style={{
                                    color: "#94a3b8",
                                    fontSize: 12
                                }}
                            >
                                Interactive demo
                            </div>
                        </div>
                    </motion.div>
                </motion.div>
            </section>

            {/* PLATFORM INTRODUCTION */}

            <motion.section
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, amount: 0.2 }}
                variants={stagger}
                style={{
                    textAlign: "center",
                    padding: "70px 0 35px"
                }}
            >
                <motion.div
                    className="eyebrow"
                    variants={fadeUp}
                >
                    INTELLIGENCE MEETS EDUCATION
                </motion.div>

                <motion.h2
                    variants={fadeUp}
                    style={{
                        fontSize:
                            "clamp(32px, 4vw, 54px)",
                        letterSpacing: "-0.04em",
                        margin: "18px 0"
                    }}
                >
                    Everything you need.
                    <br />
                    One intelligent workspace.
                </motion.h2>

                <motion.p
                    variants={fadeUp}
                    style={{
                        maxWidth: 650,
                        margin: "auto",
                        fontSize: 17,
                        lineHeight: 1.8
                    }}
                >
                    Move beyond passive video watching.
                    Understand, connect, revise and master
                    knowledge in a single learning environment.
                </motion.p>
            </motion.section>

            {/* FEATURE CARDS */}

            <motion.section
                className="features"
                variants={stagger}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, amount: 0.1 }}
            >
                {features.map((feature) => {
                    const Icon = feature.icon;

                    return (
                        <motion.article
                            key={feature.title}
                            className="feature-card"
                            variants={fadeUp}
                            whileHover={{
                                y: -7,
                                transition: {
                                    duration: 0.25
                                }
                            }}
                            style={{
                                position: "relative",
                                overflow: "hidden",
                                padding: 28,
                                borderRadius: 22,
                                border:
                                    "1px solid rgba(148,163,184,.12)",
                                background:
                                    "linear-gradient(145deg, rgba(30,41,59,.8), rgba(15,23,42,.8))"
                            }}
                        >
                            <div
                                style={{
                                    width: 52,
                                    height: 52,
                                    borderRadius: 15,
                                    display: "grid",
                                    placeItems: "center",
                                    background:
                                        feature.color + "15",
                                    color: feature.color,
                                    border:
                                        "1px solid " +
                                        feature.color +
                                        "30"
                                }}
                            >
                                <Icon size={26} />
                            </div>

                            <h3
                                style={{
                                    marginTop: 22,
                                    fontSize: 21
                                }}
                            >
                                {feature.title}
                            </h3>

                            <p
                                style={{
                                    lineHeight: 1.8,
                                    fontSize: 15
                                }}
                            >
                                {feature.description}
                            </p>

                            <ArrowUpRight
                                size={19}
                                color={feature.color}
                                style={{
                                    position: "absolute",
                                    top: 25,
                                    right: 25,
                                    opacity: 0.65
                                }}
                            />
                        </motion.article>
                    );
                })}
            </motion.section>

            {/* HOW IT WORKS */}

            <section
                style={{
                    padding: "80px 0 35px"
                }}
            >
                <div
                    className="eyebrow"
                    style={{ textAlign: "center" }}
                >
                    YOUR LEARNING PIPELINE
                </div>

                <h2
                    style={{
                        textAlign: "center",
                        fontSize:
                            "clamp(30px, 4vw, 46px)",
                        margin: "20px 0 40px"
                    }}
                >
                    From video to knowledge.
                </h2>

                <div
                    style={{
                        display: "grid",
                        gridTemplateColumns:
                            "repeat(auto-fit,minmax(220px,1fr))",
                        gap: 20
                    }}
                >
                    {[
                        {
                            icon: Video,
                            title: "Import a video",
                            text:
                                "Paste a supported Video video URL."
                        },
                        {
                            icon: BrainCircuit,
                            title: "AI processing",
                            text:
                                "Synapse retrieves and analyzes the available transcript."
                        },
                        {
                            icon: Sparkles,
                            title: "Generate knowledge",
                            text:
                                "Create notes, flashcards, quizzes and connected concepts."
                        },
                        {
                            icon: CheckCircle2,
                            title: "Master concepts",
                            text:
                                "Explore, ask questions and revise at your own pace."
                        }
                    ].map((step, index) => {
                        const Icon = step.icon;

                        return (
                            <motion.div
                                key={step.title}
                                initial={{
                                    opacity: 0,
                                    y: 20
                                }}
                                whileInView={{
                                    opacity: 1,
                                    y: 0
                                }}
                                viewport={{ once: true }}
                                transition={{
                                    delay: index * 0.12
                                }}
                                style={{
                                    padding: 25,
                                    borderRadius: 20,
                                    background:
                                        "rgba(30,41,59,.4)",
                                    border:
                                        "1px solid rgba(148,163,184,.12)"
                                }}
                            >
                                <div
                                    style={{
                                        display: "flex",
                                        justifyContent:
                                            "space-between",
                                        alignItems: "center"
                                    }}
                                >
                                    <Icon
                                        size={28}
                                        color="#22d3ee"
                                    />

                                    <span
                                        style={{
                                            color: "#64748b",
                                            fontSize: 14
                                        }}
                                    >
                                        0{index + 1}
                                    </span>
                                </div>

                                <h3>{step.title}</h3>

                                <p>{step.text}</p>
                            </motion.div>
                        );
                    })}
                </div>
            </section>

            {/* CALL TO ACTION */}

            <motion.section
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                style={{
                    textAlign: "center",
                    margin: "50px 0",
                    padding: "65px 24px",
                    borderRadius: 28,
                    background:
                        "radial-gradient(ellipse at top, rgba(34,211,238,.12), transparent 70%), #101a2b",
                    border:
                        "1px solid rgba(34,211,238,.15)"
                }}
            >
                <BrainCircuit
                    size={48}
                    color="#22d3ee"
                />

                <h2
                    style={{
                        fontSize:
                            "clamp(28px,4vw,48px)",
                        margin: "20px 0"
                    }}
                >
                    Your knowledge. Reimagined.
                </h2>

                <p>
                    Build a more intelligent way to learn.
                </p>

                <motion.button
                    className="primary"
                    onClick={start}
                    whileHover={{ scale: 1.04 }}
                    whileTap={{ scale: 0.97 }}
                    style={{
                        marginTop: 22,
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 10
                    }}
                >
                    Open your learning workspace
                    <ArrowRight size={18} />
                </motion.button>
            </motion.section>
        </>
    );
}

// =====================================================
// AUTHENTICATION COMPONENT
// =====================================================

function AuthPage({
    page,
    busy,
    error,
    submit,
    go
}: {
    page: "login" | "register";
    busy: boolean;
    error: string;
    submit: (
        event: React.FormEvent<HTMLFormElement>
    ) => void;
    go: (page: Page) => void;
}) {
    const [showPassword, setShowPassword] =
        useState(false);

    const registering = page === "register";

    const fieldStyle: React.CSSProperties = {
        position: "relative",
        display: "flex",
        alignItems: "center"
    };

    const iconStyle: React.CSSProperties = {
        position: "absolute",
        left: 15,
        color: "#64748b",
        pointerEvents: "none"
    };

    const inputStyle: React.CSSProperties = {
        width: "100%",
        paddingLeft: 46,
        minHeight: 52,
        boxSizing: "border-box"
    };

    return (
        <section
            style={{
                minHeight: "78vh",
                display: "grid",
                placeItems: "center",
                padding: "30px 12px"
            }}
        >
            <motion.form
                key={page}
                className="auth-card"
                onSubmit={submit}
                initial={{
                    opacity: 0,
                    y: 24,
                    scale: 0.97
                }}
                animate={{
                    opacity: 1,
                    y: 0,
                    scale: 1
                }}
                transition={{
                    duration: 0.45,
                    ease
                }}
                style={{
                    width: "100%",
                    maxWidth: 460,
                    padding: "35px 30px",
                    boxSizing: "border-box",
                    borderRadius: 25,
                    background:
                        "linear-gradient(145deg, #172235, #101827)",
                    border:
                        "1px solid rgba(148,163,184,.15)",
                    boxShadow:
                        "0 25px 90px rgba(0,0,0,.25)"
                }}
            >
                <div
                    style={{
                        width: 62,
                        height: 62,
                        display: "grid",
                        placeItems: "center",
                        margin: "0 auto 25px",
                        borderRadius: 19,
                        background:
                            "linear-gradient(145deg,#22d3ee,#2563eb)",
                        color: "#ffffff",
                        boxShadow:
                            "0 0 35px rgba(34,211,238,.2)"
                    }}
                >
                    <BrainCircuit size={34} />
                </div>

                <div
                    className="eyebrow"
                    style={{ textAlign: "center" }}
                >
                    SECURE LEARNING WORKSPACE
                </div>

                <h2
                    style={{
                        textAlign: "center",
                        fontSize: 32,
                        margin: "15px 0 10px",
                        letterSpacing: "-0.04em"
                    }}
                >
                    {registering
                        ? "Create your account"
                        : "Welcome back"}
                </h2>

                <p
                    style={{
                        textAlign: "center",
                        marginBottom: 30
                    }}
                >
                    {registering
                        ? "Your intelligent learning journey starts here."
                        : "Continue your journey through knowledge."}
                </p>

                {registering && (
                    <label
                        style={{
                            display: "block",
                            marginBottom: 18
                        }}
                    >
                        Full name

                        <div style={fieldStyle}>
                            <UserRound
                                size={19}
                                style={iconStyle}
                            />

                            <input
                                name="name"
                                type="text"
                                placeholder="Enter your full name"
                                autoComplete="name"
                                maxLength={80}
                                required
                                disabled={busy}
                                style={inputStyle}
                            />
                        </div>
                    </label>
                )}

                <label
                    style={{
                        display: "block",
                        marginBottom: 18
                    }}
                >
                    Email address

                    <div style={fieldStyle}>
                        <Mail
                            size={19}
                            style={iconStyle}
                        />

                        <input
                            name="email"
                            type="email"
                            placeholder="you@example.com"
                            autoComplete="email"
                            required
                            disabled={busy}
                            style={inputStyle}
                        />
                    </div>
                </label>

                <label
                    style={{
                        display: "block",
                        marginBottom: 22
                    }}
                >
                    Password

                    <div style={fieldStyle}>
                        <LockKeyhole
                            size={19}
                            style={iconStyle}
                        />

                        <input
                            name="password"
                            type={
                                showPassword
                                    ? "text"
                                    : "password"
                            }
                            placeholder="Enter your password"
                            autoComplete={
                                registering
                                    ? "new-password"
                                    : "current-password"
                            }
                            minLength={8}
                            required
                            disabled={busy}
                            style={{
                                ...inputStyle,
                                paddingRight: 48
                            }}
                        />

                        <button
                            type="button"
                            aria-label={
                                showPassword
                                    ? "Hide password"
                                    : "Show password"
                            }
                            onClick={() =>
                                setShowPassword(
                                    !showPassword
                                )
                            }
                            style={{
                                position: "absolute",
                                right: 10,
                                padding: 8,
                                background: "transparent",
                                border: "none",
                                boxShadow: "none",
                                color: "#94a3b8"
                            }}
                        >
                            {showPassword
                                ? <EyeOff size={19} />
                                : <Eye size={19} />}
                        </button>
                    </div>
                </label>

                <AnimatePresence>
                    {error && (
                        <motion.div
                            className="error"
                            role="alert"
                            initial={{
                                opacity: 0,
                                y: -5
                            }}
                            animate={{
                                opacity: 1,
                                y: 0
                            }}
                            exit={{ opacity: 0 }}
                            style={{
                                marginBottom: 18
                            }}
                        >
                            {error}
                        </motion.div>
                    )}
                </AnimatePresence>

                <motion.button
                    className="primary"
                    type="submit"
                    disabled={busy}
                    whileTap={{ scale: 0.98 }}
                    style={{
                        width: "100%",
                        minHeight: 52,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: 10
                    }}
                >
                    {busy ? (
                        <>
                            <motion.span
                                animate={{ rotate: 360 }}
                                transition={{
                                    duration: 1,
                                    repeat: Infinity,
                                    ease: "linear"
                                }}
                                style={{
                                    display: "inline-flex"
                                }}
                            >
                                <LoaderCircle size={20} />
                            </motion.span>

                            Please wait...
                        </>
                    ) : (
                        <>
                            {registering
                                ? "Create account"
                                : "Sign in"}

                            <ArrowRight size={19} />
                        </>
                    )}
                </motion.button>

                <div
                    style={{
                        textAlign: "center",
                        marginTop: 24
                    }}
                >
                    <span style={{ color: "#94a3b8" }}>
                        {registering
                            ? "Already have an account?"
                            : "New to Synapse AI?"}
                    </span>

                    <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                            go(
                                registering
                                    ? "login"
                                    : "register"
                            )
                        }
                        style={{
                            background: "transparent",
                            border: "none",
                            boxShadow: "none",
                            color: "#22d3ee",
                            padding: 8
                        }}
                    >
                        {registering
                            ? "Sign in"
                            : "Create account"}
                    </button>
                </div>

                <button
                    type="button"
                    disabled={busy}
                    onClick={() => go("home")}
                    style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: 8,
                        margin: "15px auto 0",
                        background: "transparent",
                        border: "none",
                        boxShadow: "none",
                        color: "#94a3b8"
                    }}
                >
                    <ArrowLeft size={16} />
                    Back to home
                </button>
            </motion.form>
        </section>
    );
}

// =====================================================
// DEMO PAGE
// =====================================================

function DemoPage({
    user,
    go
}: {
    user: User | null;
    go: (page: Page) => void;
}) {
    const [search, setSearch] = useState("");
    const [selected, setSelected] =
        useState<any>(null);

    return (
        <motion.section
            className="demo-page"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
        >
            <div className="eyebrow">
                INTERACTIVE KNOWLEDGE EXPLORER
            </div>

            <h1
                style={{
                    fontSize:
                        "clamp(38px,5vw,65px)",
                    letterSpacing: "-0.045em"
                }}
            >
                Knowledge universe.
            </h1>

            <p
                style={{
                    fontSize: 17,
                    maxWidth: 700
                }}
            >
                Explore connections between artificial
                intelligence concepts in this interactive
                sample knowledge graph.
            </p>

            <div
                style={{
                    display: "flex",
                    flexWrap: "wrap",
                    alignItems: "center",
                    gap: 15,
                    margin: "25px 0"
                }}
            >
                <input
                    value={search}
                    onChange={(event) =>
                        setSearch(event.target.value)
                    }
                    placeholder="Search concepts..."
                    style={{
                        flex: "1 1 260px",
                        maxWidth: 450
                    }}
                />

                <span
                    style={{
                        color: "#22d3ee",
                        display: "flex",
                        alignItems: "center",
                        gap: 8
                    }}
                >
                    <Network size={17} />
                    {demoNodes.length} concepts
                </span>
            </div>

            <div
                className="universe"
                style={{
                    minHeight: 450,
                    borderRadius: 24,
                    overflow: "hidden",
                    border:
                        "1px solid rgba(34,211,238,.15)"
                }}
            >
                <Graph
                    nodes={demoNodes}
                    edges={demoEdges}
                    search={search}
                    onSelect={(node: any) =>
                        setSelected(node)
                    }
                />
            </div>

            {selected && (
                <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    style={{
                        marginTop: 20,
                        padding: 22,
                        borderRadius: 18,
                        background: "#172235",
                        border:
                            "1px solid rgba(34,211,238,.15)"
                    }}
                >
                    <div className="eyebrow">
                        SELECTED CONCEPT
                    </div>

                    <h3>
                        {typeof selected === "string"
                            ? selected
                            : selected.name ||
                              "Knowledge concept"}
                    </h3>

                    <p>
                        Explore connected nodes to discover
                        relationships within the sample graph.
                    </p>
                </motion.div>
            )}

            <div
                className="tabs"
                style={{
                    marginTop: 25,
                    display: "flex",
                    flexWrap: "wrap",
                    gap: 12
                }}
            >
                <button
                    onClick={() => go("home")}
                    style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 8
                    }}
                >
                    <ArrowLeft size={17} />
                    Back to home
                </button>

                <button
                    className="primary"
                    onClick={() =>
                        go(
                            user
                                ? "dashboard"
                                : "register"
                        )
                    }
                    style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 8
                    }}
                >
                    Open learning workspace
                    <ArrowUpRight size={17} />
                </button>
            </div>
        </motion.section>
    );
}

// =====================================================
// MAIN APPLICATION
// =====================================================

function App() {
    const [page, setPage] =
        useState<Page>("home");

    const [user, setUser] =
        useState<User | null>(null);

    const [error, setError] =
        useState("");

    const [busy, setBusy] =
        useState(false);

    const [mobileMenu, setMobileMenu] =
        useState(false);

    const [loading, setLoading] = useState(
        Boolean(sessionStorage.getItem("token"))
    );

    // RESTORE EXISTING SESSION

    useEffect(() => {
        let active = true;

        const token =
            sessionStorage.getItem("token");

        if (!token) {
            setLoading(false);
            return;
        }

        async function restoreSession() {
            try {
                const currentUser =
                    await api("/auth/me");

                if (!active) return;

                setUser(currentUser);
                setPage("dashboard");
            } catch {
                if (!active) return;

                sessionStorage.removeItem("token");
                setUser(null);
                setPage("home");
            } finally {
                if (active) {
                    setLoading(false);
                }
            }
        }

        restoreSession();

        return () => {
            active = false;
        };
    }, []);

    // NAVIGATION

    function go(nextPage: Page) {
        setError("");
        setMobileMenu(false);

        if (
            nextPage === "dashboard" &&
            !user
        ) {
            setPage("login");
        } else {
            setPage(nextPage);
        }

        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });
    }

    // LOGIN AND REGISTRATION

    async function submit(
        event: React.FormEvent<HTMLFormElement>
    ) {
        event.preventDefault();

        if (busy) return;

        if (
            page !== "login" &&
            page !== "register"
        ) {
            return;
        }

        setBusy(true);
        setError("");

        const formData =
            new FormData(event.currentTarget);

        const data: Record<string, string> = {};

        formData.forEach((value, key) => {
            if (typeof value === "string") {
                data[key] = value;
            }
        });

        if (data.email) {
            data.email =
                data.email.trim().toLowerCase();
        }

        if (data.name) {
            data.name = data.name.trim();
        }

        try {
            const response = await api(
                "/auth/" + page,
                "POST",
                data
            );

            if (!response.token) {
                throw new Error(
                    "Authentication token was not returned."
                );
            }

            sessionStorage.setItem(
                "token",
                response.token
            );

            const currentUser =
                await api("/auth/me");

            setUser(currentUser);
            setPage("dashboard");
            setMobileMenu(false);

            window.scrollTo({
                top: 0,
                behavior: "auto"
            });
        } catch (err) {
            sessionStorage.removeItem("token");

            setError(
                err instanceof Error
                    ? err.message
                    : String(err)
            );
        } finally {
            setBusy(false);
        }
    }

    // LOGOUT

    async function logout() {
        try {
            await api(
                "/auth/logout",
                "POST"
            );
        } catch (err) {
            console.error(
                "Logout request failed:",
                err
            );
        } finally {
            sessionStorage.removeItem("token");
            setUser(null);
            setPage("home");
            setError("");
            setMobileMenu(false);
        }
    }

    // DASHBOARD
    // Workspace manages its own navigation and layout.

    if (
        page === "dashboard" &&
        user &&
        !loading
    ) {
        return (
            <MotionConfig reducedMotion="user">
                <main className="app-main dashboard-main">
                    <Workspace
                        name={user.name || ""}
                    />
                </main>
            </MotionConfig>
        );
    }

    // PUBLIC APPLICATION

    return (
        <MotionConfig reducedMotion="user">
            <AmbientBackground />

            {/* HEADER */}

            <header className="app-header">
                <Brand
                    onClick={() => go("home")}
                />

                <nav
                    style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 10,
                        flexWrap: "wrap"
                    }}
                >
                    <button
                        onClick={() => go("demo")}
                    >
                        Explore
                    </button>

                    {user ? (
                        <>
                            <button
                                className="primary"
                                onClick={() =>
                                    go("dashboard")
                                }
                            >
                                Workspace
                            </button>

                            <button
                                onClick={logout}
                                aria-label="Sign out"
                            >
                                <LogOut size={18} />
                            </button>
                        </>
                    ) : (
                        <>
                            <button
                                onClick={() =>
                                    go("login")
                                }
                            >
                                Sign in
                            </button>

                            <button
                                className="primary"
                                onClick={() =>
                                    go("register")
                                }
                                style={{
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: 8
                                }}
                            >
                                Get started
                                <ArrowUpRight size={17} />
                            </button>
                        </>
                    )}

                    <button
                        aria-label="Toggle navigation menu"
                        aria-expanded={mobileMenu}
                        onClick={() =>
                            setMobileMenu(!mobileMenu)
                        }
                    >
                        {mobileMenu
                            ? <X size={21} />
                            : <Menu size={21} />}
                    </button>
                </nav>
            </header>

            {/* NAVIGATION MENU */}

            <AnimatePresence>
                {mobileMenu && (
                    <motion.div
                        initial={{
                            opacity: 0,
                            y: -10
                        }}
                        animate={{
                            opacity: 1,
                            y: 0
                        }}
                        exit={{
                            opacity: 0,
                            y: -10
                        }}
                        style={{
                            position: "fixed",
                            top: 85,
                            right: 20,
                            zIndex: 100,
                            width: 220,
                            maxWidth: "90vw",
                            padding: 15,
                            display: "grid",
                            gap: 8,
                            borderRadius: 18,
                            background: "#172235",
                            border:
                                "1px solid rgba(148,163,184,.18)",
                            boxShadow:
                                "0 20px 60px rgba(0,0,0,.4)"
                        }}
                    >
                        <button
                            onClick={() => go("home")}
                        >
                            Home
                        </button>

                        <button
                            onClick={() => go("demo")}
                        >
                            Knowledge universe
                        </button>

                        {user ? (
                            <>
                                <button
                                    onClick={() =>
                                        go("dashboard")
                                    }
                                >
                                    Workspace
                                </button>

                                <button
                                    onClick={logout}
                                >
                                    Sign out
                                </button>
                            </>
                        ) : (
                            <>
                                <button
                                    onClick={() =>
                                        go("login")
                                    }
                                >
                                    Sign in
                                </button>

                                <button
                                    className="primary"
                                    onClick={() =>
                                        go("register")
                                    }
                                >
                                    Create account
                                </button>
                            </>
                        )}
                    </motion.div>
                )}
            </AnimatePresence>

            {/* MAIN CONTENT */}

            <main className="app-main">
                <AnimatePresence mode="wait">
                    <motion.div
                        key={
                            loading
                                ? "loading"
                                : page
                        }
                        initial={{
                            opacity: 0,
                            y: 12
                        }}
                        animate={{
                            opacity: 1,
                            y: 0
                        }}
                        exit={{
                            opacity: 0,
                            y: -8
                        }}
                        transition={{
                            duration: 0.25,
                            ease
                        }}
                    >
                        {loading ? (
                            <LoadingScreen />
                        ) : page === "home" ? (
                            <Landing
                                user={user}
                                go={go}
                            />
                        ) : page === "demo" ? (
                            <DemoPage
                                user={user}
                                go={go}
                            />
                        ) : (
                            <AuthPage
                                page={
                                    page === "register"
                                        ? "register"
                                        : "login"
                                }
                                busy={busy}
                                error={error}
                                submit={submit}
                                go={go}
                            />
                        )}
                    </motion.div>
                </AnimatePresence>
            </main>

            {/* FOOTER */}

            <footer
                className="app-footer"
                style={{
                    display: "flex",
                    flexWrap: "wrap",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 20,
                    padding: "30px clamp(20px,5vw,70px)",
                    borderTop:
                        "1px solid rgba(148,163,184,.1)"
                }}
            >
                <div
                    style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 10
                    }}
                >
                    <BrainCircuit
                        size={23}
                        color="#22d3ee"
                    />

                    <strong>SYNAPSE AI</strong>
                </div>

                <span
                    style={{
                        color: "#94a3b8",
                        fontSize: 13
                    }}
                >
                    Designed for deeper learning.
                </span>

                <span
                    style={{
                        color: "#64748b",
                        fontSize: 13
                    }}
                >
                    © {new Date().getFullYear()} Synapse AI
                </span>
            </footer>
        </MotionConfig>
    );
}

// =====================================================
// APPLICATION ENTRY POINT
// =====================================================

const root = document.getElementById("root");

if (!root) {
    throw new Error(
        "Root element was not found in index.html."
    );
}

createRoot(root).render(<App />);