import { useEffect, useRef } from 'react';

// Uses the browser's own dialog, which handles focus and the Escape key.
export default function Dialog({ title, onClose, children }) {
  const ref = useRef(null);
  useEffect(() => {
    ref.current.showModal();
  }, []);

  return (
    <dialog ref={ref} onClose={onClose} aria-label={title} className="w-[min(34rem,92vw)] rounded-xl bg-fog p-6 text-ink sm:p-8">
      <h2 className="display text-2xl">{title}</h2>
      {children}
    </dialog>
  );
}
