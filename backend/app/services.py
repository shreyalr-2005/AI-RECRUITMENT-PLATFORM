import re
import json
from urllib.error import HTTPError, URLError
from urllib.parse import urlparse
from urllib.request import Request, urlopen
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

def github_profile_context(github_url: str) -> str:
    parsed = urlparse(github_url)
    if parsed.scheme != "https" or parsed.netloc.lower() not in {"github.com", "www.github.com"}:
        raise ValueError("Enter a valid public GitHub profile URL.")
    parts = [part for part in parsed.path.split("/") if part]
    if len(parts) != 1 or not re.fullmatch(r"[A-Za-z0-9-]{1,39}", parts[0]):
        raise ValueError("Enter a GitHub profile URL, not a repository URL.")

    username = parts[0]
    headers = {"Accept": "application/vnd.github+json", "User-Agent": "HirewiseRecruitmentDemo"}
    try:
        profile_request = Request(f"https://api.github.com/users/{username}", headers=headers)
        with urlopen(profile_request, timeout=8) as response:
            profile = json.loads(response.read())
        repo_request = Request(
            f"https://api.github.com/users/{username}/repos?sort=updated&per_page=10",
            headers=headers,
        )
        with urlopen(repo_request, timeout=8) as response:
            repositories = json.loads(response.read())
    except HTTPError as error:
        if error.code == 404:
            raise ValueError("That public GitHub profile could not be found.") from error
        if error.code == 403:
            raise ValueError("GitHub rate limit reached. Try again later.") from error
        raise ValueError(f"GitHub could not be reached (HTTP {error.code}).") from error
    except URLError as error:
        raise ValueError("GitHub could not be reached. Check the connection and try again.") from error

    languages = sorted({repo["language"] for repo in repositories if repo.get("language")})
    project_lines = [
        f"{repo.get('name', '')}: {repo.get('description') or ''} {repo.get('language') or ''}"
        for repo in repositories
    ]
    return "\n".join(
        [
            f"GitHub profile: {profile.get('name') or username}",
            profile.get("bio") or "",
            "Public repository languages: " + ", ".join(languages),
            "Public repositories:",
            *project_lines,
        ]
    )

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

def interview_questions(
    job_title: str,
    job_description: str,
    skills: list[str],
    required_skills: list[str] | None = None,
):
    focus = required_skills or skills
    focus = [skill.strip() for skill in focus if skill.strip()]
    first_skill = focus[0] if focus else "a relevant skill"
    second_skill = focus[1] if len(focus) > 1 else "your technical approach"
    third_skill = focus[2] if len(focus) > 2 else "a new technology"
    role_summary = re.split(r"(?<=[.!?])\s+", " ".join(job_description.split()))[0]
    role_summary = role_summary.strip(" #*-")[:180] or "the role's core responsibilities"

    return [
        f"Walk me through a project where you used {first_skill}. What did you contribute, and what was the result?",
        f"How would you apply {first_skill} to a typical challenge in this {job_title} role?",
        f"What trade-offs would you consider when using {second_skill} for a {job_title} task?",
        f"Tell me about a difficult problem involving {skills[0] if skills else first_skill}. How did you investigate and resolve it?",
        f"The role description mentions: {role_summary}. How would you approach that responsibility?",
        "Describe an important technical decision you made on a project. What alternatives did you consider?",
        "How do you test your work and make sure it remains reliable when requirements change?",
        "Tell me about a bug or unexpected result you had to investigate. What steps did you take?",
        f"If you needed to use {third_skill} on a project but had limited experience with it, how would you get started?",
        "How do you clarify requirements when a task or acceptance criteria are ambiguous?",
        "Tell me about a time you had competing deadlines. How did you prioritize and communicate progress?",
        "What feedback has changed how you work, and what would you like to learn next in this role?",
    ]

def interview_answer_feedback(question: str, answer: str) -> dict[str, str]:
    word_count = len(answer.split())
    points = []
    if word_count < 30:
        points.append("Add more detail about the situation and your specific actions.")
    else:
        points.append("Your answer has useful detail; make your personal contribution explicit.")
    if not re.search(r"\b(result|improv|increas|reduc|deliver|learn|measure)\w*\b", answer, re.I):
        points.append("Include the outcome or what you learned, using a concrete example.")
    return {
        "mode": "offline_rubric",
        "feedback": " ".join(points),
        "question": question,
    }
