<div align="center">

<img src="https://capsule-render.vercel.app/api?type=waving&color=0:22D3EE,100:2563EB&height=220&section=header&text=Synapse%20AI&fontSize=70&fontColor=ffffff&fontAlignY=38&desc=Turn%20lecture%20videos%20into%20interactive%20learning&descAlignY=60" alt="Synapse AI" width="100%" />

[![Live Demo](https://img.shields.io/badge/Live_Demo-Visit-22D3EE?style=for-the-badge&logo=render&logoColor=white)](https://synapse-ai-moq7.onrender.com/)

![React](https://img.shields.io/badge/React_18-20232A?style=flat-square&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=flat-square&logo=vite&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=flat-square&logo=fastapi&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite-003B57?style=flat-square&logo=sqlite&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?style=flat-square&logo=docker&logoColor=white)
![Groq](https://img.shields.io/badge/Groq_LLM-F55036?style=flat-square)

[Overview](#-overview) •
[Screenshots](#-screenshots) •
[Features](#-features) •
[How It Works](#-how-it-works) •
[Tech Stack](#-tech-stack) •
[Getting Started](#-getting-started)

</div>

---

## 🧠 Overview

**Synapse AI** is a full-stack, AI-powered learning platform that transforms educational videos into structured, interactive study material. Paste a YouTube lecture URL, with no video download needed, and get notes, quizzes, flashcards and an AI tutor that answers from the lecture itself.

<img src="docs/screenshots/landing.png" alt="Synapse AI landing page" width="100%" />

## 📸 Screenshots

### Workspace

<img src="docs/screenshots/dashboard.png" alt="Dashboard with YouTube URL import" width="100%" />

| AI Tutor | Smart Notes |
|:---:|:---:|
| <img src="docs/screenshots/ai-tutor.png" alt="AI Tutor summarizing a lesson" /> | <img src="docs/screenshots/notes.png" alt="Timestamped study notes" /> |
| **Knowledge Graph** | **Flashcards** |
| <img src="docs/screenshots/knowledge-graph.png" alt="Knowledge graph of lesson concepts" /> | <img src="docs/screenshots/flashcards.png" alt="Flashcard for active recall" /> |
| **Quiz** | **Analytics** |
| <img src="docs/screenshots/quiz.png" alt="Multiple choice quiz" /> | <img src="docs/screenshots/analytics.png" alt="Learning analytics dashboard" /> |

### From video to knowledge

<img src="docs/screenshots/workflow.png" alt="Four steps: import, process, generate, master" width="100%" />

## ✨ Features

| | Feature | What it does |
|---|---|---|
| 🔗 | **URL Import** | Add YouTube lectures by link |
| 📝 | **Transcript Pipeline** | YouTube Transcript API and Supadata, with manual recovery as a fallback |
| 📚 | **Study Material** | Structured notes, chapters, quizzes, flashcards and revision questions |
| 🔍 | **RAG Answers** | Context-aware answers grounded in lecture content |
| 🤖 | **AI Tutor** | Equations, code examples, images, tables and flowcharts |
| 🕸️ | **Knowledge Graphs** | Visualizes how key concepts connect |
| 📊 | **Learning Analytics** | Personalized progress insights |
| ⏱️ | **Timestamp References** | Notes and tutor answers point back to moments in the video |
| 🔒 | **Authentication** | JWT-based user accounts |

### ⚡ Performance and Reliability

- Multi-model fallback
- Intelligent caching
- Batch processing
- Rate-limit handling

## 🔄 How It Works

```mermaid
flowchart TD
    A([🔗 YouTube URL]) --> B[Transcript extraction]
    B -. fallback .-> M[Manual transcript]
    B --> C[Processing]
    M --> C
    C --> D[[Groq LLMs]]
    D --> E[Notes, chapters, quizzes, flashcards]
    C --> F[Retrieval - RAG]
    F --> D
    D --> G[🤖 AI Tutor]
    D --> H[🕸️ Knowledge graph]
```

## 🛠 Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, TypeScript, Vite |
| UI and visuals | Framer Motion, Three.js, Lucide |
| Content rendering | React Markdown, KaTeX, Mermaid, Syntax Highlighter |
| Backend | Python, FastAPI, Uvicorn |
| AI | Groq LLMs, RAG |
| Database | SQLite |
| Transcripts | youtube-transcript-api, Supadata, yt-dlp |
| Testing | Pytest |
| Deployment | Docker, Render (auto-deploy from GitHub) |

## 🚀 Getting Started

### Prerequisites

- Node.js 22
- Python 3.10
- A [Groq API key](https://console.groq.com/keys)
- A Supadata API key (for cloud transcript retrieval)

### Clone

```bash
git clone https://github.com/Jahnvi2613/Projects.git
cd Projects/synapse-ai-groq-fast
```

### Backend

```bash
cd backend
python -m venv .venv
source .venv/bin/activate      # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env           # then fill in the values below
python -m uvicorn main:app --reload
```

### Frontend (second terminal)

```bash
cd frontend
npm ci
npm run dev
```

Open **http://localhost:5173**.

### Environment Variables

Add these to `backend/.env`:

| Variable | Required | Purpose |
|---|:---:|---|
| `GROQ_API_KEY` | ✅ | Access to Groq models |
| `JWT_SECRET` | ✅ | Signs login tokens. Generate with `python -c "import secrets; print(secrets.token_hex(32))"` |
| `SUPADATA_API_KEY` | Recommended | Transcript fallback |
| `GROQ_MODEL` | Optional | Defaults to `llama-3.3-70b-versatile` |
| `DATA_DIR` | Optional | Where app data is stored |

> ⚠️ Never commit your `.env` file.

### 🐳 Run with Docker

```bash
docker build -t synapse-ai .
docker run -p 8000:8000 --env-file backend/.env -v synapse-data:/app/data synapse-ai
```

Open **http://localhost:8000**.

### 🧪 Tests

```bash
cd backend
pytest
```

## 📂 Project Structure

```text
synapse-ai-groq-fast/
├── backend/
│   ├── main.py               # FastAPI app, auth and routes
│   ├── ai_engine.py          # Groq LLM integration
│   ├── video_ingestion.py    # Video and transcript import
│   ├── transcript_engine.py  # Transcript parsing
│   ├── learning.py           # Learning features
│   ├── cache_manager.py      # Caching
│   └── image_service.py      # Educational images
├── frontend/src/             # React + TypeScript app
├── docs/screenshots/
├── examples/                 # Sample captions
├── Dockerfile
└── README.md
```

## 🤝 Contributing

Fork the repo, create a feature branch, commit your changes and open a pull request.

## 📄 License

No license has been specified yet.

---

<div align="center">

**Made with ❤️ by [Jahnvi](https://github.com/Jahnvi2613)**

⭐ Star this repo if you find it useful!

<img src="https://capsule-render.vercel.app/api?type=waving&color=0:2563EB,100:22D3EE&height=110&section=footer" width="100%" alt="" />

</div>
