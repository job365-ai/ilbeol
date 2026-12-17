"use client";
import { useEffect, useMemo, useState } from "react";
import { listJobs } from "./data";
import type { Job } from "./types";
import { usePos } from "./usePos";
import { km } from "./util";

export function useJobs() {
  const [jobs, setJobs] = useState<Job[] | null>(null);
  const [err, setErr] = useState("");
  const { pos, status } = usePos();
  useEffect(() => { listJobs().then(setJobs).catch((e) => setErr(e.message ?? String(e))); }, []);
  const withDist = useMemo(() => (jobs ?? []).map((j) => ({ j, d: km(pos, j) })), [jobs, pos]);
  return { jobs, withDist, pos, posStatus: status, err, loading: jobs === null && !err };
}
