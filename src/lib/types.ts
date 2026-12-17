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
};
