import { useState, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search, Plus, Edit2, Trash2, Users, X, UserPlus,
  FileDown, Upload, FileText, AlertCircle, CheckCircle2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Modal } from '../components/Modal';
import { Student } from '../types';
import { exportStudentListPDF } from '../utils/exportUtils';

type ParsedRow = { name: string; usn: string };

function parseImportFile(text: string, ext: string): ParsedRow[] {
  if (ext === 'json') {
    const parsed = JSON.parse(text);
    const arr: Record<string, string>[] = Array.isArray(parsed)
      ? parsed
      : (parsed.students ?? []);
    return arr
      .map((r) => ({
        name: (r['name'] ?? r['Name'] ?? r['NAME'] ?? '').trim(),
        usn:  (r['usn']  ?? r['USN']  ?? r['Usn']  ?? '').trim().toUpperCase(),
      }))
      .filter((r) => r.name && r.usn);
  }
  // CSV
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (lines.length < 2) return [];
  const headers = lines[0].split(',').map((h) => h.trim().toLowerCase().replace(/^"|"$/g, ''));
  const nameIdx = headers.findIndex((h) => h === 'name');
  const usnIdx  = headers.findIndex((h) => h === 'usn');
  if (nameIdx === -1 || usnIdx === -1)
    throw new Error('CSV must have "name" and "usn" columns in the header row');
  return lines.slice(1).map((line) => {
    const cols = line.split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
    return {
      name: cols[nameIdx] ?? '',
      usn:  (cols[usnIdx] ?? '').toUpperCase(),
    };
  }).filter((r) => r.name && r.usn);
}

export function StudentsPage() {
  const { students, addStudent, removeStudent, updateStudent, removeAllStudents, showToast } = useApp();

  const [searchTerm, setSearchTerm]             = useState('');
  const [isAddModalOpen, setIsAddModalOpen]       = useState(false);
  const [isEditModalOpen, setIsEditModalOpen]     = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isDeleteAllModalOpen, setIsDeleteAllModalOpen] = useState(false);
  const [selectedStudent, setSelectedStudent]     = useState<Student | null>(null);
  const [formData, setFormData]                   = useState({ name: '', usn: '' });
  const [isExportingPDF, setIsExportingPDF]       = useState(false);

  // Import state
  const [addTab, setAddTab]             = useState<'single' | 'import'>('single');
  const [importRows, setImportRows]     = useState<ParsedRow[]>([]);
  const [importError, setImportError]   = useState('');
  const [importFileName, setImportFileName] = useState('');
  const [selectedImportIds, setSelectedImportIds] = useState<Record<number, boolean>>({});
  const fileInputRef = useRef<HTMLInputElement>(null);

  const filtered = useMemo(() => {
    if (!searchTerm) return students;
    const t = searchTerm.toLowerCase();
    return students.filter((s) =>
      s.name.toLowerCase().includes(t) || s.usn.toLowerCase().includes(t)
    );
  }, [students, searchTerm]);

  const handleAdd = () => {
    if (!formData.name.trim() || !formData.usn.trim()) {
      showToast('Fill all fields', 'error'); return;
    }
    if (students.some((s) => s.usn.toLowerCase() === formData.usn.toLowerCase())) {
      showToast('USN already exists', 'error'); return;
    }
    addStudent({ name: formData.name.trim(), usn: formData.usn.trim().toUpperCase() });
    setFormData({ name: '', usn: '' });
    setIsAddModalOpen(false);
  };

  const handleEdit = () => {
    if (!selectedStudent) return;
    if (!formData.name.trim() || !formData.usn.trim()) {
      showToast('Fill all fields', 'error'); return;
    }
    if (students.some((s) => s.id !== selectedStudent.id && s.usn.toLowerCase() === formData.usn.toLowerCase())) {
      showToast('USN already exists', 'error'); return;
    }
    updateStudent(selectedStudent.id, {
      name: formData.name.trim(),
      usn:  formData.usn.trim().toUpperCase(),
    });
    setFormData({ name: '', usn: '' });
    setIsEditModalOpen(false);
    setSelectedStudent(null);
  };

  const handleDelete = () => {
    if (!selectedStudent) return;
    removeStudent(selectedStudent.id);
    setIsDeleteModalOpen(false);
    setSelectedStudent(null);
  };

  const handleDeleteAll = () => {
    removeAllStudents();
    setIsDeleteAllModalOpen(false);
  };

  const openEdit = (s: Student) => {
    setSelectedStudent(s);
    setFormData({ name: s.name, usn: s.usn });
    setIsEditModalOpen(true);
  };

  const openDelete = (s: Student) => {
    setSelectedStudent(s);
    setIsDeleteModalOpen(true);
  };

  const thisMonthCount = students.filter((s) => {
    const d = new Date(s.createdAt);
    const n = new Date();
    return d.getMonth() === n.getMonth() && d.getFullYear() === n.getFullYear();
  }).length;

  const handleDownloadPDF = async () => {
    if (students.length === 0) { showToast('No students to export', 'error'); return; }
    setIsExportingPDF(true);
    try {
      await exportStudentListPDF(students);
      showToast('Student list downloaded!', 'success');
    } catch {
      showToast('Export failed. Please try again.', 'error');
    } finally {
      setIsExportingPDF(false);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
    if (!['csv', 'json'].includes(ext)) {
      setImportError('Only .csv and .json files are supported');
      setImportRows([]);
      return;
    }
    setImportFileName(file.name);
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const rows = parseImportFile(ev.target?.result as string, ext);
        if (rows.length === 0) {
          setImportError('No valid rows found. Ensure columns are "name" and "usn".');
          setImportRows([]);
          setSelectedImportIds({});
        } else {
          setImportError('');
          setImportRows(rows);
          // Auto-select all imported rows
          const all: Record<number, boolean> = {};
          rows.forEach((_, i) => all[i] = true);
          setSelectedImportIds(all);
        }
      } catch (err: unknown) {
        setImportError(err instanceof Error ? err.message : 'Failed to parse file');
        setImportRows([]);
        setSelectedImportIds({});
      }
    };
    reader.readAsText(file);
    // Reset input so same file can be re-selected
    e.target.value = '';
  };

  const handleBulkImport = () => {
    if (importRows.length === 0) return;
    let added = 0;
    let skipped = 0;
    
    // Only import selected rows
    const selectedRows = importRows.filter((_, index) => selectedImportIds[index]);
    
    if (selectedRows.length === 0) {
      showToast('No students selected for import', 'warning');
      return;
    }
    
    selectedRows.forEach((row) => {
      const duplicate = students.some(
        (s) => s.usn.toLowerCase() === row.usn.toLowerCase()
      );
      if (duplicate) { skipped++; return; }
      addStudent({ name: row.name, usn: row.usn });
      added++;
    });
    showToast(
      `Imported ${added} student${added !== 1 ? 's' : ''}${skipped ? ` · ${skipped} skipped (duplicate USN)` : ''}`,
      added > 0 ? 'success' : 'warning'
    );
    resetAddModal();
  };

  const resetAddModal = () => {
    setIsAddModalOpen(false);
    setFormData({ name: '', usn: '' });
    setAddTab('single');
    setImportRows([]);
    setImportError('');
    setImportFileName('');
    setSelectedImportIds({});
  };

  const toggleImportSelect = (index: number) => {
    setSelectedImportIds(prev => ({ ...prev, [index]: !prev[index] }));
  };

  const selectAllImport = () => {
    const allSelected = importRows.every((_, i) => selectedImportIds[i]);
    if (allSelected) {
      setSelectedImportIds({});
    } else {
      const all: Record<number, boolean> = {};
      importRows.forEach((_, i) => all[i] = true);
      setSelectedImportIds(all);
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-4">

      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">Students</h1>
          <p className="text-xs text-gray-500 mt-0.5">{students.length} total enrolled</p>
        </div>
        <div className="flex items-center gap-2">
          <motion.button
            whileTap={{ scale: 0.95 }}
            onClick={handleDownloadPDF}
            disabled={isExportingPDF || students.length === 0}
            className="flex items-center gap-2 px-4 py-2.5 bg-rose-600/15 text-rose-400 border border-rose-500/20 text-sm font-semibold rounded-xl hover:bg-rose-600/25 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {isExportingPDF
              ? <motion.div animate={{ rotate: 360 }} transition={{ duration: 0.8, repeat: Infinity, ease: 'linear' }} className="w-4 h-4 border-2 border-rose-400/30 border-t-rose-400 rounded-full" />
              : <FileDown className="w-4 h-4" />}
            <span className="hidden sm:inline">PDF</span>
          </motion.button>
          <motion.button
            whileTap={{ scale: 0.95 }}
            onClick={() => setIsDeleteAllModalOpen(true)}
            disabled={students.length === 0}
            className="flex items-center gap-2 px-4 py-2.5 bg-rose-600/10 text-rose-500 border border-rose-500/20 text-sm font-semibold rounded-xl hover:bg-rose-600/20 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Trash2 className="w-4 h-4" />
            <span className="hidden sm:inline">Remove All</span>
          </motion.button>
          <motion.button
            whileTap={{ scale: 0.95 }}
            onClick={() => setIsAddModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-indigo-600 to-purple-600 text-white text-sm font-semibold rounded-xl shadow-lg shadow-indigo-500/20 hover:shadow-indigo-500/35 transition-all"
          >
            <Plus className="w-4 h-4" />
            Add
          </motion.button>
        </div>
      </div>

      {/* Mini stats */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: 'Total',      value: students.length, color: 'text-indigo-400',  bg: 'bg-indigo-500/10',  ring: 'ring-indigo-500/20'  },
          { label: 'This Month', value: thisMonthCount,   color: 'text-emerald-400', bg: 'bg-emerald-500/10', ring: 'ring-emerald-500/20' },
          { label: 'Shown',      value: filtered.length, color: 'text-purple-400',  bg: 'bg-purple-500/10',  ring: 'ring-purple-500/20'  },
        ].map(({ label, value, color, bg, ring }) => (
          <div key={label} className={`${bg} rounded-2xl p-3.5 ring-1 ${ring}`}>
            <p className="text-xs text-gray-500 font-medium">{label}</p>
            <p className={`text-xl font-bold ${color} mt-0.5`}>{value}</p>
          </div>
        ))}
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-600" />
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Search by name or USN…"
          className="w-full pl-10 pr-9 py-2.5 bg-white/[0.04] border border-white/[0.08] rounded-xl text-white text-sm placeholder-gray-600 focus:border-indigo-500/40 focus:ring-2 focus:ring-indigo-500/10 transition-all"
        />
        {searchTerm && (
          <button onClick={() => setSearchTerm('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-600 hover:text-gray-400">
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Mobile card list */}
      <div className="sm:hidden space-y-2">
        <AnimatePresence>
          {filtered.map((student, i) => (
            <motion.div key={student.id}
              initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96 }} transition={{ delay: 0.02 * i }}
              className="flex items-center gap-3 p-3.5 bg-white/[0.03] rounded-2xl border border-white/[0.05]"
            >
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500/60 to-purple-600/60 flex items-center justify-center text-white text-sm font-bold shrink-0">
                {student.name.charAt(0)}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-white truncate">{student.name}</p>
                <p className="text-xs text-gray-500 font-mono">{student.usn}</p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <motion.button whileTap={{ scale: 0.88 }} onClick={() => openEdit(student)}
                  className="w-8 h-8 flex items-center justify-center rounded-xl bg-amber-500/10 text-amber-400 hover:bg-amber-500/20 transition-colors">
                  <Edit2 className="w-3.5 h-3.5" />
                </motion.button>
                <motion.button whileTap={{ scale: 0.88 }} onClick={() => openDelete(student)}
                  className="w-8 h-8 flex items-center justify-center rounded-xl bg-rose-500/10 text-rose-400 hover:bg-rose-500/20 transition-colors">
                  <Trash2 className="w-3.5 h-3.5" />
                </motion.button>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Desktop table */}
      <div className="hidden sm:block glass-light rounded-2xl ring-1 ring-white/[0.06] overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-white/[0.06]">
              {['#', 'Name', 'USN', 'Added On', 'Actions'].map((h, i) => (
                <th key={h} className={`py-3 px-5 text-[11px] font-semibold uppercase tracking-wider text-gray-500 ${i >= 3 ? 'text-center' : 'text-left'}`}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            <AnimatePresence>
              {filtered.map((student, i) => (
                <motion.tr key={student.id}
                  initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 10 }} transition={{ delay: 0.02 * i }}
                  className="border-b border-white/[0.03] hover:bg-white/[0.02] transition-colors"
                >
                  <td className="py-3 px-5 text-gray-600 text-sm">{i + 1}</td>
                  <td className="py-3 px-5">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-500/60 to-purple-600/60 flex items-center justify-center text-white text-xs font-bold">
                        {student.name.charAt(0)}
                      </div>
                      <span className="text-sm font-semibold text-white">{student.name}</span>
                    </div>
                  </td>
                  <td className="py-3 px-5 text-gray-500 font-mono text-xs">{student.usn}</td>
                  <td className="py-3 px-5 text-gray-600 text-xs">{student.createdAt}</td>
                  <td className="py-3 px-5">
                    <div className="flex items-center justify-center gap-1.5">
                      <motion.button whileTap={{ scale: 0.9 }} onClick={() => openEdit(student)}
                        className="p-2 rounded-xl bg-amber-500/10 text-amber-400 hover:bg-amber-500/20 transition-colors">
                        <Edit2 className="w-3.5 h-3.5" />
                      </motion.button>
                      <motion.button whileTap={{ scale: 0.9 }} onClick={() => openDelete(student)}
                        className="p-2 rounded-xl bg-rose-500/10 text-rose-400 hover:bg-rose-500/20 transition-colors">
                        <Trash2 className="w-3.5 h-3.5" />
                      </motion.button>
                    </div>
                  </td>
                </motion.tr>
              ))}
            </AnimatePresence>
          </tbody>
        </table>
        {filtered.length === 0 && (
          <div className="flex flex-col items-center py-16 text-center">
            <Users className="w-10 h-10 text-gray-700 mb-3" />
            <p className="text-gray-500 text-sm">No students found</p>
          </div>
        )}
      </div>

      {filtered.length === 0 && (
        <div className="sm:hidden flex flex-col items-center py-16 text-center">
          <Users className="w-10 h-10 text-gray-700 mb-3" />
          <p className="text-gray-500 text-sm">No students found</p>
        </div>
      )}

      {/* ── Add Modal ── */}
      <Modal isOpen={isAddModalOpen} onClose={resetAddModal} title="Add Student">
        <div className="space-y-4">
          {/* Tab toggle */}
          <div className="flex items-center p-0.5 bg-white/[0.05] rounded-xl">
            {(['single', 'import'] as const).map((t) => (
              <button key={t} onClick={() => setAddTab(t)}
                className={`flex-1 py-2 rounded-[10px] text-xs font-semibold transition-all flex items-center justify-center gap-1.5 ${
                  addTab === t ? 'bg-indigo-600 text-white shadow-md' : 'text-gray-500 hover:text-gray-300'
                }`}
              >
                {t === 'single' ? <><UserPlus className="w-3.5 h-3.5" /> Single</> : <><Upload className="w-3.5 h-3.5" /> Bulk Import</>}
              </button>
            ))}
          </div>

          {addTab === 'single' ? (
            <>
              <Field label="Full Name" value={formData.name} onChange={(v) => setFormData({ ...formData, name: v })} placeholder="e.g. Arjun Sharma" />
              <Field label="USN" value={formData.usn} onChange={(v) => setFormData({ ...formData, usn: v })} placeholder="e.g. 23CD001" mono />
              <div className="flex gap-2 pt-1">
                <button onClick={resetAddModal}
                  className="flex-1 py-2.5 bg-white/[0.05] text-gray-300 text-sm font-semibold rounded-xl hover:bg-white/[0.08] transition-colors">
                  Cancel
                </button>
                <motion.button whileTap={{ scale: 0.97 }} onClick={handleAdd}
                  className="flex-1 py-2.5 bg-gradient-to-r from-indigo-600 to-purple-600 text-white text-sm font-semibold rounded-xl shadow-md shadow-indigo-500/20 flex items-center justify-center gap-1.5">
                  <UserPlus className="w-4 h-4" /> Add Student
                </motion.button>
              </div>
            </>
          ) : (
            <>
              {/* Format hint */}
              <div className="p-3 bg-white/[0.03] rounded-xl border border-white/[0.06]">
                <p className="text-xs font-semibold text-gray-400 mb-1">Required format</p>
                <p className="text-[11px] text-gray-600 font-mono">CSV: name,usn (header row required)</p>
                <p className="text-[11px] text-gray-600 font-mono">JSON: [{"{"}"name":"...","usn":"..."{"}"}]</p>
              </div>

              {/* File drop zone */}
              <div
                className="relative border-2 border-dashed border-white/[0.1] rounded-xl p-5 text-center hover:border-indigo-500/40 transition-colors cursor-pointer"
                onClick={() => fileInputRef.current?.click()}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,.json"
                  className="hidden"
                  onChange={handleFileSelect}
                />
                {importFileName ? (
                  <div className="flex items-center justify-center gap-2">
                    <FileText className="w-5 h-5 text-indigo-400" />
                    <span className="text-sm text-white font-medium">{importFileName}</span>
                  </div>
                ) : (
                  <>
                    <Upload className="w-8 h-8 text-gray-600 mx-auto mb-2" />
                    <p className="text-sm text-gray-400 font-medium">Tap to select a file</p>
                    <p className="text-xs text-gray-600 mt-0.5">.csv or .json</p>
                  </>
                )}
              </div>

              {/* Error */}
              {importError && (
                <div className="flex items-start gap-2 p-3 bg-rose-500/10 border border-rose-500/20 rounded-xl">
                  <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  <p className="text-xs text-rose-300">{importError}</p>
                </div>
              )}

              {/* Preview */}
              {importRows.length > 0 && (
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      <p className="text-xs text-emerald-400 font-semibold">
                        {Object.values(selectedImportIds).filter(Boolean).length} of {importRows.length} selected
                      </p>
                    </div>
                    <button
                      onClick={selectAllImport}
                      className="text-xs text-indigo-400 hover:text-indigo-300 font-semibold"
                    >
                      {importRows.every((_, i) => selectedImportIds[i]) ? 'Deselect All' : 'Select All'}
                    </button>
                  </div>
                  <div className="max-h-36 overflow-y-auto no-scrollbar space-y-1">
                    {importRows.map((r, i) => (
                      <label
                        key={i}
                        className="flex items-center gap-3 px-3 py-1.5 bg-white/[0.03] rounded-lg hover:bg-white/[0.05] cursor-pointer transition-colors"
                      >
                        <input
                          type="checkbox"
                          checked={!!selectedImportIds[i]}
                          onChange={() => toggleImportSelect(i)}
                          className="w-4 h-4 rounded accent-indigo-500"
                        />
                        <span className="text-[11px] text-gray-600 w-5 text-right shrink-0">{i + 1}</span>
                        <span className="text-xs text-white flex-1 truncate">{r.name}</span>
                        <span className="text-[11px] text-gray-500 font-mono shrink-0">{r.usn}</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex gap-2 pt-1">
                <button onClick={resetAddModal}
                  className="flex-1 py-2.5 bg-white/[0.05] text-gray-300 text-sm font-semibold rounded-xl hover:bg-white/[0.08] transition-colors">
                  Cancel
                </button>
                <motion.button whileTap={{ scale: 0.97 }} onClick={handleBulkImport}
                  disabled={importRows.length === 0 || Object.values(selectedImportIds).filter(Boolean).length === 0}
                  className="flex-1 py-2.5 bg-gradient-to-r from-indigo-600 to-purple-600 text-white text-sm font-semibold rounded-xl shadow-md shadow-indigo-500/20 flex items-center justify-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed">
                  <Upload className="w-4 h-4" /> Import {Object.values(selectedImportIds).filter(Boolean).length > 0 ? `(${Object.values(selectedImportIds).filter(Boolean).length})` : ''}
                </motion.button>
              </div>
            </>
          )}
        </div>
      </Modal>

      {/* Edit Modal */}
      <Modal isOpen={isEditModalOpen} onClose={() => { setIsEditModalOpen(false); setFormData({ name: '', usn: '' }); setSelectedStudent(null); }} title="Edit Student">
        <div className="space-y-4">
          <Field label="Full Name" value={formData.name} onChange={(v) => setFormData({ ...formData, name: v })} placeholder="Student name" />
          <Field label="USN" value={formData.usn} onChange={(v) => setFormData({ ...formData, usn: v })} placeholder="USN" mono />
          <div className="flex gap-2 pt-1">
            <button onClick={() => { setIsEditModalOpen(false); setFormData({ name: '', usn: '' }); setSelectedStudent(null); }}
              className="flex-1 py-2.5 bg-white/[0.05] text-gray-300 text-sm font-semibold rounded-xl hover:bg-white/[0.08] transition-colors">Cancel</button>
            <motion.button whileTap={{ scale: 0.97 }} onClick={handleEdit}
              className="flex-1 py-2.5 bg-gradient-to-r from-amber-600 to-orange-600 text-white text-sm font-semibold rounded-xl shadow-md shadow-amber-500/20">
              Save Changes
            </motion.button>
          </div>
        </div>
      </Modal>

      {/* Delete Modal */}
      <Modal isOpen={isDeleteModalOpen} onClose={() => { setIsDeleteModalOpen(false); setSelectedStudent(null); }} title="Delete Student" size="sm">
        <div className="text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-rose-500/15 flex items-center justify-center mx-auto">
            <Trash2 className="w-7 h-7 text-rose-400" />
          </div>
          <div>
            <p className="text-sm text-gray-400">This will permanently delete</p>
            <p className="text-base font-bold text-white mt-1">{selectedStudent?.name}</p>
            <p className="text-xs text-gray-500 font-mono">{selectedStudent?.usn}</p>
            <p className="text-xs text-gray-600 mt-2">All attendance records will also be removed.</p>
          </div>
          <div className="flex gap-2">
            <button onClick={() => { setIsDeleteModalOpen(false); setSelectedStudent(null); }}
              className="flex-1 py-2.5 bg-white/[0.05] text-gray-300 text-sm font-semibold rounded-xl hover:bg-white/[0.08] transition-colors">Cancel</button>
            <motion.button whileTap={{ scale: 0.97 }} onClick={handleDelete}
              className="flex-1 py-2.5 bg-gradient-to-r from-rose-600 to-red-600 text-white text-sm font-semibold rounded-xl shadow-md shadow-rose-500/20">
              Delete
            </motion.button>
          </div>
        </div>
      </Modal>

      {/* Delete All Modal */}
      <Modal isOpen={isDeleteAllModalOpen} onClose={() => setIsDeleteAllModalOpen(false)} title="Delete All Students" size="sm">
        <div className="text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-rose-500/15 flex items-center justify-center mx-auto">
            <AlertCircle className="w-7 h-7 text-rose-400" />
          </div>
          <div>
            <p className="text-sm text-gray-400">This will permanently delete</p>
            <p className="text-base font-bold text-white mt-1">All {students.length} Students</p>
            <p className="text-xs text-gray-600 mt-2">All attendance records will also be removed.</p>
          </div>
          <div className="flex gap-2">
            <button onClick={() => setIsDeleteAllModalOpen(false)}
              className="flex-1 py-2.5 bg-white/[0.05] text-gray-300 text-sm font-semibold rounded-xl hover:bg-white/[0.08] transition-colors">Cancel</button>
            <motion.button whileTap={{ scale: 0.97 }} onClick={handleDeleteAll}
              className="flex-1 py-2.5 bg-gradient-to-r from-rose-600 to-red-600 text-white text-sm font-semibold rounded-xl shadow-md shadow-rose-500/20">
              Delete All
            </motion.button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

function Field({ label, value, onChange, placeholder, mono }: {
  label: string; value: string; onChange: (v: string) => void; placeholder: string; mono?: boolean;
}) {
  return (
    <div>
      <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 mb-2">{label}</label>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={`w-full px-3.5 py-2.5 bg-white/[0.04] border border-white/10 rounded-xl text-white text-sm placeholder-gray-600 focus:border-indigo-500/50 focus:ring-2 focus:ring-indigo-500/10 transition-all ${mono ? 'font-mono' : ''}`}
      />
    </div>
  );
}
