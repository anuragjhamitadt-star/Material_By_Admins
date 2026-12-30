import { ActivePage } from '../types/archive';

interface SupportPageProps {
  onNavigate: (page: ActivePage) => void;
}

export function SupportPage({ onNavigate }: SupportPageProps) {
  return (
    <div className="max-w-4xl mx-auto px-5 sm:px-8 pt-12 pb-20">
      <p className="font-mono text-xs text-[#1D3B6E] dark:text-[#6B93D6] mb-3">Voluntary Support</p>
      <h1 className="font-display text-3xl sm:text-5xl font-semibold text-[#191715] dark:text-[#F1EFEA] leading-tight text-balance">
        Always free to use. Optional support, only if you want to.
      </h1>

      <p className="mt-6 text-base text-[#5A554E] dark:text-[#A9A49B] leading-relaxed max-w-2xl">
        Every PDF, Notes ZIP bundle, indexed PYQ compendium, and admin-made guide on this site stays completely open with zero paywalls, zero logins for students, and zero locked folders.
      </p>

      <div className="mt-10 bg-white dark:bg-[#161B22] border border-[#E4DFD5] dark:border-[#2B323D] rounded-lg p-8 sm:p-10 transition-colors">
        <h2 className="font-display text-2xl font-semibold text-[#191715] dark:text-[#F1EFEA]">
          Donation details will be added at the end
        </h2>
        <p className="mt-3 text-sm sm:text-[0.95rem] text-[#5A554E] dark:text-[#A9A49B] leading-relaxed">
          We are finishing the academic library first before enabling optional support links (such as a UPI QR or voluntary coffee link to help cover domain and hosting costs). Even after it goes live, contributing will remain 100% optional—only if you find the archive genuinely helpful and want to chip in.
        </p>

        <div className="mt-8 pt-6 border-t border-[#EFECE5] dark:border-[#252B36] grid grid-cols-1 sm:grid-cols-3 gap-6 text-xs text-[#5A554E] dark:text-[#A9A49B]">
          <div>
            <p className="font-mono text-[#191715] dark:text-[#F1EFEA] font-medium mb-1">Zero Paywalls</p>
            <p className="leading-relaxed">Nothing is hidden behind a donation gate or student subscription.</p>
          </div>
          <div>
            <p className="font-mono text-[#191715] dark:text-[#F1EFEA] font-medium mb-1">No Pressure</p>
            <p className="leading-relaxed">Sharing the site with a classmate already helps the initiative grow.</p>
          </div>
          <div>
            <p className="font-mono text-[#191715] dark:text-[#F1EFEA] font-medium mb-1">Student Maintained</p>
            <p className="leading-relaxed">Any future contributions go strictly toward archive hosting and domain renewal.</p>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap items-center gap-4">
          <button
            type="button"
            onClick={() => onNavigate('materials')}
            className="px-5 py-2.5 text-sm font-semibold text-white bg-[#1D3B6E] dark:bg-[#2A5298] hover:bg-[#152D55] dark:hover:bg-[#3563B3] rounded-md transition-colors cursor-pointer"
          >
            Back to Materials
          </button>
          <button
            type="button"
            onClick={() => onNavigate('admins')}
            className="text-sm font-medium text-[#191715] dark:text-[#F1EFEA] underline underline-offset-4 decoration-[#C9C2B6] dark:decoration-[#454E5E] hover:decoration-[#1D3B6E] dark:hover:decoration-[#6B93D6] hover:text-[#1D3B6E] dark:hover:text-[#6B93D6] transition-colors cursor-pointer"
          >
            Contact the 5 Admins
          </button>
        </div>
      </div>
    </div>
  );
}
