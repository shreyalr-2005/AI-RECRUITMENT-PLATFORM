"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api, Candidate, Job, JobMatch, InterviewFeedback } from "@/lib/api";
import RoleSwitch from "@/components/RoleSwitch";

export default function Profile() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [resume, setResume] = useState<File | null>(null);
  const [linkedinPdf, setLinkedinPdf] = useState<File | null>(null);
  const [githubUrl, setGithubUrl] = useState("");
  const [linkedinUrl, setLinkedinUrl] = useState("");
  const [portfolioUrl, setPortfolioUrl] = useState("");
  const [candidate, setCandidate] = useState<Candidate | null>(null);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [jobId, setJobId] = useState("");
  const [jobMatch, setJobMatch] = useState<JobMatch | null>(null);
  const [questions, setQuestions] = useState<string[]>([]);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [answer, setAnswer] = useState("");
  const [feedback, setFeedback] = useState<InterviewFeedback | null>(null);
  const [practiceMessage, setPracticeMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [interviewBusy, setInterviewBusy] = useState(false);

  useEffect(() => {
    api<Job[]>("/api/jobs").then(setJobs).catch((e) => setError(e.message));
  }, []);

  async function upload(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!resume && !linkedinPdf && !githubUrl.trim()) {
      setError("Upload a resume or LinkedIn PDF, or provide a public GitHub profile.");
      return;
    }

    setBusy(true);
    setError("");
    const form = new FormData();
    form.append("name", name);
    form.append("email", email);
    if (resume) form.append("resume", resume);
    if (linkedinPdf) form.append("linkedin_profile", linkedinPdf);
    form.append("github_url", githubUrl);
    form.append("linkedin_url", linkedinUrl);
    form.append("portfolio_url", portfolioUrl);
    try {
      setCandidate(await api<Candidate>("/api/candidates/upload", { method: "POST", body: form }));
      setJobMatch(null);
      setQuestions([]);
      setPracticeMessage("");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function checkJobMatch() {
    if (!candidate || !jobId) return;
    setError("");
    try {
      setJobMatch(await api<JobMatch>(`/api/candidates/${candidate.id}/jobs/${jobId}/match`));
    } catch (e) {
      setError((e as Error).message);
    }
  }

  async function startInterview() {
    if (!candidate || !jobId) return;
    setError("");
    setPracticeMessage("");
    setFeedback(null);
    setAnswer("");
    try {
      const result = await api<{ questions: string[] }>(
        `/api/candidates/${candidate.id}/interview/${jobId}`,
      );
      setQuestions(result.questions);
      setQuestionIndex(0);
    } catch (e) {
      setError((e as Error).message);
    }
  }

  async function submitAnswer() {
    if (!candidate || !jobId || !questions[questionIndex] || !answer.trim()) return;
    setInterviewBusy(true);
    setError("");
    try {
      const result = await api<InterviewFeedback>(
        `/api/candidates/${candidate.id}/interview/${jobId}/feedback`,
        {
          method: "POST",
          body: JSON.stringify({ question: questions[questionIndex], answer }),
        },
      );
      setFeedback(result);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setInterviewBusy(false);
    }
  }

  function nextQuestion() {
    setFeedback(null);
    setAnswer("");
    if (questionIndex + 1 < questions.length) {
      setQuestionIndex(questionIndex + 1);
    } else {
      setQuestions([]);
      setPracticeMessage("Practice interview complete. Your answers were not saved.");
    }
  }

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">hire<span>wise.</span></div>
        <nav className="nav">
          <Link href="/">Overview</Link>
          <Link href="/jobs">Jobs</Link>
          <Link href="/candidates">Candidates</Link>
          <Link className="active" href="/profile">My Profile</Link>
        </nav>
        <div className="side-note">Your skills. Your next opportunity.</div>
      </aside>
      <main className="main">
        <header className="topbar"><div /><RoleSwitch /></header>
        <div className="content">
          <div className="eyebrow">Candidate experience</div>
          <h1 className="title">Build your candidate profile</h1>
          <p className="subtitle">Import your resume and public profile details to explore relevant openings.</p>
          {error && <div className="alert">{error}</div>}
          <div className="split">
            <form className="card" onSubmit={upload}>
              <h2 style={{ marginTop: 0 }}>Create or update your profile</h2>
              <div className="field">
                <label>Full name</label>
                <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" />
              </div>
              <div className="field">
                <label>Email</label>
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
              </div>
              <div className="field">
                <label>Resume (PDF, DOCX, or TXT)</label>
                <input type="file" accept=".pdf,.docx,.txt" onChange={(e) => setResume(e.target.files?.[0] || null)} />
              </div>
              <div className="field">
                <label>LinkedIn profile export (PDF)</label>
                <input type="file" accept=".pdf" onChange={(e) => setLinkedinPdf(e.target.files?.[0] || null)} />
              </div>
              <div className="field">
                <label>Public GitHub profile URL (optional)</label>
                <input type="url" value={githubUrl} onChange={(e) => setGithubUrl(e.target.value)} placeholder="https://github.com/username" />
              </div>
              <div className="field">
                <label>LinkedIn profile URL (optional)</label>
                <input type="url" value={linkedinUrl} onChange={(e) => setLinkedinUrl(e.target.value)} placeholder="https://www.linkedin.com/in/username" />
              </div>
              <div className="field">
                <label>Portfolio URL (optional)</label>
                <input type="url" value={portfolioUrl} onChange={(e) => setPortfolioUrl(e.target.value)} placeholder="https://your-portfolio.example" />
              </div>
              <button className="btn gold" disabled={busy}>
                {busy ? "Importing..." : "Import and analyse profile"}
              </button>
              <p className="notice">
                GitHub import reads public profile and repository metadata. LinkedIn profile data must be
                exported by you as a PDF; the app does not scrape LinkedIn. Portfolio links are saved, not crawled.
              </p>
            </form>

            <div className="card">
              <h2 style={{ marginTop: 0 }}>Your profile insights</h2>
              {candidate ? (
                <>
                  <div className="candidate-row">
                    <div className="avatar">{candidate.name[0]}</div>
                    <div>
                      <b>{candidate.name}</b>
                      <div className="notice">{candidate.email || "No email provided"}</div>
                    </div>
                  </div>
                  <h3>Detected skills</h3>
                  {candidate.skills.map((skill) => <span className="skill" key={skill}>{skill}</span>)}
                  {!candidate.skills.length && <p className="notice">No skills from the current detection list were found.</p>}
                  <div className="notice" style={{ marginTop: 12 }}>
                    {candidate.github_url && <div><a href={candidate.github_url} target="_blank" rel="noreferrer">GitHub profile</a></div>}
                    {candidate.linkedin_url && <div><a href={candidate.linkedin_url} target="_blank" rel="noreferrer">LinkedIn profile</a></div>}
                    {candidate.portfolio_url && <div><a href={candidate.portfolio_url} target="_blank" rel="noreferrer">Portfolio</a></div>}
                  </div>
                </>
              ) : (
                <div className="empty">Your skills and imported profile details will appear here after import.</div>
              )}
            </div>
          </div>

          {candidate && (
            <section className="card" style={{ marginTop: 18 }}>
              <h2 style={{ marginTop: 0 }}>Check your job match</h2>
              <div className="form-grid">
                <div className="field">
                  <label>Select a role</label>
                  <select value={jobId} onChange={(e) => { setJobId(e.target.value); setJobMatch(null); }}>
                    <option value="">Choose an open role</option>
                    {jobs.map((job) => <option key={job.id} value={job.id}>{job.title}</option>)}
                  </select>
                </div>
                <div style={{ display: "flex", alignItems: "end", paddingBottom: 14 }}>
                  <button className="btn gold" type="button" disabled={!jobId} onClick={checkJobMatch}>Show my match</button>
                </div>
              </div>
              {jobMatch && (
                <>
                  <div className="score">{jobMatch.score}% job-match score</div>
                  <p className="notice">{jobMatch.summary} This is decision-support information, not an ATS decision.</p>
                  <b>Matched skills</b>
                  <div>{jobMatch.matched_skills.map((skill) => <span className="skill" key={skill}>{skill}</span>)}</div>
                  <b>Skills to develop</b>
                  <div>{jobMatch.missing_skills.map((skill) => <span className="skill" key={skill} style={{ background: "#fff4e4", color: "#9a650d" }}>{skill}</span>)}</div>
                  {!jobMatch.missing_skills.length && <p className="notice">No listed required-skill gaps were found.</p>}
                </>
              )}
            </section>
          )}

          {candidate && jobId && (
            <section className="card" style={{ marginTop: 18 }}>
              <div className="section-head" style={{ marginTop: 0 }}>
                <h2>Text interview practice</h2>
                {!questions.length && (
                  <button className="btn light" type="button" onClick={startInterview}>Start practice interview</button>
                )}
              </div>
              <p className="notice">
                Feedback uses a simple self-review rubric processed by this backend. Practice answers are never sent to an external AI service.
                Practice answers are not saved and do not affect recruiter match scores.
              </p>
              {questions.length > 0 && (
                <>
                  <p><b>Question {questionIndex + 1} of {questions.length}:</b> {questions[questionIndex]}</p>
                  <div className="field">
                    <label>Your answer</label>
                    <textarea value={answer} onChange={(e) => setAnswer(e.target.value)} rows={5} placeholder="Write your answer here..." />
                  </div>
                  {!feedback ? (
                    <button className="btn gold" type="button" disabled={!answer.trim() || interviewBusy} onClick={submitAnswer}>
                      {interviewBusy ? "Reviewing..." : "Get feedback"}
                    </button>
                  ) : (
                    <div className="alert">
                      <b>Local practice feedback</b>
                      <p>{feedback.feedback}</p>
                      <button className="btn light" type="button" onClick={nextQuestion}>
                        {questionIndex + 1 < questions.length ? "Next question" : "Finish practice"}
                      </button>
                    </div>
                  )}
                </>
              )}
              {practiceMessage && <p className="notice">{practiceMessage}</p>}
            </section>
          )}

          <div className="section-head"><h2>Explore open roles</h2></div>
          <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fit,minmax(230px,1fr))" }}>
            {jobs.map((job) => (
              <div className="card" key={job.id}>
                <span className="pill">{job.department}</span>
                <h3>{job.title}</h3>
                <p className="notice">{job.location} · {job.employment_type}</p>
                <p className="notice">{job.description.slice(0, 150)}...</p>
                <div>{job.required_skills.split(",").filter(Boolean).map((skill) => <span className="skill" key={skill}>{skill.trim()}</span>)}</div>
              </div>
            ))}
            {!jobs.length && <div className="card empty">No openings have been published yet.</div>}
          </div>
        </div>
      </main>
    </div>
  );
}
