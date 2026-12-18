// VIEW (composant) — modale générique
import { useEffect, type ReactNode } from 'react';

interface Props { onClose: () => void; children: ReactNode; large?: boolean; titre?: string; }

export default function Modal({ onClose, children, large, titre }: Props) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [onClose]);
  return (
    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-40 flex items-center justify-center p-4 overflow-y-auto" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div role="dialog" aria-modal="true" aria-label={titre} className={`bg-white rounded-2xl shadow-xl ${large ? 'max-w-4xl' : 'max-w-lg'} w-full max-h-[90vh] overflow-y-auto p-6 relative fade-in`}>
        <button type="button" onClick={onClose} className="absolute top-3 right-3 text-slate-400 hover:text-slate-700 w-8 h-8 rounded-full hover:bg-slate-100" aria-label="Fermer">✕</button>
        {children}
      </div>
    </div>
  );
}
