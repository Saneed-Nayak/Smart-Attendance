import { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  Users, UserCheck, UserX, TrendingUp, Download,
  Calendar, Clock, FileSpreadsheet, X, FileText, Loader2, FileDown,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { StatsCard } from '../components/StatsCard';
import { formatDate, getDateKey } from '../utils/dateUtils';
import { exportToExcel, exportToCSV, exportToPDF } from '../utils/exportUtils';

export function DashboardPage() {
  const { students, attendance, getAttendanceDates, showToast, activities, activityAttendance } = useApp();

  const [showExportModal, setShowExportModal] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [exportOptions, setExportOptions] = useState({
    className: '',
    fileName: '',
    reportTitle: '',
    selectedActivityId: '',
    includeSrNo: true,
    includePercentage: true,
    format: 'xlsx' as 'xlsx' | 'csv' | 'pdf',
    pdfScope: 'all' as 'all' | 'single',
    pdfSingleDate: '',
  });

  const [currentTime, setCurrentTime] = useState(new Date());
  useEffect(() => {
    const t = setInterval(() => setCurrentTime(new Date()), 60000);
    return () => clearInterval(t);
  }, []);

  const today = useMemo(() => getDateKey(currentTime), [currentTime]);
  const todayFormatted = useMemo(() => formatDate(currentTime), [currentTime]);

  const todayAttendance = attendance.filter((a) => a.date === today);
  const presentToday  = todayAttendance.filter((a) => a.status === 'P').length;
  const absentToday   = todayAttendance.filter((a) => a.status === 'A').length;
  const notMarkedToday = students.length - presentToday - absentToday;

  const dates = getAttendanceDates();
  const totalPresent  = attendance.filter((a) => a.status === 'P').length;
  const totalRecords  = attendance.filter((a) => a.status).length;
  const averageAttendance = totalRecords > 0 ? Math.round((totalPresent / totalRecords) * 100) : 0;

  const recentDates = dates.slice(-5).reverse();

  const handleExport = async () => {
    setIsExporting(true);
    try {
      const allDates = getAttendanceDates();
      const selectedActivity = exportOptions.selectedActivityId 
        ? activities.find(a => a.id === exportOptions.selectedActivityId)
        : null;
      
      const opts = {
        className: exportOptions.className,
        fileName: exportOptions.fileName || undefined,
        reportTitle: exportOptions.reportTitle || (selectedActivity ? selectedActivity.name : undefined),
        includeSrNo: exportOptions.includeSrNo,
        includePercentage: exportOptions.includePercentage,
      };
      
      if (exportOptions.format === 'pdf') {
        const pdfDates = exportOptions.pdfScope === 'single'
          ? [exportOptions.pdfSingleDate || today]
          : selectedActivity 
            ? [selectedActivity.date]
            : allDates;
        await exportToPDF(students, attendance, pdfDates, opts);
      } else if (exportOptions.format === 'csv') {
        exportToCSV(students, attendance, allDates, opts);
      } else {
        await exportToExcel(students, attendance, allDates, opts, activities, activityAttendance);
      }
      showToast(`${exportOptions.format.toUpperCase()} downloaded!`, 'success');
      setShowExportModal(false);
    } catch {
      showToast('Export failed. Please try again.', 'error');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-5">

      {/* ── Page header ── */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">Dashboard</h1>
          <div className="flex items-center gap-1.5 mt-0.5">
            <Calendar className="w-3.5 h-3.5 text-indigo-400" />
            <p className="text-xs text-gray-500">{todayFormatted}</p>
          </div>
        </div>
        <motion.button
          whileTap={{ scale: 0.96 }}
          onClick={() => setShowExportModal(true)}
          className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 text-white text-sm font-semibold rounded-xl shadow-lg shadow-emerald-500/20 hover:shadow-emerald-500/35 transition-all"
        >
          <Download className="w-4 h-4" />
          <span className="hidden sm:inline">Export</span>
          <span className="sm:hidden">Export</span>
        </motion.button>
      </div>

      {/* ── Stats grid ── */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <StatsCard title="Students"  value={students.length}         icon={<Users     className="w-4 h-4 text-white" />} color="indigo"  />
        <StatsCard title="Present"   value={presentToday}            icon={<UserCheck className="w-4 h-4 text-white" />} color="emerald" />
        <StatsCard title="Absent"    value={absentToday}             icon={<UserX     className="w-4 h-4 text-white" />} color="rose"    />
        <StatsCard title="Pending"   value={notMarkedToday}          icon={<Clock     className="w-4 h-4 text-white" />} color="amber"   />
        <StatsCard title="Avg Rate"  value={`${averageAttendance}%`} icon={<TrendingUp className="w-4 h-4 text-white" />} color="purple"  />

        {/* PDF export card — fills the empty 6th slot */}
        <motion.button
          whileTap={{ scale: 0.95 }}
          onClick={() => { setExportOptions(o => ({ ...o, format: 'pdf' })); setShowExportModal(true); }}
          className="glass-light rounded-2xl p-4 ring-1 ring-rose-500/20 flex flex-col gap-3 text-left group hover:ring-rose-500/40 transition-all"
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wider text-gray-500 group-hover:text-gray-400 transition-colors">PDF</p>
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-rose-500 to-pink-600 flex items-center justify-center shadow-md shadow-rose-500/20">
              <FileDown className="w-4 h-4 text-white" />
            </div>
          </div>
          <div>
            <p className="text-2xl font-bold text-rose-300">↓</p>
            <p className="text-[10px] text-gray-600 mt-0.5 group-hover:text-gray-500 transition-colors">Export report</p>
          </div>
        </motion.button>
      </div>

      {/* ── Today's progress ── */}
      {students.length > 0 && (
        <div className="glass-light rounded-2xl p-4 ring-1 ring-white/[0.06]">
          <div className="flex items-center justify-between mb-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">Today's Progress</p>
            <p className="text-xs text-gray-400 font-medium">
              {students.length - notMarkedToday} / {students.length} marked
            </p>
          </div>
          <div className="h-2 bg-white/[0.06] rounded-full overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${((students.length - notMarkedToday) / students.length) * 100}%` }}
              transition={{ duration: 0.6, ease: 'easeOut' }}
              className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-purple-500"
            />
          </div>
          <div className="flex items-center gap-4 mt-3">
            <div className="flex items-center gap-1.5">
              <div className="w-2 h-2 rounded-full bg-emerald-500" />
              <span className="text-xs text-gray-500">Present <span className="text-emerald-400 font-semibold">{presentToday}</span></span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-2 h-2 rounded-full bg-rose-500" />
              <span className="text-xs text-gray-500">Absent <span className="text-rose-400 font-semibold">{absentToday}</span></span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-2 h-2 rounded-full bg-gray-600" />
              <span className="text-xs text-gray-500">Pending <span className="text-gray-400 font-semibold">{notMarkedToday}</span></span>
            </div>
          </div>
        </div>
      )}

      {/* ── Content grid ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">

        {/* Recent attendance */}
        <div className="glass-light rounded-2xl ring-1 ring-white/[0.06] overflow-hidden">
          <div className="flex items-center gap-3 px-5 py-4 border-b border-white/[0.06]">
            <div className="w-7 h-7 rounded-lg bg-indigo-500/15 flex items-center justify-center">
              <Calendar className="w-3.5 h-3.5 text-indigo-400" />
            </div>
            <h2 className="text-sm font-bold text-white">Recent Attendance</h2>
          </div>
          <div className="p-4 space-y-2">
            {recentDates.length === 0 ? (
              <p className="text-gray-600 text-sm text-center py-8">No records yet</p>
            ) : (
              recentDates.map((date, i) => {
                const dayAtt  = attendance.filter((a) => a.date === date);
                const present = dayAtt.filter((a) => a.status === 'P').length;
                const total   = dayAtt.filter((a) => a.status).length;
                const pct     = total > 0 ? Math.round((present / total) * 100) : 0;
                return (
                  <motion.div
                    key={date}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.05 * i }}
                    className="flex items-center justify-between p-3 bg-white/[0.03] rounded-xl"
                  >
                    <div>
                      <p className="text-sm font-semibold text-white">{formatDate(new Date(date))}</p>
                      <p className="text-xs text-gray-500">{present} / {total} present</p>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <div className="w-20 h-1.5 bg-white/[0.06] rounded-full overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${pct}%` }}
                          transition={{ delay: 0.2 + 0.05 * i, duration: 0.5 }}
                          className={`h-full rounded-full ${
                            pct >= 75 ? 'bg-emerald-500' : pct >= 50 ? 'bg-amber-500' : 'bg-rose-500'
                          }`}
                        />
                      </div>
                      <span className={`text-xs font-bold w-9 text-right ${
                        pct >= 75 ? 'text-emerald-400' : pct >= 50 ? 'text-amber-400' : 'text-rose-400'
                      }`}>{pct}%</span>
                    </div>
                  </motion.div>
                );
              })
            )}
          </div>
        </div>

        {/* Overview stats */}
        <div className="glass-light rounded-2xl ring-1 ring-white/[0.06] overflow-hidden">
          <div className="flex items-center gap-3 px-5 py-4 border-b border-white/[0.06]">
            <div className="w-7 h-7 rounded-lg bg-purple-500/15 flex items-center justify-center">
              <TrendingUp className="w-3.5 h-3.5 text-purple-400" />
            </div>
            <h2 className="text-sm font-bold text-white">Quick Overview</h2>
          </div>
          <div className="p-4 space-y-2">
            {[
              { label: 'Today\'s Date',    val: todayFormatted,                          valClass: 'text-white' },
              { label: 'Total Records',    val: String(totalRecords),                    valClass: 'text-white' },
              { label: 'Days Tracked',     val: String(dates.length),                    valClass: 'text-white' },
            ].map(({ label, val, valClass }) => (
              <div key={label} className="flex items-center justify-between p-3 bg-white/[0.03] rounded-xl">
                <span className="text-xs text-gray-500">{label}</span>
                <span className={`text-sm font-semibold ${valClass}`}>{val}</span>
              </div>
            ))}
            <div className="p-3 bg-white/[0.03] rounded-xl">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs text-gray-500">Attendance Rate</span>
                <span className={`text-sm font-bold ${
                  averageAttendance >= 75 ? 'text-emerald-400' :
                  averageAttendance >= 50 ? 'text-amber-400' : 'text-rose-400'
                }`}>{averageAttendance}%</span>
              </div>
              <div className="h-1.5 bg-white/[0.06] rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${averageAttendance}%` }}
                  transition={{ delay: 0.4, duration: 0.7 }}
                  className={`h-full rounded-full ${
                    averageAttendance >= 75 ? 'bg-gradient-to-r from-emerald-500 to-teal-500' :
                    averageAttendance >= 50 ? 'bg-gradient-to-r from-amber-500 to-orange-500' :
                    'bg-gradient-to-r from-rose-500 to-red-500'
                  }`}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── Student overview table ── */}
      <div className="glass-light rounded-2xl ring-1 ring-white/[0.06] overflow-hidden">
        <div className="px-5 py-4 border-b border-white/[0.06]">
          <h2 className="text-sm font-bold text-white">Student Overview</h2>
          <p className="text-xs text-gray-500 mt-0.5">Showing {Math.min(students.length, 10)} of {students.length} students</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-white/[0.06]">
                <th className="text-left py-3 px-5 text-[11px] font-semibold uppercase tracking-wider text-gray-500">Name</th>
                <th className="text-center py-3 px-4 text-[11px] font-semibold uppercase tracking-wider text-gray-500">P</th>
                <th className="text-center py-3 px-4 text-[11px] font-semibold uppercase tracking-wider text-gray-500">A</th>
                <th className="text-center py-3 px-5 text-[11px] font-semibold uppercase tracking-wider text-gray-500">Rate</th>
              </tr>
            </thead>
            <tbody>
              {students.slice(0, 10).map((student, i) => {
                const sa      = attendance.filter((a) => a.studentId === student.id);
                const present = sa.filter((a) => a.status === 'P').length;
                const absent  = sa.filter((a) => a.status === 'A').length;
                const total   = present + absent;
                const pct     = total > 0 ? Math.round((present / total) * 100) : 0;
                return (
                  <tr key={student.id} className="border-b border-white/[0.03] hover:bg-white/[0.02] transition-colors">
                    <td className="py-3 px-5">
                      <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-indigo-500/60 to-purple-600/60 flex items-center justify-center text-white text-xs font-bold shrink-0">
                          {student.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <p className="text-sm font-medium text-white leading-tight">{student.name}</p>
                          <p className="text-[11px] text-gray-600 font-mono">{student.usn}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span className="text-sm font-bold text-emerald-400">{present}</span>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span className="text-sm font-bold text-rose-400">{absent}</span>
                    </td>
                    <td className="py-3 px-5 text-center">
                      <span className={`text-sm font-bold ${
                        pct >= 75 ? 'text-emerald-400' : pct >= 50 ? 'text-amber-400' : 'text-rose-400'
                      }`}>{pct}%</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── SAMRAK footer ── */}
      <div className="flex flex-col items-center justify-center gap-1.5 py-6 text-center">
        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-gray-600"
           style={{ fontFamily: 'Georgia, serif' }}>
          Designed &amp; Developed by
        </p>
        <div className="flex items-baseline justify-center gap-0.5 flex-wrap">
          <a
            href="https://samrakproduction.netlify.app/"
            target="_blank"
            rel="noopener noreferrer"
            title="Visit SAMRAK Productions"
            className="flex items-baseline gap-0.5 hover:opacity-75 transition-opacity cursor-pointer"
          >
            {'SAMRAK'.split('').map((ch, i) => (
              <span
                key={i}
                style={{
                  fontFamily: 'Georgia, serif',
                  fontWeight: 900,
                  fontSize: '1.2rem',
                  letterSpacing: '-0.01em',
                  background: `linear-gradient(135deg, hsl(${240 + i * 18}, 80%, 70%), hsl(${270 + i * 18}, 85%, 75%))`,
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  backgroundClip: 'text',
                }}
              >
                {ch}
              </span>
            ))}
          </a>
          <span
            className="text-gray-500 ml-1"
            style={{ fontFamily: 'Georgia, serif', fontSize: '0.7rem', letterSpacing: '0.1em', textTransform: 'uppercase' }}
          >
            productions
          </span>
        </div>
      </div>

      {/* ── Export Modal ── */}
      {showExportModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-md z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <motion.div
            initial={{ y: '100%', opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: '100%', opacity: 0 }}
            transition={{ type: 'spring', stiffness: 320, damping: 32 }}
            className="bg-[#0e1420] w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl border border-white/[0.08] shadow-2xl overflow-hidden"
          >
            {/* Handle */}
            <div className="sm:hidden flex justify-center pt-3">
              <div className="w-10 h-1 rounded-full bg-white/20" />
            </div>

            <div className="flex items-center justify-between px-5 py-4 border-b border-white/[0.06]">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-emerald-500/15 flex items-center justify-center">
                  <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
                </div>
                <h3 className="text-base font-bold text-white">Export Attendance</h3>
              </div>
              <button
                onClick={() => setShowExportModal(false)}
                disabled={isExporting}
                className="w-7 h-7 flex items-center justify-center rounded-lg bg-white/[0.06] hover:bg-white/[0.1] transition-colors text-gray-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 safe-bottom overflow-y-auto max-h-[75vh]">
              {/* Format */}
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-gray-500 mb-2">Format</p>
                <div className="grid grid-cols-3 gap-2">
                  {([
                    { fmt: 'xlsx', label: '.xlsx', Icon: FileSpreadsheet, active: 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300' },
                    { fmt: 'csv',  label: '.csv',  Icon: FileText,        active: 'bg-indigo-500/15 border-indigo-500/40 text-indigo-300'   },
                    { fmt: 'pdf',  label: '.pdf',  Icon: FileDown,        active: 'bg-rose-500/15 border-rose-500/40 text-rose-300'         },
                  ] as const).map(({ fmt, label, Icon, active }) => (
                    <button
                      key={fmt}
                      onClick={() => setExportOptions({ ...exportOptions, format: fmt })}
                      disabled={isExporting}
                      className={`flex items-center justify-center gap-1.5 py-2.5 rounded-xl border text-sm font-semibold transition-all ${
                        exportOptions.format === fmt
                          ? active
                          : 'bg-white/[0.03] border-white/10 text-gray-400 hover:border-white/20'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 mb-2">Report Title <span className="text-indigo-400">(PDF)</span></label>
                <input
                  type="text"
                  value={exportOptions.reportTitle}
                  onChange={(e) => setExportOptions({ ...exportOptions, reportTitle: e.target.value })}
                  placeholder="e.g. June 2026 Attendance Report"
                  disabled={isExporting}
                  className="w-full px-3.5 py-2.5 bg-white/[0.04] border border-white/10 rounded-xl text-white text-sm placeholder-gray-600 focus:border-indigo-500/50 focus:ring-2 focus:ring-indigo-500/10 transition-all disabled:opacity-50"
                />
              </div>

              {/* Activity Selection */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 mb-2">
                  Select Activity <span className="text-gray-600">(Optional)</span>
                </label>
                {activities.length === 0 ? (
                  <div className="px-3.5 py-3 bg-white/[0.02] border border-white/10 rounded-xl text-center">
                    <p className="text-xs text-gray-600">No activities created yet</p>
                  </div>
                ) : (
                  <div className="space-y-1.5 max-h-40 overflow-y-auto no-scrollbar">
                    <button
                      onClick={() => setExportOptions({ ...exportOptions, selectedActivityId: '' })}
                      disabled={isExporting}
                      className={`w-full text-left px-3.5 py-2.5 rounded-xl text-sm transition-all ${
                        exportOptions.selectedActivityId === ''
                          ? 'bg-indigo-600/20 text-indigo-300 border border-indigo-500/30'
                          : 'bg-white/[0.03] text-gray-400 hover:bg-white/[0.06] border border-transparent'
                      }`}
                    >
                      <div className="font-semibold">Regular Attendance</div>
                      <div className="text-xs text-gray-500 mt-0.5">Export general attendance records</div>
                    </button>
                    {activities.map((activity) => (
                      <button
                        key={activity.id}
                        onClick={() => setExportOptions({ ...exportOptions, selectedActivityId: activity.id })}
                        disabled={isExporting}
                        className={`w-full text-left px-3.5 py-2.5 rounded-xl text-sm transition-all ${
                          exportOptions.selectedActivityId === activity.id
                            ? 'bg-indigo-600/20 text-indigo-300 border border-indigo-500/30'
                            : 'bg-white/[0.03] text-gray-400 hover:bg-white/[0.06] border border-transparent'
                        }`}
                      >
                        <div className="font-semibold">{activity.name}</div>
                        <div className="text-xs text-gray-500 mt-0.5">
                          {formatDate(new Date(activity.date))} {activity.location ? `• ${activity.location}` : ''}
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* PDF-only: date scope */}
              {exportOptions.format === 'pdf' && (
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-gray-500 mb-2">Date Scope</p>
                  <div className="flex gap-2 mb-2">
                    {(['all', 'single'] as const).map((s) => (
                      <button key={s}
                        onClick={() => setExportOptions({ ...exportOptions, pdfScope: s })}
                        disabled={isExporting}
                        className={`flex-1 py-2 rounded-xl border text-sm font-semibold transition-all ${
                          exportOptions.pdfScope === s
                            ? 'bg-indigo-500/15 border-indigo-500/40 text-indigo-300'
                            : 'bg-white/[0.03] border-white/10 text-gray-400 hover:border-white/20'
                        }`}
                      >{s === 'all' ? 'All Dates' : 'Single Date'}</button>
                    ))}
                  </div>
                  {exportOptions.pdfScope === 'single' && (
                    <div className="space-y-1 max-h-40 overflow-y-auto no-scrollbar">
                      {(() => {
                        // Filter dates based on selected activity
                        let availableDates: string[] = [];
                        
                        if (exportOptions.selectedActivityId) {
                          // If activity is selected, only show that activity's date
                          const selectedActivity = activities.find(a => a.id === exportOptions.selectedActivityId);
                          availableDates = selectedActivity ? [selectedActivity.date] : [];
                        } else {
                          // If no activity selected (Regular Attendance), show all attendance dates
                          availableDates = dates;
                        }
                        
                        if (availableDates.length === 0) {
                          return <p className="text-xs text-gray-600 text-center py-3">
                            {exportOptions.selectedActivityId 
                              ? 'No date available for this activity' 
                              : 'No attendance recorded yet'}
                          </p>;
                        }
                        
                        return [...availableDates].reverse().map((d) => (
                          <button key={d}
                            onClick={() => setExportOptions({ ...exportOptions, pdfSingleDate: d })}
                            disabled={isExporting}
                            className={`w-full text-left px-3 py-2 rounded-xl text-sm transition-all ${
                              exportOptions.pdfSingleDate === d
                                ? 'bg-indigo-600/20 text-indigo-300 border border-indigo-500/30'
                                : 'bg-white/[0.03] text-gray-400 hover:bg-white/[0.06]'
                            }`}
                          >{formatDate(new Date(d))}</button>
                        ));
                      })()}
                    </div>
                  )}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 mb-2">Class / Section</label>
                <input
                  type="text"
                  value={exportOptions.className}
                  onChange={(e) => setExportOptions({ ...exportOptions, className: e.target.value })}
                  placeholder="e.g. 3rd Year CSE – A"
                  disabled={isExporting}
                  className="w-full px-3.5 py-2.5 bg-white/[0.04] border border-white/10 rounded-xl text-white text-sm placeholder-gray-600 focus:border-indigo-500/50 focus:ring-2 focus:ring-indigo-500/10 transition-all disabled:opacity-50"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 mb-2">File Name (optional)</label>
                <input
                  type="text"
                  value={exportOptions.fileName}
                  onChange={(e) => setExportOptions({ ...exportOptions, fileName: e.target.value })}
                  placeholder="e.g. June_Report"
                  disabled={isExporting}
                  className="w-full px-3.5 py-2.5 bg-white/[0.04] border border-white/10 rounded-xl text-white text-sm placeholder-gray-600 focus:border-indigo-500/50 focus:ring-2 focus:ring-indigo-500/10 transition-all disabled:opacity-50"
                />
              </div>

              <div className="space-y-2">
                {[
                  { key: 'includeSrNo' as const, label: 'Include serial numbers' },
                  { key: 'includePercentage' as const, label: 'Include attendance %' },
                ].map(({ key, label }) => (
                  <label key={key} className="flex items-center gap-3 p-3 bg-white/[0.03] rounded-xl cursor-pointer">
                    <input
                      type="checkbox"
                      checked={exportOptions[key]}
                      onChange={(e) => setExportOptions({ ...exportOptions, [key]: e.target.checked })}
                      disabled={isExporting}
                      className="w-4 h-4 rounded accent-indigo-500"
                    />
                    <span className="text-sm text-gray-300">{label}</span>
                  </label>
                ))}
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  onClick={() => setShowExportModal(false)}
                  disabled={isExporting}
                  className="flex-1 py-2.5 px-4 bg-white/[0.05] text-gray-300 text-sm font-semibold rounded-xl hover:bg-white/[0.08] transition-colors disabled:opacity-50"
                >
                  Cancel
                </button>
                <motion.button
                  whileTap={{ scale: isExporting ? 1 : 0.97 }}
                  onClick={handleExport}
                  disabled={isExporting}
                  className="flex-1 py-2.5 px-4 bg-gradient-to-r from-emerald-600 to-teal-600 text-white text-sm font-semibold rounded-xl shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  {isExporting ? (
                    <><Loader2 className="w-4 h-4 animate-spin" /> Exporting…</>
                  ) : (
                    <><Download className="w-4 h-4" /> Download</>
                  )}
                </motion.button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}
