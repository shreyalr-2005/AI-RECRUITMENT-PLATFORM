"use client";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { api, Candidate, Job, Match } from "@/lib/api";
import RoleSwitch from "@/components/RoleSwitch";

export default function Candidates() {
  return (
    <Suspense fallback={<div className="card">Loading candidates...</div>}>
      <CandidatesPage />
    </Suspense>
  );
}

function CandidatesPage() {
  const params = useSearchParams();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [people, setPeople] = useState<Candidate[]>([]);
  const [jobId, setJobId] = useState(params.get("job") || "");
  const [search, setSearch] = useState("");
  const [matches, setMatches] = useState<Match[]>([]);
  const [compareIds, setCompareIds] = useState<number[]>([]);
  const [questions, setQuestions] = useState<string[]>([]);
  const [questionCandidate, setQuestionCandidate] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([api<Job[]>("/api/jobs"), api<Candidate[]>("/api/candidates")])
      .then(([jobList, candidateList]) => {
        setJobs(jobList);
        setPeople(candidateList);
      })
      .catch((e) => setError(e.message));
  }, []);

  async function run() {
    if (!jobId) return;
    setError("");
    const query = search.trim() ? `?q=${encodeURIComponent(search.trim())}` : "";
    try {
      setMatches(await api<Match[]>(`/api/jobs/${jobId}/matches${query}`));
      setCompareIds([]);
      setQuestions([]);
    } catch (e) {
      setError((e as Error).message);
    }
  }

  function toggleCompare(candidateId: number) {
    setCompareIds((current) => current.includes(candidateId)
      ? current.filter((id) => id !== candidateId)
      : current.length < 2 ? [...current, candidateId] : current);
  }

  async function makeQuestions(candidate: Match) {
    if (!jobId) return;
    setError("");
    setQuestionCandidate(candidate.name);
    try {
      const result = await api<{ questions: string[] }>(
        `/api/candidates/${candidate.id}/interview/${jobId}`,
      );
      setQuestions(result.questions);
    } catch (e) {
      setError((e as Error).message);
    }
  }

  const compared = matches.filter((candidate) => compareIds.includes(candidate.id));

  return (
    <Layout>
      <div className="eyebrow">Talent pool</div>
      <h1 className="title">Candidates</h1>
      <p className="subtitle">Search resumes, compare job-related evidence, and prepare interviews.</p>
      {error && <div className="alert">{error}</div>}

      <div className="card">
        <div className="form-grid">
          <div className="field">
            <label>Select job to match</label>
            <select
              value={jobId}
              onChange={(e) => {
                setJobId(e.target.value);
                setMatches([]);
                setCompareIds([]);
                setQuestions([]);
              }}
            >
              <option value="">Choose a job</option>
              {jobs.map((job) => <option key={job.id} value={job.id}>{job.title}</option>)}
            </select>
          </div>
          <div className="field">
            <label>Search resume content (optional)</label>
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="e.g. React, APIs, project leadership"
            />
          </div>
        </div>
        <button className="btn gold" disabled={!jobId} onClick={run}>✦ Find and rank candidates</button>
        <p className="notice">
          Ranking uses TF-IDF text similarity and required-skill coverage, not embeddings or an LLM.
          No fairness audit is performed. Scores are decision support only and must not be used as automatic hiring decisions.
        </p>
      </div>

      {matches.length > 0 && (
        <>
          <div className="section-head">
            <h2>Ranked matches</h2>
            <span className="pill">{matches.length} profiles</span>
          </div>
          <p className="notice">Select up to two candidates to compare their job-related evidence side by side.</p>
          {compared.length > 0 && (
            <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fit,minmax(280px,1fr))" }}>
              {compared.map((candidate) => (
                <div className="card" key={candidate.id}>
                  <h3>{candidate.name}</h3>
                  <div className="score">{candidate.score}% job match</div>
                  <p className="notice">{candidate.summary}</p>
                  <b>Matched skills</b>
                  <div>{candidate.matched_skills.map((skill) => <span className="skill" key={skill}>{skill}</span>)}</div>
                  <b>Skill gaps</b>
                  <div>{candidate.missing_skills.map((skill) => <span className="skill" key={skill} style={{ background: "#fff4e4", color: "#9a650d" }}>{skill}</span>)}</div>
                </div>
              ))}
            </div>
          )}

          <div className="grid">
            {matches.map((candidate) => (
              <div className="card" key={candidate.id}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
                  <div>
                    <h3 style={{ margin: "0 0 5px" }}>{candidate.name}</h3>
                    <p className="notice">{candidate.email || "No email provided"} · {candidate.resume_filename}</p>
                  </div>
                  <div className="score">{candidate.score}% match</div>
                </div>
                <label style={{ display: "inline-flex", alignItems: "center", gap: 7, margin: "8px 0" }}>
                  <input
                    type="checkbox"
                    checked={compareIds.includes(candidate.id)}
                    disabled={compareIds.length >= 2 && !compareIds.includes(candidate.id)}
                    onChange={() => toggleCompare(candidate.id)}
                  />
                  Compare
                </label>
                {search.trim() && candidate.search_relevance !== undefined && (
                  <p className="notice">Resume text relevance to search: {candidate.search_relevance}%</p>
                )}
                <div className="grid" style={{ gridTemplateColumns: "1fr 1fr", margin: "15px 0" }}>
                  <div>
                    <small>Text relevance · {candidate.semantic_similarity}%</small>
                    <div className="progress"><span style={{ width: `${candidate.semantic_similarity}%` }} /></div>
                  </div>
                  <div>
                    <small>Skill coverage · {candidate.skill_coverage}%</small>
                    <div className="progress"><span style={{ width: `${candidate.skill_coverage}%` }} /></div>
                  </div>
                </div>
                <p className="notice">{candidate.summary}</p>
                <div>
                  <b style={{ fontSize: 12 }}>Matched skills</b><br />
                  {candidate.matched_skills.map((skill) => <span className="skill" key={skill}>{skill}</span>)}
                  {!candidate.matched_skills.length && <span className="notice">No direct skill overlap detected.</span>}
                </div>
                <div style={{ marginTop: 10 }}>
                  <b style={{ fontSize: 12 }}>Skill gaps</b><br />
                  {candidate.missing_skills.map((skill) => (
                    <span className="skill" key={skill} style={{ background: "#fff4e4", color: "#9a650d" }}>{skill}</span>
                  ))}
                </div>
                <button className="btn light" style={{ marginTop: 15 }} onClick={() => makeQuestions(candidate)}>
                  Generate interview questions
                </button>
              </div>
            ))}
          </div>
        </>
      )}

      {questions.length > 0 && (
        <div className="card" style={{ marginTop: 18 }}>
          <h3>Interview questions for {questionCandidate}</h3>
          <ol style={{ lineHeight: 2 }}>{questions.map((question, index) => <li key={index}>{question}</li>)}</ol>
          <p className="notice">These are structured practice prompts, not an automated candidate evaluation.</p>
        </div>
      )}

      <div className="section-head">
        <h2>All candidate profiles</h2>
        <span className="pill">{people.length} candidates</span>
      </div>
      <div className="card table-wrap">
        <table className="table">
          <thead><tr><th>Name</th><th>Email</th><th>Resume / profile</th><th>Detected skills</th></tr></thead>
          <tbody>
            {people.map((person) => (
              <tr key={person.id}>
                <td><b>{person.name}</b></td>
                <td>{person.email || "—"}</td>
                <td>
                  {person.resume_filename || "Profile import"}
                  {person.github_url && <div><a href={person.github_url} target="_blank" rel="noreferrer">GitHub</a></div>}
                </td>
                <td>{person.skills.slice(0, 4).map((skill) => <span className="skill" key={skill}>{skill}</span>)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!people.length && <div className="empty">No candidates yet. Add a profile in My Profile.</div>}
      </div>
    </Layout>
  );
}

function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">hire<span>wise.</span></div>
        <nav className="nav">
          <Link href="/">Overview</Link>
          <Link href="/jobs">Jobs</Link>
          <Link className="active" href="/candidates">Candidates</Link>
          <Link href="/profile">My Profile</Link>
        </nav>
        <div className="side-note">Fair, evidence-led hiring support</div>
      </aside>
      <main className="main">
        <header className="topbar"><div /><RoleSwitch /></header>
        <div className="content">{children}</div>
      </main>
    </div>
  );
}
