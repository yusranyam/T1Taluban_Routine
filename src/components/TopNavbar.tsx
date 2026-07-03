import React from 'react';
import { Search, Bell, User, School } from 'lucide-react';

interface TopNavbarProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  schoolName?: string;
  teacherPhoto?: string | null;
  onProfileClick?: () => void;
}

export default function TopNavbar({ 
  searchQuery, 
  onSearchChange,
  schoolName = 'โรงเรียนเทศบาล ๑ บ้านตะลุบัน',
  teacherPhoto,
  onProfileClick
}: TopNavbarProps) {
  return (
    <header className="bg-white border-b border-slate-200/60 sticky top-0 w-full z-30 flex justify-between items-center px-6 h-[72px]">
      <div className="flex items-center gap-3">
        <div className="md:hidden w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center text-blue-600 shadow-sm">
          <School size={16} />
        </div>
        <h1 className="text-sm md:text-base font-extrabold text-blue-600 tracking-tight leading-none">
          ระบบบันทึกกิจวัตรนักเรียนรายวัน
        </h1>
        <span className="hidden lg:inline-flex px-2 py-0.5 rounded-full text-[10px] bg-slate-100 text-slate-500 font-bold border border-slate-200/50">
          {schoolName}
        </span>
      </div>

      <div className="flex items-center gap-4">
        {/* Dynamic Search Bar matching layout design */}
        <div className="relative hidden md:block">
          <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
            <Search size={16} />
          </span>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="ค้นหาชื่อนักเรียน..."
            className="pl-10 pr-4 py-1.5 rounded-full bg-slate-50 border-none text-xs font-semibold text-slate-800 placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 w-64 transition-all"
          />
        </div>

        {/* Notifications and Profile */}
        <div className="flex items-center gap-2">
          <button className="p-2 text-slate-500 hover:text-blue-600 hover:bg-slate-50 rounded-full transition-all relative">
            <Bell size={18} />
            <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-white"></span>
          </button>
          
          <button 
            onClick={onProfileClick}
            className="p-1 rounded-full border border-slate-200 hover:border-blue-500 hover:bg-slate-50 transition-all overflow-hidden shrink-0"
          >
            {teacherPhoto ? (
              <img src={teacherPhoto} alt="Profile" className="w-7 h-7 rounded-full object-cover" />
            ) : (
              <div className="w-7 h-7 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center">
                <User size={16} />
              </div>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
