"use client";

import { usePathname, useRouter } from "next/navigation";

export default function RoleSwitch() {
  const router = useRouter();
  const pathname = usePathname();
  const role = pathname === "/profile" ? "Candidate" : "Recruiter";

  function changeRole(nextRole: string) {
    localStorage.setItem("role", nextRole);
    router.push(nextRole === "Candidate" ? "/profile" : "/");
  }

  return (
    <select
      className="role"
      aria-label="Switch role"
      value={role}
      onChange={(event) => changeRole(event.target.value)}
    >
      <option>Recruiter</option>
      <option>Candidate</option>
    </select>
  );
}
