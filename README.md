# AI Recruitment Platform

A runnable MVP based on the supplied project brief. It has two demo user areas:
- **Recruiter:** create jobs, rank candidates against job-related criteria, search resume text, compare two profiles, and generate structured interview questions.
- **Candidate:** import a resume, public GitHub details, or a LinkedIn profile PDF; view job-match feedback and complete text interview practice.

## Stack
- Frontend: Next.js (App Router), TypeScript, Tailwind CSS
- Backend: FastAPI, SQLAlchemy
- Local database: SQLite (zero-configuration default)
- Resume/profile parsing: PDF, DOCX, and TXT; LinkedIn profile PDFs are user-provided
- Matching/search: explainable TF-IDF/cosine similarity + required-skill overlap
- Interview practice: 12 role/skill-focused prompts with a local, rule-based answer rubric
- Optional services in `docker-compose.yml`: PostgreSQL, Redis, Qdrant, RabbitMQ, Prometheus, Grafana

The MVP does not use an LLM or embeddings. Resume content and interview answers stay on the backend; the only external profile lookup is public GitHub metadata when a candidate chooses to import it. LinkedIn is not scraped, and portfolio links are saved without crawling. Search is lexical TF-IDF, not semantic embedding search.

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
3. As candidate, upload a `.pdf`, `.docx`, or `.txt` resume, optionally add a public GitHub profile or LinkedIn profile PDF, and import the profile from **My Profile**.
4. On **My Profile**, select a role to view the job-match score and matched/missing listed skills. Start the text interview practice to receive local rubric feedback.
5. As recruiter, open **Candidates**, choose a job, and rank profiles. Search resume text and select up to two candidates for comparison.
6. Generate 12 structured interview prompts for a ranked candidate.

The database is created automatically at `backend/recruitment.db`.

## Optional Docker infrastructure
The compose file starts PostgreSQL, Redis, Qdrant, RabbitMQ, Prometheus, and Grafana. The MVP API uses SQLite by default so it remains easy to run on a laptop. To connect a production deployment to PostgreSQL, configure `DATABASE_URL` and use the included SQLAlchemy database configuration. Redis, Qdrant, RabbitMQ, and monitoring are extension points documented in `docs/ARCHITECTURE.md`.

```bash
docker compose up -d postgres redis qdrant rabbitmq prometheus grafana
```

- RabbitMQ management: http://localhost:15672 (guest / guest)
- Prometheus: http://localhost:9090
- Grafana: http://localhost:3001 (admin / admin)

## Environment variables
Backend (`backend/.env` is optional):
- `DATABASE_URL` — defaults to `sqlite:///./recruitment.db`
- `FRONTEND_ORIGIN` — defaults to `http://localhost:3000`

Frontend (`frontend/.env.local` is optional):
- `NEXT_PUBLIC_API_URL` — defaults to `http://localhost:8000`

## Important product note
Match scores are job-related decision-support signals, not an ATS decision, validated fairness audit, or automatic rejection recommendation. They use TF-IDF text similarity and the job's listed required skills; they do not use embeddings, protected-attribute analysis, or salary prediction. Reviewers must inspect evidence and avoid protected characteristics and proxies. Salary estimates are not available until a suitable salary dataset is provided and validated.
