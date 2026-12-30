import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { CommandPalette } from './components/CommandPalette';
import { Toaster } from './components/Toaster';
import { ActivePage, AdminProfile, ResourceCategory, ResourceItem, Specialization, Subject } from './types/archive';
import { User, onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { auth, googleProvider } from './lib/firebase';
import { checkIsAdminUser, deleteResourceItem, fetchAdminProfiles, fetchAllSubjects, fetchResourcesForSubject } from './lib/firestoreService';
import { toast } from './lib/toast';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { WelcomePage } from './components/WelcomePage';
import { MaterialsLibrary } from './components/MaterialsLibrary';
const SubjectDetailView = lazy(() => import('./components/SubjectDetailView').then((m) => ({ default: m.SubjectDetailView })));
const AdminsPage = lazy(() => import('./components/AdminsPage').then((m) => ({ default: m.AdminsPage })));
const SupportPage = lazy(() => import('./components/SupportPage').then((m) => ({ default: m.SupportPage })));
const AdminPanel = lazy(() => import('./components/AdminPanel').then((m) => ({ default: m.AdminPanel })));
const ADMIN_LINK = '#/desk-dd76b8754d7fd42e';
const go = (link: string) => {
  window.location.hash = link;
};
const blank = (order: number): AdminProfile => ({ id: `admin-${order}`, order, name: '', role: '', branch: '', year: '', bio: '' });

function getInitialTheme(): boolean {
  if (typeof window === 'undefined') return false;
  const saved = window.localStorage.getItem('mba-theme');
  return saved === 'dark';
}

export default function App() {
  const [isDark, setIsDark] = useState<boolean>(getInitialTheme);
  const [hash, setHash] = useState(window.location.hash);
  const [ready, setReady] = useState(false);
  const [first = '', second = '', third = ''] = hash.replace(/^#\/?/, '').split('/');
  const activePage: ActivePage = hash.startsWith(ADMIN_LINK)
    ? 'admin-panel'
    : first === 'admins' || first === 'support'
      ? first
      : ['materials', 'semester', 'subject'].includes(first)
        ? 'materials'
        : 'welcome';
  const folder = (['notes', 'syllabus', 'pyqs', 'admin_materials'].find((c) => c === third) ?? 'notes') as ResourceCategory;
  const semesterFromLink = first === 'semester' && /^[1-8]$/.test(second) ? Number(second) : 0;
  const [lastSemester, setSelectedSemester] = useState<number>(1);
  const selectedSemester = semesterFromLink || lastSemester;
  const [selectedSpecialization, setSelectedSpecialization] = useState<Specialization>('CSE - Core');

  // Sync dark class on <html> and persist user theme preference
  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    window.localStorage.setItem('mba-theme', isDark ? 'dark' : 'light');
  }, [isDark]);

  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [profiles, setProfiles] = useState<AdminProfile[]>([]);
  const [resources, setResources] = useState<ResourceItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const activeSubject = first === 'subject' ? subjects.find((s) => s.id === second) : undefined;
  const [upload, setUpload] = useState<{ tab: 'upload' | 'subjects' | 'profiles'; id?: string; category?: ResourceCategory }>({ tab: 'upload' });

  const load = async () => {
    try {
      const [s, p] = await Promise.all([fetchAllSubjects(), fetchAdminProfiles()]);
      setSubjects(s);
      setProfiles(p);
    } catch {
      toast('Could not reach the database. Refresh to retry.');
    } finally {
      setReady(true);
    }
  };

  useEffect(() => {
    void load();
    const onHash = () => setHash(window.location.hash);
    window.addEventListener('hashchange', onHash);
    const stop = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      setIsAdmin(u ? await checkIsAdminUser(u.uid, u.email, u.emailVerified) : false);
    });
    return () => {
      stop();
      window.removeEventListener('hashchange', onHash);
    };
  }, []);

  const openAdmin = (next: typeof upload) => {
    setUpload(next);
    go(ADMIN_LINK);
  };

  const libraryScroll = useRef(0);

  useEffect(() => {
    if (activeSubject) setSelectedSemester(activeSubject.semester);
    else if (semesterFromLink) setSelectedSemester(semesterFromLink);
  }, [activeSubject?.id, semesterFromLink]);

  useEffect(() => {
    if (!activeSubject?.id) return;
    let current = true;
    window.scrollTo(0, 0);
    setResources([]);
    setLoading(true);
    fetchResourcesForSubject(activeSubject.id)
      .then((list) => current && setResources(list))
      .catch(() => toast('Could not load this folder.'))
      .finally(() => current && setLoading(false));
    return () => {
      current = false;
    };
  }, [activeSubject?.id]);

  const openSubject = (subject: Subject) => {
    libraryScroll.current = window.scrollY;
    go(`#/subject/${subject.id}`);
  };

  const handleNavigate = (page: ActivePage) => {
    go(page === 'welcome' ? '#/' : page === 'admin-panel' ? ADMIN_LINK : `#/${page}`);
    window.scrollTo(0, 0);
  };

  const handleSelectSemester = (sem: number) => go(`#/semester/${sem}`);

  return (
    <ErrorBoundary>
      <div className="min-h-screen flex flex-col bg-[#F9F7F3] dark:bg-[#0E1116] text-[#191715] dark:text-[#F1EFEA] transition-colors">
        <Navbar
          isAdmin={isAdmin}
          activePage={activePage}
          onNavigate={handleNavigate}
          isDark={isDark}
          onToggleTheme={() => setIsDark((prev) => !prev)}
        />

        <main className="flex-1">
          <ErrorBoundary key={activeSubject?.id ?? activePage}>
          <Suspense fallback={<p role="status" className="p-16 text-center text-sm">Loading…</p>}>
          {activePage === 'welcome' && (
            <WelcomePage
              subjects={subjects}
              onNavigate={handleNavigate}
              onSelectSemester={handleSelectSemester}
            />
          )}

          {activePage === 'materials' && first === 'subject' && !activeSubject && (
            <p className="p-16 text-center text-sm">
              {ready ? <>This subject no longer exists. <a className="underline" href="#/materials">Browse materials</a></> : 'Loading…'}
            </p>
          )}

          {activePage === 'materials' && first !== 'subject' && (
            <MaterialsLibrary
              subjects={subjects}
              selectedSemester={selectedSemester}
              selectedSpecialization={selectedSpecialization}
              onSelectSemester={handleSelectSemester}
              onSelectSpecialization={setSelectedSpecialization}
              onOpenSubject={openSubject}
              isAdmin={isAdmin}
              isUsingPreviewData={false}
              onOpenAdminAddSubject={() => openAdmin({ tab: 'subjects' })}
            />
          )}

          {activePage === 'materials' && activeSubject && (
            <SubjectDetailView
              key={activeSubject.id}
              subject={activeSubject}
              folder={folder}
              resources={resources}
              loading={loading}
              isAdmin={isAdmin}
              isUsingPreviewData={false}
              onOpenUploadForCategory={(subj, category) => openAdmin({ tab: 'upload', id: subj.id, category })}
              onDeleteResource={async (subjectId, id) => {
                await deleteResourceItem(subjectId, id);
                setResources((list) => list.filter((r) => r.id !== id));
                await load();
              }}
              onBack={() => {
                go(`#/semester/${activeSubject.semester}`);
                requestAnimationFrame(() => window.scrollTo(0, libraryScroll.current));
              }}
            />
          )}

          {activePage === 'admins' && <AdminsPage profiles={profiles} isAdmin={isAdmin} onEditProfiles={() => openAdmin({ tab: 'profiles' })} />}

          {activePage === 'admin-panel' && (
            <AdminPanel
              user={user}
              isAdmin={isAdmin}
              subjects={subjects}
              profiles={[1, 2, 3, 4, 5].map((n) => profiles.find((p) => p.id === `admin-${n}`) ?? blank(n))}
              initialTab={upload.tab}
              preselectedSubjectId={upload.id}
              preselectedCategory={upload.category}
              onSignIn={() => signInWithPopup(auth, googleProvider).catch(() => toast('Sign-in was closed or blocked.'))}
              onSignOut={() => signOut(auth)}
              onRefreshData={load}
            />
          )}

          {activePage === 'support' && <SupportPage onNavigate={handleNavigate} />}
          </Suspense>
          </ErrorBoundary>
        </main>
        <CommandPalette subjects={subjects} onOpen={openSubject} />
        <Toaster />

        <Footer isAdmin={isAdmin} onNavigate={handleNavigate} />
      </div>
    </ErrorBoundary>
  );
}
