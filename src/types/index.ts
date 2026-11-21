export interface Student {
  id: string;
  name: string;
  usn: string;
  createdAt: string;
}

export interface AttendanceRecord {
  studentId: string;
  date: string;
  status: 'P' | 'A' | '';
}

export interface AttendanceStats {
  totalStudents: number;
  presentToday: number;
  absentToday: number;
  averageAttendance: number;
}

export interface Toast {
  id: string;
  message: string;
  type: 'success' | 'error' | 'warning' | 'info';
}

export interface Admin {
  username: string;
  password: string;
}

export interface GoogleSheetConfig {
  sheetId: string;
  apiKey: string;
  appsScriptUrl: string;
}

export interface Activity {
  id: string;
  name: string;
  date: string; // YYYY-MM-DD
  location?: string;
  description?: string;
  participantIds: string[]; // references to Student.id
  createdAt: string;
}

export interface ActivityAttendanceRecord {
  activityId: string;
  studentId: string;
  status: 'P' | 'A' | '';
}

export type Page = 'dashboard' | 'attendance' | 'students' | 'settings' | 'activities';
