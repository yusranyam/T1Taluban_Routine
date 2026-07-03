import React, { useState, useEffect } from 'react';
import { getAllTeachers, updateTeacherApproval, deleteTeacher } from '../dbService';
import { TeacherProfile } from '../types';
import { 
  Users, 
  CheckCircle, 
  XCircle, 
  Clock, 
  Trash2, 
  Search, 
  UserCheck, 
  UserX, 
  ShieldAlert,
  Sparkles,
  AlertCircle
} from 'lucide-react';

interface AdminPanelProps {
  adminEmail: string;
}

export default function AdminPanel({ adminEmail }: AdminPanelProps) {
  const [teachers, setTeachers] = useState<TeacherProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [deletingUid, setDeletingUid] = useState<string | null>(null);

  useEffect(() => {
    loadTeachers();
  }, []);

  const loadTeachers = async () => {
    setLoading(true);
    try {
      const list = await getAllTeachers();
      setTeachers(list);
    } catch (err) {
      console.error(err);
      setError('ไม่สามารถดึงข้อมูลรายชื่อคุณครูได้');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleApproval = async (teacher: TeacherProfile) => {
    setError(null);
    setSuccessMsg(null);
    try {
      const newStatus = !teacher.approved;
      await updateTeacherApproval(teacher.uid, newStatus);
      setTeachers(prev => prev.map(t => t.uid === teacher.uid ? { ...t, approved: newStatus } : t));
      setSuccessMsg(`อัปเดตสิทธิ์ของ ${teacher.displayName} เป็น ${newStatus ? 'อนุมัติแล้ว' : 'ระงับสิทธิ์'} สำเร็จ`);
      
      // Auto clear success message
      setTimeout(() => setSuccessMsg(null), 3000);
    } catch (err) {
      console.error(err);
      setError('ไม่สามารถอัปเดตสิทธิ์การใช้งานได้');
    }
  };

  const executeDeleteTeacher = async (uid: string, name: string) => {
    setDeletingUid(null);
    setError(null);
    setSuccessMsg(null);
    try {
      await deleteTeacher(uid);
      setTeachers(prev => prev.filter(t => t.uid !== uid));
      setSuccessMsg(`ลบบัญชีผู้ใช้ ${name} เรียบร้อยแล้ว`);
      setTimeout(() => setSuccessMsg(null), 3000);
    } catch (err) {
      console.error(err);
      setError('ไม่สามารถลบบัญชีผู้ใช้ได้');
    }
  };

  const filteredTeachers = teachers.filter(t => 
    t.displayName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    t.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const pendingCount = teachers.filter(t => !t.approved && t.role !== 'admin').length;
  const approvedCount = teachers.filter(t => t.approved && t.role !== 'admin').length;

  return (
    <div className="flex-1 max-w-5xl mx-auto w-full flex flex-col gap-6 p-1 md:p-4 font-sans">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-black text-slate-800 tracking-tight flex items-center gap-2">
          <Users className="text-blue-600 stroke-[2.5]" size={24} />
          <span>ระบบอนุมัติคุณครูผู้บันทึก</span>
        </h1>
        <p className="text-xs text-slate-500 font-medium mt-1">
          ยินดีต้อนรับแอดมิน ({adminEmail}) จัดการและอนุมัติสิทธิ์การเข้าถึงข้อมูลระบบ T1Taluban Routine
        </p>
      </div>

      {/* Alert states */}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-800 rounded-xl p-4 text-xs font-semibold flex items-center gap-2 animate-fadeIn">
          <AlertCircle size={16} className="text-red-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {successMsg && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl p-4 text-xs font-semibold flex items-center gap-2 animate-fadeIn">
          <CheckCircle size={16} className="text-emerald-600 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Stats Board */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200/60 p-4 rounded-2xl shadow-xs flex items-center gap-4">
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <Clock size={20} className="stroke-[2.5]" />
          </div>
          <div>
            <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">รออนุมัติสิทธิ์</p>
            <p className="text-xl font-black text-slate-800">{pendingCount} บัญชี</p>
          </div>
        </div>

        <div className="bg-white border border-slate-200/60 p-4 rounded-2xl shadow-xs flex items-center gap-4">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <UserCheck size={20} className="stroke-[2.5]" />
          </div>
          <div>
            <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">อนุมัติแล้ว</p>
            <p className="text-xl font-black text-slate-800">{approvedCount} บัญชี</p>
          </div>
        </div>

        <div className="bg-white border border-slate-200/60 p-4 rounded-2xl shadow-xs flex items-center gap-4">
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <Users size={20} className="stroke-[2.5]" />
          </div>
          <div>
            <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">บัญชีในระบบทั้งหมด</p>
            <p className="text-xl font-black text-slate-800">{teachers.length} บัญชี</p>
          </div>
        </div>
      </div>

      {/* Teachers List Section */}
      <div className="bg-white border border-slate-200/60 rounded-2xl shadow-xs overflow-hidden">
        {/* Search & Toolbar */}
        <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row gap-3 items-center justify-between bg-slate-50/50">
          <div className="relative w-full sm:max-w-xs">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <input
              type="text"
              placeholder="ค้นหาชื่อ หรือ อีเมลคุณครู..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>
          
          <button 
            onClick={loadTeachers}
            className="text-xs font-bold text-blue-600 hover:text-blue-700 bg-blue-50 hover:bg-blue-100/70 px-3.5 py-2 rounded-xl border border-blue-100 transition-colors"
          >
            รีเฟรชข้อมูล
          </button>
        </div>

        {/* Table/List */}
        {loading ? (
          <div className="py-12 flex flex-col items-center justify-center gap-3">
            <div className="animate-spin rounded-full h-6 w-6 border-2 border-blue-600 border-t-transparent"></div>
            <p className="text-xs font-bold text-slate-500">กำลังโหลดรายชื่อบัญชีคุณครู...</p>
          </div>
        ) : filteredTeachers.length === 0 ? (
          <div className="py-16 text-center">
            <Users className="mx-auto text-slate-300 mb-2" size={32} />
            <p className="text-xs font-bold text-slate-500">ไม่พบข้อมูลบัญชีคุณครูตามที่ระบุ</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-[10px] font-bold uppercase text-slate-400 tracking-wider bg-slate-50/30">
                  <th className="py-3 px-5">ครูผู้ใช้งาน</th>
                  <th className="py-3 px-5">บทบาท</th>
                  <th className="py-3 px-5">สถานะสิทธิ์เข้าใช้งาน</th>
                  <th className="py-3 px-5 text-right">ดำเนินการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredTeachers.map((teacher) => {
                  const isAdminSelf = teacher.email === adminEmail;
                  return (
                    <tr key={teacher.uid} className="hover:bg-slate-50/40 transition-colors">
                      <td className="py-4 px-5">
                        <div className="flex flex-col">
                          <span className="font-extrabold text-slate-800 text-xs">
                            {teacher.displayName}
                          </span>
                          <span className="text-[10px] text-slate-400 font-medium">
                            {teacher.email}
                          </span>
                        </div>
                      </td>
                      
                      <td className="py-4 px-5">
                        {teacher.role === 'admin' ? (
                          <span className="inline-flex items-center gap-1 bg-red-50 text-red-700 text-[10px] font-bold px-2.5 py-1 rounded-full border border-red-100">
                            <ShieldAlert size={12} />
                            <span>แอดมินระบบ</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center bg-blue-50 text-blue-700 text-[10px] font-bold px-2.5 py-1 rounded-full border border-blue-100">
                            คุณครูผู้บันทึก
                          </span>
                        )}
                      </td>

                      <td className="py-4 px-5">
                        {teacher.approved ? (
                          <span className="inline-flex items-center gap-1 text-emerald-700 bg-emerald-50 text-[10px] font-bold px-2.5 py-1 rounded-full border border-emerald-100">
                            <CheckCircle size={12} />
                            <span>อนุมัติแล้ว</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-amber-700 bg-amber-50 text-[10px] font-bold px-2.5 py-1 rounded-full border border-amber-100">
                            <Clock size={12} />
                            <span>รออนุมัติสิทธิ์</span>
                          </span>
                        )}
                      </td>

                      <td className="py-4 px-5 text-right">
                        {isAdminSelf ? (
                          <span className="text-[10px] font-bold text-slate-400 italic pr-3">
                            บัญชีของคุณเอง
                          </span>
                        ) : deletingUid === teacher.uid ? (
                          <div className="inline-flex items-center gap-1.5 bg-red-50 p-1.5 rounded-xl border border-red-200 animate-fadeIn text-left">
                            <span className="text-[10px] font-bold text-red-700 px-1">ลบถาวร?</span>
                            <button
                              onClick={() => executeDeleteTeacher(teacher.uid, teacher.displayName)}
                              className="bg-red-600 hover:bg-red-700 text-white text-[10px] font-bold px-2.5 py-1 rounded-lg transition-colors"
                            >
                              ลบ
                            </button>
                            <button
                              onClick={() => setDeletingUid(null)}
                              className="bg-white border border-slate-200 hover:bg-slate-50 text-slate-600 text-[10px] font-bold px-2 py-1 rounded-lg transition-colors"
                            >
                              ยกเลิก
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-2">
                            {/* Toggle Approval Button */}
                            <button
                              onClick={() => handleToggleApproval(teacher)}
                              className={`h-8 px-3 rounded-lg text-[11px] font-bold transition-all border flex items-center gap-1 ${
                                teacher.approved 
                                  ? 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100' 
                                  : 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                              }`}
                            >
                              {teacher.approved ? (
                                <>
                                  <UserX size={12} />
                                  <span>ระงับสิทธิ์</span>
                                </>
                              ) : (
                                <>
                                  <UserCheck size={12} />
                                  <span>อนุมัติสิทธิ์</span>
                                </>
                              )}
                            </button>

                            {/* Delete Button */}
                            <button
                              onClick={() => setDeletingUid(teacher.uid)}
                              className="h-8 w-8 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 border border-slate-200/60 hover:border-red-100 flex items-center justify-center transition-colors"
                              title="ลบบัญชีผู้ใช้"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
