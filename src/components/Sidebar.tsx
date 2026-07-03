import React from 'react';
import { Classroom } from '../types';
import { 
  LayoutDashboard, 
  Baby, 
  GraduationCap, 
  History, 
  Settings, 
  Plus, 
  School,
  LogOut,
  ChevronRight,
  Users
} from 'lucide-react';
import { auth, signOut } from '../firebase';

interface SidebarProps {
  classrooms: Classroom[];
  activeTab: string; // "dashboard" | "history" | "settings" | "classroom_ID"
  onTabChange: (tab: string) => void;
  onAddClassroomClick: () => void;
  teacherName: string;
  isAdmin: boolean;
}

export default function Sidebar({ 
  classrooms, 
  activeTab, 
  onTabChange, 
  onAddClassroomClick,
  teacherName,
  isAdmin
}: SidebarProps) {
  
  const [confirmLogout, setConfirmLogout] = React.useState(false);
  
  const handleLogout = async () => {
    await signOut(auth);
  };

  return (
    <nav className="bg-slate-50 border-r border-slate-200/60 h-screen w-64 fixed left-0 top-0 flex flex-col p-4 overflow-y-auto z-40">
      {/* Header matching the design */}
      <div className="flex items-center gap-3 mb-8 px-2 mt-2">
        <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center text-blue-600 shadow-sm shrink-0">
          <School size={20} className="stroke-[2.5]" />
        </div>
        <div className="min-w-0">
          <h2 className="text-sm font-bold text-slate-900 tracking-tight leading-tight">
            รายชื่อห้องเรียน
          </h2>
          <p className="text-[11px] text-slate-500 font-medium truncate mt-0.5">
            เลือกห้องเรียนเพื่อเริ่มบันทึก
          </p>
        </div>
      </div>

      {/* Navigation Links list */}
      <ul className="flex-1 space-y-1">
        <li>
          <button
            onClick={() => onTabChange('dashboard')}
            className={`w-full flex items-center justify-between px-3 h-11 rounded-xl text-xs font-semibold tracking-wide transition-all ${
              activeTab === 'dashboard'
                ? 'bg-blue-600 text-white shadow-md shadow-blue-500/10'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <div className="flex items-center gap-3">
              <LayoutDashboard size={18} />
              <span>หน้าแรก</span>
            </div>
            {activeTab !== 'dashboard' && <ChevronRight size={14} className="text-slate-400" />}
          </button>
        </li>

        {isAdmin && (
          <li>
            <button
              onClick={() => onTabChange('admin')}
              className={`w-full flex items-center justify-between px-3 h-11 rounded-xl text-xs font-semibold tracking-wide transition-all ${
                activeTab === 'admin'
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-500/10'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <div className="flex items-center gap-3">
                <Users size={18} />
                <span>อนุมัติคุณครู</span>
              </div>
              {activeTab !== 'admin' && <ChevronRight size={14} className="text-slate-400" />}
            </button>
          </li>
        )}

        {/* Dynamic Classrooms List */}
        {classrooms.map((c) => {
          const isK1 = c.name.startsWith('อนุบาล');
          const isClassActive = activeTab === `classroom_${c.id}`;

          return (
            <li key={c.id}>
              <button
                onClick={() => onTabChange(`classroom_${c.id}`)}
                className={`w-full flex items-center justify-between px-3 h-11 rounded-xl text-xs font-semibold tracking-wide transition-all ${
                  isClassActive
                    ? 'bg-blue-600 text-white shadow-md shadow-blue-500/10'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <div className="flex items-center gap-3">
                  {isK1 ? <Baby size={18} /> : <GraduationCap size={18} />}
                  <span>{c.name}</span>
                </div>
                {c.studentCount > 0 && (
                  <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${
                    isClassActive ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-600'
                  }`}>
                    {c.studentCount} คน
                  </span>
                )}
              </button>
            </li>
          );
        })}

        {/* Active History Tab */}
        <li>
          <button
            onClick={() => onTabChange('history')}
            className={`w-full flex items-center justify-between px-3 h-11 rounded-xl text-xs font-semibold tracking-wide transition-all ${
              activeTab === 'history'
                ? 'bg-emerald-100 text-emerald-800 shadow-sm border border-emerald-200/40'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <div className="flex items-center gap-3">
              <History size={18} />
              <span>ประวัติการบันทึก</span>
            </div>
            {activeTab !== 'history' && <ChevronRight size={14} className="text-slate-400" />}
          </button>
        </li>

        {/* Settings Tab */}
        <li>
          <button
            onClick={() => onTabChange('settings')}
            className={`w-full flex items-center justify-between px-3 h-11 rounded-xl text-xs font-semibold tracking-wide transition-all ${
              activeTab === 'settings'
                ? 'bg-blue-600 text-white shadow-md shadow-blue-500/10'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <div className="flex items-center gap-3">
              <Settings size={18} />
              <span>ตั้งค่า</span>
            </div>
            {activeTab !== 'settings' && <ChevronRight size={14} className="text-slate-400" />}
          </button>
        </li>
      </ul>

      {/* CTA Button at bottom matching the design */}
      <div className="mt-auto pt-4 border-t border-slate-200/60 space-y-3">
        <button
          onClick={onAddClassroomClick}
          className="w-full h-11 bg-white border border-slate-200 text-blue-600 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 hover:bg-slate-100 hover:border-slate-300 transition-all shadow-sm shrink-0"
        >
          <Plus size={16} />
          <span>เพิ่มห้องเรียน</span>
        </button>

        {/* Current Teacher profile summary & Logout */}
        <div className="flex items-center justify-between px-2 pt-1 relative">
          {confirmLogout && (
            <div className="absolute inset-0 bg-white flex items-center justify-between px-2 rounded-xl border border-red-100 z-10">
              <span className="text-[10px] font-bold text-red-600">ยืนยันออกจากระบบ?</span>
              <div className="flex gap-1">
                <button
                  onClick={handleLogout}
                  className="bg-red-600 hover:bg-red-700 text-white text-[9px] font-bold px-2 py-1 rounded"
                >
                  ออก
                </button>
                <button
                  onClick={() => setConfirmLogout(false)}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-500 text-[9px] font-bold px-1.5 py-1 rounded"
                >
                  ยกเลิก
                </button>
              </div>
            </div>
          )}
          <div className="min-w-0">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
              ผู้เข้าใช้งาน
            </p>
            <p className="text-xs font-semibold text-slate-700 truncate">
              {teacherName || 'ครูผู้บันทึก'}
            </p>
          </div>
          <button
            onClick={() => setConfirmLogout(true)}
            title="ออกจากระบบ"
            className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 transition-colors"
          >
            <LogOut size={16} />
          </button>
        </div>
      </div>
    </nav>
  );
}
