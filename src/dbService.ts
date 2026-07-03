import { 
  db, 
  collection, 
  doc, 
  getDocs, 
  getDoc, 
  setDoc, 
  addDoc, 
  updateDoc, 
  deleteDoc,
  query, 
  where, 
  orderBy,
  writeBatch
} from './firebase';
import { Classroom, Student, DailyClassroomRecord, StudentRoutineRecord, TeacherProfile } from './types';

// Seed initial classrooms
const DEFAULT_CLASSROOMS: Omit<Classroom, 'id'>[] = [
  { name: 'อนุบาล 1/1', level: 'K1', studentCount: 6 },
  { name: 'ป.1/1', level: 'P1', studentCount: 4 }
];

// Seed initial students
const DEFAULT_STUDENTS: Record<string, Omit<Student, 'id' | 'classroomId'>[]> = {
  'K1': [
    { rollNo: '01', prefix: 'ด.ช.', firstName: 'สมชาย', lastName: 'รักดี' },
    { rollNo: '02', prefix: 'ด.ญ.', firstName: 'สมหญิง', lastName: 'ใจงาม' },
    { rollNo: '03', prefix: 'ด.ช.', firstName: 'ปิติ', lastName: 'กล้าหาญ' },
    { rollNo: '04', prefix: 'ด.ญ.', firstName: 'มานี', lastName: 'มีตา' },
    { rollNo: '05', prefix: 'ด.ช.', firstName: 'วีระ', lastName: 'ประสงค์ผล' },
    { rollNo: '06', prefix: 'ด.ญ.', firstName: 'ชูใจ', lastName: 'เลิศวิเศษ' }
  ],
  'P1': [
    { rollNo: '01', prefix: 'ด.ช.', firstName: 'สมชาย', lastName: 'รักดี' },
    { rollNo: '02', prefix: 'ด.ญ.', firstName: 'สมหญิง', lastName: 'ใจงาม' },
    { rollNo: '03', prefix: 'ด.ช.', firstName: 'ปิติ', lastName: 'กล้าหาญ' },
    { rollNo: '04', prefix: 'ด.ญ.', firstName: 'มานี', lastName: 'มีตา' }
  ]
};

// Check if seeding is needed and seed
export async function seedDatabaseIfNeeded() {
  try {
    const classroomsSnapshot = await getDocs(collection(db, 'classrooms'));
    if (!classroomsSnapshot.empty) {
      console.log('Database already has data. Skipping seed.');
      return;
    }

    console.log('Seeding initial classrooms and students...');
    const batch = writeBatch(db);

    const classroomMap: Record<string, string> = {}; // level -> id

    // 1. Add Classrooms
    for (const c of DEFAULT_CLASSROOMS) {
      const classroomRef = doc(collection(db, 'classrooms'));
      batch.set(classroomRef, {
        id: classroomRef.id,
        name: c.name,
        level: c.level,
        studentCount: c.studentCount
      });
      classroomMap[c.level] = classroomRef.id;
    }

    await batch.commit();

    // 2. Add Students
    const studentBatch = writeBatch(db);
    const addedStudentIds: Record<string, string[]> = {}; // classroomId -> studentIds

    for (const [level, students] of Object.entries(DEFAULT_STUDENTS)) {
      const classroomId = classroomMap[level];
      if (!classroomId) continue;
      
      addedStudentIds[classroomId] = [];

      for (const s of students) {
        const studentRef = doc(collection(db, 'students'));
        const id = studentRef.id;
        studentBatch.set(studentRef, {
          id,
          classroomId,
          rollNo: s.rollNo,
          prefix: s.prefix,
          firstName: s.firstName,
          lastName: s.lastName
        });
        addedStudentIds[classroomId].push(id);
      }
    }

    await studentBatch.commit();

    // 3. Create a historic record for "ป.1/1" on 2023-10-25 matching the design image 3
    const p1ClassroomId = classroomMap['P1'];
    if (p1ClassroomId && addedStudentIds[p1ClassroomId]) {
      const studentIds = addedStudentIds[p1ClassroomId];
      const records: Record<string, StudentRoutineRecord> = {};

      // Student 1: ด.ช. สมชาย รักดี (No. 01) -> present, brushedTeeth, drankMilk, normal health, savings 20
      if (studentIds[0]) {
        records[studentIds[0]] = {
          isPresent: 'present',
          brushedTeeth: true,
          drankMilk: true,
          healthStatus: 'normal',
          savings: 20,
          recordedBy: 'ครูสุดา',
          recordedTime: '08:30'
        };
      }

      // Student 2: ด.ญ. สมหญิง ใจงาม (No. 02) -> present, brushedTeeth, didn't drink milk, fever health, no savings
      if (studentIds[1]) {
        records[studentIds[1]] = {
          isPresent: 'present',
          brushedTeeth: true,
          drankMilk: false,
          healthStatus: 'fever',
          savings: 0,
          recordedBy: 'ครูสุดา',
          recordedTime: '08:35'
        };
      }

      // Student 3: ด.ช. ปิติ กล้าหาญ (No. 03) -> absent, didn't brush, didn't drink, no health check, no savings
      if (studentIds[2]) {
        records[studentIds[2]] = {
          isPresent: 'absent',
          brushedTeeth: false,
          drankMilk: false,
          healthStatus: 'none',
          savings: 0,
          recordedBy: '',
          recordedTime: ''
        };
      }

      // Student 4: ด.ญ. มานี มีตา (No. 04) -> present, brushedTeeth, drankMilk, normal health, savings 50
      if (studentIds[3]) {
        records[studentIds[3]] = {
          isPresent: 'present',
          brushedTeeth: true,
          drankMilk: true,
          healthStatus: 'normal',
          savings: 50,
          recordedBy: 'ครูสุดา',
          recordedTime: '08:40'
        };
      }

      const historyRecordRef = doc(db, 'dailyRecords', `${p1ClassroomId}_2023-10-25`);
      await setDoc(historyRecordRef, {
        id: `${p1ClassroomId}_2023-10-25`,
        classroomId: p1ClassroomId,
        date: '2023-10-25',
        status: 'submitted',
        totalStudents: 4,
        presentCount: 3,
        totalSavings: 70,
        records,
        updatedAt: new Date('2023-10-25T08:45:00').toISOString()
      });
    }

    // 4. Create an older historic record for "อนุบาล 1/1"
    const k1ClassroomId = classroomMap['K1'];
    if (k1ClassroomId && addedStudentIds[k1ClassroomId]) {
      const studentIds = addedStudentIds[k1ClassroomId];
      const records: Record<string, StudentRoutineRecord> = {};

      // Seed some records for K1 on 2026-07-02
      studentIds.forEach((sId, index) => {
        records[sId] = {
          isPresent: index === 4 ? 'absent' : 'present', // 5 present, 1 absent
          brushedTeeth: index !== 4,
          drankMilk: index !== 4 && index !== 5,
          healthStatus: index === 2 ? 'fever' : 'normal',
          savings: index === 0 ? 10 : index === 1 ? 20 : index === 3 ? 150 : 0,
          recordedBy: 'ครูสมศรี',
          recordedTime: `08:${15 + index * 3}`
        };
      });

      const today = '2026-07-02';
      const historyRecordRef = doc(db, 'dailyRecords', `${k1ClassroomId}_${today}`);
      await setDoc(historyRecordRef, {
        id: `${k1ClassroomId}_${today}`,
        classroomId: k1ClassroomId,
        date: today,
        status: 'submitted',
        totalStudents: 6,
        presentCount: 5,
        totalSavings: 180,
        records,
        updatedAt: new Date().toISOString()
      });
    }

    console.log('Database seeded successfully.');
  } catch (err) {
    console.error('Error seeding database:', err);
  }
}

// Fetch all classrooms
export async function getClassrooms(): Promise<Classroom[]> {
  try {
    const q = query(collection(db, 'classrooms'), orderBy('name', 'asc'));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => doc.data() as Classroom);
  } catch (err) {
    console.error('Error fetching classrooms:', err);
    throw err;
  }
}

// Fetch students for classroom
export async function getStudents(classroomId: string): Promise<Student[]> {
  try {
    const q = query(collection(db, 'students'), where('classroomId', '==', classroomId), orderBy('rollNo', 'asc'));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => doc.data() as Student);
  } catch (err) {
    console.error('Error fetching students:', err);
    throw err;
  }
}

// Fetch daily record
export async function getDailyRecord(classroomId: string, date: string): Promise<DailyClassroomRecord | null> {
  try {
    const docRef = doc(db, 'dailyRecords', `${classroomId}_${date}`);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      return docSnap.data() as DailyClassroomRecord;
    }
    return null;
  } catch (err) {
    console.error('Error fetching daily record:', err);
    throw err;
  }
}

// Save/Update daily record
export async function saveDailyRecord(record: DailyClassroomRecord): Promise<void> {
  try {
    const docRef = doc(db, 'dailyRecords', record.id);
    await setDoc(docRef, {
      ...record,
      updatedAt: new Date().toISOString()
    });
  } catch (err) {
    console.error('Error saving daily record:', err);
    throw err;
  }
}

// Add a classroom
export async function addClassroom(name: string, level: string): Promise<Classroom> {
  try {
    const docRef = doc(collection(db, 'classrooms'));
    const id = docRef.id;
    const newClass: Classroom = {
      id,
      name,
      level,
      studentCount: 0
    };
    await setDoc(docRef, newClass);
    return newClass;
  } catch (err) {
    console.error('Error adding classroom:', err);
    throw err;
  }
}

// Add a student to classroom and increment studentCount
export async function addStudent(student: Omit<Student, 'id'>): Promise<Student> {
  try {
    const docRef = doc(collection(db, 'students'));
    const id = docRef.id;
    const newStudent: Student = {
      id,
      ...student
    };
    await setDoc(docRef, newStudent);

    // Increment classroom studentCount
    const classRef = doc(db, 'classrooms', student.classroomId);
    const classSnap = await getDoc(classRef);
    if (classSnap.exists()) {
      const data = classSnap.data() as Classroom;
      await updateDoc(classRef, {
        studentCount: (data.studentCount || 0) + 1
      });
    }

    return newStudent;
  } catch (err) {
    console.error('Error adding student:', err);
    throw err;
  }
}

// Fetch all daily records for a classroom
export async function getClassroomRecords(classroomId: string): Promise<DailyClassroomRecord[]> {
  try {
    const q = query(
      collection(db, 'dailyRecords'), 
      where('classroomId', '==', classroomId),
      orderBy('date', 'desc')
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => doc.data() as DailyClassroomRecord);
  } catch (err) {
    console.error('Error fetching classroom historical records:', err);
    return [];
  }
}

// Fetch a teacher profile
export async function getTeacherProfile(uid: string): Promise<TeacherProfile | null> {
  try {
    const docRef = doc(db, 'teachers', uid);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      return docSnap.data() as TeacherProfile;
    }
    return null;
  } catch (err) {
    console.error('Error fetching teacher profile:', err);
    return null;
  }
}

// Create or get teacher profile
export async function createOrGetTeacherProfile(uid: string, email: string, displayName: string): Promise<TeacherProfile> {
  try {
    const existing = await getTeacherProfile(uid);
    const emailLower = email.toLowerCase();
    const isAdmin = emailLower === 'yusran.yaming@gmail.com' || emailLower === 'yusran.yam@thaimooc.ac.th';

    if (existing) {
      // Dynamic upgrade of role for the admin accounts in testing environment
      if (isAdmin && (existing.role !== 'admin' || !existing.approved)) {
        existing.role = 'admin';
        existing.approved = true;
        const docRef = doc(db, 'teachers', uid);
        await updateDoc(docRef, { role: 'admin', approved: true });
      }
      return existing;
    }

    // Determine role and approval
    const newProfile: TeacherProfile = {
      uid,
      email: emailLower,
      displayName: displayName || 'ครูผู้บันทึก',
      role: isAdmin ? 'admin' : 'teacher',
      schoolName: 'โรงเรียนเทศบาล ๑ บ้านตะลุบัน',
      approved: isAdmin ? true : false // Admin is pre-approved, others wait for approval
    };

    const docRef = doc(db, 'teachers', uid);
    await setDoc(docRef, newProfile);
    return newProfile;
  } catch (err) {
    console.error('Error in createOrGetTeacherProfile:', err);
    throw err;
  }
}

// Get all teachers for Admin Dashboard
export async function getAllTeachers(): Promise<TeacherProfile[]> {
  try {
    const snapshot = await getDocs(collection(db, 'teachers'));
    return snapshot.docs.map(doc => doc.data() as TeacherProfile);
  } catch (err) {
    console.error('Error fetching all teachers:', err);
    return [];
  }
}

// Update teacher approval state
export async function updateTeacherApproval(uid: string, approved: boolean): Promise<void> {
  try {
    const docRef = doc(db, 'teachers', uid);
    await updateDoc(docRef, { approved });
  } catch (err) {
    console.error('Error updating teacher approval:', err);
    throw err;
  }
}

// Delete teacher from system
export async function deleteTeacher(uid: string): Promise<void> {
  try {
    const docRef = doc(db, 'teachers', uid);
    await deleteDoc(docRef);
  } catch (err) {
    console.error('Error deleting teacher:', err);
    throw err;
  }
}
