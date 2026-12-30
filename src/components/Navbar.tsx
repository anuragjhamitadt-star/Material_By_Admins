import { useState } from 'react';
import { Menu, Moon, Sun, X } from 'lucide-react';
import { ActivePage } from '../types/archive';

interface NavbarProps {
  activePage: ActivePage;
  onNavigate: (page: ActivePage) => void;
  isAdmin: boolean;
  isDark: boolean;
  onToggleTheme: () => void;
}

const NAV_ITEMS: { id: ActivePage; label: string }[] = [
  { id: 'welcome', label: 'Welcome' },
  { id: 'materials', label: 'Materials' },
  { id: 'admins', label: 'Admins' },
  { id: 'support', label: 'Support' },
];

export function Navbar({ activePage, onNavigate, isAdmin, isDark, onToggleTheme }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (page: ActivePage) => {
    onNavigate(page);
    setMobileOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <header className="sticky top-0 z-40 bg-[#F9F7F3]/95 dark:bg-[#0E1116]/95 backdrop-blur-sm border-b border-[#E4DFD5] dark:border-[#2B323D] transition-colors">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand Wordmark + requested small sub-credit */}
        <button
          type="button"
          onClick={() => handleNav('welcome')}
          className="text-left flex flex-col justify-center shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D3B6E] dark:focus-visible:ring-[#6B93D6] rounded-sm"
        >
          <span className="font-display text-lg sm:text-xl font-semibold tracking-tight text-[#191715] dark:text-[#F1EFEA] whitespace-nowrap leading-tight">
            Materials by Admins
          </span>
          <span className="font-mono text-[10px] tracking-wide text-[#665F57] dark:text-[#8E96A4] whitespace-nowrap leading-tight mt-0.5">
            By TheOGAdmins
          </span>
        </button>

        {/* Zone 2: 4 Clean Single-Line Nav Links */}
        <nav className="hidden md:flex items-center gap-7" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => {
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`relative py-1 text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  isActive
                    ? 'text-[#1D3B6E] dark:text-[#6B93D6]'
                    : 'text-[#5A554E] dark:text-[#A9A49B] hover:text-[#191715] dark:hover:text-[#F1EFEA]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span className="absolute left-0 right-0 -bottom-[19px] h-[2px] bg-[#1D3B6E] dark:bg-[#6B93D6]" />
                )}
              </button>
            );
          })}
          {isAdmin && (
            <button
              type="button"
              onClick={() => handleNav('admin-panel')}
              className={`relative py-1 text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                activePage === 'admin-panel'
                  ? 'text-[#1D3B6E] dark:text-[#6B93D6]'
                  : 'text-[#5A554E] dark:text-[#A9A49B] hover:text-[#191715] dark:hover:text-[#F1EFEA]'
              }`}
            >
              Admin Panel
              {activePage === 'admin-panel' && (
                <span className="absolute left-0 right-0 -bottom-[19px] h-[2px] bg-[#1D3B6E] dark:bg-[#6B93D6]" />
              )}
            </button>
          )}
        </nav>

        {/* Zone 3: Theme Switch (Admin Sign In hidden from participant view) */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            className="inline-flex items-center gap-2 px-3 py-2 text-xs font-medium text-[#191715] dark:text-[#F1EFEA] border border-[#D6D1C4] dark:border-[#2B323D] bg-white/80 dark:bg-[#161B22] hover:bg-[#EFECE5] dark:hover:bg-[#1D232C] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isDark ? <Sun className="w-3.5 h-3.5 text-[#E8C574]" /> : <Moon className="w-3.5 h-3.5 text-[#1D3B6E]" />}
            <span className="hidden sm:inline">{isDark ? 'Light' : 'Dark'}</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 text-[#191715] dark:text-[#F1EFEA] hover:bg-[#EFECE5] dark:hover:bg-[#1D232C] rounded-md transition-colors cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown Navigation */}
      {mobileOpen && (
        <div className="md:hidden bg-[#F9F7F3] dark:bg-[#0E1116] border-b border-[#E4DFD5] dark:border-[#2B323D] px-5 pb-5 pt-2">
          <div className="flex flex-col divide-y divide-[#E4DFD5] dark:divide-[#2B323D]">
            {NAV_ITEMS.map((item) => {
              const isActive = activePage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNav(item.id)}
                  className={`py-3 text-left text-sm font-medium ${
                    isActive
                      ? 'text-[#1D3B6E] dark:text-[#6B93D6]'
                      : 'text-[#191715] dark:text-[#F1EFEA]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
            {isAdmin && (
              <button
                type="button"
                onClick={() => handleNav('admin-panel')}
                className={`py-3 text-left text-sm font-medium ${
                  activePage === 'admin-panel'
                    ? 'text-[#1D3B6E] dark:text-[#6B93D6]'
                    : 'text-[#191715] dark:text-[#F1EFEA]'
                }`}
              >
                Admin Panel
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
