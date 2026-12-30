import { useEffect, useState } from 'react';

export function Toaster() {
  const [text, setText] = useState('');
  useEffect(() => {
    let timer = 0;
    const show = (e: Event) => {
      setText((e as CustomEvent<string>).detail);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setText(''), 4000);
    };
    window.addEventListener('toast', show);
    return () => window.removeEventListener('toast', show);
  }, []);
  return (
    <div role="status" aria-live="polite" className="fixed bottom-4 inset-x-4 z-[60] flex justify-center pointer-events-none">
      {text && <p className="max-w-md rounded-md bg-[#191715] text-white px-4 py-3 text-sm shadow-lg">{text}</p>}
    </div>
  );
}
