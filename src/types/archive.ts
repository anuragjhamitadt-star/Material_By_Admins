export type Specialization =
  | 'CSE - AI & Analytics'
  | 'CSE - AI & Edge Computing'
  | 'CSE - Cloud Computing'
  | 'CSE - Cyber Security & Forensics'
  | 'CSE - Core';

export const SPECIALIZATIONS: Specialization[] = [
  'CSE - AI & Analytics',
  'CSE - AI & Edge Computing',
  'CSE - Cloud Computing',
  'CSE - Cyber Security & Forensics',
  'CSE - Core',
];

export const SEMESTERS = [1, 2, 3, 4, 5, 6, 7, 8] as const;

export type ResourceCategory = 'notes' | 'syllabus' | 'pyqs' | 'admin_materials';

export type ResourceKind = 'pdf' | 'youtube' | 'link';

export const CATEGORY_LABELS: Record<ResourceCategory, string> = {
  notes: 'Notes',
  syllabus: 'Syllabus',
  pyqs: 'PYQs',
  admin_materials: 'Materials by Admins',
};

export interface Subject {
  id: string;
  name: string;
  code: string;
  credits: number;
  semester: number;
  specializations: string[];
  description: string;
  resourceCount: number;
  createdByUid?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
  isPreview?: boolean;
}

export interface ResourceItem {
  id: string;
  subjectId: string;
  category: ResourceCategory;
  kind: ResourceKind;
  title: string;
  description: string;
  year?: string;
  examType?: string;
  unit?: string;
  fileName?: string;
  fileSizeBytes?: number;
  pageCount?: number;
  chunkCount?: number;
  externalUrl?: string;
  youtubeId?: string;
  authorLabel?: string;
  isSample?: boolean;
  uploadedByUid?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AdminProfile {
  id: string;
  order: number;
  name: string;
  role: string;
  branch: string;
  year: string;
  bio: string;
  publicEmail?: string;
  contactHandle?: string;
  linkedinUrl?: string;
  githubUrl?: string;
  photoData?: string;
  updatedByUid?: string;
  updatedAt?: unknown;
}

export interface AdminRoleRecord {
  uid: string;
  email: string;
  displayName: string;
  role: 'owner' | 'admin';
  addedByUid: string;
  createdAt?: unknown;
}

export type ActivePage = 'welcome' | 'materials' | 'admins' | 'support' | 'admin-panel';

export function extractYouTubeId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
    return trimmed;
  }

  try {
    const url = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
    const host = url.hostname.replace(/^www\./, '');

    if (host === 'youtu.be') {
      const id = url.pathname.split('/').filter(Boolean)[0];
      return id && /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }

    if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
      const v = url.searchParams.get('v');
      if (v && /^[a-zA-Z0-9_-]{11}$/.test(v)) return v;

      const segments = url.pathname.split('/').filter(Boolean);
      const embedIndex = segments.findIndex((s) => s === 'embed' || s === 'shorts' || s === 'live');
      if (embedIndex >= 0 && segments[embedIndex + 1]) {
        const candidate = segments[embedIndex + 1];
        if (/^[a-zA-Z0-9_-]{11}$/.test(candidate)) return candidate;
      }
    }
  } catch {
    return null;
  }

  return null;
}

export function slugifyId(input: string): string {
  const cleaned = input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  return cleaned || `item-${Date.now()}`;
}

export function formatBytes(bytes?: number): string {
  if (!bytes || bytes <= 0) return 'Generated PDF';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function sanitizeFileName(name: string): string {
  return name.replace(/[^a-zA-Z0-9._\- ]+/g, '_').replace(/\s+/g, '_').slice(0, 100);
}

export const PRIMARY_ADMIN_EMAIL = 'anuragkumarmit@gmail.com';
