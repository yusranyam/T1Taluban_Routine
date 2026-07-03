export interface Classroom {
  id: string;
  name: string; // e.g., "อนุบาล 1/1", "ป.1/1"
  level: string; // e.g., "K1", "P1"
  studentCount: number;
}

export interface Student {
  id: string;
  classroomId: string;
  rollNo: string; // e.g., "01", "02"
  prefix: string; // e.g., "ด.ช.", "ด.ญ."
  firstName: string;
  lastName: string;
}

export interface StudentRoutineRecord {
  isPresent: 'present' | 'absent' | 'leave';
  brushedTeeth: boolean;
  drankMilk: boolean;
  healthStatus: 'normal' | 'fever' | 'none';
  savings: number; // in Baht
  recordedBy: string;
  recordedTime: string; // HH:MM
}

export interface DailyClassroomRecord {
  id: string; // classroomId_YYYY-MM-DD
  classroomId: string;
  date: string; // YYYY-MM-DD
  status: 'draft' | 'submitted';
  totalStudents: number;
  presentCount: number;
  totalSavings: number;
  records: Record<string, StudentRoutineRecord>; // studentId -> routine
  updatedAt: string; // ISO string
}

export interface TeacherProfile {
  uid: string;
  email: string;
  displayName: string;
  role: 'teacher' | 'admin';
  schoolName: string;
  approved: boolean;
}
