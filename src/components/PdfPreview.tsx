import { useEffect, useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs';
import workerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url';

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

/**
 * Draws a PDF onto canvases. Unlike an <iframe>, this does not depend on the
 * browser's PDF viewer, so it works under a strict CSP and on mobile.
 */
export default function PdfPreview({ data }: { data: Uint8Array }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let cancelled = false;
    let observer: IntersectionObserver | undefined;
    setState('loading');

    const task = pdfjs.getDocument({
      data: data.slice(), // PDF.js takes ownership of the buffer it is given
      wasmUrl: '/pdfjs/wasm/',
      cMapUrl: '/pdfjs/cmaps/',
      standardFontDataUrl: '/pdfjs/standard_fonts/',
      iccUrl: '/pdfjs/iccs/',
    });

    (async () => {
      const doc = await task.promise;
      const first = await doc.getPage(1);
      if (cancelled) return;
      const base = first.getViewport({ scale: 1 });

      // Pages are drawn only when scrolled near, so long PDFs stay light.
      observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            const canvas = entry.target as HTMLCanvasElement;
            observer?.unobserve(canvas);
            void draw(canvas);
          }
        },
        { root: host, rootMargin: '600px 0px' }
      );

      const draw = async (canvas: HTMLCanvasElement) => {
        try {
          const page = await doc.getPage(Number(canvas.dataset.page));
          if (cancelled) return;
          const natural = page.getViewport({ scale: 1 });
          const dpr = Math.min(window.devicePixelRatio || 1, 2);
          const viewport = page.getViewport({ scale: (canvas.clientWidth / natural.width) * dpr });
          canvas.width = Math.floor(viewport.width);
          canvas.height = Math.floor(viewport.height);
          canvas.style.aspectRatio = `${natural.width} / ${natural.height}`;
          await page.render({ canvas, viewport }).promise;
        } catch (error) {
          if (!cancelled) console.error('PDF page render failed', error);
        }
      };

      for (let n = 1; n <= doc.numPages; n++) {
        const canvas = document.createElement('canvas');
        canvas.dataset.page = String(n);
        canvas.className = 'block w-full max-w-3xl mx-auto mb-3 bg-white shadow';
        canvas.style.aspectRatio = `${base.width} / ${base.height}`;
        canvas.setAttribute('role', 'img');
        canvas.setAttribute('aria-label', `Page ${n} of ${doc.numPages}`);
        host.appendChild(canvas);
        observer.observe(canvas);
      }
      setState('ready');
    })().catch((error) => {
      if (cancelled) return;
      console.error('PDF preview failed', error);
      setState('error');
    });

    return () => {
      cancelled = true;
      observer?.disconnect();
      host.replaceChildren();
      void task.destroy();
    };
  }, [data]);

  return (
    <div className="relative flex-1 min-h-0 bg-[#EFECE5] dark:bg-[#0E1116]">
      <div ref={hostRef} className="absolute inset-0 overflow-y-auto p-3 sm:p-5" />
      {state !== 'ready' && (
        <div className="absolute inset-0 flex items-center justify-center gap-2 text-sm text-[#5A554E] dark:text-[#A9A49B]">
          {state === 'loading' ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" /> Loading preview...
            </>
          ) : (
            'Preview could not be shown. Please use Download.'
          )}
        </div>
      )}
    </div>
  );
}
