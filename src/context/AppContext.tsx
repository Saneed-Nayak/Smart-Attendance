import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Student, AttendanceRecord, Toast, GoogleSheetConfig, Activity, ActivityAttendanceRecord } from '../types';
import { initialStudents, DEFAULT_ADMIN } from '../data/students';

interface AppContextType {
  // Auth
  isAuthenticated: boolean;
  login: (username: string, password: string) => boolean;
  logout: () => void;

  // Students
  students: Student[];
  addStudent: (student: Omit<Student, 'id' | 'createdAt'>) => void;
  removeStudent: (id: string) => void;
  updateStudent: (id: string, data: Partial<Student>) => void;
  removeAllStudents: () => void;

  // Attendance
  attendance: AttendanceRecord[];
  markAttendance: (studentId: string, date: string, status: 'P' | 'A') => void;
  clearAttendance: (studentId: string, date: string) => void;
  clearAttendanceForDate: (date: string) => void;
  getAttendanceForDate: (date: string) => AttendanceRecord[];
  getAttendanceDates: () => string[];

  // Toast
  toasts: Toast[];
  showToast: (message: string, type: Toast['type']) => void;
  removeToast: (id: string) => void;

  // Config
  config: GoogleSheetConfig;
  updateConfig: (config: Partial<GoogleSheetConfig>) => void;

  // Activities
  activities: Activity[];
  createActivity: (data: Omit<Activity, 'id' | 'createdAt' | 'participantIds'> & { participantIds?: string[] }) => void;
  updateActivity: (id: string, data: Partial<Activity>) => void;
  deleteActivity: (id: string) => void;
  addParticipants: (activityId: string, studentIds: string[]) => void;
  removeParticipant: (activityId: string, studentId: string) => void;

  // Activity attendance
  activityAttendance: ActivityAttendanceRecord[];
  markActivityAttendance: (activityId: string, studentId: string, status: 'P' | 'A' | '') => void;
  getActivityAttendance: (activityId: string) => ActivityAttendanceRecord[];

  // Sync
  syncWithGoogleSheets: () => Promise<void>;
  isSyncing: boolean;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    return localStorage.getItem('isAuthenticated') === 'true';
  });

  const [students, setStudents] = useState<Student[]>(() => {
    const saved = localStorage.getItem('students');
    if (saved) {
      const parsed = JSON.parse(saved);
      const seen = new Set();
      let hasDuplicates = false;
      const deduplicated = parsed.map((s: Student) => {
        if (seen.has(s.id)) {
          hasDuplicates = true;
          return { ...s, id: `${Date.now()}-${Math.random().toString(36).substring(2, 9)}` };
        }
        seen.add(s.id);
        return s;
      });
      if (hasDuplicates) {
        // We defer the localStorage update to the useEffect below,
        // but returning deduplicated ensures the state starts clean.
        return deduplicated;
      }
      return parsed;
    }
    return initialStudents;
  });

  const [attendance, setAttendance] = useState<AttendanceRecord[]>(() => {
    const saved = localStorage.getItem('attendance');
    return saved ? JSON.parse(saved) : [];
  });

  const [toasts, setToasts] = useState<Toast[]>([]);

  const [config, setConfig] = useState<GoogleSheetConfig>(() => {
    const saved = localStorage.getItem('googleSheetConfig');
    return saved ? JSON.parse(saved) : {
      sheetId: '',
      apiKey: '',
      appsScriptUrl: ''
    };
  });

  const [isSyncing, setIsSyncing] = useState(false);
  const [activities, setActivities] = useState<Activity[]>(() => {
    const saved = localStorage.getItem('activities');
    return saved ? JSON.parse(saved) : [] as Activity[];
  });

  const [activityAttendance, setActivityAttendance] = useState<ActivityAttendanceRecord[]>(() => {
    const saved = localStorage.getItem('activityAttendance');
    return saved ? JSON.parse(saved) : [] as ActivityAttendanceRecord[];
  });

  // Persist state
  useEffect(() => {
    localStorage.setItem('students', JSON.stringify(students));
  }, [students]);

  useEffect(() => {
    localStorage.setItem('attendance', JSON.stringify(attendance));
  }, [attendance]);

  useEffect(() => {
    localStorage.setItem('isAuthenticated', String(isAuthenticated));
  }, [isAuthenticated]);

  useEffect(() => {
    localStorage.setItem('googleSheetConfig', JSON.stringify(config));
  }, [config]);

  useEffect(() => {
    localStorage.setItem('activities', JSON.stringify(activities));
  }, [activities]);

  useEffect(() => {
    localStorage.setItem('activityAttendance', JSON.stringify(activityAttendance));
  }, [activityAttendance]);

  const login = (username: string, password: string): boolean => {
    if (username === DEFAULT_ADMIN.username && password === DEFAULT_ADMIN.password) {
      setIsAuthenticated(true);
      showToast('Login successful!', 'success');
      return true;
    }
    showToast('Invalid credentials!', 'error');
    return false;
  };

  const logout = () => {
    setIsAuthenticated(false);
    localStorage.removeItem('isAuthenticated');
    showToast('Logged out successfully', 'info');
  };

  const addStudent = (student: Omit<Student, 'id' | 'createdAt'>) => {
    const newStudent: Student = {
      ...student,
      id: `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
      createdAt: new Date().toISOString().split('T')[0]
    };
    setStudents(prev => [...prev, newStudent]);
    showToast(`Student ${student.name} added successfully!`, 'success');
  };

  const removeStudent = (id: string) => {
    const student = students.find(s => s.id === id);
    setStudents(prev => prev.filter(s => s.id !== id));
    setAttendance(prev => prev.filter(a => a.studentId !== id));
    showToast(`Student ${student?.name} removed successfully!`, 'success');
  };

  const removeAllStudents = () => {
    setStudents([]);
    setAttendance([]);
    showToast('All students removed successfully!', 'success');
  };

  const updateStudent = (id: string, data: Partial<Student>) => {
    setStudents(prev => prev.map(s => s.id === id ? { ...s, ...data } : s));
    showToast('Student updated successfully!', 'success');
  };

  // Activities
  const createActivity = (data: Omit<Activity, 'id' | 'createdAt' | 'participantIds'> & { participantIds?: string[] }) => {
    const newActivity: Activity = {
      id: `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
      name: data.name,
      date: data.date,
      location: data.location || '',
      description: data.description || '',
      participantIds: data.participantIds || [],
      createdAt: new Date().toISOString().split('T')[0],
    };
    setActivities(prev => [...prev, newActivity]);
    showToast('Activity created', 'success');
    
    // Auto-sync to Google Sheets after creating activity
    if (config.appsScriptUrl) {
      setTimeout(() => {
        syncWithGoogleSheets();
      }, 500); // Small delay to ensure state is updated
    }
  };

  const updateActivity = (id: string, data: Partial<Activity>) => {
    setActivities(prev => prev.map(a => a.id === id ? { ...a, ...data } : a));
    showToast('Activity updated', 'success');
  };

  const deleteActivity = (id: string) => {
    setActivities(prev => prev.filter(a => a.id !== id));
    setActivityAttendance(prev => prev.filter(r => r.activityId !== id));
    showToast('Activity deleted', 'info');
  };

  const addParticipants = (activityId: string, studentIds: string[]) => {
    console.log('🔵 Adding participants:', { activityId, studentIds });
    setActivities(prev => {
      const updated = prev.map(a => {
        if (a.id === activityId) {
          const newParticipants = Array.from(new Set([...a.participantIds, ...studentIds]));
          console.log('🔵 Updated participantIds:', newParticipants);
          return { ...a, participantIds: newParticipants };
        }
        return a;
      });
      console.log('🔵 All activities after update:', updated);
      return updated;
    });
    showToast('Participants added', 'success');
  };

  const removeParticipant = (activityId: string, studentId: string) => {
    setActivities(prev => prev.map(a => a.id === activityId ? { ...a, participantIds: a.participantIds.filter(id => id !== studentId) } : a));
    setActivityAttendance(prev => prev.filter(r => !(r.activityId === activityId && r.studentId === studentId)));
    showToast('Participant removed', 'info');
  };

  // Activity attendance
  const markActivityAttendance = (activityId: string, studentId: string, status: 'P' | 'A' | '') => {
    setActivityAttendance(prev => {
      const idx = prev.findIndex(r => r.activityId === activityId && r.studentId === studentId);
      if (idx >= 0) {
        if (status === '') {
          const updated = [...prev]; updated.splice(idx, 1); return updated;
        }
        const updated = [...prev]; updated[idx] = { ...updated[idx], status }; return updated;
      }
      if (status === '') return prev;
      return [...prev, { activityId, studentId, status }];
    });
  };

  const getActivityAttendance = (activityId: string) => {
    return activityAttendance.filter(r => r.activityId === activityId);
  };

  const markAttendance = (studentId: string, date: string, status: 'P' | 'A') => {
    setAttendance(prev => {
      const existing = prev.findIndex(a => a.studentId === studentId && a.date === date);
      if (existing >= 0) {
        const updated = [...prev];
        updated[existing] = { ...updated[existing], status };
        return updated;
      }
      return [...prev, { studentId, date, status }];
    });
  };

  const clearAttendance = (studentId: string, date: string) => {
    setAttendance(prev => prev.filter(a => !(a.studentId === studentId && a.date === date)));
  };

  const clearAttendanceForDate = (date: string) => {
    setAttendance(prev => prev.filter(a => a.date !== date));
  };

  const getAttendanceForDate = (date: string): AttendanceRecord[] => {
    return attendance.filter(a => a.date === date);
  };

  const getAttendanceDates = (): string[] => {
    const dates = new Set(attendance.map(a => a.date));
    return Array.from(dates).sort();
  };

  const showToast = (message: string, type: Toast['type']) => {
    const id = Date.now().toString();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => removeToast(id), 4000);
  };

  const removeToast = (id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  const updateConfig = (newConfig: Partial<GoogleSheetConfig>) => {
    setConfig(prev => ({ ...prev, ...newConfig }));
    showToast('Settings saved!', 'success');
  };

  const syncWithGoogleSheets = async () => {
    if (!config.appsScriptUrl) {
      showToast('Please configure Google Apps Script URL in settings', 'error');
      return;
    }

    setIsSyncing(true);
    
    // Log data being sent
    console.log('🔄 Starting sync to Google Sheets...');
    console.log('📊 Students:', students.length);
    console.log('📋 Attendance records:', attendance.length);
    console.log('🎯 Activities:', activities.length);
    console.log('✅ Activity attendance:', activityAttendance.length);
    
    const payload = {
      action: 'sync',
      students,
      attendance,
      activities,
      activityAttendance
    };
    
    console.log('📤 Sending data to:', config.appsScriptUrl);
    
    try {
      // Use no-cors mode (required for Google Apps Script)
      const response = await fetch(config.appsScriptUrl, {
        method: 'POST',
        mode: 'no-cors',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload)
      });
      
      // Note: no-cors mode doesn't give us response, so we assume success
      console.log('✅ Sync request sent successfully');
      console.log('📝 Check your Google Sheet to verify data updated');
      showToast('Synced with Google Sheets! Check your spreadsheet.', 'success');
      
    } catch (error) {
      console.error('❌ Sync error:', error);
      showToast('Failed to sync: ' + (error as Error).message, 'error');
    } finally {
      setIsSyncing(false);
    }
  };

  return (
    <AppContext.Provider value={{
      isAuthenticated,
      login,
      logout,
      students,
      addStudent,
      removeStudent,
      updateStudent,
      removeAllStudents,
      attendance,
      markAttendance,
      clearAttendance,
      clearAttendanceForDate,
      getAttendanceForDate,
      getAttendanceDates,
      toasts,
      showToast,
      removeToast,
      config,
      updateConfig,
      syncWithGoogleSheets,
      isSyncing,
      activities,
      createActivity,
      updateActivity,
      deleteActivity,
      addParticipants,
      removeParticipant,
      activityAttendance,
      markActivityAttendance,
      getActivityAttendance
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within AppProvider');
  }
  return context;
}
