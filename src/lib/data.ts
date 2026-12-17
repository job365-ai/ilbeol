"use client";
import { sb } from "./supabase";
import { SAMPLE_JOBS } from "./sample";
import type { Application, AppStatus, Job } from "./types";
import { localDate } from "./util";

export async function listJobs(): Promise<Job[]> {
  const c = sb();
  if (!c) return SAMPLE_JOBS;
  const { data, error } = await c.from("jobs_with_counts").select("*")
    .gte("work_date", localDate(0)).eq("closed", false)
    .order("work_date").limit(500);
  if (error) throw error;
  return (data ?? []) as Job[];
}

export async function getJob(id: number): Promise<Job | null> {
  const c = sb();
  if (!c) return SAMPLE_JOBS.find((j) => j.id === id) ?? null;
  const { data, error } = await c.from("jobs_with_counts").select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  return data as Job | null;
}

export type NewJob = Omit<Job, "id" | "applied_count" | "owner_id" | "created_at" | "closed">;
export async function createJob(j: NewJob, ownerId: string) {
  const c = sb();
  if (!c) throw new Error("Supabase가 연결되지 않았습니다.");
  const { data, error } = await c.from("jobs").insert({ ...j, owner_id: ownerId }).select("id").single();
  if (error) throw error;
  return data.id as number;
}

export async function jobContact(id: number): Promise<string> {
  const c = sb(); if (!c) return "";
  const { data } = await c.rpc("job_contact", { p_job: id });
  return (data as string | null) ?? "";
}

export async function setJobClosed(id: number, closed: boolean) {
  const { error } = await sb()!.from("jobs").update({ closed }).eq("id", id);
  if (error) throw error;
}

export async function myApplication(jobId: number, userId: string): Promise<Application | null> {
  const c = sb(); if (!c) return null;
  const { data } = await c.from("applications").select("*").eq("job_id", jobId).eq("user_id", userId).maybeSingle();
  return data as Application | null;
}

export async function apply(jobId: number, userId: string, message: string) {
  const c = sb()!;
  const prev = await myApplication(jobId, userId);
  if (prev) {
    const { error } = await c.from("applications").update({ status: "applied", message }).eq("id", prev.id);
    if (error) throw error;
  } else {
    const { error } = await c.from("applications").insert({ job_id: jobId, user_id: userId, message });
    if (error) throw error;
  }
}

export async function setAppStatus(appId: number, status: AppStatus) {
  const { error } = await sb()!.from("applications").update({ status }).eq("id", appId);
  if (error) throw error;
}

export async function myApplications(userId: string) {
  const c = sb(); if (!c) return [];
  const { data, error } = await c.from("applications").select("*").eq("user_id", userId).order("created_at", { ascending: false });
  if (error) throw error;
  const apps = (data ?? []) as Application[];
  if (!apps.length) return [];
  const { data: jobs } = await c.from("jobs_with_counts").select("*").in("id", apps.map((a) => a.job_id));
  return apps.map((a) => ({ ...a, job: (jobs ?? []).find((j) => j.id === a.job_id) as Job | undefined }));
}

export async function myJobs(userId: string) {
  const c = sb(); if (!c) return [];
  const { data, error } = await c.from("jobs_with_counts").select("*").eq("owner_id", userId).order("work_date", { ascending: false });
  if (error) throw error;
  return (data ?? []) as Job[];
}

export type Applicant = Application & { profile?: { name: string; phone: string } };
export async function applicantsFor(jobId: number): Promise<Applicant[]> {
  const c = sb()!;
  const { data, error } = await c.from("applications").select("*").eq("job_id", jobId).order("created_at");
  if (error) throw error;
  const apps = (data ?? []) as Application[];
  if (!apps.length) return [];
  const { data: profs } = await c.from("profiles").select("id,name,phone").in("id", apps.map((a) => a.user_id));
  return apps.map((a) => ({ ...a, profile: (profs ?? []).find((p) => p.id === a.user_id) }));
}

export async function getProfile(userId: string) {
  const { data } = await sb()!.from("profiles").select("name,phone").eq("id", userId).maybeSingle();
  return (data ?? { name: "", phone: "" }) as { name: string; phone: string };
}

export async function saveProfile(userId: string, p: { name: string; phone: string }) {
  const { error } = await sb()!.from("profiles").upsert({ id: userId, ...p });
  if (error) throw error;
}
