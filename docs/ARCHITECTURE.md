# Architecture and feature map

## User flows

### Candidate
1. Upload a resume.
2. Backend extracts readable text and identifies skills using a transparent skill dictionary.
3. Candidate sees extracted skills, available jobs, and skill-gap suggestions.
4. Candidate can see their match scores for available jobs.

### Recruiter
1. Create and manage job descriptions.
2. View all uploaded candidate profiles.
3. Match candidates to a selected job.
4. Review score, overlapping skills, missing skills, and evidence text.
5. Generate a structured first-interview question set.

## Matching pipeline
- Resume text extraction (PDF/DOCX/TXT)
- Skill phrase detection
- TF-IDF cosine similarity between resume and job text
- Skill overlap score
- Combined score with visible breakdown

The score is explainable and reproducible. It is not a validated predictor of job performance.

## Planned production components
- PostgreSQL: durable relational storage
- Redis: caching and background-job coordination
- Qdrant: vector storage for semantic retrieval
- RabbitMQ: asynchronous resume processing and interview workflows
- OpenAI: optional language-model-assisted summaries and interview questions
- Prometheus + Grafana: service metrics and dashboards

The local MVP does not require these services. `docker-compose.yml` includes the infrastructure services for future integration.
