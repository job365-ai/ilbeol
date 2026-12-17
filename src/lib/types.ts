export type Job = {
  id: number;
  owner_id?: string;
  title: string;
  company: string;
  category: string;
  pay: number;
  pay_type: "일급" | "시급";
  work_date: string; // YYYY-MM-DD
  time_text: string;
  address: string;
  lat: number;
  lng: number;
  need: number;
  tags: string[];
  urgent: boolean;
  description: string;
  contact?: string;
  closed?: boolean;
  applied_count: number;
  break_text?: string;
  pay_method?: string;
  created_at?: string;
};

export type AppStatus = "applied" | "confirmed" | "rejected" | "done" | "cancelled";

export type Application = {
  id: number;
  job_id: number;
  user_id: string;
  status: AppStatus;
  message: string;
  created_at: string;
  contract?: Contract | null;
  employer_signed_at?: string | null;
  worker_signed_at?: string | null;
  paid_amount?: number | null;
  paid_at?: string | null;
};

export type Contract = {
  company: string; worker_name: string; worker_phone: string;
  work_date: string; time_text: string; break_text: string;
  address: string; duty: string; description: string;
  pay: number; pay_type: string; pay_method: string; made_at: string;
};

export type Message = { id: number; application_id: number; sender_id: string; body: string; created_at: string };
export type Noti = { id: number; title: string; body: string; link: string; read_at: string | null; created_at: string };
