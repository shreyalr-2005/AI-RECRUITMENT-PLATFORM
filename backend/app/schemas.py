from pydantic import BaseModel, Field
from typing import Optional

class JobCreate(BaseModel):
    title: str = Field(min_length=2, max_length=180)
    department: str = "General"
    location: str = "Remote"
    employment_type: str = "Full-time"
    description: str = Field(min_length=10)
    required_skills: str = ""

class JobOut(JobCreate):
    id: int
    class Config:
        from_attributes = True

class CandidateOut(BaseModel):
    id: int
    name: str
    email: str
    resume_filename: str
    skills: list[str]
    class Config:
        from_attributes = True
