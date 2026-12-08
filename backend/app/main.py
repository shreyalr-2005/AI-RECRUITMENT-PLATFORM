import os
from fastapi import FastAPI, Depends, UploadFile, File, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from sqlalchemy import select
from typing import List
from .database import Base, engine, get_db
from .models import Job, Candidate
from .schemas import JobCreate
from .services import extract_text, detect_skills, score_match, interview_questions

Base.metadata.create_all(bind=engine)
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

@app.post("/api/candidates/upload")
async def upload_resume(name: str = Form(...), email: str = Form(""), resume: UploadFile = File(...), db: Session = Depends(get_db)):
    content = await resume.read()
    try:
        text = extract_text(resume.filename or "resume.txt", content)
    except ValueError as e:
        raise HTTPException(400, str(e))
    if not text.strip():
        raise HTTPException(400, "No readable text found. Scanned PDFs need OCR before upload.")
    skills = detect_skills(text)
    candidate = Candidate(name=name, email=email, resume_filename=resume.filename or "", resume_text=text, skills=",".join(skills))
    db.add(candidate); db.commit(); db.refresh(candidate)
    return candidate_dict(candidate)

def candidate_dict(c):
    return {"id": c.id, "name": c.name, "email": c.email, "resume_filename": c.resume_filename,
            "skills": [s for s in (c.skills or "").split(",") if s]}

@app.get("/api/candidates")
def list_candidates(db: Session = Depends(get_db)):
    return [candidate_dict(c) for c in db.scalars(select(Candidate).order_by(Candidate.created_at.desc())).all()]

@app.get("/api/candidates/{candidate_id}")
def get_candidate(candidate_id: int, db: Session = Depends(get_db)):
    c = db.get(Candidate, candidate_id)
    if not c: raise HTTPException(404, "Candidate not found")
    return {**candidate_dict(c), "resume_text": c.resume_text}

@app.get("/api/jobs/{job_id}/matches")
def matches(job_id: int, db: Session = Depends(get_db)):
    job = db.get(Job, job_id)
    if not job: raise HTTPException(404, "Job not found")
    required = [x.strip().lower() for x in (job.required_skills or "").split(",") if x.strip()]
    result = []
    for c in db.scalars(select(Candidate)).all():
        skills = [s for s in (c.skills or "").split(",") if s]
        scored = score_match(c.resume_text, job.description + " " + job.required_skills, skills, required)
        result.append({**candidate_dict(c), **scored})
    return sorted(result, key=lambda x: x["score"], reverse=True)

@app.get("/api/candidates/{candidate_id}/interview/{job_id}")
def get_interview(candidate_id: int, job_id: int, db: Session = Depends(get_db)):
    c, j = db.get(Candidate, candidate_id), db.get(Job, job_id)
    if not c or not j: raise HTTPException(404, "Candidate or job not found")
    skills = [s for s in (c.skills or "").split(",") if s]
    return {"questions": interview_questions(j.title, j.description, skills)}

@app.get("/metrics")
def metrics():
    return "ai_recruitment_api_up 1\n"
