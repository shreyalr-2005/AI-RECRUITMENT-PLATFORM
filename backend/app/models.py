from sqlalchemy import Column, Integer, String, Text, DateTime, Float, ForeignKey
from sqlalchemy.orm import relationship
from datetime import datetime
from .database import Base

class Job(Base):
    __tablename__ = "jobs"
    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(180), nullable=False)
    department = Column(String(120), default="General")
    location = Column(String(160), default="Remote")
    employment_type = Column(String(80), default="Full-time")
    description = Column(Text, nullable=False)
    required_skills = Column(Text, default="")
    created_at = Column(DateTime, default=datetime.utcnow)

class Candidate(Base):
    __tablename__ = "candidates"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(180), nullable=False)
    email = Column(String(240), default="")
    resume_filename = Column(String(240), default="")
    resume_text = Column(Text, default="")
    skills = Column(Text, default="")
    github_url = Column(String(500), default="")
    linkedin_url = Column(String(500), default="")
    portfolio_url = Column(String(500), default="")
    created_at = Column(DateTime, default=datetime.utcnow)
