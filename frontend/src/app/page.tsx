"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api, Candidate, Job } from "@/lib/api";
import {
  ArrowUpRight,
  BriefcaseBusiness,
  FileSearch,
  LayoutDashboard,
  Sparkles,
  UserRound,
  Users,
} from "lucide-react";
import RoleSwitch from "@/components/RoleSwitch";

const nav = [
  ["Overview", "/", LayoutDashboard],
  ["Jobs", "/jobs", BriefcaseBusiness],
  ["Candidates", "/candidates", Users],
  ["My Profile", "/profile", UserRound],
] as const;

export default function Home() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [error, setError] = useState("");
  const [greeting, setGreeting] = useState("Welcome");

  useEffect(() => {
    const hour = new Date().getHours();
    setGreeting(hour >= 5 && hour < 12 ? "Good morning" : hour >= 12 && hour < 17
      ? "Good afternoon" : hour >= 17 && hour < 21 ? "Good evening" : "Good night");
    Promise.all([api<Job[]>("/api/jobs"), api<Candidate[]>("/api/candidates")])
      .then(([jobList, candidateList]) => {
        setJobs(jobList);
        setCandidates(candidateList);
      })
      .catch((e) => setError(e.message));
  }, []);

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">hire<span>wise.</span></div>
        <nav className="nav">
          {nav.map(([label, href, Icon]) => (
            <Link className={href === "/" ? "active" : ""} href={href} key={href}>
              <Icon size={17} style={{ verticalAlign: "middle", marginRight: 10 }} />
              {label}
            </Link>
          ))}
        </nav>
        <div className="side-note">Evidence-led recruitment<br />Decision support, not decisions</div>
      </aside>
      <main className="main">
        <header className="topbar"><div /><RoleSwitch /></header>
        <div className="content">
          <div className="eyebrow">Recruitment overview</div>
          <h1 className="title">{greeting} 👋</h1>
          <p className="subtitle">Review open roles and job-related candidate evidence.</p>
          {error && <div className="alert">Could not connect to API: {error}. Start the backend on port 8000.</div>}

          <div className="grid stats">
            <div className="card">
              <div className="stat-label">Active jobs</div>
              <div className="stat-value">{jobs.length}</div>
              <div className="stat-foot">Manage open roles</div>
            </div>
            <div className="card">
              <div className="stat-label">Candidates</div>
              <div className="stat-value">{candidates.length}</div>
              <div className="stat-foot">Profiles in your talent pool</div>
            </div>
            <div className="card">
              <div className="stat-label">Job matching</div>
              <div className="stat-value">Ready</div>
              <div className="stat-foot">TF-IDF text + listed skills</div>
            </div>
            <div className="card">
              <div className="stat-label">Interview practice</div>
              <div className="stat-value">On</div>
              <div className="stat-foot">Structured prompts and local rubric</div>
            </div>
          </div>

          <div className="section-head"><h2>Quick actions</h2></div>
          <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))" }}>
            <Link href="/jobs" className="card" style={{ textDecoration: "none", color: "inherit" }}>
              <BriefcaseBusiness color="#7250bd" />
              <h3>Create a job</h3>
              <p className="notice">Write a role description and define required skills.</p>
              <span className="pill">Jobs <ArrowUpRight size={12} /></span>
            </Link>
            <Link href="/profile" className="card" style={{ textDecoration: "none", color: "inherit" }}>
              <FileSearch color="#7250bd" />
              <h3>Import a profile</h3>
              <p className="notice">Add a resume, public GitHub details, or LinkedIn PDF.</p>
              <span className="pill">Candidate portal <ArrowUpRight size={12} /></span>
            </Link>
            <Link href="/candidates" className="card" style={{ textDecoration: "none", color: "inherit" }}>
              <Sparkles color="#7250bd" />
              <h3>Find job matches</h3>
              <p className="notice">Search resumes and compare job-related evidence.</p>
              <span className="pill">Candidate matching <ArrowUpRight size={12} /></span>
            </Link>
          </div>

          <div className="section-head">
            <h2>Recent candidates</h2>
            <Link href="/candidates" className="pill">View all</Link>
          </div>
          <div className="card table-wrap">
            <table className="table">
              <thead><tr><th>Candidate</th><th>Resume / profile</th><th>Skills detected</th></tr></thead>
              <tbody>
                {candidates.slice(0, 5).map((candidate) => (
                  <tr key={candidate.id}>
                    <td>
                      <div className="candidate-row">
                        <div className="avatar">{candidate.name.slice(0, 1).toUpperCase()}</div>
                        <b>{candidate.name}</b>
                      </div>
                    </td>
                    <td>{candidate.resume_filename || (candidate.github_url ? "GitHub profile" : "Profile import")}</td>
                    <td>{candidate.skills.slice(0, 3).map((skill) => <span className="skill" key={skill}>{skill}</span>)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!candidates.length && <div className="empty">No candidate profiles yet. Add one from My Profile.</div>}
          </div>
          <p className="notice" style={{ marginTop: 22 }}>
            Match scores are explainable decision-support signals, not an ATS decision or fairness audit.
            Review evidence using job-related criteria; never use scores for automatic rejection.
          </p>
        </div>
      </main>
    </div>
  );
}
