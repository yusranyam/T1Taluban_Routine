import React, { useState, useEffect } from 'react';
import { onAuthStateChanged, auth, signOut, User } from './firebase';
import { 
  seedDatabaseIfNeeded, 
  getClassrooms,
  createOrGetTeacherProfile
} from './dbService';
import { Classroom, DailyClassroomRecord, TeacherProfile } from './types';

// Import Components
import Login from './components/Login';
import Sidebar from './components/Sidebar';
import TopNavbar from './components/TopNavbar';
import RecordRoutine from './components/RecordRoutine';
import SummaryModal from './components/SummaryModal';
import HistoryRecords from './components/HistoryRecords';
import AddClassroomModal from './components/AddClassroomModal';
import Settings from './components/Settings';
import SchoolLogo from './components/SchoolLogo';
import AdminPanel from './components/AdminPanel';

import { 
  Layers, 
  BookOpen, 
  CheckCircle2, 
  Clock, 
  TrendingUp, 
  Award,
  ChevronRight,
  Sparkles,
  School,
  Users,
  LogOut,
  AlertCircle
} from 'lucide-react';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [teacherProfile, setTeacherProfile] = useState<TeacherProfile | null>(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [classrooms, setClassrooms] = useState<Classroom[]>([]);
  const [activeTab, setActiveTab] = useState<string>('dashboard'); // "dashboard" | "history" | "settings" | "classroom_ID" | "admin"
  const [searchQuery, setSearchQuery] = useState('');
  const [summaryRecord, setSummaryRecord] = useState<DailyClassroomRecord | null>(null);
  const [isAddClassroomOpen, setIsAddClassroomOpen] = useState(false);
  const [teacherName, setTeacherName] = useState('');

  // Handle Auth State Change
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      
      if (currentUser) {
        try {
          // Get or create teacher profile
          const profile = await createOrGetTeacherProfile(
            currentUser.uid,
            currentUser.email || '',
            currentUser.displayName || ''
          );
          setTeacherProfile(profile);
          setTeacherName(profile.displayName || 'ครูผู้บันทึก');
          
          if (profile.approved) {
            // Seed database if empty so classrooms and students populate instantly!
            await seedDatabaseIfNeeded();
            // Fetch classrooms list
            await loadClassrooms();
          } else {
            setActiveTab('dashboard'); // reset tab
          }
        } catch (err) {
          console.error('Error setting up teacher profile:', err);
        } finally {
          setAuthChecking(false);
        }
      } else {
        setTeacherProfile(null);
        setAuthChecking(false);
      }
    });

    return () => unsubscribe();
  }, []);

  const loadClassrooms = async () => {
    try {
      const list = await getClassrooms();
      setClassrooms(list);
    } catch (err) {
      console.error('Error fetching classrooms:', err);
    }
  };

  const handleProfileUpdate = (newName: string) => {
    setTeacherName(newName);
  };

  const handleClassroomAdded = (newClass: Classroom) => {
    setClassrooms(prev => [...prev, newClass]);
    setIsAddClassroomOpen(false);
    setActiveTab(`classroom_${newClass.id}`);
  };

  // Switch content based on activeTab
  const renderMainContent = () => {
    if (activeTab === 'dashboard') {
      return renderDashboard();
    }
    
    if (activeTab === 'history') {
      return (
        <HistoryRecords 
          initialClassrooms={classrooms}
          onNavigateToRecord={(classroomId) => setActiveTab(`classroom_${classroomId}`)}
        />
      );
    }

    if (activeTab === 'settings') {
      return (
        <Settings 
          teacherName={teacherName} 
          teacherEmail={user?.email || ''} 
          onProfileUpdate={handleProfileUpdate}
        />
      );
    }

    if (activeTab === 'admin' && teacherProfile?.role === 'admin') {
      return (
        <AdminPanel adminEmail={user?.email || ''} />
      );
    }

    if (activeTab.startsWith('classroom_')) {
      const classId = activeTab.replace('classroom_', '');
      const activeClass = classrooms.find(c => c.id === classId);
      
      if (activeClass) {
        return (
          <RecordRoutine 
            classroom={activeClass}
            teacherName={teacherName}
            onOpenSummary={(record) => setSummaryRecord(record)}
          />
        );
      }
    }

    return (
      <div className="text-center py-24 text-slate-400 text-xs">
        ไม่พบหน้าจอดังกล่าว
      </div>
    );
  };

  // Main Dashboard View with clean Classroom cards
  const renderDashboard = () => {
    return (
      <div className="flex-1 max-w-7xl mx-auto w-full flex flex-col gap-8 p-1 md:p-4">
        {/* Welcome greeting bar with subtle design touches */}
        <div className="relative bg-slate-900 overflow-hidden rounded-3xl p-6 md:p-8 text-white shadow-xl">
          <div className="absolute right-0 bottom-0 top-0 opacity-10 flex items-center justify-center pointer-events-none pr-12">
            <School size={160} />
          </div>
          <div className="relative z-10 max-w-xl">
            <div className="inline-flex items-center gap-1.5 bg-blue-500/20 text-blue-300 text-[10px] font-bold px-3 py-1 rounded-full mb-4 border border-blue-500/30">
              <Sparkles size={12} />
              <span>ยินดีต้อนรับกลับสู่ T1Taluban Routine</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-black tracking-tight leading-tight">
              สวัสดีครับ, {teacherName}
            </h1>
            <p className="text-xs text-slate-300 font-medium mt-2 leading-relaxed">
              ขอให้เป็นวันที่สดใสในการจัดกิจกรรมและดูแลสุขอนามัยของเด็กๆ นะครับ ตรวจสอบรายชื่อห้องเรียนเพื่อเริ่มจดกิจวัตรประจำวันของเด็กๆ ได้จากด้านล่างนี้เลยครับ
            </p>
          </div>
        </div>

        {/* Dynamic Classrooms List section */}
        <div className="space-y-4">
          <div className="flex justify-between items-center px-1">
            <h3 className="font-extrabold text-slate-800 text-sm flex items-center gap-2">
              <Layers size={16} className="text-blue-600" />
              <span>รายชื่อห้องเรียนที่รับผิดชอบ</span>
            </h3>
            <span className="text-[11px] text-slate-400 font-bold">
              ทั้งหมด {classrooms.length} ห้องเรียน
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {classrooms.map((c) => {
              const isK1 = c.name.startsWith('อนุบาล');
              return (
                <div 
                  key={c.id}
                  onClick={() => setActiveTab(`classroom_${c.id}`)}
                  className="bg-white border border-slate-200/60 p-5 rounded-2xl shadow-sm hover:border-blue-500/40 hover:shadow-md transition-all cursor-pointer group flex flex-col justify-between h-44 relative overflow-hidden"
                >
                  <div className="absolute top-0 left-0 w-full h-1 bg-slate-200 group-hover:bg-blue-600 transition-colors"></div>
                  
                  <div>
                    <div className="flex justify-between items-start">
                      <span className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-xs ${
                        isK1 ? 'bg-orange-50 text-orange-600' : 'bg-blue-50 text-blue-600'
                      }`}>
                        {isK1 ? 'K' : 'P'}
                      </span>
                      <span className="text-[10px] bg-slate-100 text-slate-500 font-bold px-2 py-0.5 rounded-full">
                        {c.studentCount} คน
                      </span>
                    </div>

                    <h4 className="font-black text-slate-800 text-base mt-4 group-hover:text-blue-600 transition-colors">
                      ชั้น{c.name}
                    </h4>
                    <p className="text-[11px] text-slate-400 font-medium mt-1">
                      โรงเรียนเทศบาล ๑ บ้านตะลุบัน
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-4 border-t border-slate-100 text-[11px] font-bold text-slate-500">
                    <span className="flex items-center gap-1.5">
                      <BookOpen size={14} className="text-slate-400" />
                      <span>บันทึกกิจวัตรประจำวัน</span>
                    </span>
                    <ChevronRight size={14} className="text-slate-400 group-hover:translate-x-1 transition-transform" />
                  </div>
                </div>
              );
            })}

            {/* Quick CTA to Add Classroom */}
            <div 
              onClick={() => setIsAddClassroomOpen(true)}
              className="bg-slate-50 border border-dashed border-slate-200 hover:border-blue-500 hover:bg-blue-50/10 p-5 rounded-2xl flex flex-col justify-center items-center text-center gap-2 h-44 cursor-pointer transition-all"
            >
              <div className="w-10 h-10 rounded-full bg-slate-200/60 text-slate-500 flex items-center justify-center">
                +
              </div>
              <p className="text-xs font-bold text-slate-700">เพิ่มห้องเรียนใหม่</p>
              <p className="text-[10px] text-slate-400 max-w-[160px] leading-relaxed">
                สร้างห้องเรียนและพานักเรียนเข้าเรียนพร้อมระบุเลขที่
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  };

  if (authChecking) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center font-sans">
        {/* Custom Logo loading indicator */}
        <SchoolLogo size={140} className="animate-pulse" />
        <div className="mt-6 flex items-center gap-3">
          <div className="animate-spin rounded-full h-4 w-4 border-2 border-blue-600 border-t-transparent"></div>
          <span className="text-xs font-extrabold text-slate-600 tracking-tight">
            กำลังตรวจเช็คสิทธิ์การเข้าถึง T1Taluban...
          </span>
        </div>
      </div>
    );
  }

  // If not logged in, render the login view
  if (!user) {
    return <Login onLoginSuccess={() => loadClassrooms()} />;
  }

  // If logged in but not approved yet
  if (teacherProfile && !teacherProfile.approved) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4 font-sans text-center">
        <div className="bg-white max-w-md w-full border border-slate-200/60 shadow-xl rounded-3xl p-8 space-y-6 flex flex-col items-center">
          <SchoolLogo size={120} />
          
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 bg-amber-50 text-amber-700 px-3 py-1 rounded-full border border-amber-100 text-[10px] font-bold">
              <Clock size={12} className="animate-spin duration-1000" />
              <span>รอแอดมินตรวจสอบและอนุมัติบัญชี</span>
            </div>
            <h2 className="text-xl font-black text-slate-800 tracking-tight">
              กำลังรออนุมัติสิทธิ์การใช้งาน
            </h2>
            <p className="text-xs text-slate-500 font-semibold leading-relaxed">
              ยินดีต้อนรับคุณ <span className="text-slate-800 font-bold">{teacherProfile.displayName}</span> ({teacherProfile.email})<br />
              บัญชีของคุณถูกลงทะเบียนในระบบเรียบร้อยแล้ว กรุณารอแอดมินทำการตรวจสอบและอนุมัติสิทธิ์คุณครูผู้บันทึกก่อนจึงจะสามารถเข้าถึงระบบได้ครับ
            </p>
          </div>

          <div className="w-full pt-4 border-t border-slate-100 flex flex-col gap-2">
            <button
              onClick={async () => {
                setAuthChecking(true);
                try {
                  const profile = await createOrGetTeacherProfile(user.uid, user.email || '', user.displayName || '');
                  setTeacherProfile(profile);
                  if (profile.approved) {
                    await seedDatabaseIfNeeded();
                    await loadClassrooms();
                  }
                } catch (err) {
                  console.error(err);
                } finally {
                  setAuthChecking(false);
                }
              }}
              className="w-full h-10 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm"
            >
              ตรวจสอบสิทธิ์อีกครั้ง (รีเฟรช)
            </button>
            <button
              onClick={async () => {
                await signOut(auth);
              }}
              className="w-full h-10 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl text-xs font-bold transition-all"
            >
              ออกจากระบบ / สลับบัญชี
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-slate-50 text-slate-800 min-h-screen flex antialiased font-sans">
      
      {/* Sidebar navigation matching coordinates exactly */}
      <Sidebar 
        classrooms={classrooms}
        activeTab={activeTab}
        onTabChange={(tab) => {
          setActiveTab(tab);
          setSearchQuery('');
        }}
        onAddClassroomClick={() => setIsAddClassroomOpen(true)}
        teacherName={teacherName}
        isAdmin={teacherProfile?.role === 'admin'}
      />

      {/* Main Content Area Panel Wrapper */}
      <div className="flex-1 flex flex-col ml-64 min-w-0">
        
        {/* Sticky Global TopNavbar with Account info */}
        <TopNavbar 
          searchQuery={searchQuery}
          onSearchChange={(query) => setSearchQuery(query)}
          teacherPhoto={user.photoURL}
          onProfileClick={() => setActiveTab('settings')}
        />

        {/* Main Canvas Page Body */}
        <main className="flex-1 p-6 w-full flex flex-col">
          {renderMainContent()}
        </main>

        {/* Global Copyright Footer matching Design layout */}
        <footer className="bg-white border-t border-slate-200/60 flex flex-col sm:flex-row justify-between items-center px-6 py-4 w-full text-[11px] font-bold text-slate-400 gap-2">
          <p>© 2026 ระบบบันทึกกิจวัตรนักเรียนรายวัน - สนับสนุนการเรียนรู้ที่ยั่งยืน โรงเรียนเทศบาล ๑ บ้านตะลุบัน</p>
          <div className="flex gap-4">
            <a href="#" className="hover:text-blue-600 transition-colors">นโยบายความเป็นส่วนตัว</a>
            <a href="#" className="hover:text-blue-600 transition-colors">ติดต่อสอบถามข้อมูลการใช้งาน</a>
          </div>
        </footer>
      </div>

      {/* Bento confirmation Modal Overlay (Image 2) */}
      {summaryRecord && (
        <SummaryModal 
          record={summaryRecord}
          classroom={classrooms.find(c => c.id === summaryRecord.classroomId)!}
          onClose={() => setSummaryRecord(null)}
          onEdit={() => setSummaryRecord(null)}
          onSuccess={() => {
            setSummaryRecord(null);
            setActiveTab('history');
          }}
        />
      )}

      {/* Add Classroom Roster Manager dialog */}
      {isAddClassroomOpen && (
        <AddClassroomModal 
          onClose={() => setIsAddClassroomOpen(false)}
          onSuccess={handleClassroomAdded}
        />
      )}

    </div>
  );
}
