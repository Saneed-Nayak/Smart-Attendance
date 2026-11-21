import { motion, AnimatePresence } from 'framer-motion';
import { X, CheckCircle, AlertCircle, AlertTriangle, Info } from 'lucide-react';
import { useApp } from '../context/AppContext';

const config = {
  success: { Icon: CheckCircle, bg: 'bg-emerald-500/10 border-emerald-500/20', text: 'text-emerald-300', icon: 'text-emerald-400' },
  error:   { Icon: AlertCircle,  bg: 'bg-rose-500/10 border-rose-500/20',       text: 'text-rose-300',   icon: 'text-rose-400'   },
  warning: { Icon: AlertTriangle,bg: 'bg-amber-500/10 border-amber-500/20',     text: 'text-amber-300',  icon: 'text-amber-400'  },
  info:    { Icon: Info,          bg: 'bg-indigo-500/10 border-indigo-500/20',   text: 'text-indigo-300', icon: 'text-indigo-400' },
};

export function ToastContainer() {
  const { toasts, removeToast } = useApp();

  return (
    <div className="fixed top-4 left-1/2 -translate-x-1/2 sm:left-auto sm:translate-x-0 sm:right-4 z-[60] flex flex-col gap-2 w-[calc(100vw-2rem)] sm:w-auto sm:max-w-sm pointer-events-none">
      <AnimatePresence>
        {toasts.map((toast) => {
          const { Icon, bg, text, icon } = config[toast.type];
          return (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: -12, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.95 }}
              transition={{ type: 'spring', stiffness: 300, damping: 25 }}
              className={`pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-2xl backdrop-blur-2xl border ${bg} shadow-2xl`}
            >
              <Icon className={`w-4 h-4 shrink-0 ${icon}`} />
              <span className={`flex-1 text-sm font-medium ${text}`}>{toast.message}</span>
              <button
                onClick={() => removeToast(toast.id)}
                className="p-1 rounded-lg hover:bg-white/10 transition-colors text-gray-500 hover:text-gray-300"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
