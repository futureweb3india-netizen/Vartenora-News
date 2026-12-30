import { clearPerformanceSessionToken, ensurePerformanceSessionToken } from './performance/pointsApiClient';
import type {
  CareerDepartment,
  CareerEmploymentType,
  CareerJobApplication,
  CareerJobOpening,
  CareerWorkMode,
  JobApplicationStatus,
} from './careersEngine';
import type { UserRole } from '../types/user';

export const CAREERS_EVENT_NAME = 'vartenora_careers_updated';

const notifyCareersUpdated = () => {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(CAREERS_EVENT_NAME));
  }
};

export interface PublicCareersPayload {
  jobs: CareerJobOpening[];
  departments: Record<CareerDepartment, { labelHi: string; labelEn: string; descHi: string }>;
  totalOpenings: number;
  notificationEmail: string;
}

export interface SubmitApplicationInput {
  jobId: string;
  applicantName: string;
  applicantEmail: string;
  applicantPhone: string;
  state: string;
  district: string;
  blockOrCity?: string;
  experienceYears?: string;
  currentRole?: string;
  expectedCompensation?: string;
  portfolioOrResumeUrl?: string;
  coverNote?: string;
  languages?: string;
  availability?: string;
}

export interface SubmitApplicationResponse {
  application: CareerJobApplication;
  referenceNo: string;
  emailDispatchMode: 'smtp_sent' | 'logged_for_admin';
  notificationTargetEmail: string;
}

export interface AdminCareersOverviewPayload {
  jobs: CareerJobOpening[];
  applications: CareerJobApplication[];
  counts: {
    totalApps: number;
    newApps: number;
    shortlisted: number;
    interview: number;
    hired: number;
    openJobs: number;
  };
  notificationEmail: string;
  emailConfigured: boolean;
}

export interface CreateJobInput {
  titleHi: string;
  titleEn?: string;
  department: CareerDepartment;
  workMode: CareerWorkMode;
  employmentType: CareerEmploymentType;
  location: string;
  openingsCount: number;
  compensation: string;
  experience: string;
  summaryHi: string;
  whyNeededHi?: string;
  responsibilities: string;
  requirements: string;
  growthPath?: string;
  isFeatured?: boolean;
}

const careersFetch = async <T>(
  path: string,
  options: RequestInit = {},
  auth?: { uid: string; role: UserRole },
  isRetry = false
): Promise<T> => {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };

  if (auth) {
    const token = await ensurePerformanceSessionToken(auth.uid, auth.role);
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`/api/careers${path}`, { ...options, headers });
  if (res.status === 401 && auth && !isRetry) {
    clearPerformanceSessionToken();
    return careersFetch<T>(path, options, auth, true);
  }
  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(payload.message || payload.error || `Request failed (${res.status})`);
  }
  return payload as T;
};

export const fetchPublicCareerJobs = (): Promise<PublicCareersPayload> =>
  careersFetch<PublicCareersPayload>('/jobs');

export const submitCareerApplication = async (
  input: SubmitApplicationInput
): Promise<SubmitApplicationResponse> => {
  const result = await careersFetch<SubmitApplicationResponse>('/apply', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  notifyCareersUpdated();
  return result;
};

export const fetchAdminCareersOverview = (auth: {
  uid: string;
  role: UserRole;
}): Promise<AdminCareersOverviewPayload> =>
  careersFetch<AdminCareersOverviewPayload>('/admin/overview', {}, auth);

export const createAdminCareerJob = async (
  input: CreateJobInput,
  auth: { uid: string; role: UserRole }
): Promise<{ job: CareerJobOpening }> => {
  const res = await careersFetch<{ job: CareerJobOpening }>(
    '/admin/jobs',
    { method: 'POST', body: JSON.stringify(input) },
    auth
  );
  notifyCareersUpdated();
  return res;
};

export const updateAdminCareerJob = async (
  id: string,
  patch: { isOpen?: boolean; openingsCount?: number; isFeatured?: boolean },
  auth: { uid: string; role: UserRole }
): Promise<{ job: CareerJobOpening }> => {
  const res = await careersFetch<{ job: CareerJobOpening }>(
    `/admin/jobs/${encodeURIComponent(id)}`,
    { method: 'PATCH', body: JSON.stringify(patch) },
    auth
  );
  notifyCareersUpdated();
  return res;
};

export const updateAdminCareerApplication = async (
  id: string,
  patch: { status?: JobApplicationStatus; hrNote?: string },
  auth: { uid: string; role: UserRole }
): Promise<{ application: CareerJobApplication }> => {
  const res = await careersFetch<{ application: CareerJobApplication }>(
    `/admin/applications/${encodeURIComponent(id)}`,
    { method: 'PATCH', body: JSON.stringify(patch) },
    auth
  );
  notifyCareersUpdated();
  return res;
};

export const updateAdminCareerSettings = async (
  notificationEmail: string,
  auth: { uid: string; role: UserRole }
): Promise<{ notificationEmail: string }> => {
  const res = await careersFetch<{ notificationEmail: string }>(
    '/admin/settings',
    { method: 'PATCH', body: JSON.stringify({ notificationEmail }) },
    auth
  );
  notifyCareersUpdated();
  return res;
};
