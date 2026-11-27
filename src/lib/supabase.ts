import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://ouigbkolkigqtwuhmkfm.supabase.co';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_ZHWdEg8BHfUGsgEqeKHmrQ_5UmY78ZQ';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type UserRole = 'admin' | 'hr' | 'team_leader' | 'employee' | 'intern';

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  phone: string;
  role: UserRole;
  department: string;
  designation: string;
  avatar_url: string;
  employee_code: string;
  employment_type: 'intern' | 'full_time' | 'part_time' | 'contract';
  status: 'onboarding' | 'active' | 'offboarding' | 'completed' | 'terminated';
  join_date: string;
  end_date: string | null;
  stipend_or_ctc: string;
  team_id: string | null;
  skills: string[];
  qualifications: Record<string, string>;
  bio: string;
  created_at: string;
}

export interface JobPosting {
  id: string;
  title: string;
  slug: string;
  department: string;
  employment_type: 'Internship' | 'Full-Time' | 'Part-Time' | 'Contract';
  work_mode: 'Remote' | 'Hybrid' | 'On-Site';
  location: string;
  stipend_or_salary: string;
  duration: string;
  openings_count: number;
  description: string;
  responsibilities: string[];
  requirements: string[];
  perks: string[];
  is_active: boolean;
  created_at: string;
}

export interface JobApplication {
  id: string;
  application_code: string;
  job_id: string | null;
  full_name: string;
  email: string;
  phone: string;
  college_or_company: string;
  highest_qualification: string;
  graduation_year: string;
  cgpa_or_score: string;
  skills: string[];
  portfolio_url: string;
  linkedin_url: string;
  cover_note: string;
  resume_url: string;
  photo_url: string;
  qualification_doc_url: string;
  stage: 'applied' | 'screening' | 'interview' | 'selected' | 'offer_sent' | 'onboarded' | 'rejected';
  interview_date: string | null;
  reviewer_notes: string;
  converted_user_id: string | null;
  created_at: string;
  job_postings?: { title: string; department: string; employment_type: string } | null;
}

export interface AttendanceLog {
  id: string;
  user_id: string;
  work_date: string;
  punch_in: string;
  punch_out: string | null;
  total_minutes: number;
  work_mode: 'Remote' | 'Office' | 'Hybrid';
  status: 'present' | 'half_day' | 'late' | 'on_leave' | 'absent';
  daily_note: string;
  location_label: string;
}

export interface GeneratedDocument {
  id: string;
  user_id: string | null;
  doc_type: 'offer_letter' | 'appointment_letter' | 'internship_certificate' | 'experience_letter' | 'relieving_letter' | 'nda';
  certificate_code: string;
  recipient_name: string;
  recipient_email: string;
  role_title: string;
  department: string;
  start_date: string | null;
  end_date: string | null;
  stipend_or_ctc: string;
  performance_grade: string;
  project_summary: string;
  issued_at: string;
  email_sent: boolean;
  pdf_url: string;
}

export async function uploadToBucket(
  bucket: 'hmorix-avatars' | 'hmorix-documents' | 'hmorix-certificates' | 'hmorix-tasks',
  folder: string,
  file: File
): Promise<{ path: string; publicUrl: string }> {
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const filePath = `${folder}/${Date.now()}-${safeName}`;
  const { error } = await supabase.storage.from(bucket).upload(filePath, file, {
    cacheControl: '3600',
    upsert: true
  });
  if (error) throw error;
  const { data } = supabase.storage.from(bucket).getPublicUrl(filePath);
  return { path: filePath, publicUrl: data.publicUrl };
}
