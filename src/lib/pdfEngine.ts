import JSZip from 'jszip';
import {
  PDFArray,
  PDFDocument,
  PDFName,
  PDFString,
  StandardFonts,
  rgb,
} from 'pdf-lib';
import { ResourceItem, Subject, sanitizeFileName } from '../types/archive';

const LAPIS = rgb(0.114, 0.231, 0.431); // #1D3B6E
const INK = rgb(0.098, 0.09, 0.082); // #191715
const MUTED = rgb(0.353, 0.333, 0.306); // #5A554E
const RULE = rgb(0.84, 0.82, 0.77); // #D6D1C4
const PAPER = rgb(0.976, 0.969, 0.953); // #F9F7F3
const FOREST = rgb(0.106, 0.318, 0.22); // #1B5138

function wrapText(text: string, maxChars: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxChars) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function toAsciiSafe(input: string): string {
  return input
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2026/g, '...')
    .replace(/\u00B7/g, '|')
    .replace(/[^\x20-\x7E]/g, ' ');
}

export async function generateSpecimenPdfBytes(
  resource: ResourceItem,
  subject: Subject
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  const serifBold = await pdfDoc.embedFont(StandardFonts.TimesRomanBold);
  const serif = await pdfDoc.embedFont(StandardFonts.TimesRoman);
  const sans = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const sansBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const mono = await pdfDoc.embedFont(StandardFonts.Courier);

  const pageCount = Math.max(1, Math.min(resource.pageCount || (resource.category === 'pyqs' ? 2 : 2), 4));

  for (let p = 0; p < pageCount; p++) {
    const page = pdfDoc.addPage([595.28, 841.89]); // A4
    const { width, height } = page.getSize();

    // Subtle header rule
    page.drawRectangle({ x: 0, y: height - 6, width, height: 6, color: LAPIS });

    page.drawText('MATERIALS BY ADMINS', {
      x: 52,
      y: height - 42,
      size: 8.5,
      font: sansBold,
      color: LAPIS,
    });
    page.drawText(toAsciiSafe(`${subject.code}  |  SEMESTER ${subject.semester}`), {
      x: width - 190,
      y: height - 42,
      size: 8,
      font: mono,
      color: MUTED,
    });
    page.drawLine({
      start: { x: 52, y: height - 52 },
      end: { x: width - 52, y: height - 52 },
      thickness: 0.75,
      color: RULE,
    });

    if (p === 0) {
      const categoryHeading =
        resource.category === 'pyqs'
          ? 'PREVIOUS YEAR QUESTION PAPER'
          : resource.category === 'syllabus'
            ? 'COURSE SYLLABUS OUTLINE'
            : resource.category === 'admin_materials'
              ? 'ORIGINAL MATERIAL BY ADMINS'
              : 'LECTURE NOTES SPECIMEN';

      page.drawText(categoryHeading, {
        x: 52,
        y: height - 88,
        size: 9,
        font: mono,
        color: resource.category === 'admin_materials' ? FOREST : MUTED,
      });

      const titleLines = wrapText(toAsciiSafe(resource.title), 38);
      let cursorY = height - 122;
      for (const line of titleLines) {
        page.drawText(line, { x: 52, y: cursorY, size: 22, font: serifBold, color: INK });
        cursorY -= 28;
      }

      page.drawText(toAsciiSafe(`${subject.name} (${subject.code})  |  ${subject.credits} Credits`), {
        x: 52,
        y: cursorY - 6,
        size: 10.5,
        font: sans,
        color: MUTED,
      });
      cursorY -= 32;

      const metaParts = [
        resource.unit ? `Unit: ${resource.unit}` : null,
        resource.year ? `Year: ${resource.year}` : null,
        resource.examType ? `Exam: ${resource.examType}` : null,
        resource.authorLabel ? `Prepared by: ${resource.authorLabel}` : null,
      ].filter(Boolean) as string[];

      if (metaParts.length > 0) {
        page.drawRectangle({ x: 52, y: cursorY - 12, width: width - 104, height: 26, color: PAPER });
        page.drawText(toAsciiSafe(metaParts.join('   |   ')), {
          x: 62,
          y: cursorY - 2,
          size: 9,
          font: mono,
          color: INK,
        });
        cursorY -= 42;
      }

      const descLines = wrapText(toAsciiSafe(resource.description || 'Academic study resource maintained by the student admin team.'), 76);
      for (const line of descLines) {
        page.drawText(line, { x: 52, y: cursorY, size: 11, font: serif, color: INK });
        cursorY -= 16;
      }

      cursorY -= 22;
      page.drawLine({ start: { x: 52, y: cursorY }, end: { x: width - 52, y: cursorY }, thickness: 0.75, color: RULE });
      cursorY -= 28;

      if (resource.category === 'pyqs') {
        const questions = [
          '1. (a) Define the core principles introduced in this course and justify their asymptotic or structural trade-offs with a worked example. [6 marks]',
          '   (b) Compare two canonical approaches studied in lectures and state one practical engineering scenario where each is preferred. [6 marks]',
          '2. (a) Construct a complete step-by-step derivation or trace for a representative mid-scale input instance and verify correctness. [8 marks]',
          '   (b) Analyze failure modes, boundary conditions, and edge-case complexity under worst-case assumptions. [6 marks]',
          '3. Explain the architectural pipeline covered in the second half of the semester. Support your answer with clearly labeled block diagrams. [10 marks]',
          '4. Short Notes (attempt any two): (i) Optimization criteria  (ii) Memory & throughput constraints  (iii) Evaluation benchmarks. [10 marks]',
        ];
        page.drawText('Section A & B — Specimen Examination Prompts', {
          x: 52,
          y: cursorY,
          size: 12,
          font: sansBold,
          color: INK,
        });
        cursorY -= 24;
        for (const q of questions) {
          for (const line of wrapText(toAsciiSafe(q), 82)) {
            page.drawText(line, { x: 52, y: cursorY, size: 10.5, font: serif, color: INK });
            cursorY -= 15;
          }
          cursorY -= 10;
        }
      } else {
        page.drawText('Overview & Key Concepts', { x: 52, y: cursorY, size: 12, font: sansBold, color: INK });
        cursorY -= 22;
        const points = [
          `This starter document serves as a ready-to-replace template for ${subject.name} (${subject.code}).`,
          'The actual college PDF will be added later to replace or supplement this specimen.',
          'All Notes downloads automatically package every PDF under the Notes tab into a single ZIP archive.',
          'All PYQs downloads automatically merge every PYQ PDF with a Materials by Admins cover page and a dynamic starting-page index.',
        ];
        for (const pt of points) {
          for (const line of wrapText(`- ${toAsciiSafe(pt)}`, 82)) {
            page.drawText(line, { x: 56, y: cursorY, size: 10.5, font: serif, color: INK });
            cursorY -= 16;
          }
          cursorY -= 8;
        }
      }
    } else {
      page.drawText(toAsciiSafe(`${resource.title} (Continued — Page ${p + 1})`), {
        x: 52,
        y: height - 92,
        size: 13,
        font: serifBold,
        color: INK,
      });

      let cursorY = height - 130;
      const bodyParagraph =
        resource.category === 'pyqs'
          ? 'Section C — Extended Problem Set: Show all intermediate steps, state assumptions clearly, and justify your final answer with complexity bounds or numerical verification. Partial credit is typically awarded for correct formulation and clear diagrams.'
          : 'Structured Summary & Revision Sheet: Replace this starter specimen by uploading the official PDF lecture notes or admin-authored study guide from the subject Upload dialog. Uploaded PDFs are persisted across all student sessions.';

      for (let b = 0; b < 3; b++) {
        page.drawText(toAsciiSafe(`Part ${b + 1}`), {
          x: 52,
          y: cursorY,
          size: 10,
          font: sansBold,
          color: LAPIS,
        });
        cursorY -= 18;
        for (const line of wrapText(toAsciiSafe(bodyParagraph), 82)) {
          page.drawText(line, { x: 52, y: cursorY, size: 10.5, font: serif, color: INK });
          cursorY -= 16;
        }
        cursorY -= 26;
      }
    }

    // Footer
    page.drawLine({
      start: { x: 52, y: 50 },
      end: { x: width - 52, y: 50 },
      thickness: 0.6,
      color: RULE,
    });
    page.drawText('Student Initiative — We do not own external college material except originals marked By Admins.', {
      x: 52,
      y: 35,
      size: 7.5,
      font: sans,
      color: MUTED,
    });
    page.drawText(`Page ${p + 1} of ${pageCount}`, {
      x: width - 108,
      y: 35,
      size: 7.5,
      font: mono,
      color: MUTED,
    });
  }

  return pdfDoc.save();
}

export function triggerBlobDownload(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 10000);
}

export async function downloadAllNotesZip(
  subject: Subject,
  notes: ResourceItem[],
  resolvePdfBytes: (resource: ResourceItem) => Promise<Uint8Array>,
  onProgress?: (label: string) => void
): Promise<{ included: number; skippedExternal: string[] }> {
  const zip = new JSZip();
  const folder = zip.folder(sanitizeFileName(`${subject.code}_Notes`)) || zip;
  const skippedExternal: string[] = [];
  const manifestLines: string[] = [
    'Materials by Admins — All Notes Archive',
    '========================================',
    `Subject: ${subject.name} (${subject.code})`,
    `Semester: ${subject.semester} | Credits: ${subject.credits}`,
    `Generated: ${new Date().toLocaleDateString()}`,
    '',
    'Student Initiative Notice:',
    'We do not claim ownership of external college PDFs or university material.',
    'Only materials created and labeled by the Admins belong to this student team.',
    '',
    'Included Files:',
  ];

  let included = 0;
  for (let i = 0; i < notes.length; i++) {
    const item = notes[i];
    onProgress?.(`Packaging ${i + 1} of ${notes.length}: ${item.title}`);

    if (item.kind === 'youtube') {
      manifestLines.push(`${i + 1}. [YouTube Video] ${item.title} — https://www.youtube.com/watch?v=${item.youtubeId || ''}`);
      continue;
    }

    try {
      const bytes = await resolvePdfBytes(item);
      const baseName = item.fileName
        ? sanitizeFileName(item.fileName)
        : `${String(i + 1).padStart(2, '0')}_${sanitizeFileName(item.title)}.pdf`;
      const finalName = baseName.toLowerCase().endsWith('.pdf') ? baseName : `${baseName}.pdf`;
      folder.file(finalName, bytes);
      manifestLines.push(`${i + 1}. ${finalName} — ${item.title}`);
      included++;
    } catch {
      skippedExternal.push(item.title);
      manifestLines.push(`${i + 1}. [External Link - Fetch Blocked] ${item.title} — ${item.externalUrl || ''}`);
    }
  }

  folder.file('INDEX_README.txt', manifestLines.join('\n'));

  onProgress?.('Compressing ZIP archive...');
  const zipBlob = await zip.generateAsync({ type: 'blob' });
  const zipFileName = sanitizeFileName(`${subject.code}_All_Notes.zip`);
  triggerBlobDownload(zipBlob, zipFileName);

  return { included, skippedExternal };
}

export interface PyqIndexEntry {
  title: string;
  year?: string;
  examType?: string;
  startPage: number;
  pageCount: number;
}

export async function downloadAllPyqsIndexedPdf(
  subject: Subject,
  pyqs: ResourceItem[],
  resolvePdfBytes: (resource: ResourceItem) => Promise<Uint8Array>,
  onProgress?: (label: string) => void
): Promise<{ entries: PyqIndexEntry[]; totalPages: number; skippedExternal: string[] }> {
  const merged = await PDFDocument.create();
  const serifBold = await merged.embedFont(StandardFonts.TimesRomanBold);
  const serif = await merged.embedFont(StandardFonts.TimesRoman);
  const sans = await merged.embedFont(StandardFonts.Helvetica);
  const sansBold = await merged.embedFont(StandardFonts.HelveticaBold);
  const mono = await merged.embedFont(StandardFonts.Courier);

  const pageWidth = 595.28; // A4
  const pageHeight = 841.89;

  // Step 1: Resolve and parse all PYQ PDFs first so we know exact page counts
  const loadedDocs: { item: ResourceItem; doc: PDFDocument; pageCount: number }[] = [];
  const skippedExternal: string[] = [];

  for (let i = 0; i < pyqs.length; i++) {
    const item = pyqs[i];
    onProgress?.(`Reading PYQ ${i + 1} of ${pyqs.length}: ${item.title}`);
    try {
      const bytes = await resolvePdfBytes(item);
      const doc = await PDFDocument.load(bytes);
      loadedDocs.push({ item, doc, pageCount: doc.getPageCount() });
    } catch {
      skippedExternal.push(item.title);
    }
  }

  // How many Index pages will we need? (~22 rows per index page)
  const rowsPerIndexPage = 22;
  const indexPageCount = Math.max(1, Math.ceil(loadedDocs.length / rowsPerIndexPage));
  const contentStartPageNumber = 1 + 1 + indexPageCount; // Cover (1) + Index pages

  // Step 2: Build Cover Page (Page 1) with "Materials by Admins" branding
  const coverPage = merged.addPage([pageWidth, pageHeight]);
  coverPage.drawRectangle({ x: 0, y: 0, width: pageWidth, height: pageHeight, color: PAPER });
  coverPage.drawRectangle({ x: 0, y: pageHeight - 18, width: pageWidth, height: 18, color: LAPIS });
  coverPage.drawRectangle({ x: 52, y: pageHeight - 92, width: 42, height: 2.5, color: LAPIS });

  coverPage.drawText('MATERIALS BY ADMINS', {
    x: 52,
    y: pageHeight - 120,
    size: 11,
    font: sansBold,
    color: LAPIS,
  });
  coverPage.drawText('STUDENT-RUN ACADEMIC ARCHIVE  |  CONSOLIDATED PYQ COMPENDIUM', {
    x: 52,
    y: pageHeight - 138,
    size: 8.5,
    font: mono,
    color: MUTED,
  });

  coverPage.drawText('Previous Year Question Papers', {
    x: 52,
    y: pageHeight - 230,
    size: 14,
    font: serif,
    color: MUTED,
  });

  const subjectLines = wrapText(toAsciiSafe(subject.name), 26);
  let titleY = pageHeight - 275;
  for (const line of subjectLines) {
    coverPage.drawText(line, { x: 52, y: titleY, size: 34, font: serifBold, color: INK });
    titleY -= 42;
  }

  coverPage.drawLine({
    start: { x: 52, y: titleY - 12 },
    end: { x: pageWidth - 52, y: titleY - 12 },
    thickness: 1,
    color: RULE,
  });

  // Metadata grid on cover
  const metaY = titleY - 50;
  const cols = [
    { label: 'SUBJECT CODE', value: subject.code },
    { label: 'SEMESTER', value: `Semester ${subject.semester}` },
    { label: 'CREDITS', value: `${subject.credits} Credits` },
    { label: 'PAPERS BUNDLED', value: `${loadedDocs.length} Papers` },
  ];
  cols.forEach((col, idx) => {
    const colX = 52 + idx * 124;
    coverPage.drawText(col.label, { x: colX, y: metaY, size: 7.5, font: mono, color: MUTED });
    coverPage.drawText(toAsciiSafe(col.value), { x: colX, y: metaY - 18, size: 13, font: sansBold, color: INK });
  });

  if (subject.specializations.length > 0 && subject.semester >= 4) {
    const specText = toAsciiSafe(subject.specializations.join('  |  '));
    coverPage.drawText('SPECIALIZATION TRACKS', { x: 52, y: metaY - 60, size: 7.5, font: mono, color: MUTED });
    for (const line of wrapText(specText, 76).slice(0, 2)) {
      coverPage.drawText(line, { x: 52, y: metaY - 76, size: 10, font: sans, color: INK });
    }
  }

  // Student initiative disclaimer block at bottom of Cover Page
  coverPage.drawRectangle({ x: 52, y: 112, width: pageWidth - 104, height: 92, color: rgb(1, 1, 1) });
  coverPage.drawRectangle({
    x: 52,
    y: 112,
    width: pageWidth - 104,
    height: 92,
    borderColor: RULE,
    borderWidth: 0.75,
  });
  coverPage.drawText('STUDENT INITIATIVE DISCLAIMER', { x: 70, y: 182, size: 8, font: mono, color: LAPIS });
  const disclaimer =
    'This compendium was compiled by the Materials by Admins student team strictly for exam preparation. This is not an official college website. We do not claim ownership of university question papers or external material—only original guides created and labeled by the Admins belong to us.';
  let dY = 164;
  for (const line of wrapText(disclaimer, 78)) {
    coverPage.drawText(line, { x: 70, y: dY, size: 9, font: serif, color: MUTED });
    dY -= 13;
  }

  coverPage.drawText(toAsciiSafe(`Compiled on ${new Date().toLocaleDateString()}  |  See page 2 for the starting-page index`), {
    x: 52,
    y: 72,
    size: 8.5,
    font: mono,
    color: MUTED,
  });

  // Step 3: Reserve Index pages
  const indexPages = [];
  for (let i = 0; i < indexPageCount; i++) {
    indexPages.push(merged.addPage([pageWidth, pageHeight]));
  }

  // Step 4: Append all PYQ pages sequentially & record exact starting page numbers
  const entries: PyqIndexEntry[] = [];
  const firstPageRefs: Array<ReturnType<typeof merged.getPage>> = [];
  let runningPageNumber = contentStartPageNumber;

  for (let i = 0; i < loadedDocs.length; i++) {
    const { item, doc, pageCount } = loadedDocs[i];
    onProgress?.(`Merging ${item.title}...`);

    entries.push({
      title: item.title,
      year: item.year,
      examType: item.examType,
      startPage: runningPageNumber,
      pageCount,
    });

    const copiedPages = await merged.copyPages(doc, doc.getPageIndices());
    copiedPages.forEach((cp, cpIdx) => {
      const added = merged.addPage(cp);
      if (cpIdx === 0) firstPageRefs.push(added);

      // Add subtle bottom running stamp
      const { width } = added.getSize();
      added.drawRectangle({ x: 36, y: 12, width: width - 72, height: 15, color: rgb(1, 1, 1), opacity: 0.85 });
      added.drawText(
        toAsciiSafe(`Materials by Admins  |  ${subject.code} PYQ Bundle  |  Page ${runningPageNumber + cpIdx}`),
        {
          x: 42,
          y: 16,
          size: 7.2,
          font: mono,
          color: MUTED,
        }
      );
    });

    runningPageNumber += pageCount;
  }

  const totalPages = merged.getPageCount();

  // Step 5: Draw Index Pages with exact page numbers AND clickable internal links
  for (let pIdx = 0; pIdx < indexPages.length; pIdx++) {
    const idxPage = indexPages[pIdx];
    idxPage.drawRectangle({ x: 0, y: pageHeight - 6, width: pageWidth, height: 6, color: LAPIS });

    idxPage.drawText('MATERIALS BY ADMINS', { x: 52, y: pageHeight - 40, size: 8.5, font: sansBold, color: LAPIS });
    idxPage.drawText(toAsciiSafe(`${subject.code}  |  PYQ INDEX`), {
      x: pageWidth - 160,
      y: pageHeight - 40,
      size: 8,
      font: mono,
      color: MUTED,
    });

    idxPage.drawText(pIdx === 0 ? 'Index of Question Papers' : 'Index (Continued)', {
      x: 52,
      y: pageHeight - 86,
      size: 24,
      font: serifBold,
      color: INK,
    });
    idxPage.drawText(
      toAsciiSafe(`${loadedDocs.length} bundled papers  |  ${totalPages} total pages  |  Click any row to jump directly`),
      { x: 52, y: pageHeight - 108, size: 9, font: sans, color: MUTED }
    );

    // Table header
    const tableTop = pageHeight - 144;
    idxPage.drawLine({ start: { x: 52, y: tableTop + 14 }, end: { x: pageWidth - 52, y: tableTop + 14 }, thickness: 1, color: INK });
    idxPage.drawText('#', { x: 52, y: tableTop, size: 8, font: mono, color: MUTED });
    idxPage.drawText('QUESTION PAPER TITLE', { x: 80, y: tableTop, size: 8, font: mono, color: MUTED });
    idxPage.drawText('EXAM / YEAR', { x: 355, y: tableTop, size: 8, font: mono, color: MUTED });
    idxPage.drawText('LEN', { x: 455, y: tableTop, size: 8, font: mono, color: MUTED });
    idxPage.drawText('STARTS', { x: 500, y: tableTop, size: 8, font: mono, color: LAPIS });
    idxPage.drawLine({ start: { x: 52, y: tableTop - 8 }, end: { x: pageWidth - 52, y: tableTop - 8 }, thickness: 0.75, color: RULE });

    const startIdx = pIdx * rowsPerIndexPage;
    const slice = entries.slice(startIdx, startIdx + rowsPerIndexPage);
    let rowY = tableTop - 30;

    slice.forEach((entry, localIdx) => {
      const globalIdx = startIdx + localIdx;
      const targetPage = firstPageRefs[globalIdx];

      idxPage.drawText(String(globalIdx + 1).padStart(2, '0'), {
        x: 52,
        y: rowY,
        size: 9.5,
        font: mono,
        color: MUTED,
      });

      const truncatedTitle = toAsciiSafe(entry.title).slice(0, 44);
      idxPage.drawText(truncatedTitle, { x: 80, y: rowY, size: 10, font: sansBold, color: INK });

      const meta = toAsciiSafe([entry.examType, entry.year].filter(Boolean).join(' ') || '-').slice(0, 16);
      idxPage.drawText(meta, { x: 355, y: rowY, size: 8.5, font: mono, color: MUTED });

      idxPage.drawText(`${entry.pageCount}p`, { x: 455, y: rowY, size: 8.5, font: mono, color: MUTED });

      idxPage.drawText(`p. ${entry.startPage}`, {
        x: 500,
        y: rowY,
        size: 9.5,
        font: mono,
        color: LAPIS,
      });

      idxPage.drawLine({
        start: { x: 52, y: rowY - 10 },
        end: { x: pageWidth - 52, y: rowY - 10 },
        thickness: 0.4,
        color: RULE,
      });

      // Add clickable PDF internal link annotation pointing directly to the paper's first page
      if (targetPage) {
        const linkAnnot = merged.context.obj({
          Type: PDFName.of('Annot'),
          Subtype: PDFName.of('Link'),
          Rect: [52, rowY - 8, pageWidth - 52, rowY + 14],
          Border: [0, 0, 0],
          Dest: [targetPage.ref, PDFName.of('Fit')],
          Contents: PDFString.of(`Jump to ${entry.title}`),
        });
        const existingAnnots = idxPage.node.lookupMaybe(PDFName.of('Annots'), PDFArray);
        if (existingAnnots) {
          existingAnnots.push(merged.context.register(linkAnnot));
        } else {
          idxPage.node.set(
            PDFName.of('Annots'),
            merged.context.obj([merged.context.register(linkAnnot)])
          );
        }
      }

      rowY -= 28;
    });

    idxPage.drawLine({ start: { x: 52, y: 50 }, end: { x: pageWidth - 52, y: 50 }, thickness: 0.6, color: RULE });
    idxPage.drawText('Materials by Admins  |  Consolidated PYQ Index', {
      x: 52,
      y: 35,
      size: 7.5,
      font: mono,
      color: MUTED,
    });
    idxPage.drawText(`Page ${pIdx + 2} of ${totalPages}`, {
      x: pageWidth - 110,
      y: 35,
      size: 7.5,
      font: mono,
      color: MUTED,
    });
  }

  onProgress?.('Finalizing branded PDF...');
  const mergedBytes = await merged.save();
  const fileName = sanitizeFileName(`${subject.code}_All_PYQs_Indexed.pdf`);
  triggerBlobDownload(new Blob([new Uint8Array(mergedBytes)], { type: 'application/pdf' }), fileName);

  return { entries, totalPages, skippedExternal };
}
