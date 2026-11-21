import { motion } from 'framer-motion';
import { ReactNode } from 'react';

interface StatsCardProps {
  title: string;
  value: string | number;
  icon: ReactNode;
  trend?: { value: number; isPositive: boolean };
  color: 'indigo' | 'emerald' | 'amber' | 'rose' | 'purple';
}

const colorMap = {
  indigo:  { ring: 'ring-indigo-500/20',  icon: 'from-indigo-500 to-indigo-600',   glow: 'shadow-indigo-500/20',  val: 'text-indigo-300'  },
  emerald: { ring: 'ring-emerald-500/20', icon: 'from-emerald-500 to-emerald-600', glow: 'shadow-emerald-500/20', val: 'text-emerald-300' },
  amber:   { ring: 'ring-amber-500/20',   icon: 'from-amber-500 to-amber-600',     glow: 'shadow-amber-500/20',   val: 'text-amber-300'   },
  rose:    { ring: 'ring-rose-500/20',    icon: 'from-rose-500 to-rose-600',       glow: 'shadow-rose-500/20',    val: 'text-rose-300'    },
  purple:  { ring: 'ring-purple-500/20',  icon: 'from-purple-500 to-purple-600',   glow: 'shadow-purple-500/20',  val: 'text-purple-300'  },
};

export function StatsCard({ title, value, icon, trend, color }: StatsCardProps) {
  const c = colorMap[color];
  return (
    <motion.div
      whileTap={{ scale: 0.97 }}
      className={`glass-light rounded-2xl p-4 ring-1 ${c.ring} flex flex-col gap-3`}
    >
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">{title}</p>
        <div className={`w-8 h-8 rounded-xl bg-gradient-to-br ${c.icon} flex items-center justify-center shadow-md ${c.glow}`}>
          {icon}
        </div>
      </div>
      <div>
        <p className={`text-2xl font-bold ${c.val}`}>{value}</p>
        {trend && (
          <p className={`text-xs mt-1 font-medium ${trend.isPositive ? 'text-emerald-400' : 'text-rose-400'}`}>
            {trend.isPositive ? '↑' : '↓'} {Math.abs(trend.value)}% vs yesterday
          </p>
        )}
      </div>
    </motion.div>
  );
}
