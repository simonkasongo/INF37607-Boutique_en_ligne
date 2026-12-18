// VIEW (composant) — conteneur de toasts
import { useToastViewModel } from '../viewmodels/useToastViewModel';

const styles = { succes: 'bg-emerald-600', erreur: 'bg-red-600', info: 'bg-slate-800' } as const;

export default function ToastContainer() {
  const toasts = useToastViewModel((s) => s.toasts);
  const fermer = useToastViewModel((s) => s.fermer);
  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={`fade-in pointer-events-auto ${styles[t.type]} text-white text-sm px-4 py-3 rounded-xl shadow-lg flex items-start justify-between gap-3`}>
          <span>{t.message}</span>
          <button type="button" onClick={() => fermer(t.id)} className="opacity-70 hover:opacity-100" aria-label="Fermer">✕</button>
        </div>
      ))}
    </div>
  );
}
