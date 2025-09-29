import { useEffect } from 'react';
import { useAppStore } from '../../../state/appStore';

const toneClass = (type: 'success' | 'info' | 'warning' | 'error') => {
  switch (type) {
    case 'success':
      return 'bg-emerald-600 text-white';
    case 'warning':
      return 'bg-amber-500 text-white';
    case 'error':
      return 'bg-rose-600 text-white';
    default:
      return 'bg-slate-800 text-white';
  }
};

const ToastStack = () => {
  const {
    state: { toasts },
    actions: { dismissToast },
  } = useAppStore();

  useEffect(() => {
    if (!toasts.length) {
      return;
    }
    const timers = toasts.map((toast) =>
      window.setTimeout(() => {
        dismissToast(toast.id);
      }, 4000),
    );
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [toasts, dismissToast]);

  if (!toasts.length) {
    return null;
  }

  return (
    <div className="fixed bottom-4 right-4 space-y-2 z-50">
      {toasts.map((toast) => (
        <div key={toast.id} className={`px-4 py-3 rounded-xl shadow-lg text-sm flex items-center gap-3 ${toneClass(toast.type)}`}>
          <span>{toast.message}</span>
          <button type="button" className="opacity-70 hover:opacity-100" onClick={() => dismissToast(toast.id)}>
            ×
          </button>
        </div>
      ))}
    </div>
  );
};

export default ToastStack;
