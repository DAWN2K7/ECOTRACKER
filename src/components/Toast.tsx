import React, { useEffect } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}

interface ToastProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

export const Toast: React.FC<ToastProps> = ({ toast, onDismiss }) => {
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(onDismiss, 4200);
    return () => window.clearTimeout(timer);
  }, [toast, onDismiss]);

  if (!toast) return null;

  const Icon =
    toast.type === 'success'
      ? CheckCircle2
      : toast.type === 'error'
        ? AlertCircle
        : Info;

  const tone =
    toast.type === 'success'
      ? 'border-[#1B5E3F]/30 bg-[#FFFFFF] dark:bg-[#151E18] text-[#1B241E] dark:text-[#EEF2ED]'
      : toast.type === 'error'
        ? 'border-[#B42318]/40 bg-[#FFFFFF] dark:bg-[#151E18] text-[#7A271A] dark:text-[#FDA29B]'
        : 'border-[#E4E8E0] dark:border-[#26332A] bg-[#FFFFFF] dark:bg-[#151E18] text-[#1B241E] dark:text-[#EEF2ED]';

  const iconTone =
    toast.type === 'success'
      ? 'text-[#1B5E3F] dark:text-[#3FA372]'
      : toast.type === 'error'
        ? 'text-[#B42318] dark:text-[#F97066]'
        : 'text-[#58665C] dark:text-[#98A99D]';

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed bottom-5 right-5 z-50 flex max-w-sm items-start gap-3 rounded-xl border px-4 py-3 shadow-lg transition-transform duration-200 ${tone}`}
    >
      <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${iconTone}`} />
      <p className="text-sm font-medium leading-snug">{toast.message}</p>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss notification"
        className="ml-1 rounded-md p-0.5 text-[#58665C] hover:text-[#1B241E] dark:text-[#98A99D] dark:hover:text-[#EEF2ED] transition-colors"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
};
