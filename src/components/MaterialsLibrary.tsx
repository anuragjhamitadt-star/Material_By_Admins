import { useMemo, useState } from 'react';
import { ChevronDown, Folder, Plus, Search } from 'lucide-react';
import { SEMESTERS, SPECIALIZATIONS, Specialization, Subject } from '../types/archive';

interface MaterialsLibraryProps {
  subjects: Subject[];
  selectedSemester: number;
  selectedSpecialization: Specialization;
  onSelectSemester: (sem: number) => void;
  onSelectSpecialization: (spec: Specialization) => void;
  onOpenSubject: (subject: Subject) => void;
  isUsingPreviewData: boolean;
  isAdmin: boolean;
  onOpenAdminAddSubject: () => void;
}

const SHELF_BANNER = '/images/materials_folder_banner_1798466508803.jpg';

export function MaterialsLibrary({
  subjects,
  selectedSemester,
  selectedSpecialization,
  onSelectSemester,
  onSelectSpecialization,
  onOpenSubject,
  isUsingPreviewData,
  isAdmin,
  onOpenAdminAddSubject,
}: MaterialsLibraryProps) {
  const [searchQuery, setSearchQuery] = useState('');

  const requiresSpecialization = selectedSemester >= 4;

  const filteredSubjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return subjects
      .filter((subject) => subject.semester === selectedSemester)
      .filter((subject) => {
        if (!requiresSpecialization) return true;
        if (!subject.specializations || subject.specializations.length === 0) return true;
        return subject.specializations.includes(selectedSpecialization);
      })
      .filter((subject) => {
        if (!q) return true;
        return (
          subject.name.toLowerCase().includes(q) ||
          subject.code.toLowerCase().includes(q) ||
          subject.description.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => a.code.localeCompare(b.code));
  }, [subjects, selectedSemester, selectedSpecialization, requiresSpecialization, searchQuery]);

  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 pt-10 pb-16">
      {/* Header Banner */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center pb-10 border-b border-[#E4DFD5] dark:border-[#2B323D]">
        <div className="lg:col-span-7">
          <p className="font-mono text-xs text-[#1D3B6E] dark:text-[#6B93D6] mb-3">
            Archive Directory · Semesters 1 to 8
          </p>
          <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-semibold text-[#191715] dark:text-[#F1EFEA] tracking-tight leading-tight text-balance">
            Browse study materials by semester and subject.
          </h1>
          <p className="mt-4 text-sm sm:text-base text-[#5A554E] dark:text-[#A9A49B] max-w-2xl leading-relaxed">
            Open any semester folder below. Starting from Semester 4, choose your CSE specialization track from the dropdown menu to filter subject folders containing Notes, Syllabus, PYQs, and original Materials by Admins.
          </p>
          {isUsingPreviewData && (
            <p className="mt-3 text-xs text-[#665F57] dark:text-[#8E96A4]">
              Showing the starter catalog structure with generated specimen PDFs.
            </p>
          )}
        </div>

        <div className="lg:col-span-5">
          <div className="overflow-hidden rounded-lg border border-[#E4DFD5] dark:border-[#2B323D] bg-[#EFECE5] dark:bg-[#161B22] h-48 sm:h-56">
            <img
              src={SHELF_BANNER}
              alt="Neatly organized linen-bound academic folders on warm pale oak library shelving"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* 8 Semester Folder Selector */}
      <section className="pt-8">
        <div className="flex items-center justify-between gap-4 mb-4">
          <h2 className="font-mono text-xs text-[#665F57] dark:text-[#8E96A4]">Select Semester Folder</h2>
          {isAdmin && (
            <button
              type="button"
              onClick={onOpenAdminAddSubject}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D3B6E] dark:text-[#6B93D6] hover:underline underline-offset-4 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Subject Folder
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5" role="tablist" aria-label="Semester folders">
          {SEMESTERS.map((sem) => {
            const active = selectedSemester === sem;
            const count = subjects.filter((s) => s.semester === sem).length;
            return (
              <button
                key={sem}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onSelectSemester(sem)}
                className={`text-left px-3.5 py-3 rounded-md border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#1D3B6E] dark:bg-[#2A5298] border-[#1D3B6E] dark:border-[#2A5298] text-white'
                    : 'bg-white dark:bg-[#161B22] border-[#E4DFD5] dark:border-[#2B323D] text-[#191715] dark:text-[#F1EFEA] hover:border-[#1D3B6E]/60 dark:hover:border-[#6B93D6]/70'
                }`}
              >
                <div className="flex items-center gap-1.5">
                  <Folder className={`w-3.5 h-3.5 shrink-0 ${active ? 'text-white/90' : 'text-[#1D3B6E] dark:text-[#6B93D6]'}`} />
                  <span className="text-xs font-semibold whitespace-nowrap">Semester {sem}</span>
                </div>
                <p
                  className={`mt-1.5 font-mono text-[11px] tabular-nums ${
                    active ? 'text-white/80' : 'text-[#665F57] dark:text-[#8E96A4]'
                  }`}
                >
                  {count} {count === 1 ? 'subject' : 'subjects'}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Filter Toolbar: Specialization Dropdown (from Semester 4+) + Search */}
      <section className="mt-8 pb-6 border-b border-[#E4DFD5] dark:border-[#2B323D] flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="flex flex-col sm:flex-row sm:items-end gap-4 flex-1">
          {requiresSpecialization ? (
            <div className="w-full sm:w-80">
              <label
                htmlFor="specialization-select"
                className="block font-mono text-xs text-[#1D3B6E] dark:text-[#6B93D6] mb-1.5"
              >
                Specialization (Semester {selectedSemester})
              </label>
              <div className="relative">
                <select
                  id="specialization-select"
                  value={selectedSpecialization}
                  onChange={(e) => onSelectSpecialization(e.target.value as Specialization)}
                  className="w-full appearance-none bg-white dark:bg-[#161B22] border border-[#C9C2B6] dark:border-[#343C4A] focus:border-[#1D3B6E] dark:focus:border-[#6B93D6] focus:outline-none focus:ring-2 focus:ring-[#1D3B6E]/15 dark:focus:ring-[#6B93D6]/20 rounded-md pl-3.5 pr-10 py-2.5 text-sm font-medium text-[#191715] dark:text-[#F1EFEA] cursor-pointer"
                >
                  {SPECIALIZATIONS.map((spec) => (
                    <option key={spec} value={spec}>
                      {spec}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-4 h-4 text-[#5A554E] dark:text-[#A9A49B] pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
              </div>
            </div>
          ) : (
            <div>
              <p className="font-mono text-xs text-[#665F57] dark:text-[#8E96A4] mb-1">Curriculum Track</p>
              <p className="text-sm font-medium text-[#191715] dark:text-[#F1EFEA] py-2">
                Common foundation subjects (specialization starts from Semester 4)
              </p>
            </div>
          )}

          <div className="w-full sm:max-w-xs md:ml-auto">
            <label htmlFor="subject-search" className="block font-mono text-xs text-[#665F57] dark:text-[#8E96A4] mb-1.5">
              Filter subjects
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-[#665F57] dark:text-[#8E96A4] pointer-events-none absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                id="subject-search"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by code or name..."
                className="w-full bg-white dark:bg-[#161B22] border border-[#E4DFD5] dark:border-[#343C4A] focus:border-[#1D3B6E] dark:focus:border-[#6B93D6] focus:outline-none focus:ring-2 focus:ring-[#1D3B6E]/15 dark:focus:ring-[#6B93D6]/20 rounded-md pl-9 pr-3 py-2.5 text-sm text-[#191715] dark:text-[#F1EFEA] placeholder:text-[#9C968D] dark:placeholder:text-[#6B7482]"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Subject Folder Grid */}
      <section className="pt-8">
        <div className="flex items-baseline justify-between mb-6">
          <h2 className="font-display text-2xl font-semibold text-[#191715] dark:text-[#F1EFEA]">
            Semester {selectedSemester}
            {requiresSpecialization && (
              <span className="text-[#5A554E] dark:text-[#A9A49B] font-normal"> · {selectedSpecialization}</span>
            )}
          </h2>
          <p className="font-mono text-xs text-[#665F57] dark:text-[#8E96A4] tabular-nums">
            {filteredSubjects.length} {filteredSubjects.length === 1 ? 'folder' : 'folders'}
          </p>
        </div>

        {filteredSubjects.length === 0 ? (
          <div className="bg-white dark:bg-[#161B22] border border-[#E4DFD5] dark:border-[#2B323D] rounded-lg p-10 text-center">
            <p className="font-display text-xl text-[#191715] dark:text-[#F1EFEA]">No subject folders match this filter</p>
            <p className="mt-2 text-sm text-[#5A554E] dark:text-[#A9A49B]">
              {searchQuery
                ? 'Try clearing your search query or choosing a different specialization.'
                : 'Admins have not added subjects for this semester and specialization yet.'}
            </p>
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="mt-4 px-4 py-2 text-xs font-semibold text-[#1D3B6E] dark:text-[#6B93D6] border border-[#1D3B6E] dark:border-[#6B93D6] rounded-md hover:bg-[#EBF0F7] dark:hover:bg-[#1D283A] transition-colors cursor-pointer"
              >
                Clear search
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredSubjects.map((subject) => (
              <button
                key={subject.id}
                type="button"
                onClick={() => onOpenSubject(subject)}
                className="group text-left bg-white dark:bg-[#161B22] border border-[#E4DFD5] dark:border-[#2B323D] hover:border-[#1D3B6E] dark:hover:border-[#6B93D6] rounded-lg p-6 transition-colors flex flex-col justify-between cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D3B6E] dark:focus-visible:ring-[#6B93D6]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs font-mono text-[#5A554E] dark:text-[#A9A49B] tabular-nums">
                    <span className="text-[#1D3B6E] dark:text-[#6B93D6] font-medium">{subject.code}</span>
                    <span>
                      {subject.credits} {subject.credits === 1 ? 'Credit' : 'Credits'}
                    </span>
                  </div>

                  <div className="mt-4 flex items-start gap-3">
                    <Folder className="w-5 h-5 text-[#1D3B6E] dark:text-[#6B93D6] shrink-0 mt-0.5" />
                    <h3 className="font-display text-xl font-semibold text-[#191715] dark:text-[#F1EFEA] group-hover:text-[#1D3B6E] dark:group-hover:text-[#6B93D6] transition-colors leading-snug">
                      {subject.name}
                    </h3>
                  </div>

                  <p className="mt-3 text-sm text-[#5A554E] dark:text-[#A9A49B] leading-relaxed line-clamp-2">
                    {subject.description || 'Contains Notes, Syllabus, PYQs, and original Materials by Admins.'}
                  </p>
                </div>

                <div className="mt-6 pt-4 border-t border-[#EFECE5] dark:border-[#252B36] flex items-center justify-between text-xs text-[#5A554E] dark:text-[#A9A49B]">
                  <span className="font-mono tabular-nums text-[#191715] dark:text-[#F1EFEA]">
                    {subject.resourceCount} {subject.resourceCount === 1 ? 'resource' : 'resources'}
                  </span>
                  <span className="text-[#665F57] dark:text-[#8E96A4] group-hover:text-[#1D3B6E] dark:group-hover:text-[#6B93D6] transition-colors">
                    Notes · Syllabus · PYQs · Originals
                  </span>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
