import { FormEvent, useEffect, useState } from 'react';
import { Check, Copy, Loader2, LogOut, Pencil, Plus, Trash2, Upload } from 'lucide-react';
import { User } from 'firebase/auth';
import {
  AdminProfile,
  AdminRoleRecord,
  CATEGORY_LABELS,
  PRIMARY_ADMIN_EMAIL,
  ResourceCategory,
  ResourceKind,
  SEMESTERS,
  SPECIALIZATIONS,
  Subject,
  extractYouTubeId,
} from '../types/archive';
import {
  MAX_PDF_UPLOAD_BYTES,
  addAuthorizedAdmin,
  createOrUpdateSubject,
  deleteSubjectAndChildren,
  fetchAuthorizedAdmins,
  removeAuthorizedAdmin,
  saveAdminProfile,
  deleteAdminProfile,
  uploadResource,
} from '../lib/firestoreService';

type AdminTab = 'upload' | 'subjects' | 'profiles' | 'access';

interface AdminPanelProps {
  user: User | null;
  isAdmin: boolean;
  subjects: Subject[];
  profiles: AdminProfile[];
  initialTab?: AdminTab;
  preselectedSubjectId?: string;
  preselectedCategory?: ResourceCategory;
  onSignIn: () => void;
  onSignOut: () => void;
  onRefreshData: () => Promise<void>;
}

const INPUT_CLS =
  'w-full bg-white dark:bg-[#0E1116] border border-[#C9C2B6] dark:border-[#343C4A] rounded-md px-3.5 py-2.5 text-sm text-[#191715] dark:text-[#F1EFEA] placeholder:text-[#9C968D] dark:placeholder:text-[#6B7482] focus:border-[#1D3B6E] dark:focus:border-[#6B93D6] focus:outline-none';

export function AdminPanel({
  user,
  isAdmin,
  subjects,
  profiles,
  initialTab = 'upload',
  preselectedSubjectId,
  preselectedCategory,
  onSignIn,
  onSignOut,
  onRefreshData,
}: AdminPanelProps) {
  const isUsingPreviewData = false;
  const [tab, setTab] = useState<AdminTab>(initialTab);
  const [busy, setBusy] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [copiedUid, setCopiedUid] = useState(false);

  // Subject form state
  const [editingSubjectId, setEditingSubjectId] = useState<string | null>(null);
  const [subName, setSubName] = useState('');
  const [subCode, setSubCode] = useState('');
  const [subCredits, setSubCredits] = useState('4');
  const [subSemester, setSubSemester] = useState('1');
  const [subSpecs, setSubSpecs] = useState<string[]>(['CSE - Core']);
  const [subDesc, setSubDesc] = useState('');

  // Resource upload form state
  const [resSubjectId, setResSubjectId] = useState(preselectedSubjectId || subjects[0]?.id || '');
  const [resCategory, setResCategory] = useState<ResourceCategory>(preselectedCategory || 'notes');
  const [resKind, setResKind] = useState<ResourceKind>('pdf');
  const [resTitle, setResTitle] = useState('');
  const [resDesc, setResDesc] = useState('');
  const [resYear, setResYear] = useState('2026');
  const [resExamType, setResExamType] = useState('End-Sem');
  const [resUnit, setResUnit] = useState('');
  const [resAuthor, setResAuthor] = useState('TheOGAdmins Team');
  const [resExternalUrl, setResExternalUrl] = useState('');
  const [resYouTubeInput, setResYouTubeInput] = useState('');
  const [resFile, setResFile] = useState<File | null>(null);

  // Profiles editor state
  const [editableProfiles, setEditableProfiles] = useState<AdminProfile[]>(profiles);

  // Admin roles list
  const [adminRoles, setAdminRoles] = useState<AdminRoleRecord[]>([]);
  const [newAdminUid, setNewAdminUid] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminName, setNewAdminName] = useState('');

  useEffect(() => {
    setEditableProfiles(profiles);
  }, [profiles]);

  useEffect(() => {
    if (preselectedSubjectId) setResSubjectId(preselectedSubjectId);
    if (preselectedCategory) setResCategory(preselectedCategory);
  }, [preselectedSubjectId, preselectedCategory]);

  useEffect(() => {
    if (initialTab) setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (!resSubjectId && subjects.length > 0 && !isUsingPreviewData) {
      setResSubjectId(subjects[0].id);
    }
  }, [subjects, resSubjectId, isUsingPreviewData]);

  useEffect(() => {
    if (isAdmin && tab === 'access') {
      void fetchAuthorizedAdmins()
        .then(setAdminRoles)
        .catch(() => setAdminRoles([]));
    }
  }, [isAdmin, tab]);

  const parsedYouTubeId = extractYouTubeId(resYouTubeInput);
  const isPrimaryOwner = user?.email?.toLowerCase() === PRIMARY_ADMIN_EMAIL.toLowerCase();

  const handleCopyUid = async () => {
    if (!user?.uid) return;
    await navigator.clipboard.writeText(user.uid);
    setCopiedUid(true);
    setTimeout(() => setCopiedUid(false), 2000);
  };

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-5 py-20 text-center">
        <p className="font-mono text-xs text-[#1D3B6E] dark:text-[#6B93D6] mb-3">
          Private Admin Portal · TheOGAdmins
        </p>
        <h1 className="font-display text-3xl font-semibold text-[#191715] dark:text-[#F1EFEA]">
          Sign in to manage the archive
        </h1>
        <p className="mt-3 text-sm text-[#5A554E] dark:text-[#A9A49B] leading-relaxed">
          This page is hidden from regular student navigation. Sign in with an authorized Google account to upload PDFs, manage semesters, embed YouTube videos, and edit the 5 admin profiles.
        </p>
        <button
          type="button"
          onClick={onSignIn}
          className="mt-7 px-6 py-3 text-sm font-semibold text-white bg-[#1D3B6E] dark:bg-[#2A5298] hover:bg-[#152D55] dark:hover:bg-[#3563B3] rounded-md transition-colors cursor-pointer"
        >
          Sign in with Google
        </button>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="max-w-xl mx-auto px-5 py-16">
        <div className="bg-white dark:bg-[#161B22] border border-[#E4DFD5] dark:border-[#2B323D] rounded-lg p-8">
          <p className="font-mono text-xs text-[#8A2C1D] dark:text-[#E58574] mb-2">Student Account</p>
          <h1 className="font-display text-2xl font-semibold text-[#191715] dark:text-[#F1EFEA]">
            You are signed in without admin access
          </h1>
          <p className="mt-3 text-sm text-[#5A554E] dark:text-[#A9A49B] leading-relaxed">
            Signed in as <span className="font-medium text-[#191715] dark:text-[#F1EFEA]">{user.email}</span>. If you are one of the 5 student admins, copy your Account ID below and share it with the primary admin to unlock upload access.
          </p>

          <div className="mt-5 p-3.5 bg-[#F9F7F3] dark:bg-[#0E1116] border border-[#E4DFD5] dark:border-[#2B323D] rounded-md flex items-center justify-between gap-3">
            <code className="font-mono text-xs text-[#191715] dark:text-[#F1EFEA] truncate">{user.uid}</code>
            <button
              type="button"
              onClick={handleCopyUid}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#1D3B6E] dark:text-[#98B9EE] border border-[#C7D4E8] dark:border-[#344A6A] rounded-md hover:bg-[#EBF0F7] dark:hover:bg-[#1D283A] shrink-0 cursor-pointer"
            >
              {copiedUid ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedUid ? 'Copied' : 'Copy ID'}
            </button>
          </div>

          <button
            type="button"
            onClick={onSignOut}
            className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-[#5A554E] dark:text-[#A9A49B] hover:text-[#191715] dark:hover:text-[#F1EFEA] cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            Sign out
          </button>
        </div>
      </div>
    );
  }

  const handleSaveSubject = async (e: FormEvent) => {
    e.preventDefault();
    if (!subName.trim() || !subCode.trim()) return;
    setBusy(editingSubjectId ? 'Updating subject...' : 'Creating subject folder...');
    setFeedback(null);
    try {
      const semNum = Number(subSemester);
      await createOrUpdateSubject({
        id: editingSubjectId || undefined,
        name: subName,
        code: subCode,
        credits: Number(subCredits),
        semester: semNum,
        specializations: semNum >= 4 ? subSpecs : [],
        description: subDesc,
      });
      await onRefreshData();
      setFeedback({ type: 'success', text: `Saved ${subCode.toUpperCase()} — ${subName}.` });
      setEditingSubjectId(null);
      setSubName('');
      setSubCode('');
      setSubCredits('4');
      setSubDesc('');
    } catch (err) {
      setFeedback({ type: 'error', text: err instanceof Error ? err.message : 'Failed to save subject.' });
    } finally {
      setBusy(null);
    }
  };

  const handleDeleteSubject = async (s: Subject) => {
    if (!window.confirm(`Delete "${s.code} — ${s.name}" and all resources inside it?`)) return;
    setBusy(`Deleting ${s.code}...`);
    try {
      await deleteSubjectAndChildren(s.id);
      await onRefreshData();
      setFeedback({ type: 'success', text: `Deleted ${s.code}.` });
    } catch {
      setFeedback({ type: 'error', text: 'Failed to delete subject.' });
    } finally {
      setBusy(null);
    }
  };

  const handleUploadResource = async (e: FormEvent) => {
    e.preventDefault();
    if (isUsingPreviewData) {
      setFeedback({ type: 'error', text: 'Initialize the starter cloud archive first before uploading files.' });
      return;
    }
    if (!resSubjectId || !resTitle.trim()) return;
    if (resKind === 'youtube' && !parsedYouTubeId) {
      setFeedback({ type: 'error', text: 'Paste a valid YouTube link or 11-character video ID.' });
      return;
    }
    if (resKind === 'pdf' && !resFile && !resExternalUrl.trim()) {
      setFeedback({ type: 'error', text: 'Choose a PDF file from your computer or enter an external PDF URL.' });
      return;
    }

    setBusy('Uploading resource...');
    setFeedback(null);
    try {
      await uploadResource({
        subjectId: resSubjectId,
        category: resCategory,
        kind: resKind,
        title: resTitle,
        description: resDesc,
        year: resYear,
        examType: resCategory === 'pyqs' ? resExamType : undefined,
        unit: resCategory !== 'pyqs' ? resUnit : undefined,
        authorLabel: resCategory === 'admin_materials' ? resAuthor : undefined,
        externalUrl: resKind === 'link' || (resKind === 'pdf' && !resFile) ? resExternalUrl : undefined,
        youtubeId: resKind === 'youtube' && parsedYouTubeId ? parsedYouTubeId : undefined,
        file: resKind === 'pdf' ? resFile : null,
        onProgress: setBusy,
      });
      await onRefreshData();
      setFeedback({ type: 'success', text: `Uploaded "${resTitle}" to ${CATEGORY_LABELS[resCategory]}.` });
      setResTitle('');
      setResDesc('');
      setResFile(null);
      setResExternalUrl('');
      setResYouTubeInput('');
    } catch (err) {
      setFeedback({ type: 'error', text: err instanceof Error ? err.message : 'Upload failed.' });
    } finally {
      setBusy(null);
    }
  };

  const handleSaveProfile = async (profile: AdminProfile) => {
    setBusy(`Saving ${profile.name}...`);
    setFeedback(null);
    try {
      await saveAdminProfile(profile);
      await onRefreshData();
      setFeedback({ type: 'success', text: `Updated profile for ${profile.name}.` });
    } catch {
      setFeedback({ type: 'error', text: 'Failed to save admin profile.' });
    } finally {
      setBusy(null);
    }
  };

  const handlePhoto = async (id: string, file?: File) => {
    if (!file) return;
    if (!file.type.startsWith('image/') || file.size > 10 * 1024 * 1024) {
      setFeedback({ type: 'error', text: 'Choose an image under 10 MB.' });
      return;
    }
    const image = await createImageBitmap(file);
    const side = Math.min(image.width, image.height);
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 400;
    canvas.getContext('2d')?.drawImage(image, (image.width - side) / 2, (image.height - side) / 2, side, side, 0, 0, 400, 400);
    const photoData = canvas.toDataURL('image/jpeg', 0.8);
    setEditableProfiles((list) => list.map((p) => (p.id === id ? { ...p, photoData } : p)));
  };

  const handleDeleteProfile = async (id: string) => {
    if (!window.confirm('Delete this profile and its photo permanently?')) return;
    try {
      await deleteAdminProfile(id);
      await onRefreshData();
      setFeedback({ type: 'success', text: 'Profile deleted.' });
    } catch {
      setFeedback({ type: 'error', text: 'Could not delete the profile.' });
    }
  };

  const handleAddAdminRole = async (e: FormEvent) => {
    e.preventDefault();
    if (!newAdminUid.trim() || !newAdminEmail.trim() || !newAdminName.trim()) return;
    setBusy('Authorizing admin...');
    try {
      await addAuthorizedAdmin({
        uid: newAdminUid,
        email: newAdminEmail,
        displayName: newAdminName,
      });
      const updated = await fetchAuthorizedAdmins();
      setAdminRoles(updated);
      setNewAdminUid('');
      setNewAdminEmail('');
      setNewAdminName('');
      setFeedback({ type: 'success', text: 'Added authorized admin.' });
    } catch {
      setFeedback({ type: 'error', text: 'Failed to add admin. Verify the UID is alphanumeric.' });
    } finally {
      setBusy(null);
    }
  };

  const toggleSpec = (spec: string) => {
    setSubSpecs((prev) =>
      prev.includes(spec) ? prev.filter((item) => item !== spec) : [...prev, spec]
    );
  };

  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 pt-10 pb-20">
      {/* Header */}
      <section className="pb-8 border-b border-[#E4DFD5] dark:border-[#2B323D] flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs text-[#1D3B6E] dark:text-[#6B93D6] mb-2">
            Admin Workspace · {user.email}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#191715] dark:text-[#F1EFEA]">
            Manage archive content
          </h1>
        </div>

        <button
          type="button"
          onClick={onSignOut}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-[#5A554E] dark:text-[#A9A49B] border border-[#D6D1C4] dark:border-[#343C4A] hover:bg-[#EFECE5] dark:hover:bg-[#1D232C] rounded-md transition-colors cursor-pointer self-start sm:self-auto"
        >
          <LogOut className="w-3.5 h-3.5" />
          Sign out
        </button>
      </section>

      {/* Workspace Tabs */}
      <nav className="mt-6 border-b border-[#E4DFD5] dark:border-[#2B323D] flex items-center gap-1 overflow-x-auto">
        {(
          [
            { id: 'upload', label: 'Upload Material' },
            { id: 'subjects', label: 'Subjects' },
            { id: 'profiles', label: '5 Admin Profiles' },
            { id: 'access', label: 'Admin Access' },
          ] as { id: AdminTab; label: string }[]
        ).map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setTab(item.id);
                setFeedback(null);
              }}
              className={`relative px-4 py-3 text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'text-[#1D3B6E] dark:text-[#6B93D6]'
                  : 'text-[#5A554E] dark:text-[#A9A49B] hover:text-[#191715] dark:hover:text-[#F1EFEA]'
              }`}
            >
              {item.label}
              {active && <span className="absolute left-0 right-0 bottom-0 h-[2px] bg-[#1D3B6E] dark:bg-[#6B93D6]" />}
            </button>
          );
        })}
      </nav>

      {/* Feedback Banner */}
      {busy && (
        <div className="mt-5 flex items-center gap-2.5 px-4 py-3 bg-[#EBF0F7] dark:bg-[#172336] border border-[#C7D4E8] dark:border-[#2E4668] rounded-md text-xs font-medium text-[#1D3B6E] dark:text-[#98B9EE]">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>{busy}</span>
        </div>
      )}
      {feedback && (
        <div
          className={`mt-5 px-4 py-3 rounded-md border text-xs font-medium ${
            feedback.type === 'success'
              ? 'bg-[#E8F2EC] dark:bg-[#13261E] border-[#B9D9C6] dark:border-[#27513D] text-[#1B5138] dark:text-[#7CD3A8]'
              : 'bg-[#F9ECEA] dark:bg-[#2B1918] border-[#E7C2BC] dark:border-[#633330] text-[#8A2C1D] dark:text-[#F09A8E]'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* TAB 1: UPLOAD MATERIAL */}
      {tab === 'upload' && (
        <form onSubmit={handleUploadResource} className="mt-8 max-w-3xl bg-white dark:bg-[#161B22] border border-[#E4DFD5] dark:border-[#2B323D] rounded-lg p-6 sm:p-8 space-y-6">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#191715] dark:text-[#F1EFEA]">Upload PDF or YouTube Video</h2>
            <p className="mt-1 text-sm text-[#5A554E] dark:text-[#A9A49B]">
              PDFs uploaded directly are stored persistently in Firestore chunks so Notes ZIP downloads and indexed PYQ merging work seamlessly for every student.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-mono text-xs text-[#5A554E] dark:text-[#A9A49B] mb-1.5">Subject Folder</label>
              <select
                value={resSubjectId}
                onChange={(e) => setResSubjectId(e.target.value)}
                required
                className={INPUT_CLS}
              >
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    Sem {s.semester} · {s.code} — {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-mono text-xs text-[#5A554E] dark:text-[#A9A49B] mb-1.5">Folder Category</label>
              <select
                value={resCategory}
                onChange={(e) => {
                  const cat = e.target.value as ResourceCategory;
                  setResCategory(cat);
                  if (cat !== 'admin_materials' && resKind === 'youtube') {
                    setResKind('pdf');
                  }
                }}
                className={INPUT_CLS}
              >
                <option value="notes">Notes</option>
                <option value="syllabus">Syllabus</option>
                <option value="pyqs">PYQs</option>
                <option value="admin_materials">Materials by Admins</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block font-mono text-xs text-[#5A554E] dark:text-[#A9A49B] mb-2">Resource Type</label>
            <div className="inline-flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setResKind('pdf')}
                className={`px-3.5 py-2 text-xs font-semibold rounded-md border cursor-pointer ${
                  resKind === 'pdf'
                    ? 'bg-[#1D3B6E] dark:bg-[#2A5298] text-white border-[#1D3B6E] dark:border-[#2A5298]'
                    : 'bg-white dark:bg-[#0E1116] text-[#5A554E] dark:text-[#A9A49B] border-[#D6D1C4] dark:border-[#343C4A]'
                }`}
              >
                PDF Document
              </button>
              <button
                type="button"
                onClick={() => setResKind('youtube')}
                className={`px-3.5 py-2 text-xs font-semibold rounded-md border cursor-pointer ${
                  resKind === 'youtube'
                    ? 'bg-[#1B5138] text-white border-[#1B5138]'
                    : 'bg-white dark:bg-[#0E1116] text-[#5A554E] dark:text-[#A9A49B] border-[#D6D1C4] dark:border-[#343C4A]'
                }`}
              >
                YouTube Video Player
              </button>
              <button
                type="button"
                onClick={() => setResKind('link')}
                className={`px-3.5 py-2 text-xs font-semibold rounded-md border cursor-pointer ${
                  resKind === 'link'
                    ? 'bg-[#1D3B6E] dark:bg-[#2A5298] text-white border-[#1D3B6E] dark:border-[#2A5298]'
                    : 'bg-white dark:bg-[#0E1116] text-[#5A554E] dark:text-[#A9A49B] border-[#D6D1C4] dark:border-[#343C4A]'
                }`}
              >
                External Link
              </button>
            </div>
          </div>

          <div>
            <label className="block font-mono text-xs text-[#5A554E] dark:text-[#A9A49B] mb-1.5">Title</label>
            <input
              type="text"
              required
              maxLength={160}
              value={resTitle}
              onChange={(e) => setResTitle(e.target.value)}
              placeholder={
                resKind === 'youtube'
                  ? 'e.g., Dynamic Programming Intuition — Part 1'
                  : 'e.g., CS202 End-Semester Paper 2025'
              }
              className={INPUT_CLS}
            />
          </div>

          <div>
            <label className="block font-mono text-xs text-[#5A554E] dark:text-[#A9A49B] mb-1.5">Short Description</label>
            <textarea
              rows={2}
              maxLength={500}
              value={resDesc}
              onChange={(e) => setResDesc(e.target.value)}
              placeholder="Optional summary of topics covered..."
              className={INPUT_CLS}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block font-mono text-xs text-[#5A554E] dark:text-[#A9A49B] mb-1.5">Year / Session</label>
              <input
                type="text"
                maxLength={20}
                value={resYear}
                onChange={(e) => setResYear(e.target.value)}
                placeholder="2025"
                className={INPUT_CLS}
              />
            </div>

            {resCategory === 'pyqs' ? (
              <div>
                <label className="block font-mono text-xs text-[#5A554E] dark:text-[#A9A49B] mb-1.5">Exam Type</label>
                <select
                  value={resExamType}
                  onChange={(e) => setResExamType(e.target.value)}
                  className={INPUT_CLS}
                >
                  <option value="End-Sem">End-Sem</option>
                  <option value="Mid-Sem">Mid-Sem</option>
                  <option value="Quiz">Quiz</option>
                  <option value="Re-Exam">Re-Exam</option>
                </select>
              </div>
            ) : (
              <div>
                <label className="block font-mono text-xs text-[#5A554E] dark:text-[#A9A49B] mb-1.5">Unit / Tag</label>
                <input
                  type="text"
                  maxLength={60}
                  value={resUnit}
                  onChange={(e) => setResUnit(e.target.value)}
                  placeholder="Unit 1–2"
                  className={INPUT_CLS}
                />
              </div>
            )}

            {resCategory === 'admin_materials' && (
              <div>
                <label className="block font-mono text-xs text-[#5A554E] dark:text-[#A9A49B] mb-1.5">Author Label</label>
                <input
                  type="text"
                  maxLength={100}
                  value={resAuthor}
                  onChange={(e) => setResAuthor(e.target.value)}
                  className={INPUT_CLS}
                />
              </div>
            )}
          </div>

          {resKind === 'pdf' && (
            <div className="space-y-4 pt-2 border-t border-[#EFECE5] dark:border-[#252B36]">
              <div>
                <label className="block font-mono text-xs text-[#1D3B6E] dark:text-[#6B93D6] mb-1.5">
                  Upload PDF File (max {MAX_PDF_UPLOAD_BYTES / (1024 * 1024)} MB)
                </label>
                <input
                  type="file"
                  accept="application/pdf,.pdf"
                  onChange={(e) => setResFile(e.target.files?.[0] || null)}
                  className="block w-full text-xs text-[#5A554E] dark:text-[#A9A49B] file:mr-4 file:py-2 file:px-4 file:rounded-md file:border file:border-[#C7D4E8] dark:file:border-[#344A6A] file:text-xs file:font-semibold file:bg-[#EBF0F7] dark:file:bg-[#172336] file:text-[#1D3B6E] dark:file:text-[#98B9EE] hover:file:bg-[#DCE6F3] cursor-pointer"
                />
                {resFile && (
                  <p className="mt-1.5 font-mono text-[11px] text-[#1B5138] dark:text-[#5DBB8D]">
                    Selected: {resFile.name} ({(resFile.size / 1024).toFixed(1)} KB)
                  </p>
                )}
              </div>

              <div>
                <label className="block font-mono text-xs text-[#665F57] dark:text-[#8E96A4] mb-1.5">
                  Or paste a direct PDF URL (optional if uploading a file)
                </label>
                <input
                  type="url"
                  value={resExternalUrl}
                  onChange={(e) => setResExternalUrl(e.target.value)}
                  placeholder="https://..."
                  className={INPUT_CLS}
                />
              </div>
            </div>
          )}

          {resKind === 'youtube' && (
            <div className="space-y-3 pt-2 border-t border-[#EFECE5] dark:border-[#252B36]">
              <label className="block font-mono text-xs text-[#1B5138] dark:text-[#5DBB8D]">
                YouTube URL or Video ID (upload Unlisted/Public on YouTube first)
              </label>
              <input
                type="text"
                value={resYouTubeInput}
                onChange={(e) => setResYouTubeInput(e.target.value)}
                placeholder="https://youtu.be/... or https://www.youtube.com/watch?v=..."
                className={INPUT_CLS}
              />
              {parsedYouTubeId ? (
                <div className="mt-2 border border-[#E4DFD5] dark:border-[#2B323D] rounded-lg overflow-hidden max-w-md aspect-video bg-[#111]">
                  <iframe
                    src={`https://www.youtube-nocookie.com/embed/${parsedYouTubeId}?rel=0`}
                    title="YouTube Preview"
                    className="w-full h-full border-0"
                    allowFullScreen
                  />
                </div>
              ) : (
                resYouTubeInput.trim().length > 0 && (
                  <p className="text-xs text-[#8A2C1D] dark:text-[#F09A8E]">Could not extract a valid 11-character YouTube video ID.</p>
                )
              )}
            </div>
          )}

          {resKind === 'link' && (
            <div className="pt-2 border-t border-[#EFECE5] dark:border-[#252B36]">
              <label className="block font-mono text-xs text-[#5A554E] dark:text-[#A9A49B] mb-1.5">External Link URL</label>
              <input
                type="url"
                required
                value={resExternalUrl}
                onChange={(e) => setResExternalUrl(e.target.value)}
                placeholder="https://drive.google.com/..."
                className={INPUT_CLS}
              />
            </div>
          )}

          <button
            type="submit"
            disabled={Boolean(busy) || isUsingPreviewData}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#1D3B6E] dark:bg-[#2A5298] hover:bg-[#152D55] dark:hover:bg-[#3563B3] disabled:opacity-50 rounded-md transition-colors cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            Save to {CATEGORY_LABELS[resCategory]}
          </button>
        </form>
      )}

      {/* TAB 2: MANAGE SUBJECTS */}
      {tab === 'subjects' && (
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
          <form
            onSubmit={handleSaveSubject}
            className="lg:col-span-5 bg-white dark:bg-[#161B22] border border-[#E4DFD5] dark:border-[#2B323D] rounded-lg p-6 space-y-4 h-fit"
          >
            <h2 className="font-display text-xl font-semibold text-[#191715] dark:text-[#F1EFEA]">
              {editingSubjectId ? 'Edit Subject Folder' : 'Add Subject Folder'}
            </h2>

            <div>
              <label className="block font-mono text-xs text-[#5A554E] dark:text-[#A9A49B] mb-1">Subject Name</label>
              <input
                type="text"
                required
                maxLength={120}
                value={subName}
                onChange={(e) => setSubName(e.target.value)}
                placeholder="Operating Systems"
                className={INPUT_CLS}
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block font-mono text-xs text-[#5A554E] dark:text-[#A9A49B] mb-1">Code</label>
                <input
                  type="text"
                  required
                  maxLength={24}
                  value={subCode}
                  onChange={(e) => setSubCode(e.target.value)}
                  placeholder="CS202"
                  className={`${INPUT_CLS} font-mono uppercase`}
                />
              </div>
              <div>
                <label className="block font-mono text-xs text-[#5A554E] dark:text-[#A9A49B] mb-1">Credits</label>
                <input
                  type="number"
                  step="0.5"
                  min="0.5"
                  max="12"
                  required
                  value={subCredits}
                  onChange={(e) => setSubCredits(e.target.value)}
                  className={`${INPUT_CLS} font-mono`}
                />
              </div>
              <div>
                <label className="block font-mono text-xs text-[#5A554E] dark:text-[#A9A49B] mb-1">Semester</label>
                <select
                  value={subSemester}
                  onChange={(e) => setSubSemester(e.target.value)}
                  className={INPUT_CLS}
                >
                  {SEMESTERS.map((s) => (
                    <option key={s} value={s}>
                      Sem {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {Number(subSemester) >= 4 && (
              <div>
                <p className="font-mono text-xs text-[#5A554E] dark:text-[#A9A49B] mb-2">Specializations (Sem 4–8)</p>
                <div className="space-y-1.5">
                  {SPECIALIZATIONS.map((spec) => (
                    <label key={spec} className="flex items-center gap-2 text-xs text-[#191715] dark:text-[#F1EFEA] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={subSpecs.includes(spec)}
                        onChange={() => toggleSpec(spec)}
                        className="accent-[#1D3B6E] dark:accent-[#6B93D6]"
                      />
                      <span>{spec}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}

            <div>
              <label className="block font-mono text-xs text-[#5A554E] dark:text-[#A9A49B] mb-1">Description</label>
              <textarea
                rows={2}
                maxLength={400}
                value={subDesc}
                onChange={(e) => setSubDesc(e.target.value)}
                className={INPUT_CLS}
              />
            </div>

            <div className="flex items-center gap-3">
              <button
                type="submit"
                disabled={Boolean(busy) || isUsingPreviewData}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1D3B6E] dark:bg-[#2A5298] hover:bg-[#152D55] dark:hover:bg-[#3563B3] disabled:opacity-50 rounded-md cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                {editingSubjectId ? 'Update Subject' : 'Create Subject'}
              </button>
              {editingSubjectId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingSubjectId(null);
                    setSubName('');
                    setSubCode('');
                    setSubDesc('');
                  }}
                  className="text-xs text-[#5A554E] dark:text-[#A9A49B] hover:text-[#191715] dark:hover:text-[#F1EFEA] cursor-pointer"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>

          <div className="lg:col-span-7 bg-white dark:bg-[#161B22] border border-[#E4DFD5] dark:border-[#2B323D] rounded-lg overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#EFECE5] dark:border-[#252B36] flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold text-[#191715] dark:text-[#F1EFEA]">All Subject Folders</h3>
              <span className="font-mono text-xs text-[#665F57] dark:text-[#8E96A4] tabular-nums">{subjects.length} total</span>
            </div>
            <div className="divide-y divide-[#EFECE5] dark:divide-[#252B36] max-h-[580px] overflow-y-auto">
              {subjects.map((s) => (
                <div key={s.id} className="px-5 py-3.5 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#191715] dark:text-[#F1EFEA] truncate">
                      <span className="font-mono text-xs text-[#1D3B6E] dark:text-[#6B93D6] mr-2">{s.code}</span>
                      {s.name}
                    </p>
                    <p className="font-mono text-[11px] text-[#665F57] dark:text-[#8E96A4] tabular-nums mt-0.5">
                      Sem {s.semester} · {s.credits} cr · {s.resourceCount} items
                    </p>
                  </div>
                  {!isUsingPreviewData && (
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingSubjectId(s.id);
                          setSubName(s.name);
                          setSubCode(s.code);
                          setSubCredits(String(s.credits));
                          setSubSemester(String(s.semester));
                          setSubSpecs(s.specializations || []);
                          setSubDesc(s.description || '');
                        }}
                        className="p-2 text-[#5A554E] dark:text-[#A9A49B] hover:text-[#1D3B6E] dark:hover:text-[#6B93D6] rounded-md cursor-pointer"
                        aria-label={`Edit ${s.code}`}
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteSubject(s)}
                        className="p-2 text-[#5A554E] dark:text-[#A9A49B] hover:text-[#8A2C1D] dark:hover:text-[#F09A8E] rounded-md cursor-pointer"
                        aria-label={`Delete ${s.code}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: EDIT 5 ADMIN PROFILES */}
      {tab === 'profiles' && (
        <div className="mt-8 space-y-6">
          {editableProfiles.map((profile, idx) => (
            <div key={profile.id} className="bg-white dark:bg-[#161B22] border border-[#E4DFD5] dark:border-[#2B323D] rounded-lg p-6">
              <div className="flex items-center justify-between mb-4">
                <p className="font-mono text-xs text-[#1D3B6E] dark:text-[#6B93D6]">Admin 0{profile.order}</p>
                <button
                  type="button"
                  disabled={Boolean(busy) || isUsingPreviewData}
                  onClick={() => handleSaveProfile(profile)}
                  className="px-4 py-1.5 text-xs font-semibold text-white bg-[#1D3B6E] dark:bg-[#2A5298] hover:bg-[#152D55] dark:hover:bg-[#3563B3] disabled:opacity-50 rounded-md cursor-pointer"
                >
                  Save Profile
                </button>
              </div>
              <div className="mb-4 flex flex-wrap items-center gap-3 text-xs">
                {profile.photoData && <img src={profile.photoData} alt="" className="w-16 h-16 rounded-full" />}
                <label>Photo <input type="file" accept="image/*" onChange={(e) => handlePhoto(profile.id, e.target.files?.[0])} /></label>
                <button type="button" className="underline" onClick={() => setEditableProfiles((l) => l.map((p) => (p.id === profile.id ? { ...p, photoData: '' } : p)))}>Remove photo</button>
                <button type="button" className="underline text-red-700 dark:text-red-400" onClick={() => handleDeleteProfile(profile.id)}>Delete profile</button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <input
                  type="text"
                  value={profile.name}
                  placeholder="Full Name"
                  onChange={(e) => {
                    const next = [...editableProfiles];
                    next[idx] = { ...profile, name: e.target.value };
                    setEditableProfiles(next);
                  }}
                  className={INPUT_CLS}
                />
                <input
                  type="text"
                  value={profile.role}
                  placeholder="Role"
                  onChange={(e) => {
                    const next = [...editableProfiles];
                    next[idx] = { ...profile, role: e.target.value };
                    setEditableProfiles(next);
                  }}
                  className={INPUT_CLS}
                />
                <input
                  type="text"
                  value={profile.branch}
                  placeholder="Branch / Track"
                  onChange={(e) => {
                    const next = [...editableProfiles];
                    next[idx] = { ...profile, branch: e.target.value };
                    setEditableProfiles(next);
                  }}
                  className={INPUT_CLS}
                />
                <input
                  type="text"
                  value={profile.year}
                  placeholder="Year"
                  onChange={(e) => {
                    const next = [...editableProfiles];
                    next[idx] = { ...profile, year: e.target.value };
                    setEditableProfiles(next);
                  }}
                  className={INPUT_CLS}
                />
                <input
                  type="email"
                  value={profile.publicEmail || ''}
                  placeholder="Public Contact Email"
                  onChange={(e) => {
                    const next = [...editableProfiles];
                    next[idx] = { ...profile, publicEmail: e.target.value };
                    setEditableProfiles(next);
                  }}
                  className={INPUT_CLS}
                />
                <input
                  type="text"
                  value={profile.contactHandle || ''}
                  placeholder="Instagram / Telegram / Phone"
                  onChange={(e) => {
                    const next = [...editableProfiles];
                    next[idx] = { ...profile, contactHandle: e.target.value };
                    setEditableProfiles(next);
                  }}
                  className={INPUT_CLS}
                />
                <input
                  type="url"
                  value={profile.linkedinUrl || ''}
                  placeholder="LinkedIn URL"
                  onChange={(e) => {
                    const next = [...editableProfiles];
                    next[idx] = { ...profile, linkedinUrl: e.target.value };
                    setEditableProfiles(next);
                  }}
                  className={INPUT_CLS}
                />
                <input
                  type="url"
                  value={profile.githubUrl || ''}
                  placeholder="GitHub URL"
                  onChange={(e) => {
                    const next = [...editableProfiles];
                    next[idx] = { ...profile, githubUrl: e.target.value };
                    setEditableProfiles(next);
                  }}
                  className={INPUT_CLS}
                />
              </div>
              <textarea
                rows={2}
                value={profile.bio}
                placeholder="Short bio..."
                onChange={(e) => {
                  const next = [...editableProfiles];
                  next[idx] = { ...profile, bio: e.target.value };
                  setEditableProfiles(next);
                }}
                className={`mt-3 ${INPUT_CLS}`}
              />
            </div>
          ))}
        </div>
      )}

      {/* TAB 4: ADMIN ACCESS CONTROL */}
      {tab === 'access' && (
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
          <form onSubmit={handleAddAdminRole} className="lg:col-span-5 bg-white dark:bg-[#161B22] border border-[#E4DFD5] dark:border-[#2B323D] rounded-lg p-6 space-y-4 h-fit">
            <h2 className="font-display text-xl font-semibold text-[#191715] dark:text-[#F1EFEA]">Authorize another admin</h2>
            <p className="text-xs text-[#5A554E] dark:text-[#A9A49B] leading-relaxed">
              Share the private portal link (<code className="font-mono text-[#1D3B6E] dark:text-[#6B93D6]">{window.location.hash}</code>) with your co-admin. Once they sign in with Google, they&apos;ll see their Account ID to paste below.
            </p>
            <input
              type="text"
              required
              value={newAdminUid}
              onChange={(e) => setNewAdminUid(e.target.value)}
              placeholder="Firebase Auth UID"
              className={`${INPUT_CLS} font-mono text-xs`}
            />
            <input
              type="email"
              required
              value={newAdminEmail}
              onChange={(e) => setNewAdminEmail(e.target.value)}
              placeholder="Admin Google Email"
              className={INPUT_CLS}
            />
            <input
              type="text"
              required
              value={newAdminName}
              onChange={(e) => setNewAdminName(e.target.value)}
              placeholder="Display Name"
              className={INPUT_CLS}
            />
            <button
              type="submit"
              disabled={Boolean(busy)}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#1D3B6E] dark:bg-[#2A5298] hover:bg-[#152D55] dark:hover:bg-[#3563B3] rounded-md cursor-pointer"
            >
              Grant Admin Access
            </button>
          </form>

          <div className="lg:col-span-7 bg-white dark:bg-[#161B22] border border-[#E4DFD5] dark:border-[#2B323D] rounded-lg overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#EFECE5] dark:border-[#252B36]">
              <h3 className="font-display text-lg font-semibold text-[#191715] dark:text-[#F1EFEA]">Authorized Admins</h3>
            </div>
            <div className="divide-y divide-[#EFECE5] dark:divide-[#252B36]">
              <div className="px-5 py-3.5 flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-[#191715] dark:text-[#F1EFEA]">Primary Owner</p>
                  <p className="font-mono text-xs text-[#5A554E] dark:text-[#A9A49B]">{PRIMARY_ADMIN_EMAIL}</p>
                </div>
                <span className="font-mono text-xs text-[#1D3B6E] dark:text-[#6B93D6]">Owner</span>
              </div>
              {adminRoles.map((r) => (
                <div key={r.uid} className="px-5 py-3.5 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#191715] dark:text-[#F1EFEA] truncate">{r.displayName}</p>
                    <p className="font-mono text-xs text-[#5A554E] dark:text-[#A9A49B] truncate">{r.email}</p>
                  </div>
                  {isPrimaryOwner && r.uid !== user.uid && (
                    <button
                      type="button"
                      onClick={async () => {
                        await removeAuthorizedAdmin(r.uid);
                        setAdminRoles((prev) => prev.filter((item) => item.uid !== r.uid));
                      }}
                      className="text-xs text-[#8A2C1D] dark:text-[#F09A8E] hover:underline cursor-pointer"
                    >
                      Remove
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
