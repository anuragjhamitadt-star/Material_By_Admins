import { ExternalLink, Mail, Pencil } from 'lucide-react';
import { AdminProfile } from '../types/archive';

interface AdminsPageProps {
  profiles: AdminProfile[];
  isAdmin: boolean;
  onEditProfiles: () => void;
}

const TEAM_IMAGE = '/images/admins_team_study_1798466508862.jpg';

export function AdminsPage({ profiles, isAdmin, onEditProfiles }: AdminsPageProps) {
  const ordered = [...profiles].sort((a, b) => a.order - b.order);

  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 pt-10 pb-16">
      {/* Header */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-end pb-10 border-b border-[#E4DFD5] dark:border-[#2B323D]">
        <div className="lg:col-span-7">
          <p className="font-mono text-xs text-[#1D3B6E] dark:text-[#6B93D6] mb-3">
            About the Team · TheOGAdmins
          </p>
          <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-semibold text-[#191715] dark:text-[#F1EFEA] leading-tight text-balance">
            Five students keeping every folder clean and up to date.
          </h1>
          <p className="mt-4 text-base text-[#5A554E] dark:text-[#A9A49B] leading-relaxed max-w-2xl">
            Materials by Admins is maintained by five classmates volunteering time between lectures and labs. Reach out directly to the admin handling your track if you spot a missing paper, broken link, or want to suggest a revision guide.
          </p>
        </div>

        <div className="lg:col-span-5 flex lg:justify-end">
          {isAdmin && (
            <button
              type="button"
              onClick={onEditProfiles}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#1D3B6E] dark:bg-[#2A5298] hover:bg-[#152D55] dark:hover:bg-[#3563B3] rounded-md transition-colors cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5" />
              Edit Admin Profiles
            </button>
          )}
        </div>
      </section>

      {/* Wide Editorial Team Photograph */}
      <section className="mt-10">
        <div className="overflow-hidden rounded-lg border border-[#E4DFD5] dark:border-[#2B323D] bg-[#EFECE5] dark:bg-[#161B22] h-64 sm:h-80 lg:h-[420px]">
          <img
            src={TEAM_IMAGE}
            alt="Five university computer science students collaborating around a study table"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center"
          />
        </div>
        <p className="mt-2.5 text-xs text-[#665F57] dark:text-[#8E96A4] font-display italic">
          Independent student editorial group curating notes, PYQs, and original study guides across five CSE specializations.
        </p>
      </section>

      {/* 5 Admin Profile Directory */}
      <section className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {ordered.length === 0 && <p className="py-10 text-center">Nothing here yet.</p>}
        {ordered.map((admin) => (
          <article
            key={admin.id}
            className="bg-white dark:bg-[#161B22] border border-[#E4DFD5] dark:border-[#2B323D] rounded-lg p-7 flex flex-col justify-between transition-colors"
          >
            {admin.photoData && <img src={admin.photoData} alt={admin.name} className="w-24 h-24 rounded-full mb-3" />}
            <div>
              <div className="flex items-center justify-between text-xs font-mono text-[#665F57] dark:text-[#8E96A4] tabular-nums">
                <span>Admin 0{admin.order}</span>
                <span>{admin.year}</span>
              </div>

              <h2 className="mt-4 font-display text-2xl font-semibold text-[#191715] dark:text-[#F1EFEA]">
                {admin.name}
              </h2>
              <p className="mt-1 text-sm font-medium text-[#1D3B6E] dark:text-[#6B93D6]">{admin.role}</p>
              <p className="mt-0.5 text-xs text-[#665F57] dark:text-[#8E96A4]">{admin.branch}</p>

              <p className="mt-4 text-sm text-[#5A554E] dark:text-[#A9A49B] leading-relaxed">{admin.bio}</p>
            </div>

            <div className="mt-6 pt-5 border-t border-[#EFECE5] dark:border-[#252B36] space-y-2 text-xs">
              {admin.publicEmail && (
                <a
                  href={`mailto:${admin.publicEmail}`}
                  className="flex items-center gap-2 text-[#191715] dark:text-[#F1EFEA] hover:text-[#1D3B6E] dark:hover:text-[#6B93D6] transition-colors truncate"
                >
                  <Mail className="w-3.5 h-3.5 text-[#665F57] dark:text-[#8E96A4] shrink-0" />
                  <span className="truncate">{admin.publicEmail}</span>
                </a>
              )}
              {admin.contactHandle && (
                <p className="font-mono text-[#5A554E] dark:text-[#A9A49B]">Contact: {admin.contactHandle}</p>
              )}
              {(admin.githubUrl || admin.linkedinUrl) && (
                <div className="flex items-center gap-4 pt-1">
                  {admin.linkedinUrl && (
                    <a
                      href={admin.linkedinUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[#1D3B6E] dark:text-[#6B93D6] hover:underline underline-offset-4"
                    >
                      LinkedIn
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                  {admin.githubUrl && (
                    <a
                      href={admin.githubUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[#1D3B6E] dark:text-[#6B93D6] hover:underline underline-offset-4"
                    >
                      GitHub
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              )}
            </div>
          </article>
        ))}
      </section>
    </div>
  );
}
