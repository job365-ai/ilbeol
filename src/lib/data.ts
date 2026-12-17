"use client";
import { sb } from "./supabase";
import { SAMPLE_JOBS } from "./sample";
import type { Application, AppStatus, Job, Message, Noti } from "./types";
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

export type Profile = { name: string; phone: string; role?: string; onboarded_at?: string | null };
export async function getProfile(userId: string): Promise<Profile> {
  const c = sb()!;
  const { data, error } = await c.from("profiles").select("name,phone,role,onboarded_at").eq("id", userId).maybeSingle();
  if (error) { // 2차 SQL 실행 전이면 예전 칸만 읽음
    const r = await c.from("profiles").select("name,phone").eq("id", userId).maybeSingle();
    return { ...(r.data ?? { name: "", phone: "" }), onboarded_at: "legacy" };
  }
  return (data ?? { name: "", phone: "", onboarded_at: null }) as Profile;
}

export async function completeSignup(userId: string, f: { name: string; phone: string; role: string; location: boolean; marketing: boolean }) {
  const now = new Date().toISOString();
  const { error } = await sb()!.from("profiles").upsert({
    id: userId, name: f.name, phone: f.phone, role: f.role,
    agreed_terms_at: now, agreed_privacy_at: now,
    agreed_location_at: f.location ? now : null, agreed_marketing_at: f.marketing ? now : null,
    onboarded_at: now,
  });
  if (error) throw error;
}

export async function saveProfile(userId: string, p: { name: string; phone: string; role?: string }) {
  let { error } = await sb()!.from("profiles").upsert({ id: userId, ...p });
  if (error && p.role !== undefined) ({ error } = await sb()!.from("profiles").upsert({ id: userId, name: p.name, phone: p.phone }));
  if (error) throw error;
}

// ---- 대화방 · 계약서 · 정산 ----
export type Room = Application & { job?: Job; role: "worker" | "owner"; other: string; last?: Message };

export async function getApplication(id: number) {
  const c = sb()!;
  const { data, error } = await c.from("applications").select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const a = data as Application;
  const job = await getJob(a.job_id);
  return { ...a, job };
}

export async function myRooms(userId: string): Promise<Room[]> {
  const c = sb(); if (!c) return [];
  const mine = await myJobs(userId);
  const ids = mine.map((j) => j.id);
  const q1 = c.from("applications").select("*").eq("user_id", userId).neq("status", "cancelled");
  const q2 = ids.length ? c.from("applications").select("*").in("job_id", ids).neq("status", "cancelled") : null;
  const [r1, r2] = await Promise.all([q1, q2]);
  const apps = [...((r1.data ?? []) as Application[]), ...(((r2?.data) ?? []) as Application[])];
  if (!apps.length) return [];
  const jobIds = [...new Set(apps.map((a) => a.job_id))];
  const { data: jobs } = await c.from("jobs_with_counts").select("*").in("id", jobIds);
  const workerIds = [...new Set(apps.filter((a) => a.user_id !== userId).map((a) => a.user_id))];
  const { data: profs } = workerIds.length ? await c.from("profiles").select("id,name").in("id", workerIds) : { data: [] };
  const { data: msgs } = await c.from("messages").select("*").in("application_id", apps.map((a) => a.id)).order("created_at", { ascending: false }).limit(500);
  return apps.map((a) => {
    const job = (jobs ?? []).find((j) => j.id === a.job_id) as Job | undefined;
    const role = a.user_id === userId ? "worker" as const : "owner" as const;
    const other = role === "worker" ? (job?.company ?? "구인자") : ((profs ?? []).find((p) => p.id === a.user_id)?.name || "지원자");
    return { ...a, job, role, other, last: (msgs ?? []).find((m) => m.application_id === a.id) as Message | undefined };
  }).sort((x, y) => (y.last?.created_at ?? y.created_at).localeCompare(x.last?.created_at ?? x.created_at));
}

export async function listMessages(appId: number): Promise<Message[]> {
  const { data, error } = await sb()!.from("messages").select("*").eq("application_id", appId).order("created_at").limit(500);
  if (error) throw error;
  return (data ?? []) as Message[];
}

export async function sendMessage(appId: number, userId: string, body: string) {
  const { error } = await sb()!.from("messages").insert({ application_id: appId, sender_id: userId, body });
  if (error) throw error;
}

export async function signContract(appId: number, who: "worker" | "owner") {
  const col = who === "worker" ? "worker_signed_at" : "employer_signed_at";
  const { error } = await sb()!.from("applications").update({ [col]: new Date().toISOString() }).eq("id", appId);
  if (error) throw error;
}

export async function recordPay(appId: number, amount: number | null) {
  const { error } = await sb()!.from("applications").update({ paid_amount: amount }).eq("id", appId);
  if (error) throw error;
}

// ---- 알림 ----
export async function listNotis(userId: string) {
  const { data, error } = await sb()!.from("notifications").select("*").eq("user_id", userId).order("created_at", { ascending: false }).limit(100);
  if (error) throw error;
  return (data ?? []) as Noti[];
}
export async function unreadCount(userId: string) {
  const c = sb(); if (!c) return 0;
  const { count } = await c.from("notifications").select("id", { count: "exact", head: true }).eq("user_id", userId).is("read_at", null);
  return count ?? 0;
}
export async function markRead(userId: string, link?: string) {
  let q = sb()!.from("notifications").update({ read_at: new Date().toISOString() }).eq("user_id", userId).is("read_at", null);
  if (link) q = q.eq("link", link);
  await q;
}
