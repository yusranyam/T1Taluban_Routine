import React, { useState } from 'react';
import { auth, updateProfile } from '../firebase';
import { User, Shield, AlertTriangle, CheckCircle, School } from 'lucide-react';
import SchoolLogo from './SchoolLogo';

interface SettingsProps {
  teacherName: string;
  teacherEmail: string;
  onProfileUpdate: (newName: string) => void;
}

export default function Settings({ teacherName, teacherEmail, onProfileUpdate }: SettingsProps) {
  const [name, setName] = useState(teacherName);
  const [updating, setUpdating] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setUpdating(true);
    setSuccess(false);
    try {
      if (auth.currentUser) {
        await updateProfile(auth.currentUser, {
          displayName: name
        });
        onProfileUpdate(name);
        setSuccess(true);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div className="flex-1 max-w-2xl mx-auto w-full flex flex-col gap-6 p-1 md:p-4 font-sans">
      <div>
        <h1 className="text-2xl font-black text-slate-800 tracking-tight">ตั้งค่าบัญชีผู้ใช้งาน</h1>
        <p className="text-xs text-slate-500 font-medium mt-1">
          ปรับแต่งข้อมูลส่วนตัวครูผู้เข้าบันทึก และข้อมูลโรงเรียน
        </p>
      </div>

      {success && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl p-4 text-xs font-semibold flex items-center gap-2">
          <CheckCircle size={16} />
          <span>บันทึกการตั้งค่าบัญชีเรียบร้อยแล้ว</span>
        </div>
      )}

      {/* Profile Setting form card */}
      <div className="bg-white border border-slate-200/60 rounded-2xl shadow-sm p-6 space-y-6">
        <form onSubmit={handleUpdate} className="space-y-4">
          <h3 className="font-extrabold text-slate-800 text-sm flex items-center gap-2">
            <User size={16} className="text-blue-600" />
            <span>ข้อมูลครูผู้บันทึก</span>
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                อีเมลประจำตัว (แก้ไขไม่ได้)
              </label>
              <input
                type="text"
                disabled
                value={teacherEmail}
                className="w-full rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2 text-xs font-semibold text-slate-500 cursor-not-allowed"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                ชื่อ-นามสกุลครูผู้บันทึก
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={updating || !name.trim()}
              className="h-10 px-6 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl transition-all shadow-sm disabled:opacity-50"
            >
              {updating ? 'กำลังบันทึก...' : 'บันทึกการตั้งค่า'}
            </button>
          </div>
        </form>
      </div>

      {/* School details Card */}
      <div className="bg-white border border-slate-200/60 rounded-2xl shadow-sm p-6 space-y-4 flex flex-col items-center sm:items-start sm:flex-row gap-6">
        <SchoolLogo size={120} className="shrink-0" />
        <div className="space-y-2 text-center sm:text-left">
          <h3 className="font-extrabold text-slate-800 text-sm flex items-center justify-center sm:justify-start gap-2">
            <School size={16} className="text-blue-600" />
            <span>โรงเรียนสังกัด</span>
          </h3>
          <p className="font-black text-slate-800 text-base">โรงเรียนเทศบาล ๑ บ้านตะลุบัน</p>
          <p className="text-xs text-slate-500 font-medium">
            สังกัดเทศบาลเมืองตะลุบัน อำเภอสายบุรี จังหวัดปัตตานี (T1Taluban Routine)
          </p>
          <div className="inline-flex items-center gap-1.5 bg-blue-50 text-blue-700 px-3 py-1 rounded-full border border-blue-100 text-[10px] font-bold">
            <Shield size={12} />
            <span>ระบบคลาวด์ร่วมกับส่วนกลาง</span>
          </div>
        </div>
      </div>
    </div>
  );
}
