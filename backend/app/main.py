import os
from urllib.parse import urlparse
from fastapi import FastAPI, Depends, UploadFile, File, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from sqlalchemy.orm import Session
from sqlalchemy import select
from typing import List

from .database import Base, engine, get_db, migrate_schema
from .models import Job, Candidate
from .schemas import JobCreate
from .services import (
    extract_text,
    detect_skills,
    score_match,
    interview_questions,
    github_profile_context,
    interview_answer_feedback,
)

Base.metadata.create_all(bind=engine)
migrate_schema()
app = FastAPI(title="AI Recruitment Platform API", version="1.0.0")
frontend_origins = [
    origin.strip()
    for origin in os.getenv(
        "FRONTEND_ORIGINS",
        os.getenv("FRONTEND_ORIGIN", "http://localhost:3000"),
    ).split(",")
    if origin.strip()
]
app.add_middleware(
    CORSMiddleware,
    allow_origins=frontend_origins,
    allow_origin_regex=r"https?://(localhost|127\.0\.0\.1)(:\d+)?",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def root():
    return {"message": "AI Recruitment Platform API", "docs": "/docs"}

@app.get("/health")
def health():
    return {"status": "ok"}

@app.get("/api/jobs")
def list_jobs(db: Session = Depends(get_db)):
    jobs = db.scalars(select(Job).order_by(Job.created_at.desc())).all()
    return [job_dict(j) for j in jobs]

def job_dict(j):
    return {"id": j.id, "title": j.title, "department": j.department, "location": j.location,
            "employment_type": j.employment_type, "description": j.description,
            "required_skills": j.required_skills}

@app.post("/api/jobs")
def create_job(payload: JobCreate, db: Session = Depends(get_db)):
    job = Job(**payload.model_dump())
    db.add(job); db.commit(); db.refresh(job)
    return job_dict(job)

@app.delete("/api/jobs/{job_id}")
def delete_job(job_id: int, db: Session = Depends(get_db)):
    job = db.get(Job, job_id)
    if not job: raise HTTPException(404, "Job not found")
    db.delete(job); db.commit()
    return {"ok": True}

class InterviewAnswer(BaseModel):
    question: str
    answer: str

def validate_profile_url(value: str, allowed_hosts: set[str] | None = None) -> str:
    value = value.strip()
    if not value:
        return ""
    parsed = urlparse(value)
    if parsed.scheme != "https" or not parsed.hostname:
        raise HTTPException(400, "Profile links must use https://.")
    if allowed_hosts and parsed.hostname.lower() not in allowed_hosts:
        raise HTTPException(400, "Enter a valid LinkedIn profile URL.")
    if len(value) > 500:
        raise HTTPException(400, "Profile links must be 500 characters or fewer.")
    return value

@app.post("/api/candidates/upload")
async def upload_resume(
    name: str = Form(...),
    email: str = Form(""),
    resume: UploadFile | None = File(None),
    linkedin_profile: UploadFile | None = File(None),
    github_url: str = Form(""),
    linkedin_url: str = Form(""),
    portfolio_url: str = Form(""),
    db: Session = Depends(get_db),
):
    if not resume and not linkedin_profile and not github_url.strip():
        raise HTTPException(400, "Upload a resume or LinkedIn PDF, or provide a public GitHub profile.")

    text_sources = []
    filenames = []
    for uploaded in (resume, linkedin_profile):
        if not uploaded:
            continue
        filename = uploaded.filename or ""
        if uploaded is linkedin_profile and Path(filename).suffix.lower() != ".pdf":
            raise HTTPException(400, "LinkedIn profile export must be a PDF.")
        content = await uploaded.read()
        if len(content) > 10 * 1024 * 1024:
            raise HTTPException(413, "Each uploaded document must be smaller than 10 MB.")
        try:
            text_sources.append(extract_text(filename, content))
        except ValueError as error:
            raise HTTPException(400, str(error)) from error
        filenames.append(filename)

    github_url = validate_profile_url(github_url, {"github.com", "www.github.com"})
    linkedin_url = validate_profile_url(
        linkedin_url, {"linkedin.com", "www.linkedin.com"}
    )
    portfolio_url = validate_profile_url(portfolio_url)

    if github_url:
        try:
            text_sources.append(github_profile_context(github_url))
        except ValueError as error:
            raise HTTPException(400, str(error)) from error

    text = "\n\n".join(source.strip() for source in text_sources if source.strip())
    if not text:
        raise HTTPException(400, "No readable text found. Scanned PDFs need OCR before upload.")
    skills = detect_skills(text)
    candidate = Candidate(
        name=name,
        email=email,
        resume_filename=", ".join(filenames),
        resume_text=text,
        skills=",".join(skills),
        github_url=github_url,
        linkedin_url=linkedin_url,
        portfolio_url=portfolio_url,
    )
    db.add(candidate); db.commit(); db.refresh(candidate)
    return candidate_dict(candidate)

def candidate_dict(c):
    return {"id": c.id, "name": c.name, "email": c.email, "resume_filename": c.resume_filename,
            "skills": [s for s in (c.skills or "").split(",") if s],
            "github_url": c.github_url or "", "linkedin_url": c.linkedin_url or "",
            "portfolio_url": c.portfolio_url or ""}

@app.get("/api/candidates")
def list_candidates(db: Session = Depends(get_db)):
    return [candidate_dict(c) for c in db.scalars(select(Candidate).order_by(Candidate.created_at.desc())).all()]

@app.get("/api/candidates/{candidate_id}")
def get_candidate(candidate_id: int, db: Session = Depends(get_db)):
    c = db.get(Candidate, candidate_id)
    if not c: raise HTTPException(404, "Candidate not found")
    return {**candidate_dict(c), "resume_text": c.resume_text}

@app.get("/api/candidates/{candidate_id}/jobs/{job_id}/match")
def candidate_job_match(candidate_id: int, job_id: int, db: Session = Depends(get_db)):
    candidate, job = db.get(Candidate, candidate_id), db.get(Job, job_id)
    if not candidate or not job:
        raise HTTPException(404, "Candidate or job not found")
    skills = [skill for skill in (candidate.skills or "").split(",") if skill]
    required = [skill.strip().lower() for skill in (job.required_skills or "").split(",") if skill.strip()]
    result = score_match(
        candidate.resume_text,
        f"{job.title} {job.description} {job.required_skills or ''}",
        skills,
        required,
    )
    return {"job_id": job.id, "job_title": job.title, **result}

@app.get("/api/jobs/{job_id}/matches")
def matches(job_id: int, q: str = "", db: Session = Depends(get_db)):
    job = db.get(Job, job_id)
    if not job: raise HTTPException(404, "Job not found")
    required = [x.strip().lower() for x in (job.required_skills or "").split(",") if x.strip()]
    result = []
    for c in db.scalars(select(Candidate)).all():
        skills = [s for s in (c.skills or "").split(",") if s]
        scored = score_match(c.resume_text, job.description + " " + job.required_skills, skills, required)
        if q.strip():
            search_score = score_match(c.resume_text, q, skills, [])[ "semantic_similarity" ]
            scored["search_relevance"] = search_score
        result.append({**candidate_dict(c), **scored})
    if q.strip():
        return sorted(result, key=lambda x: (x["search_relevance"], x["score"]), reverse=True)
    return sorted(result, key=lambda x: x["score"], reverse=True)

@app.get("/api/candidates/{candidate_id}/interview/{job_id}")
def get_interview(candidate_id: int, job_id: int, db: Session = Depends(get_db)):
    c, j = db.get(Candidate, candidate_id), db.get(Job, job_id)
    if not c or not j: raise HTTPException(404, "Candidate or job not found")
    skills = [s for s in (c.skills or "").split(",") if s]
    required_skills = [s.strip() for s in (j.required_skills or "").split(",") if s.strip()]
    return {"questions": interview_questions(j.title, j.description, skills, required_skills)}

@app.post("/api/candidates/{candidate_id}/interview/{job_id}/feedback")
def interview_feedback(candidate_id: int, job_id: int, payload: InterviewAnswer, db: Session = Depends(get_db)):
    if not db.get(Candidate, candidate_id) or not db.get(Job, job_id):
        raise HTTPException(404, "Candidate or job not found")
    if not payload.question.strip() or not payload.answer.strip():
        raise HTTPException(400, "A question and answer are required.")
    try:
        return interview_answer_feedback(payload.question[:1000], payload.answer[:6000])
    except ValueError as error:
        raise HTTPException(502, str(error)) from error

@app.get("/metrics")
def metrics():
    return "ai_recruitment_api_up 1\n"
