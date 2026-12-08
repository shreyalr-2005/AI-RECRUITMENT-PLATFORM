import re
from pathlib import Path
from pypdf import PdfReader
from docx import Document
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

SKILL_BANK = [
    "python", "java", "javascript", "typescript", "react", "next.js", "node.js",
    "fastapi", "django", "flask", "sql", "postgresql", "mysql", "mongodb",
    "html", "css", "tailwind", "git", "docker", "kubernetes", "aws", "azure",
    "machine learning", "deep learning", "natural language processing", "nlp",
    "data analysis", "pandas", "numpy", "scikit-learn", "tensorflow", "pytorch",
    "communication", "problem solving", "project management", "leadership",
    "rest api", "redis", "rabbitmq", "kafka", "qdrant"
]

def extract_text(filename: str, content: bytes) -> str:
    ext = Path(filename).suffix.lower()
    if ext == ".pdf":
        import io
        reader = PdfReader(io.BytesIO(content))
        return "\n".join(page.extract_text() or "" for page in reader.pages)
    if ext == ".docx":
        import io
        doc = Document(io.BytesIO(content))
        return "\n".join(p.text for p in doc.paragraphs)
    if ext == ".txt":
        return content.decode("utf-8", errors="ignore")
    raise ValueError("Unsupported file type. Upload PDF, DOCX, or TXT.")

def detect_skills(text: str) -> list[str]:
    lower = text.lower()
    found = []
    for skill in SKILL_BANK:
        if re.search(r"(?<![a-z0-9])" + re.escape(skill) + r"(?![a-z0-9])", lower):
            found.append(skill)
    return sorted(set(found))

def score_match(resume: str, job_text: str, candidate_skills: list[str], required_skills: list[str]):
    corpus = [resume or " ", job_text or " "]
    try:
        matrix = TfidfVectorizer(stop_words="english", ngram_range=(1, 2)).fit_transform(corpus)
        similarity = float(cosine_similarity(matrix[0:1], matrix[1:2])[0][0])
    except ValueError:
        similarity = 0.0
    required = [s.strip().lower() for s in required_skills if s.strip()]
    overlap = sorted(set(candidate_skills) & set(required))
    missing = sorted(set(required) - set(candidate_skills))
    skill_score = len(overlap) / len(required) if required else similarity
    total = round((similarity * 0.45 + skill_score * 0.55) * 100)
    return {
        "score": total,
        "semantic_similarity": round(similarity * 100),
        "skill_coverage": round(skill_score * 100),
        "matched_skills": overlap,
        "missing_skills": missing,
        "summary": f"Matched {len(overlap)} of {len(required)} listed required skills." if required else "Score is based on text relevance because no required skills were listed."
    }

def interview_questions(job_title: str, job_description: str, skills: list[str]):
    focus = skills[:5] or ["role fundamentals", "problem solving"]
    questions = [
        f"Walk me through a project where you applied {focus[0]}. What was your contribution?",
        f"What trade-offs would you consider when solving a key problem in a {job_title} role?",
        f"Describe a challenging issue related to {focus[1] if len(focus)>1 else 'your technical work'} and how you resolved it.",
        "How do you test the quality and reliability of your work?",
        "Tell me about a time you received feedback and how you acted on it."
    ]
    return questions
