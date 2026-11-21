import { motion } from 'framer-motion';
import { LayoutDashboard, ClipboardCheck, Users, Settings, Calendar } from 'lucide-react';
import { Page } from '../types';

const navItems: { id: Page; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard',  label: 'Home',      icon: LayoutDashboard },
  { id: 'attendance', label: 'Attendance', icon: ClipboardCheck },
  { id: 'activities', label: 'Activities', icon: Calendar },
  { id: 'students',   label: 'Students',   icon: Users },
  { id: 'settings',   label: 'Settings',   icon: Settings },
];

export function BottomNav({
  currentPage,
  onNavigate,
}: {
  currentPage: Page;
  onNavigate: (page: Page) => void;
}) {
  return (
    <nav className="fixed bottom-0 inset-x-0 z-40 safe-bottom">
      {/* Blur backdrop */}
      <div className="absolute inset-0 bg-[#080c14]/80 backdrop-blur-2xl border-t border-white/[0.06]" />

      <div className="relative flex items-stretch justify-around px-2 h-16">
        {navItems.map((item) => {
          const active = currentPage === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              className="relative flex flex-col items-center justify-center gap-1 flex-1 py-2"
            >
              {/* Active pill background */}
              {active && (
                <motion.div
                  layoutId="bottom-nav-pill"
                  className="absolute inset-x-3 inset-y-1.5 rounded-2xl bg-indigo-500/15 nav-active-glow"
                  transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                />
              )}

              <motion.div
                animate={{ y: active ? -1 : 0 }}
                transition={{ type: 'spring', stiffness: 400, damping: 25 }}
                className="relative"
              >
                <item.icon
                  className={`w-5 h-5 transition-colors duration-200 ${
                    active ? 'text-indigo-400' : 'text-gray-500'
                  }`}
                  strokeWidth={active ? 2.2 : 1.8}
                />
              </motion.div>

              <span
                className={`relative text-[10px] font-semibold tracking-wide transition-colors duration-200 ${
                  active ? 'text-indigo-400' : 'text-gray-600'
                }`}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
