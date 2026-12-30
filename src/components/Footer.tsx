import { ActivePage } from '../types/archive';

interface FooterProps {
  onNavigate: (page: ActivePage) => void;
  isAdmin: boolean;
}

export function Footer({ onNavigate, isAdmin }: FooterProps) {
  const go = (page: ActivePage) => {
    onNavigate(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="border-t border-[#E4DFD5] dark:border-[#2B323D] bg-[#F4F1EA] dark:bg-[#131820] mt-20 transition-colors">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
          <div className="md:col-span-6">
            <p className="font-display text-xl font-semibold text-[#191715] dark:text-[#F1EFEA]">
              Materials by Admins
            </p>
            <p className="font-mono text-[11px] text-[#665F57] dark:text-[#8E96A4] mt-0.5">
              By TheOGAdmins
            </p>
            <p className="mt-3 text-sm text-[#5A554E] dark:text-[#A9A49B] leading-relaxed max-w-xl">
              An independent student-run academic archive maintained by five classmates. This is not an official college website. We do not claim ownership of university syllabi, question papers, or external PDFs—we only own the original study materials, revision sheets, and walkthroughs created by our admin team.
            </p>
          </div>

          <div className="md:col-span-3">
            <p className="font-mono text-xs text-[#665F57] dark:text-[#8E96A4] mb-3">Archive</p>
            <ul className="space-y-2 text-sm text-[#5A554E] dark:text-[#A9A49B]">
              <li>
                <button type="button" onClick={() => go('welcome')} className="hover:text-[#1D3B6E] dark:hover:text-[#6B93D6] transition-colors cursor-pointer">
                  Welcome & Motive
                </button>
              </li>
              <li>
                <button type="button" onClick={() => go('materials')} className="hover:text-[#1D3B6E] dark:hover:text-[#6B93D6] transition-colors cursor-pointer">
                  Semesters 1 to 8
                </button>
              </li>
              <li>
                <button type="button" onClick={() => go('admins')} className="hover:text-[#1D3B6E] dark:hover:text-[#6B93D6] transition-colors cursor-pointer">
                  About the 5 Admins
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3">
            <p className="font-mono text-xs text-[#665F57] dark:text-[#8E96A4] mb-3">Initiative</p>
            <ul className="space-y-2 text-sm text-[#5A554E] dark:text-[#A9A49B]">
              <li>
                <button type="button" onClick={() => go('support')} className="hover:text-[#1D3B6E] dark:hover:text-[#6B93D6] transition-colors cursor-pointer">
                  Voluntary Support
                </button>
              </li>
              {isAdmin && (
                <li>
                  <button type="button" onClick={() => go('admin-panel')} className="hover:text-[#1D3B6E] dark:hover:text-[#6B93D6] transition-colors cursor-pointer">
                    Admin Panel
                  </button>
                </li>
              )}
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-[#E4DFD5] dark:border-[#2B323D] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#665F57] dark:text-[#8E96A4]">
          <p>© {new Date().getFullYear()} Materials by Admins · By TheOGAdmins</p>
          <p className="font-mono tabular-nums">Semesters 1–8 · 5 CSE Tracks</p>
        </div>
      </div>
    </footer>
  );
}
