const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API}${path}`, { ...options, headers: { ...(options.body instanceof FormData ? {} : { "Content-Type": "application/json" }), ...options.headers }, cache: "no-store" });
  if (!res.ok) { const data = await res.json().catch(() => ({})); throw new Error(data.detail || "Request failed"); }
  return res.json();
}
export type Job = { id:number; title:string; department:string; location:string; employment_type:string; description:string; required_skills:string };
export type Candidate = {
  id:number;
  name:string;
  email:string;
  resume_filename:string;
  skills:string[];
  github_url?:string;
  linkedin_url?:string;
  portfolio_url?:string;
};
export type Match = Candidate & {
  score:number;
  semantic_similarity:number;
  skill_coverage:number;
  matched_skills:string[];
  missing_skills:string[];
  summary:string;
  search_relevance?:number;
};
export type JobMatch = Omit<Match, "id" | "name" | "email" | "resume_filename" | "skills"> & {
  job_id:number;
  job_title:string;
};
export type InterviewFeedback = {
  mode:"offline_rubric";
  feedback:string;
  question:string;
};
