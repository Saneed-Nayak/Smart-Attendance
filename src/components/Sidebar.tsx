import { motion } from 'framer-motion';
import {
  LayoutDashboard,
  Users,
  ClipboardCheck,
  Calendar,
  Settings,
  LogOut,
} from 'lucide-react';
import { Page } from '../types';
import { useApp } from '../context/AppContext';

const navItems: { id: Page; label: string; icon: typeof LayoutDashboard; desc: string }[] = [
  { id: 'dashboard',  label: 'Dashboard',  icon: LayoutDashboard, desc: 'Overview & stats' },
  { id: 'attendance', label: 'Attendance', icon: ClipboardCheck,  desc: 'Mark & track'    },
  { id: 'activities',  label: 'Activities',  icon: Calendar, desc: 'Manage events'  },
  { id: 'students',   label: 'Students',   icon: Users,           desc: 'Manage roster'   },
  { id: 'settings',   label: 'Settings',   icon: Settings,        desc: 'Integrations'    },
];

export function Sidebar({
  currentPage,
  onNavigate,
}: {
  currentPage: Page;
  onNavigate: (page: Page) => void;
}) {
  const { logout } = useApp();

  return (
    <aside className="w-64 h-screen sticky top-0 flex flex-col border-r border-white/[0.06] bg-[#0b0f1a]/80 backdrop-blur-2xl">
      {/* Brand */}
      <div className="px-5 py-6 border-b border-white/[0.06]">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg shadow-indigo-500/30">
            <ClipboardCheck className="w-5 h-5 text-white" strokeWidth={2.2} />
          </div>
          <div>
            <p className="text-sm font-bold text-white leading-tight">Smart Attendance</p>
            <p className="text-[11px] text-gray-500 leading-tight">Admin Portal</p>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto no-scrollbar">
        <p className="px-3 mb-3 text-[10px] font-semibold uppercase tracking-widest text-gray-600">
          Navigation
        </p>
        {navItems.map((item) => {
          const active = currentPage === item.id;
          return (
            <motion.button
              key={item.id}
              whileTap={{ scale: 0.97 }}
              onClick={() => onNavigate(item.id)}
              className={`relative w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 group ${
                active
                  ? 'bg-indigo-500/12 text-white'
                  : 'text-gray-400 hover:bg-white/[0.04] hover:text-gray-200'
              }`}
            >
              {active && (
                <motion.div
                  layoutId="sidebar-active"
                  className="absolute inset-0 rounded-xl bg-indigo-500/10 border border-indigo-500/20"
                  transition={{ type: 'spring', stiffness: 350, damping: 28 }}
                />
              )}
              <div
                className={`relative w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-colors duration-200 ${
                  active
                    ? 'bg-gradient-to-br from-indigo-500 to-purple-600 shadow-md shadow-indigo-500/30'
                    : 'bg-white/[0.05] group-hover:bg-white/[0.08]'
                }`}
              >
                <item.icon
                  className={`w-4 h-4 ${active ? 'text-white' : 'text-gray-400'}`}
                  strokeWidth={2}
                />
              </div>
              <div className="relative text-left">
                <p className={`text-sm font-semibold leading-tight ${active ? 'text-white' : ''}`}>
                  {item.label}
                </p>
                <p className="text-[11px] text-gray-500 leading-tight">{item.desc}</p>
              </div>
              {active && (
                <div className="relative ml-auto w-1.5 h-1.5 rounded-full bg-indigo-400 shadow-sm shadow-indigo-400/50" />
              )}
            </motion.button>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="px-3 py-4 border-t border-white/[0.06]">
        <motion.button
          whileTap={{ scale: 0.97 }}
          onClick={logout}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-gray-500 hover:bg-rose-500/10 hover:text-rose-400 transition-all duration-200 group"
        >
          <div className="w-8 h-8 rounded-lg bg-white/[0.04] group-hover:bg-rose-500/15 flex items-center justify-center transition-colors duration-200">
            <LogOut className="w-4 h-4" strokeWidth={2} />
          </div>
          <span className="text-sm font-semibold">Sign Out</span>
        </motion.button>
      </div>
    </aside>
  );
}
