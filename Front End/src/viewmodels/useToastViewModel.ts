// VIEWMODEL — Notifications (toasts)
import { create } from 'zustand';

export type TypeToast = 'succes' | 'erreur' | 'info';
export interface Toast { id: number; message: string; type: TypeToast; }

interface ToastState {
  toasts: Toast[];
  afficher: (message: string, type?: TypeToast) => void;
  fermer: (id: number) => void;
}

let compteur = 0;

export const useToastViewModel = create<ToastState>((set, get) => ({
  toasts: [],
  afficher: (message, type = 'info') => {
    const id = ++compteur;
    set({ toasts: [...get().toasts, { id, message, type }] });
    setTimeout(() => get().fermer(id), 4000);
  },
  fermer: (id) => set({ toasts: get().toasts.filter((t) => t.id !== id) }),
}));

export const toast = {
  succes: (m: string) => useToastViewModel.getState().afficher(m, 'succes'),
  erreur: (m: string) => useToastViewModel.getState().afficher(m, 'erreur'),
  info: (m: string) => useToastViewModel.getState().afficher(m, 'info'),
};
