# AI Recruitment Platform

A runnable MVP based on the supplied project brief. It has two demo user areas:
- **Recruiter:** create jobs, review candidates, run matching, compare scores, and generate interview questions.
- **Candidate:** upload a resume, view extracted skills, see matching jobs, and review skill-gap feedback.

## Stack
- Frontend: Next.js (App Router), TypeScript, Tailwind CSS
- Backend: FastAPI, SQLAlchemy
- Local database: SQLite (zero-configuration default)
- Resume parsing: PDF, DOCX, and TXT
- Matching: explainable TF-IDF/cosine similarity + skill overlap (works without API keys)
- Optional services in `docker-compose.yml`: PostgreSQL, Redis, Qdrant, RabbitMQ, Prometheus, Grafana
- Optional OpenAI integration can be enabled with `OPENAI_API_KEY`

The local MVP deliberately works without external AI credentials or infrastructure. The optional services are included as the production-extension path; the current matching engine is deterministic and explainable rather than claiming to be a trained hiring model.

## Requirements
- Node.js 20+
- Python 3.10+

## Run locally (recommended)

### 1. Backend
Open a terminal in `backend`:

```bash
python -m venv .venv
# Windows PowerShell:
.venv\Scripts\Activate.ps1
# macOS/Linux:
# source .venv/bin/activate

pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

API docs: http://localhost:8000/docs

### 2. Frontend
Open another terminal in `frontend`:

```bash
npm install
npm run dev
```

Open http://localhost:3000

### Demo usage
1. Open the app. Use the role switcher in the top bar to switch between Recruiter and Candidate.
2. As recruiter, create a job from **Jobs**.
3. As candidate, upload a `.pdf`, `.docx`, or `.txt` resume from **My Profile**.
4. Return to recruiter and open **Candidates** to run matching against a job.
5. Open a candidate card to generate interview questions.

The database is created automatically at `backend/recruitment.db`.

## Optional Docker infrastructure
The compose file starts PostgreSQL, Redis, Qdrant, RabbitMQ, Prometheus, and Grafana. The MVP API uses SQLite by default so it remains easy to run on a laptop. To connect a production deployment to PostgreSQL, configure `DATABASE_URL` and use the included SQLAlchemy database configuration. Redis, Qdrant, RabbitMQ, OpenAI, and monitoring are extension points documented in `docs/ARCHITECTURE.md`.

```bash
docker compose up -d postgres redis qdrant rabbitmq prometheus grafana
```

- RabbitMQ management: http://localhost:15672 (guest / guest)
- Prometheus: http://localhost:9090
- Grafana: http://localhost:3001 (admin / admin)

## Environment variables
Backend (`backend/.env` is optional):
- `DATABASE_URL` — defaults to `sqlite:///./recruitment.db`
- `OPENAI_API_KEY` — optional; not needed for the local matching workflow
- `FRONTEND_ORIGIN` — defaults to `http://localhost:3000`

Frontend (`frontend/.env.local` is optional):
- `NEXT_PUBLIC_API_URL` — defaults to `http://localhost:8000`

## Important product note
AI-generated scores are decision-support signals only. They should not be used as automatic rejection decisions. Reviewers should inspect the evidence, validate job-related criteria, and provide candidates with clear feedback. Avoid using protected characteristics or proxies in ranking.
