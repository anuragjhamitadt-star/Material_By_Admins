import { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Download,
  ExternalLink,
  Eye,
  FileArchive,
  FileText,
  Loader2,
  Play,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {
  CATEGORY_LABELS,
  ResourceCategory,
  ResourceItem,
  Subject,
  formatBytes,
} from '../types/archive';
import { toast } from '../lib/toast';
import {
  PyqIndexEntry,
  downloadAllNotesZip,
  downloadAllPyqsIndexedPdf,
  generateSpecimenPdfBytes,
  triggerBlobDownload,
} from '../lib/pdfEngine';
import { downloadResourceChunks } from '../lib/firestoreService';

interface SubjectDetailViewProps {
  subject: Subject;
  resources: ResourceItem[];
  loading: boolean;
  isAdmin: boolean;
  isUsingPreviewData: boolean;
  onBack: () => void;
  onOpenUploadForCategory: (subject: Subject, category: ResourceCategory) => void;
  folder: ResourceCategory;
  onDeleteResource: (subjectId: string, resourceId: string) => Promise<void>;
}

const PdfPreview = lazy(() => import('./PdfPreview'));

const CATEGORIES: ResourceCategory[] = ['notes', 'syllabus', 'pyqs', 'admin_materials'];

export function SubjectDetailView({
  subject,
  resources,
  loading,
  isAdmin,
  isUsingPreviewData,
  onBack,
  onOpenUploadForCategory,
  folder,
  onDeleteResource,
}: SubjectDetailViewProps) {
  const activeTab = folder;
  const setActiveTab = (category: ResourceCategory) => {
    window.location.hash = `#/subject/${subject.id}/${category}`;
  };
  const copyLink = async (path: string) => {
    const link = `${window.location.origin}${window.location.pathname}#/${path}`;
    try {
      await navigator.clipboard.writeText(link);
      toast('Link copied.');
    } catch {
      window.prompt('Copy this link:', link);
    }
  };
  const [activeVideoId, setActiveVideoId] = useState<string | null>(null);
  const [busyLabel, setBusyLabel] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
    indexPreview?: PyqIndexEntry[];
  } | null>(null);
  const [previewDoc, setPreviewDoc] = useState<{
    title: string;
    url: string;
    data: Uint8Array;
    fileName: string;
  } | null>(null);

  useEffect(() => {
    setStatusMessage(null);
    setActiveVideoId(null);
  }, [activeTab, subject.id]);

  useEffect(() => {
    return () => {
      if (previewDoc?.url) {
        URL.revokeObjectURL(previewDoc.url);
      }
    };
  }, [previewDoc]);

  useEffect(() => {
    if (statusMessage) toast(statusMessage.text);
  }, [statusMessage]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setPreviewDoc(null);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const grouped = useMemo(() => {
    const map: Record<ResourceCategory, ResourceItem[]> = {
      notes: [],
      syllabus: [],
      pyqs: [],
      admin_materials: [],
    };
    for (const r of resources) {
      if (map[r.category]) map[r.category].push(r);
    }
    return map;
  }, [resources]);

  const currentItems = grouped[activeTab];

  const resolvePdfBytes = async (resource: ResourceItem): Promise<Uint8Array> => {
    if (resource.chunkCount && resource.chunkCount > 0 && !isUsingPreviewData) {
      return downloadResourceChunks(subject.id, resource.id);
    }
    if (resource.externalUrl) {
      const response = await fetch(resource.externalUrl);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return new Uint8Array(await response.arrayBuffer());
    }
    return generateSpecimenPdfBytes(resource, subject);
  };

  const handleSinglePreview = async (resource: ResourceItem) => {
    if (resource.kind === 'youtube' && resource.youtubeId) {
      setActiveVideoId(resource.youtubeId);
      return;
    }
    if (resource.kind === 'link' && resource.externalUrl) {
      window.open(resource.externalUrl, '_blank', 'noopener,noreferrer');
      return;
    }

    setBusyLabel(`Opening ${resource.title}...`);
    setStatusMessage(null);
    try {
      const bytes = await resolvePdfBytes(resource);
      const blob = new Blob([new Uint8Array(bytes)], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      setPreviewDoc({
        title: resource.title,
        url,
        data: bytes,
        fileName: resource.fileName || `${subject.code}_${resource.title}.pdf`,
      });
    } catch {
      if (resource.externalUrl) {
        setStatusMessage({
          type: 'error',
          text: 'Could not preview this external PDF inline due to host CORS rules. Use the Open Link button instead.',
        });
      } else {
        setStatusMessage({
          type: 'error',
          text: 'Failed to load this PDF. Please try again.',
        });
      }
    } finally {
      setBusyLabel(null);
    }
  };

  const handleSingleDownload = async (resource: ResourceItem) => {
    setBusyLabel(`Preparing ${resource.title}...`);
    setStatusMessage(null);
    try {
      const bytes = await resolvePdfBytes(resource);
      const name = resource.fileName || `${subject.code}_${resource.title.replace(/\s+/g, '_')}.pdf`;
      triggerBlobDownload(new Blob([new Uint8Array(bytes)], { type: 'application/pdf' }), name);
    } catch {
      setStatusMessage({
        type: 'error',
        text: 'This external PDF blocked direct download. Open the link in a new tab to save it.',
      });
    } finally {
      setBusyLabel(null);
    }
  };

  const handleDownloadAllNotesZip = async () => {
    const notes = grouped.notes.filter((n) => n.kind !== 'youtube');
    if (notes.length === 0) return;

    setStatusMessage(null);
    setBusyLabel('Starting ZIP archive...');
    try {
      const result = await downloadAllNotesZip(subject, notes, resolvePdfBytes, setBusyLabel);
      const skippedNote =
        result.skippedExternal.length > 0
          ? ` (${result.skippedExternal.length} external link(s) skipped due to CORS and listed in INDEX_README.txt.)`
          : '';
      setStatusMessage({
        type: 'success',
        text: `Downloaded ${subject.code}_All_Notes.zip with ${result.included} PDF${result.included === 1 ? '' : 's'}${skippedNote}.`,
      });
    } catch {
      setStatusMessage({
        type: 'error',
        text: 'Could not build the Notes ZIP archive. Please try again.',
      });
    } finally {
      setBusyLabel(null);
    }
  };

  const handleDownloadAllPyqsPdf = async () => {
    const pyqs = grouped.pyqs.filter((p) => p.kind === 'pdf');
    if (pyqs.length === 0) return;

    setStatusMessage(null);
    setBusyLabel('Compiling indexed PYQ PDF...');
    try {
      const result = await downloadAllPyqsIndexedPdf(subject, pyqs, resolvePdfBytes, setBusyLabel);
      setStatusMessage({
        type: 'success',
        text: `Downloaded ${subject.code}_All_PYQs_Indexed.pdf (${result.totalPages} pages with branded cover and clickable index).`,
        indexPreview: result.entries,
      });
    } catch {
      setStatusMessage({
        type: 'error',
        text: 'Could not merge PYQ PDFs. Make sure each PYQ is uploaded directly or allows CORS access.',
      });
    } finally {
      setBusyLabel(null);
    }
  };

  const handleDelete = async (item: ResourceItem) => {
    const confirmed = window.confirm(`Remove "${item.title}" from ${subject.code}?`);
    if (!confirmed) return;
    setBusyLabel(`Removing ${item.title}...`);
    try {
      await onDeleteResource(subject.id, item.id);
      setStatusMessage({ type: 'success', text: `Removed "${item.title}".` });
    } catch {
      setStatusMessage({ type: 'error', text: 'Failed to delete resource. Verify admin permissions.' });
    } finally {
      setBusyLabel(null);
    }
  };

  const activeYouTubeResource = useMemo(
    () => resources.find((r) => r.kind === 'youtube' && r.youtubeId === activeVideoId) || null,
    [resources, activeVideoId]
  );

  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 pt-8 pb-20">
      {/* Breadcrumb Back */}
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm font-medium text-[#5A554E] dark:text-[#A9A49B] hover:text-[#1D3B6E] dark:hover:text-[#6B93D6] transition-colors cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Semester {subject.semester}
      </button>

      {/* Subject Header */}
      <section className="mt-6 pb-8 border-b border-[#E4DFD5] dark:border-[#2B323D] flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-[#5A554E] dark:text-[#A9A49B] tabular-nums">
            <span className="text-[#1D3B6E] dark:text-[#6B93D6] font-medium">{subject.code}</span>
            <span aria-hidden="true">·</span>
            <span>Semester {subject.semester}</span>
            <span aria-hidden="true">·</span>
            <span>{subject.credits} Credits</span>
            <span aria-hidden="true">·</span>
            <span>{resources.length} {resources.length === 1 ? 'Resource' : 'Resources'}</span>
          </div>

          <h1 className="mt-3 font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-semibold text-[#191715] dark:text-[#F1EFEA] leading-tight text-balance">
            {subject.name}
          </h1>

          {subject.description && (
            <p className="mt-3 text-sm sm:text-base text-[#5A554E] dark:text-[#A9A49B] max-w-2xl leading-relaxed">
              {subject.description}
            </p>
          )}

          {subject.semester >= 4 && subject.specializations.length > 0 && (
            <p className="mt-2.5 text-xs text-[#665F57] dark:text-[#8E96A4]">
              Tracks: {subject.specializations.join(' · ')}
            </p>
          )}
        </div>

        {isAdmin && !isUsingPreviewData && (
          <button
            type="button"
            onClick={() => onOpenUploadForCategory(subject, activeTab)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#1D3B6E] dark:bg-[#2A5298] hover:bg-[#152D55] dark:hover:bg-[#3563B3] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Upload to {CATEGORY_LABELS[activeTab]}
          </button>
        )}
      </section>

      {/* 4 Resource Tabs */}
      <section className="pt-6 border-b border-[#E4DFD5] dark:border-[#2B323D] flex items-center gap-1 overflow-x-auto" role="tablist">
        {CATEGORIES.map((cat) => {
          const active = activeTab === cat;
          const count = grouped[cat].length;
          return (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(cat)}
              className={`relative px-4 py-3 text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                active
                  ? 'text-[#1D3B6E] dark:text-[#6B93D6]'
                  : 'text-[#5A554E] dark:text-[#A9A49B] hover:text-[#191715] dark:hover:text-[#F1EFEA]'
              }`}
            >
              <span>{CATEGORY_LABELS[cat]}</span>
              <span className="ml-2 font-mono text-xs text-[#665F57] dark:text-[#8E96A4] tabular-nums">{count}</span>
              {active && (
                <span className="absolute left-0 right-0 bottom-0 h-[2px] bg-[#1D3B6E] dark:bg-[#6B93D6]" />
              )}
            </button>
          );
        })}
      </section>

      {/* Contextual Action Bar per Tab */}
      <div className="mt-4 flex flex-wrap gap-3 text-sm">
        <button type="button" className="rounded-md border px-3 py-1.5" onClick={() => copyLink(`subject/${subject.id}`)}>Copy subject link</button>
        <button type="button" className="rounded-md border px-3 py-1.5" onClick={() => copyLink(`subject/${subject.id}/${activeTab}`)}>Copy folder link</button>
      </div>

      <section className="mt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          {activeTab === 'notes' && (
            <p className="text-sm text-[#5A554E] dark:text-[#A9A49B]">
              Download individual PDFs or bundle every lecture note into one ZIP archive.
            </p>
          )}
          {activeTab === 'syllabus' && (
            <p className="text-sm text-[#5A554E] dark:text-[#A9A49B]">
              Course outline, credit breakdown, unit weightage, and recommended textbooks.
            </p>
          )}
          {activeTab === 'pyqs' && (
            <p className="text-sm text-[#5A554E] dark:text-[#A9A49B]">
              Download All PYQs merges every paper with a branded cover page and a dynamic starting-page index.
            </p>
          )}
          {activeTab === 'admin_materials' && (
            <p className="text-sm text-[#5A554E] dark:text-[#A9A49B]">
              Original revision guides and embedded YouTube walkthroughs created by our student admins.
            </p>
          )}
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {activeTab === 'notes' && grouped.notes.length > 0 && (
            <button
              type="button"
              disabled={Boolean(busyLabel)}
              onClick={handleDownloadAllNotesZip}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#1D3B6E] dark:bg-[#2A5298] hover:bg-[#152D55] dark:hover:bg-[#3563B3] disabled:opacity-60 rounded-md transition-colors whitespace-nowrap cursor-pointer"
            >
              {busyLabel ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileArchive className="w-3.5 h-3.5" />}
              All Notes Download (.zip)
            </button>
          )}

          {activeTab === 'pyqs' && grouped.pyqs.filter((p) => p.kind === 'pdf').length > 0 && (
            <button
              type="button"
              disabled={Boolean(busyLabel)}
              onClick={handleDownloadAllPyqsPdf}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#1D3B6E] dark:bg-[#2A5298] hover:bg-[#152D55] dark:hover:bg-[#3563B3] disabled:opacity-60 rounded-md transition-colors whitespace-nowrap cursor-pointer"
            >
              {busyLabel ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileText className="w-3.5 h-3.5" />}
              Download All PYQs (.pdf)
            </button>
          )}
        </div>
      </section>

      {/* Progress / Status Feedback */}
      {busyLabel && (
        <div className="mt-4 flex items-center gap-2.5 px-4 py-3 bg-[#EBF0F7] dark:bg-[#172336] border border-[#C7D4E8] dark:border-[#2E4668] rounded-md text-xs font-medium text-[#1D3B6E] dark:text-[#98B9EE]">
          <Loader2 className="w-4 h-4 animate-spin shrink-0" />
          <span>{busyLabel}</span>
        </div>
      )}

      {statusMessage && (
        <div
          className={`mt-4 px-4 py-3.5 border rounded-md text-xs ${
            statusMessage.type === 'success'
              ? 'bg-[#E8F2EC] dark:bg-[#13261E] border-[#B9D9C6] dark:border-[#27513D] text-[#1B5138] dark:text-[#7CD3A8]'
              : 'bg-[#F9ECEA] dark:bg-[#2B1918] border-[#E7C2BC] dark:border-[#633330] text-[#8A2C1D] dark:text-[#F09A8E]'
          }`}
        >
          <p className="font-medium">{statusMessage.text}</p>
          {statusMessage.indexPreview && statusMessage.indexPreview.length > 0 && (
            <div className="mt-3 pt-3 border-t border-[#B9D9C6]/70 dark:border-[#27513D]">
              <p className="font-mono text-[11px] mb-1.5">Generated PDF Index (Page 2):</p>
              <ul className="space-y-1 font-mono text-[11px] tabular-nums">
                {statusMessage.indexPreview.map((entry, idx) => (
                  <li key={`${entry.title}-${idx}`} className="flex items-center justify-between gap-4">
                    <span className="truncate">
                      {String(idx + 1).padStart(2, '0')}. {entry.title}
                    </span>
                    <span className="shrink-0">Starts p. {entry.startPage} ({entry.pageCount}p)</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* Embedded YouTube Player Stage */}
      {activeVideoId && activeTab === 'admin_materials' && (
        <section className="mt-6 bg-white dark:bg-[#161B22] border border-[#E4DFD5] dark:border-[#2B323D] rounded-lg overflow-hidden">
          <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#EFECE5] dark:border-[#252B36]">
            <div className="min-w-0">
              <p className="font-mono text-[11px] text-[#1B5138] dark:text-[#5DBB8D]">YouTube Player · Materials by Admins</p>
              <p className="font-display text-lg font-semibold text-[#191715] dark:text-[#F1EFEA] truncate">
                {activeYouTubeResource?.title || 'Video Walkthrough'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveVideoId(null)}
              aria-label="Close video player"
              className="p-2 text-[#5A554E] dark:text-[#A9A49B] hover:text-[#191715] dark:hover:text-[#F1EFEA] hover:bg-[#EFECE5] dark:hover:bg-[#1D232C] rounded-md cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="relative aspect-video w-full bg-[#111]">
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${activeVideoId}?rel=0&autoplay=1`}
              title={activeYouTubeResource?.title || 'YouTube Video Player'}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              className="w-full h-full border-0"
            />
          </div>
        </section>
      )}

      {/* Resource List */}
      <section className="mt-6">
        {loading ? (
          <div className="py-16 flex items-center justify-center gap-2 text-sm text-[#5A554E] dark:text-[#A9A49B]">
            <Loader2 className="w-4 h-4 animate-spin text-[#1D3B6E] dark:text-[#6B93D6]" />
            Loading {CATEGORY_LABELS[activeTab]}...
          </div>
        ) : currentItems.length === 0 ? (
          <div className="bg-white dark:bg-[#161B22] border border-[#E4DFD5] dark:border-[#2B323D] rounded-lg p-12 text-center">
            <p className="font-display text-xl text-[#191715] dark:text-[#F1EFEA]">No items in {CATEGORY_LABELS[activeTab]} yet</p>
            <p className="mt-2 text-sm text-[#5A554E] dark:text-[#A9A49B]">
              {isAdmin && !isUsingPreviewData
                ? 'Use the Upload button above to add PDFs or YouTube walkthroughs.'
                : 'Check back soon—admins add new material throughout the semester.'}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#E4DFD5] dark:divide-[#252B36] bg-white dark:bg-[#161B22] border border-[#E4DFD5] dark:border-[#2B323D] rounded-lg overflow-hidden">
            {currentItems.map((item, idx) => {
              const isYouTube = item.kind === 'youtube' && Boolean(item.youtubeId);
              const metaTokens = [
                item.unit || null,
                item.examType || null,
                item.year || null,
                isYouTube ? 'YouTube Video' : item.kind === 'link' ? 'External Link' : formatBytes(item.fileSizeBytes),
                item.pageCount && !isYouTube ? `${item.pageCount} ${item.pageCount === 1 ? 'page' : 'pages'}` : null,
                item.authorLabel || null,
                item.isSample ? 'Starter specimen' : null,
              ].filter(Boolean);

              return (
                <article
                  key={item.id}
                  className="p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-[#FCFBF8] dark:hover:bg-[#1B222C] transition-colors"
                >
                  <div className="flex items-start gap-4 min-w-0">
                    <span className="font-mono text-xs text-[#665F57] dark:text-[#8E96A4] tabular-nums pt-1 shrink-0">
                      {String(idx + 1).padStart(2, '0')}
                    </span>

                    <div className="min-w-0">
                      <h3 className="font-display text-lg font-semibold text-[#191715] dark:text-[#F1EFEA] leading-snug">
                        {item.title}
                      </h3>
                      {item.description && (
                        <p className="mt-1 text-sm text-[#5A554E] dark:text-[#A9A49B] leading-relaxed max-w-2xl">
                          {item.description}
                        </p>
                      )}
                      <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-mono text-[#665F57] dark:text-[#8E96A4] tabular-nums">
                        {metaTokens.map((tok, tIdx) => (
                          <span key={`${tok}-${tIdx}`} className="inline-flex items-center gap-2">
                            {tIdx > 0 && <span aria-hidden="true">·</span>}
                            <span className={tok === 'YouTube Video' ? 'text-[#1B5138] dark:text-[#5DBB8D] font-medium' : ''}>{tok}</span>
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 pl-8 md:pl-0 shrink-0">
                    {isYouTube ? (
                      <button
                        type="button"
                        onClick={() => handleSinglePreview(item)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#1B5138] hover:bg-[#143F2B] rounded-md transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5" />
                        Watch Here
                      </button>
                    ) : item.kind === 'link' && item.externalUrl ? (
                      <a
                        href={item.externalUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#1D3B6E] dark:text-[#98B9EE] border border-[#C7D4E8] dark:border-[#344A6A] hover:bg-[#EBF0F7] dark:hover:bg-[#1D283A] rounded-md transition-colors whitespace-nowrap"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        Open Link
                      </a>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => handleSinglePreview(item)}
                          disabled={Boolean(busyLabel)}
                          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#191715] dark:text-[#F1EFEA] border border-[#D6D1C4] dark:border-[#343C4A] hover:bg-[#EFECE5] dark:hover:bg-[#222933] rounded-md transition-colors whitespace-nowrap cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Preview
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSingleDownload(item)}
                          disabled={Boolean(busyLabel)}
                          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#1D3B6E] dark:text-[#98B9EE] border border-[#C7D4E8] dark:border-[#344A6A] hover:bg-[#EBF0F7] dark:hover:bg-[#1D283A] rounded-md transition-colors whitespace-nowrap cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                          PDF
                        </button>
                      </>
                    )}

                    {isAdmin && !isUsingPreviewData && (
                      <button
                        type="button"
                        onClick={() => handleDelete(item)}
                        aria-label={`Delete ${item.title}`}
                        className="p-2 text-[#665F57] dark:text-[#8E96A4] hover:text-[#8A2C1D] dark:hover:text-[#F09A8E] hover:bg-[#F9ECEA] dark:hover:bg-[#2B1918] rounded-md transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* PDF Inline Preview Modal */}
      {previewDoc && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px] flex items-center justify-center p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label={`Preview ${previewDoc.title}`}
        >
          <div className="bg-white dark:bg-[#161B22] border border-[#E4DFD5] dark:border-[#2B323D] rounded-lg w-full max-w-5xl h-[88vh] flex flex-col overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#E4DFD5] dark:border-[#2B323D] flex items-center justify-between gap-4">
              <div className="min-w-0">
                <p className="font-mono text-[11px] text-[#665F57] dark:text-[#8E96A4]">{subject.code} · PDF Preview</p>
                <h2 className="font-display text-lg font-semibold text-[#191715] dark:text-[#F1EFEA] truncate">{previewDoc.title}</h2>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={previewDoc.url}
                  download={previewDoc.fileName}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#1D3B6E] dark:bg-[#2A5298] hover:bg-[#152D55] dark:hover:bg-[#3563B3] rounded-md transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download
                </a>
                <button
                  type="button"
                  onClick={() => setPreviewDoc(null)}
                  aria-label="Close preview"
                  className="p-2 text-[#5A554E] dark:text-[#A9A49B] hover:text-[#191715] dark:hover:text-[#F1EFEA] hover:bg-[#EFECE5] dark:hover:bg-[#1D232C] rounded-md cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            <Suspense fallback={<div className="flex-1" />}>
              <PdfPreview data={previewDoc.data} />
            </Suspense>
          </div>
        </div>
      )}
    </div>
  );
}
