import { useEffect, useRef, useState } from 'react';
import { Subject } from '../types/archive';

export function CommandPalette({ subjects, onOpen }: { subjects: Subject[]; onOpen: (s: Subject) => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [q, setQ] = useState('');

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setQ('');
        if (!ref.current?.open) ref.current?.showModal();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const found = subjects.filter((s) => `${s.code} ${s.name}`.toLowerCase().includes(q.toLowerCase())).slice(0, 8);
  const pick = (s: Subject) => {
    ref.current?.close();
    onOpen(s);
  };

  return (
    <dialog ref={ref} aria-label="Search subjects" className="m-auto mt-24 w-[min(32rem,92vw)] rounded-lg border p-3 bg-white dark:bg-[#161B22] text-[#191715] dark:text-[#F1EFEA] backdrop:bg-black/50">
      <form onSubmit={(e) => { e.preventDefault(); if (found[0]) pick(found[0]); }}>
        <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search subjects…" aria-label="Search subjects" className="w-full rounded-md border bg-transparent px-3 py-2 text-sm" />
      </form>
      {found.map((s) => (
        <button key={s.id} type="button" onClick={() => pick(s)} className="block w-full text-left px-3 py-2 text-sm rounded-md hover:bg-black/5 dark:hover:bg-white/10">
          {s.code} · {s.name}
        </button>
      ))}
      {found.length === 0 && <p className="px-3 py-2 text-sm">No subject matches.</p>}
    </dialog>
  );
}
