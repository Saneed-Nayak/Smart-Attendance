import { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Calendar, Search, Check, X, ChevronLeft, ChevronRight,
  Save, RefreshCw, Trash2, Clock,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatDate, formatDateShort, getDateKey, getLastNDays } from '../utils/dateUtils';

export function AttendancePage() {
  const {
    students, attendance,
    markAttendance, clearAttendance, clearAttendanceForDate,
    syncWithGoogleSheets, isSyncing, showToast,
  } = useApp();

  const [searchTerm, setSearchTerm]   = useState('');
  const [selectedDate, setSelectedDate] = useState(getDateKey(new Date()));
  const [viewMode, setViewMode]       = useState<'daily' | 'weekly'>('daily');
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const t = setInterval(() => setCurrentTime(new Date()), 60000);
    return () => clearInterval(t);
  }, []);

  const todayDateKey = useMemo(() => getDateKey(currentTime), [currentTime]);
  const weekDays     = useMemo(() => getLastNDays(7), [currentTime]);

  const filteredStudents = useMemo(() => {
    if (!searchTerm) return students;
    const t = searchTerm.toLowerCase();
    return students.filter((s) => s.name.toLowerCase().includes(t) || s.usn.toLowerCase().includes(t));
  }, [students, searchTerm]);

  const getStatus = (studentId: string, date: string): 'P' | 'A' | '' => {
    const r = attendance.find((a) => a.studentId === studentId && a.date === date);
    return r?.status || '';
  };

  const handleToggle = (studentId: string, date: string, cur: 'P' | 'A' | '') => {
    if (cur === 'P') markAttendance(studentId, date, 'A');
    else if (cur === 'A') clearAttendance(studentId, date);
    else markAttendance(studentId, date, 'P');
  };

  const handleMarkAll = (status: 'P' | 'A') => {
    filteredStudents.forEach((s) => markAttendance(s.id, selectedDate, status));
    showToast(`All marked ${status === 'P' ? 'Present' : 'Absent'}`, 'success');
  };

  const handleClearAll = () => {
    clearAttendanceForDate(selectedDate);
    showToast('Attendance cleared', 'info');
  };

  const stats = useMemo(() => {
    const day = attendance.filter((a) => a.date === selectedDate);
    const present = day.filter((a) => a.status === 'P').length;
    const absent  = day.filter((a) => a.status === 'A').length;
    return { present, absent, notMarked: students.length - present - absent };
  }, [attendance, selectedDate, students.length]);

  const navigateDate = (dir: 'prev' | 'next') => {
    const d = new Date(selectedDate);
    d.setDate(d.getDate() + (dir === 'next' ? 1 : -1));
    const key = getDateKey(d);
    if (key <= todayDateKey) setSelectedDate(key);
  };

  const isToday = selectedDate === todayDateKey;
  const markedCount = stats.present + stats.absent;

  return (
    <div className="flex flex-col min-h-screen">

      {/* ── Sticky top bar ── */}
      <div className="sticky top-0 z-20 bg-[#080c14]/90 backdrop-blur-2xl border-b border-white/[0.06]">
        <div className="px-4 sm:px-6 lg:px-8 pt-4 pb-3 space-y-3">

          {/* Title row */}
          <div className="flex items-center justify-between gap-3">
            <div>
              <h1 className="text-lg font-bold text-white tracking-tight">Attendance</h1>
              <div className="flex items-center gap-1 mt-0.5">
                <Clock className="w-3 h-3 text-indigo-400" />
                <span className="text-[11px] text-gray-500">{formatDate(currentTime)}</span>
              </div>
            </div>

            {/* Stats pills */}
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1.5 px-2.5 py-1.5 bg-white/[0.04] rounded-xl border border-white/[0.06]">
                <span className="text-[11px] text-gray-500">P</span>
                <span className="text-sm font-bold text-emerald-400">{stats.present}</span>
                <span className="w-px h-3 bg-white/10" />
                <span className="text-[11px] text-gray-500">A</span>
                <span className="text-sm font-bold text-rose-400">{stats.absent}</span>
                <span className="w-px h-3 bg-white/10" />
                <span className="text-[11px] text-gray-500">–</span>
                <span className="text-sm font-bold text-gray-400">{stats.notMarked}</span>
              </div>

              <motion.button
                whileTap={{ scale: 0.95 }}
                onClick={syncWithGoogleSheets}
                disabled={isSyncing}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600/80 hover:bg-indigo-600 text-white text-xs font-semibold rounded-xl transition-all disabled:opacity-50 shadow-md shadow-indigo-500/20"
              >
                {isSyncing
                  ? <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  : <Save className="w-3.5 h-3.5" />}
                <span className="hidden sm:inline">Sync</span>
              </motion.button>
            </div>
          </div>

          {/* View toggle + date nav */}
          <div className="flex items-center gap-2 flex-wrap">
            {/* Toggle */}
            <div className="flex items-center p-0.5 bg-white/[0.05] rounded-xl">
              {(['daily', 'weekly'] as const).map((m) => (
                <button
                  key={m}
                  onClick={() => setViewMode(m)}
                  className={`px-3.5 py-1.5 rounded-[10px] text-xs font-semibold capitalize transition-all ${
                    viewMode === m
                      ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/30'
                      : 'text-gray-500 hover:text-gray-300'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>

            {/* Date navigator */}
            {viewMode === 'daily' && (
              <div className="flex items-center gap-1 flex-1 justify-end">
                <button
                  onClick={() => navigateDate('prev')}
                  className="p-1.5 rounded-lg hover:bg-white/[0.08] transition-colors text-gray-500 hover:text-white"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>

                <div
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold ${
                    isToday
                      ? 'bg-indigo-600/15 border-indigo-500/30 text-indigo-300'
                      : 'bg-white/[0.04] border-white/[0.08] text-gray-300'
                  }`}
                >
                  <Calendar className="w-3.5 h-3.5" />
                  {formatDate(new Date(selectedDate))}
                  {isToday && (
                    <span className="px-1.5 py-0.5 bg-indigo-500/30 text-indigo-300 rounded-md text-[10px]">
                      Today
                    </span>
                  )}
                </div>

                <button
                  onClick={() => navigateDate('next')}
                  disabled={isToday}
                  className="p-1.5 rounded-lg hover:bg-white/[0.08] transition-colors text-gray-500 hover:text-white disabled:opacity-25 disabled:cursor-not-allowed"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>

                {!isToday && (
                  <button
                    onClick={() => setSelectedDate(todayDateKey)}
                    className="px-2.5 py-1.5 bg-indigo-600/15 text-indigo-400 border border-indigo-500/20 rounded-xl text-[11px] font-semibold hover:bg-indigo-600/25 transition-colors whitespace-nowrap"
                  >
                    Today
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Search + actions */}
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-600" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search students…"
                className="w-full pl-9 pr-8 py-2 bg-white/[0.04] border border-white/[0.08] rounded-xl text-white text-xs placeholder-gray-600 focus:border-indigo-500/40 focus:ring-2 focus:ring-indigo-500/10 transition-all"
              />
              {searchTerm && (
                <button onClick={() => setSearchTerm('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-600 hover:text-gray-400">
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <button
              onClick={() => handleMarkAll('P')}
              className="flex items-center gap-1 px-2.5 py-2 bg-emerald-600/15 text-emerald-400 border border-emerald-500/20 rounded-xl text-xs font-semibold hover:bg-emerald-600/25 transition-colors whitespace-nowrap"
            >
              <Check className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">All P</span>
              <span className="sm:hidden">P</span>
            </button>
            <button
              onClick={() => handleMarkAll('A')}
              className="flex items-center gap-1 px-2.5 py-2 bg-rose-600/15 text-rose-400 border border-rose-500/20 rounded-xl text-xs font-semibold hover:bg-rose-600/25 transition-colors whitespace-nowrap"
            >
              <X className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">All A</span>
              <span className="sm:hidden">A</span>
            </button>
            <button
              onClick={handleClearAll}
              disabled={markedCount === 0}
              className="flex items-center gap-1 px-2.5 py-2 bg-white/[0.04] text-gray-500 border border-white/[0.08] rounded-xl text-xs font-semibold hover:bg-red-900/20 hover:text-red-400 hover:border-red-500/20 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
              title="Clear all for this date"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* ── List body ── */}
      <div className="flex-1 px-4 sm:px-6 lg:px-8 py-3">
        {viewMode === 'daily' ? (
          <>
            {/* Mobile card list */}
            <div className="sm:hidden space-y-1.5">
              <AnimatePresence>
                {filteredStudents.map((student, i) => {
                  const status = getStatus(student.id, selectedDate);
                  return (
                    <motion.div
                      key={student.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ delay: 0.015 * i }}
                      className="flex items-center gap-3 p-3 bg-white/[0.03] rounded-2xl border border-white/[0.05] hover:bg-white/[0.05] transition-colors"
                    >
                      {/* Avatar */}
                      <div className={`w-9 h-9 rounded-xl flex items-center justify-center text-sm font-bold shrink-0 ${
                        status === 'P' ? 'bg-emerald-500/20 text-emerald-300' :
                        status === 'A' ? 'bg-rose-500/20 text-rose-300' :
                        'bg-white/[0.06] text-gray-400'
                      }`}>
                        {student.name.charAt(0).toUpperCase()}
                      </div>

                      {/* Info */}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-white truncate">{student.name}</p>
                        <p className="text-[11px] text-gray-500 font-mono">{student.usn}</p>
                      </div>

                      {/* Status chip */}
                      {status !== '' && (
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-lg ${
                          status === 'P'
                            ? 'bg-emerald-500/15 text-emerald-400'
                            : 'bg-rose-500/15 text-rose-400'
                        }`}>
                          {status === 'P' ? 'Present' : 'Absent'}
                        </span>
                      )}

                      {/* Buttons */}
                      <div className="flex items-center gap-1 shrink-0">
                        <motion.button
                          whileTap={{ scale: 0.88 }}
                          onClick={() => markAttendance(student.id, selectedDate, 'P')}
                          className={`w-9 h-9 rounded-xl flex items-center justify-center text-sm font-bold transition-all ${
                            status === 'P'
                              ? 'bg-emerald-600 text-white shadow-md shadow-emerald-500/30'
                              : 'bg-white/[0.05] text-gray-500 hover:bg-emerald-600/20 hover:text-emerald-400'
                          }`}
                        >P</motion.button>
                        <motion.button
                          whileTap={{ scale: 0.88 }}
                          onClick={() => markAttendance(student.id, selectedDate, 'A')}
                          className={`w-9 h-9 rounded-xl flex items-center justify-center text-sm font-bold transition-all ${
                            status === 'A'
                              ? 'bg-rose-600 text-white shadow-md shadow-rose-500/30'
                              : 'bg-white/[0.05] text-gray-500 hover:bg-rose-600/20 hover:text-rose-400'
                          }`}
                        >A</motion.button>
                        <motion.button
                          whileTap={{ scale: 0.88 }}
                          onClick={() => clearAttendance(student.id, selectedDate)}
                          disabled={status === ''}
                          className="w-9 h-9 rounded-xl flex items-center justify-center transition-all bg-white/[0.04] text-gray-600 hover:bg-red-900/25 hover:text-red-400 disabled:opacity-20"
                        >
                          <X className="w-3.5 h-3.5" />
                        </motion.button>
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>

            {/* Desktop table */}
            <div className="hidden sm:block glass-light rounded-2xl ring-1 ring-white/[0.06] overflow-hidden">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-white/[0.06]">
                    <th className="text-left py-3 px-5 text-[11px] font-semibold uppercase tracking-wider text-gray-500">#</th>
                    <th className="text-left py-3 px-5 text-[11px] font-semibold uppercase tracking-wider text-gray-500">Student</th>
                    <th className="text-left py-3 px-5 text-[11px] font-semibold uppercase tracking-wider text-gray-500">USN</th>
                    <th className="text-center py-3 px-5 text-[11px] font-semibold uppercase tracking-wider text-gray-500">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredStudents.map((student, i) => {
                    const status = getStatus(student.id, selectedDate);
                    return (
                      <motion.tr
                        key={student.id}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 0.015 * i }}
                        className="border-b border-white/[0.03] hover:bg-white/[0.02] transition-colors"
                      >
                        <td className="py-3 px-5 text-gray-600 text-sm">{i + 1}</td>
                        <td className="py-3 px-5">
                          <div className="flex items-center gap-2.5">
                            <div className={`w-8 h-8 rounded-xl flex items-center justify-center text-sm font-bold ${
                              status === 'P' ? 'bg-emerald-500/20 text-emerald-300' :
                              status === 'A' ? 'bg-rose-500/20 text-rose-300' :
                              'bg-white/[0.06] text-gray-400'
                            }`}>
                              {student.name.charAt(0)}
                            </div>
                            <span className="text-sm font-semibold text-white">{student.name}</span>
                          </div>
                        </td>
                        <td className="py-3 px-5 text-gray-500 font-mono text-xs">{student.usn}</td>
                        <td className="py-3 px-5">
                          <div className="flex items-center justify-center gap-2">
                            <motion.button whileTap={{ scale: 0.9 }}
                              onClick={() => markAttendance(student.id, selectedDate, 'P')}
                              className={`w-9 h-9 rounded-xl text-sm font-bold transition-all ${
                                status === 'P'
                                  ? 'bg-emerald-600 text-white shadow-md shadow-emerald-500/30'
                                  : 'bg-white/[0.05] text-gray-500 hover:bg-emerald-600/20 hover:text-emerald-400'
                              }`}>P</motion.button>
                            <motion.button whileTap={{ scale: 0.9 }}
                              onClick={() => markAttendance(student.id, selectedDate, 'A')}
                              className={`w-9 h-9 rounded-xl text-sm font-bold transition-all ${
                                status === 'A'
                                  ? 'bg-rose-600 text-white shadow-md shadow-rose-500/30'
                                  : 'bg-white/[0.05] text-gray-500 hover:bg-rose-600/20 hover:text-rose-400'
                              }`}>A</motion.button>
                            {status !== '' && (
                              <motion.button whileTap={{ scale: 0.9 }}
                                onClick={() => clearAttendance(student.id, selectedDate)}
                                className="w-9 h-9 rounded-xl bg-white/[0.04] text-gray-500 hover:bg-red-900/25 hover:text-red-400 transition-all flex items-center justify-center"
                              ><X className="w-3.5 h-3.5" /></motion.button>
                            )}
                          </div>
                        </td>
                      </motion.tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          /* Weekly view */
          <div className="glass-light rounded-2xl ring-1 ring-white/[0.06] overflow-hidden">
            <div className="overflow-x-auto no-scrollbar">
              <table className="w-full min-w-max">
                <thead>
                  <tr className="border-b border-white/[0.06]">
                    <th className="text-left py-3 px-4 text-[11px] font-semibold uppercase tracking-wider text-gray-500 sticky left-0 bg-[#0e1420] z-10 min-w-[140px]">
                      Student
                    </th>
                    {weekDays.map((date) => {
                      const dk = getDateKey(date);
                      const isT = dk === todayDateKey;
                      return (
                        <th key={dk} className={`text-center py-3 px-3 text-[11px] font-semibold tracking-wide min-w-[52px] ${isT ? 'text-indigo-400' : 'text-gray-500'}`}>
                          {formatDateShort(date)}
                          {isT && <div className="w-1 h-1 rounded-full bg-indigo-400 mx-auto mt-0.5" />}
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody>
                  {filteredStudents.map((student, i) => (
                    <motion.tr
                      key={student.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: 0.015 * i }}
                      className="border-b border-white/[0.03] hover:bg-white/[0.02] transition-colors"
                    >
                      <td className="py-2.5 px-4 sticky left-0 bg-[#0e1420] z-10">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-lg bg-white/[0.06] flex items-center justify-center text-xs font-bold text-gray-400">
                            {student.name.charAt(0)}
                          </div>
                          <div>
                            <p className="text-xs font-semibold text-white leading-tight">{student.name}</p>
                            <p className="text-[10px] text-gray-600 font-mono">{student.usn}</p>
                          </div>
                        </div>
                      </td>
                      {weekDays.map((date) => {
                        const dk     = getDateKey(date);
                        const status = getStatus(student.id, dk);
                        return (
                          <td key={dk} className="py-2.5 px-3 text-center">
                            <motion.button
                              whileTap={{ scale: 0.85 }}
                              onClick={() => handleToggle(student.id, dk, status)}
                              title={
                                status === 'P' ? 'Present → tap to mark Absent'
                                : status === 'A' ? 'Absent → tap to clear'
                                : 'Unmarked → tap to mark Present'
                              }
                              className={`w-8 h-8 rounded-lg mx-auto flex items-center justify-center text-xs font-bold transition-all ${
                                status === 'P' ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-500/30' :
                                status === 'A' ? 'bg-rose-600 text-white shadow-sm shadow-rose-500/30' :
                                'bg-white/[0.05] text-gray-600 hover:bg-white/[0.1]'
                              }`}
                            >
                              {status || '·'}
                            </motion.button>
                          </td>
                        );
                      })}
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {filteredStudents.length === 0 && (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <Search className="w-10 h-10 text-gray-700 mb-3" />
            <p className="text-gray-500 text-sm font-medium">No students found</p>
            <p className="text-gray-700 text-xs mt-1">Try a different search term</p>
          </div>
        )}
      </div>
    </div>
  );
}
