# Architecture and feature map

## User flows

### Candidate
1. Upload a resume, optionally add a public GitHub URL and LinkedIn profile PDF, and save profile links.
2. Backend extracts readable text and identifies skills using a transparent skill dictionary.
3. Candidate selects an open job to see the explainable match score and listed-skill gaps.
4. Candidate can take a text interview-practice flow; a local rubric provides feedback and does not save answers.

### Recruiter
1. Create and manage job descriptions.
2. View all uploaded candidate profiles.
3. Match candidates to a selected job.
4. Search resume text and review match score, overlapping skills, and missing skills.
5. Compare up to two candidates side by side and generate 12 structured interview prompts.

## Matching pipeline
- Resume text extraction (PDF/DOCX/TXT)
- Skill phrase detection
- TF-IDF cosine similarity between resume and job text
- Skill overlap score
- Combined score with visible breakdown

Search and match use TF-IDF cosine similarity and required-skill overlap. The score is explainable and reproducible, not an ATS decision, validated predictor of job performance, or fairness audit. The product does not use embeddings or an LLM. Resume and answer content stay on the backend; GitHub import requests only public profile/repository metadata from GitHub.

## Planned production components
- PostgreSQL: durable relational storage
- Redis: caching and background-job coordination
- Qdrant: possible vector storage for semantic retrieval
- RabbitMQ: asynchronous resume processing and interview workflows
- Prometheus + Grafana: service metrics and dashboards

The local MVP does not require these services. `docker-compose.yml` includes the infrastructure services for future integration.
