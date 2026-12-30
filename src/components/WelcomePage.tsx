import { ArrowRight, Archive, FileArchive, FileText, PlaySquare } from 'lucide-react';
import { ActivePage, SEMESTERS, Subject } from '../types/archive';

interface WelcomePageProps {
  subjects: Subject[];
  onNavigate: (page: ActivePage) => void;
  onSelectSemester: (sem: number) => void;
}

const HERO_IMAGE = '/images/hero_student_archive_1798466508722.jpg';
const NOTES_IMAGE = '/images/welcome_editorial_notes_1798466509483.jpg';

export function WelcomePage({ subjects, onNavigate, onSelectSemester }: WelcomePageProps) {
  const totalResources = subjects.reduce((sum, s) => sum + (s.resourceCount || 0), 0);

  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8">
      {/* Hero Split */}
      <section className="pt-10 pb-12 lg:pt-14 lg:pb-16 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
        <div className="lg:col-span-6 flex flex-col justify-between py-2">
          <div>
            <p className="font-mono text-xs text-[#1D3B6E] dark:text-[#6B93D6] tracking-wide mb-4">
              Student Initiative · Independent Academic Archive
            </p>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.4rem] font-semibold tracking-tight text-[#191715] dark:text-[#F1EFEA] leading-[1.08] text-balance">
              Course notes, past papers, and our own study guides in one calm place.
            </h1>
            <p className="mt-6 text-base sm:text-[1.05rem] text-[#5A554E] dark:text-[#A9A49B] leading-relaxed max-w-xl">
              Materials by Admins (By TheOGAdmins) is built by five classmates so you stop hunting across dead group chats the night before exams. Every semester folder is organized cleanly by subject code, credits, and specialization—paired with original revision sheets and video walkthroughs written by us.
            </p>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={() => onNavigate('materials')}
              className="inline-flex items-center gap-2.5 px-6 py-3 text-sm font-semibold text-white bg-[#1D3B6E] dark:bg-[#2A5298] hover:bg-[#152D55] dark:hover:bg-[#3563B3] rounded-md transition-colors cursor-pointer"
            >
              Browse Materials
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('admins')}
              className="text-sm font-medium text-[#191715] dark:text-[#F1EFEA] underline underline-offset-4 decoration-[#C9C2B6] dark:decoration-[#454E5E] hover:decoration-[#1D3B6E] dark:hover:decoration-[#6B93D6] hover:text-[#1D3B6E] dark:hover:text-[#6B93D6] transition-colors cursor-pointer"
            >
              Meet the 5 Admins
            </button>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="relative h-72 sm:h-96 lg:h-full min-h-[340px] w-full overflow-hidden rounded-lg border border-[#E4DFD5] dark:border-[#2B323D] bg-[#EFECE5] dark:bg-[#161B22]">
            <img
              src={HERO_IMAGE}
              alt="Sunlit university library desk with annotated engineering notebooks, binders, and laptop"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          <p className="mt-2.5 text-xs text-[#665F57] dark:text-[#8E96A4] font-display italic">
            Built for quick exam lookup across Semesters 1 through 8 without clutter or sign-up walls.
          </p>
        </div>
      </section>

      {/* Full-width 4-Column Archive Index Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 border-y border-[#E4DFD5] dark:border-[#2B323D] py-7 gap-y-6 gap-x-8">
        <div>
          <p className="font-mono text-2xl sm:text-3xl font-medium text-[#191715] dark:text-[#F1EFEA] tabular-nums">08</p>
          <p className="mt-1 text-xs text-[#5A554E] dark:text-[#A9A49B]">Semester Folders (Sem 1–8)</p>
        </div>
        <div>
          <p className="font-mono text-2xl sm:text-3xl font-medium text-[#191715] dark:text-[#F1EFEA] tabular-nums">05</p>
          <p className="mt-1 text-xs text-[#5A554E] dark:text-[#A9A49B]">CSE Specializations from Sem 4</p>
        </div>
        <div>
          <p className="font-mono text-2xl sm:text-3xl font-medium text-[#191715] dark:text-[#F1EFEA] tabular-nums">{totalResources}</p>
          <p className="mt-1 text-xs text-[#5A554E] dark:text-[#A9A49B]">Cataloged Study Resources</p>
        </div>
        <div>
          <p className="font-mono text-2xl sm:text-3xl font-medium text-[#191715] dark:text-[#F1EFEA] tabular-nums">05</p>
          <p className="mt-1 text-xs text-[#5A554E] dark:text-[#A9A49B]">Student Admins Curating</p>
        </div>
      </section>

      {/* Ownership & Student Initiative Statement */}
      <section className="py-16 lg:py-20">
        <div className="bg-white dark:bg-[#161B22] border border-[#E4DFD5] dark:border-[#2B323D] rounded-lg p-8 sm:p-10 lg:p-12 transition-colors">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-4">
              <p className="font-mono text-xs text-[#8A2C1D] dark:text-[#E58574] mb-2">Important Notice</p>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#191715] dark:text-[#F1EFEA] leading-tight text-balance">
                A student initiative, not an official college site.
              </h2>
            </div>
            <div className="lg:col-span-8 space-y-4 text-[0.98rem] text-[#5A554E] dark:text-[#A9A49B] leading-relaxed max-w-3xl">
              <p>
                We built <span className="text-[#191715] dark:text-[#F1EFEA] font-medium">Materials by Admins</span> purely to help fellow students navigate coursework, syllabus updates, and past exam papers with less stress. We are not affiliated with, endorsed by, or operating as the university administration.
              </p>
              <p>
                <span className="text-[#191715] dark:text-[#F1EFEA] font-medium">Ownership transparency:</span> We do not own any external university question papers, official syllabi, or third-party slide decks hosted or linked here. The only material owned by us is the original content placed inside each subject&apos;s <span className="text-[#1B5138] dark:text-[#5DBB8D] font-medium">Materials by Admins</span> folder—such as our own handwritten summaries, revision sheets, and walkthrough videos.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* How This Is Different — Split Editorial Section */}
      <section className="pb-16 lg:pb-24 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
        <div className="lg:col-span-5">
          <div className="overflow-hidden rounded-lg border border-[#E4DFD5] dark:border-[#2B323D] bg-[#EFECE5] dark:bg-[#161B22] aspect-[4/3]">
            <img
              src={NOTES_IMAGE}
              alt="Clean hand-drawn algorithm flowchart and binary search tree study notes"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-top scale-[1.18] origin-top"
            />
          </div>
        </div>

        <div className="lg:col-span-7">
          <p className="font-mono text-xs text-[#5A554E] dark:text-[#8E96A4] mb-3">Why We Built It Differently</p>
          <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#191715] dark:text-[#F1EFEA] leading-tight text-balance">
            Designed for the actual way students prepare for exams.
          </h2>

          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-8 border-t border-[#E4DFD5] dark:border-[#2B323D] pt-8">
            <div>
              <FileArchive className="w-5 h-5 text-[#1D3B6E] dark:text-[#6B93D6] mb-3" />
              <h3 className="font-display text-lg font-semibold text-[#191715] dark:text-[#F1EFEA]">One-click Notes ZIP</h3>
              <p className="mt-1.5 text-sm text-[#5A554E] dark:text-[#A9A49B] leading-relaxed">
                Skip downloading twenty separate files. Every subject&apos;s Notes tab bundles all lecture PDFs into a single organized ZIP archive.
              </p>
            </div>

            <div>
              <FileText className="w-5 h-5 text-[#1D3B6E] dark:text-[#6B93D6] mb-3" />
              <h3 className="font-display text-lg font-semibold text-[#191715] dark:text-[#F1EFEA]">Indexed PYQ Compendium</h3>
              <p className="mt-1.5 text-sm text-[#5A554E] dark:text-[#A9A49B] leading-relaxed">
                Download All PYQs merges every question paper into one branded PDF with a cover page and a clickable index showing exact starting pages.
              </p>
            </div>

            <div>
              <Archive className="w-5 h-5 text-[#1D3B6E] dark:text-[#6B93D6] mb-3" />
              <h3 className="font-display text-lg font-semibold text-[#191715] dark:text-[#F1EFEA]">Specialization-aware</h3>
              <p className="mt-1.5 text-sm text-[#5A554E] dark:text-[#A9A49B] leading-relaxed">
                Semesters 1–3 stay shared and simple. Starting from Semester 4, switch directly between all five CSE tracks using the specialization selector.
              </p>
            </div>

            <div>
              <PlaySquare className="w-5 h-5 text-[#1B5138] dark:text-[#5DBB8D] mb-3" />
              <h3 className="font-display text-lg font-semibold text-[#191715] dark:text-[#F1EFEA]">Originals & YouTube Player</h3>
              <p className="mt-1.5 text-sm text-[#5A554E] dark:text-[#A9A49B] leading-relaxed">
                Our custom revision sheets sit alongside embedded YouTube explainer videos inside Materials by Admins so you never leave the subject folder.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Direct Semester Jump Directory */}
      <section className="pb-10 border-t border-[#E4DFD5] dark:border-[#2B323D] pt-14">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="font-mono text-xs text-[#5A554E] dark:text-[#8E96A4] mb-2">Quick Entry</p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#191715] dark:text-[#F1EFEA]">
              Jump straight to a semester folder
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('materials')}
            className="text-sm font-medium text-[#1D3B6E] dark:text-[#6B93D6] hover:underline underline-offset-4 cursor-pointer whitespace-nowrap shrink-0"
          >
            Open full library
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {SEMESTERS.map((sem) => {
            const count = subjects.filter((s) => s.semester === sem).length;
            return (
              <button
                key={sem}
                type="button"
                onClick={() => onSelectSemester(sem)}
                className="group text-left bg-white dark:bg-[#161B22] border border-[#E4DFD5] dark:border-[#2B323D] hover:border-[#1D3B6E] dark:hover:border-[#6B93D6] rounded-lg p-5 transition-colors cursor-pointer"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs text-[#665F57] dark:text-[#8E96A4] tabular-nums">0{sem}</span>
                  <ArrowRight className="w-4 h-4 text-[#C9C2B6] dark:text-[#4B5565] group-hover:text-[#1D3B6E] dark:group-hover:text-[#6B93D6] transition-colors" />
                </div>
                <p className="mt-4 font-display text-lg font-semibold text-[#191715] dark:text-[#F1EFEA] group-hover:text-[#1D3B6E] dark:group-hover:text-[#6B93D6] transition-colors">
                  Semester {sem}
                </p>
                <p className="mt-1 text-xs text-[#5A554E] dark:text-[#A9A49B] tabular-nums">
                  {count} {count === 1 ? 'subject' : 'subjects'}
                  {sem >= 4 ? ' · Specialization' : ' · Common'}
                </p>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
