import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Plus, Trash2, Edit2, Check, X, RefreshCw } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Modal } from '../components/Modal';
import { Student } from '../types';

export function ActivitiesPage() {
  const {
    students,
    activities,
    createActivity,
    deleteActivity,
    addParticipants,
    removeParticipant,
    activityAttendance,
    markActivityAttendance,
    getActivityAttendance,
    showToast,
    syncWithGoogleSheets,
    isSyncing,
  } = useApp();

  const [activitySearchTerm, setActivitySearchTerm] = useState('');
  const [studentSearchTerm, setStudentSearchTerm] = useState('');
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [selectedActivityId, setSelectedActivityId] = useState<string | null>(null);
  const [form, setForm] = useState({ name: '', date: '', location: '', description: '' });
  const [selectedIds, setSelectedIds] = useState<Record<string, boolean>>({});

  const filteredStudents = useMemo(() => {
    if (!studentSearchTerm) return students;
    const t = studentSearchTerm.toLowerCase();
    return students.filter(s => s.name.toLowerCase().includes(t) || s.usn.toLowerCase().includes(t));
  }, [students, studentSearchTerm]);

  const openCreate = () => {
    setForm({ name: '', date: '', location: '', description: '' });
    setSelectedIds({});
    setStudentSearchTerm('');
    setIsCreateOpen(true);
  };

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const selectAll = () => {
    // Toggle: if all filtered selected, deselect; otherwise select all filtered
    const allSelected = filteredStudents.every(s => !!selectedIds[s.id]);
    if (allSelected) {
      // deselect all filtered
      const copy = { ...selectedIds };
      filteredStudents.forEach(s => delete copy[s.id]);
      setSelectedIds(copy);
      return;
    }
    const map: Record<string, boolean> = { ...selectedIds };
    filteredStudents.forEach(s => map[s.id] = true);
    setSelectedIds(map);
  };
  const deselectAll = () => setSelectedIds({});

  const handleCreate = () => {
    if (!form.name.trim() || !form.date.trim()) { showToast('Please fill name and date', 'error'); return; }
    const participantIds = Object.keys(selectedIds).filter(k => selectedIds[k]);
    createActivity({ name: form.name.trim(), date: form.date, location: form.location, description: form.description, participantIds });
    setIsCreateOpen(false);
  };

  const openView = (id: string) => {
    setSelectedActivityId(id);
  };

  const handleDelete = (id: string) => {
    if (!confirm('Delete this activity? This action cannot be undone.')) return;
    deleteActivity(id);
  };

  // Activity attendance helpers
  const activityParticipants = useMemo(() => {
    return (actId: string) => {
      const a = activities.find(x => x.id === actId);
      if (!a) return [] as Student[];
      return a.participantIds.map(pid => students.find(s => s.id === pid)).filter(Boolean) as Student[];
    };
  }, [activities, students]);

  const getStatus = (actId: string, studentId: string) => {
    const r = activityAttendance.find(r => r.activityId === actId && r.studentId === studentId);
    return r?.status || '';
  };

  const markAllForActivity = (actId: string, status: 'P' | 'A') => {
    activityParticipants(actId).forEach(s => markActivityAttendance(actId, s.id, status));
    showToast(`All marked ${status === 'P' ? 'Present' : 'Absent'}`, 'success');
  };

  const saveActivityAttendance = (actId: string) => {
    showToast('Attendance saved', 'success');
    // Auto-sync after saving attendance
    setTimeout(() => {
      syncWithGoogleSheets();
    }, 500);
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">Activities</h1>
          <p className="text-xs text-gray-500 mt-0.5">Manage events and activity attendance</p>
        </div>
        <div className="flex items-center gap-2">
          <motion.button
            whileTap={{ scale: 0.95 }}
            onClick={syncWithGoogleSheets}
            disabled={isSyncing}
            className="flex items-center gap-2 px-4 py-2.5 bg-emerald-600/80 hover:bg-emerald-600 text-white text-sm font-semibold rounded-xl transition-all disabled:opacity-50 shadow-md shadow-emerald-500/20"
          >
            {isSyncing ? (
              <><RefreshCw className="w-4 h-4 animate-spin" /> Syncing...</>
            ) : (
              <><RefreshCw className="w-4 h-4" /> Sync</>
            )}
          </motion.button>
          <motion.button whileTap={{ scale: 0.95 }} onClick={openCreate}
            className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-indigo-600 to-purple-600 text-white text-sm font-semibold rounded-xl shadow-lg">
            <Plus className="w-4 h-4" /> Create Activity
          </motion.button>
        </div>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-4 gap-3">
        <div className="bg-white/[0.03] rounded-2xl p-3.5">
          <p className="text-xs text-gray-500">Total Activities</p>
          <p className="text-xl font-bold text-indigo-400">{activities.length}</p>
        </div>
        <div className="bg-white/[0.03] rounded-2xl p-3.5">
          <p className="text-xs text-gray-500">Total Participations</p>
          <p className="text-xl font-bold text-emerald-400">{activities.reduce((acc, a) => acc + a.participantIds.length, 0)}</p>
        </div>
        <div className="bg-white/[0.03] rounded-2xl p-3.5">
          <p className="text-xs text-gray-500">Present</p>
          <p className="text-xl font-bold text-emerald-400">{activityAttendance.filter(r => r.status === 'P').length}</p>
        </div>
        <div className="bg-white/[0.03] rounded-2xl p-3.5">
          <p className="text-xs text-gray-500">Absent</p>
          <p className="text-xl font-bold text-rose-400">{activityAttendance.filter(r => r.status === 'A').length}</p>
        </div>
      </div>

      {/* Search + list */}
      {!selectedActivityId ? (
      <div className="mt-3">
        <div className="flex items-center gap-2 mb-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-600" />
            <input value={activitySearchTerm} onChange={(e) => setActivitySearchTerm(e.target.value)} placeholder="Search activities…"
              className="w-full pl-10 pr-4 py-2.5 bg-white/[0.04] border border-white/[0.08] rounded-xl text-white text-sm" />
          </div>
        </div>

        <div className="space-y-2">
              {activities.filter(a => a.name.toLowerCase().includes(activitySearchTerm.toLowerCase())).map((a) => (
            <div key={a.id} className="flex items-center justify-between p-3 bg-white/[0.03] rounded-2xl">
              <div>
                <p className="text-sm font-semibold text-white">{a.name}</p>
                <p className="text-xs text-gray-500">{a.date} · {a.location || '—'}</p>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={() => openView(a.id)} className="px-3 py-1.5 rounded-xl bg-white/[0.04] text-gray-300">View</button>
                <button onClick={() => handleDelete(a.id)} className="p-2 rounded-xl bg-rose-500/10 text-rose-400"><Trash2 className="w-4 h-4" /></button>
              </div>
            </div>
          ))}
          {activities.length === 0 && (
            <div className="py-8 text-center text-gray-500">No activities yet</div>
          )}
        </div>
      </div>
      ) : (
        <ActivityDetailView
          selectedActivityId={selectedActivityId}
          activities={activities}
          students={students}
          activityAttendance={activityAttendance}
          studentSearchTerm={studentSearchTerm}
          setStudentSearchTerm={setStudentSearchTerm}
          setSelectedActivityId={setSelectedActivityId}
          syncWithGoogleSheets={syncWithGoogleSheets}
          isSyncing={isSyncing}
          markAllForActivity={markAllForActivity}
          handleDelete={handleDelete}
          markActivityAttendance={markActivityAttendance}
          getStatus={getStatus}
          removeParticipant={removeParticipant}
          addParticipants={addParticipants}
          saveActivityAttendance={saveActivityAttendance}
        />
      )}

      {/* Create modal */}
      <Modal isOpen={isCreateOpen} onClose={() => setIsCreateOpen(false)} title="Create Activity">
        <div className="space-y-3">
          <div>
            <label className="text-xs text-gray-400">Activity Name</label>
            <input value={form.name} onChange={(e) => setForm(s => ({ ...s, name: e.target.value }))} className="w-full mt-1 p-2 rounded-xl bg-white/[0.03] border border-white/[0.06] text-white text-sm" />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-xs text-gray-400">Date</label>
              <input type="date" value={form.date} onChange={(e) => setForm(s => ({ ...s, date: e.target.value }))} className="w-full mt-1 p-2 rounded-xl bg-white/[0.03] border border-white/[0.06] text-white text-sm" />
            </div>
            <div>
              <label className="text-xs text-gray-400">Location</label>
              <input value={form.location} onChange={(e) => setForm(s => ({ ...s, location: e.target.value }))} className="w-full mt-1 p-2 rounded-xl bg-white/[0.03] border border-white/[0.06] text-white text-sm" />
            </div>
          </div>
          <div>
            <label className="text-xs text-gray-400">Description</label>
            <textarea value={form.description} onChange={(e) => setForm(s => ({ ...s, description: e.target.value }))} className="w-full mt-1 p-2 rounded-xl bg-white/[0.03] border border-white/[0.06] text-white text-sm" />
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm font-semibold text-white">Select Students</p>
              <div className="flex gap-2">
                <button onClick={selectAll} className="text-xs text-gray-400">Select All</button>
                <button onClick={deselectAll} className="text-xs text-gray-400">Deselect All</button>
              </div>
            </div>
            <div className="max-h-44 overflow-auto space-y-1">
              {filteredStudents.map((s, index) => (
                <label key={`${s.id}-${index}`} className="flex items-center gap-2 p-2 rounded-lg hover:bg-white/[0.02]">
                  <input type="checkbox" checked={!!selectedIds[s.id]} onChange={() => toggleSelect(s.id)} />
                  <div className="flex-1">
                    <p className="text-sm text-white">{s.name}</p>
                    <p className="text-xs text-gray-500">{s.usn}</p>
                  </div>
                </label>
              ))}
            </div>
          </div>

          <div className="flex gap-2">
            <button onClick={() => setIsCreateOpen(false)} className="flex-1 py-2 bg-white/[0.05] rounded-xl">Cancel</button>
            <motion.button whileTap={{ scale: 0.97 }} onClick={handleCreate} className="flex-1 py-2 bg-indigo-600 rounded-xl text-white">Create Activity</motion.button>
          </div>
        </div>
      </Modal>

      

    </div>
  );
}

// Separate component for activity detail to ensure proper re-renders
function ActivityDetailView({
  selectedActivityId,
  activities,
  students,
  activityAttendance,
  studentSearchTerm,
  setStudentSearchTerm,
  setSelectedActivityId,
  syncWithGoogleSheets,
  isSyncing,
  markAllForActivity,
  handleDelete,
  markActivityAttendance,
  getStatus,
  removeParticipant,
  addParticipants,
  saveActivityAttendance,
}: {
  selectedActivityId: string;
  activities: any[];
  students: Student[];
  activityAttendance: any[];
  studentSearchTerm: string;
  setStudentSearchTerm: (term: string) => void;
  setSelectedActivityId: (id: string | null) => void;
  syncWithGoogleSheets: () => void;
  isSyncing: boolean;
  markAllForActivity: (actId: string, status: 'P' | 'A') => void;
  handleDelete: (actId: string) => void;
  markActivityAttendance: (actId: string, studentId: string, status: 'P' | 'A' | '') => void;
  getStatus: (actId: string, studentId: string) => 'P' | 'A' | '';
  removeParticipant: (actId: string, studentId: string) => void;
  addParticipants: (actId: string, studentIds: string[]) => void;
  saveActivityAttendance: (actId: string) => void;
}) {
  const act = activities.find(a => a.id === selectedActivityId);
  
  console.log('🟢 ActivityDetailView render:', {
    selectedActivityId,
    activityFound: !!act,
    participantIds: act?.participantIds,
    activitiesCount: activities.length
  });
  
  if (!act) return null;

  const participants = act.participantIds
    .map((pid: string) => students.find(s => s.id === pid))
    .filter(Boolean) as Student[];
    
  console.log('🟢 Participants computed:', participants.map(p => p.name));

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <div>
          <button onClick={() => setSelectedActivityId(null)} className="text-sm text-gray-400">← Back</button>
          <h2 className="text-lg font-bold text-white">{act.name}</h2>
          <p className="text-xs text-gray-500">{act.date} · {act.location || '—'}</p>
        </div>
        <div className="flex items-center gap-2">
          <motion.button
            whileTap={{ scale: 0.95 }}
            onClick={syncWithGoogleSheets}
            disabled={isSyncing}
            className="flex items-center gap-1.5 py-2 px-3 rounded-xl bg-emerald-600/80 hover:bg-emerald-600 text-white text-xs font-semibold transition-all disabled:opacity-50"
          >
            {isSyncing ? (
              <><RefreshCw className="w-3.5 h-3.5 animate-spin" /> Syncing...</>
            ) : (
              <><RefreshCw className="w-3.5 h-3.5" /> Sync</>
            )}
          </motion.button>
          <button onClick={() => markAllForActivity(act.id, 'P')} className="py-2 px-3 rounded-xl bg-emerald-600/15 text-emerald-400 text-xs font-semibold">Mark All P</button>
          <button onClick={() => markAllForActivity(act.id, 'A')} className="py-2 px-3 rounded-xl bg-rose-600/15 text-rose-400 text-xs font-semibold">Mark All A</button>
          <button onClick={() => handleDelete(act.id)} className="py-2 px-3 rounded-xl bg-rose-500/10 text-rose-400 text-xs font-semibold">Delete</button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white/[0.03] rounded-2xl p-3">
          <p className="text-sm font-semibold text-white mb-2">Participants ({participants.length})</p>
          <div className="max-h-64 overflow-auto space-y-2">
            {participants.map((s, index) => (
              <div key={`${s.id}-${index}`} className="flex items-center justify-between p-2 bg-white/[0.02] rounded-xl">
                <div>
                  <p className="text-sm text-white">{s.name}</p>
                  <p className="text-xs text-gray-500">{s.usn}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button onClick={() => markActivityAttendance(act.id, s.id, 'P')} className={`px-3 py-1 rounded-xl ${getStatus(act.id, s.id) === 'P' ? 'bg-emerald-600 text-white' : 'bg-white/[0.04] text-gray-400'}`}>P</button>
                  <button onClick={() => markActivityAttendance(act.id, s.id, 'A')} className={`px-3 py-1 rounded-xl ${getStatus(act.id, s.id) === 'A' ? 'bg-rose-600 text-white' : 'bg-white/[0.04] text-gray-400'}`}>A</button>
                  <button onClick={() => removeParticipant(act.id, s.id)} className="px-2 py-1 rounded-xl bg-white/[0.04] text-gray-400">Remove</button>
                </div>
              </div>
            ))}
            {participants.length === 0 && (<div className="text-gray-500 text-sm">No participants</div>)}
          </div>
          <div className="flex gap-2 mt-3">
            <button onClick={() => saveActivityAttendance(act.id)} className="flex-1 py-2 bg-indigo-600 rounded-xl text-white">Save Attendance</button>
          </div>
        </div>

        <div className="bg-white/[0.03] rounded-2xl p-3">
          <p className="text-sm font-semibold text-white mb-2">Add Students</p>
          <div className="mb-2">
            <input placeholder="Search students to add…" value={studentSearchTerm} onChange={(e) => setStudentSearchTerm(e.target.value)} className="w-full p-2 rounded-xl bg-white/[0.02] text-white text-sm" />
          </div>
          <div className="max-h-64 overflow-auto space-y-1">
            {students.filter(s => s.name.toLowerCase().includes(studentSearchTerm.toLowerCase()) || s.usn.toLowerCase().includes(studentSearchTerm.toLowerCase())).map((s, index) => {
              const already = act.participantIds.includes(s.id);
              return (
                <div key={`${s.id}-${index}`} className="flex items-center justify-between p-2 hover:bg-white/[0.02] rounded-lg">
                  <div>
                    <p className="text-sm text-white">{s.name}</p>
                    <p className="text-xs text-gray-500">{s.usn}</p>
                  </div>
                  <div>
                    {already ? (
                      <button onClick={() => removeParticipant(act.id, s.id)} className="text-xs text-rose-400">Remove</button>
                    ) : (
                      <button onClick={() => addParticipants(act.id, [s.id])} className="text-xs text-emerald-400">Add</button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
