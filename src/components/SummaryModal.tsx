import React, { useState } from 'react';
import { DailyClassroomRecord, Classroom } from '../types';
import { 
  X, 
  Users, 
  Coins, 
  CheckCircle, 
  AlertCircle, 
  Edit, 
  Save, 
  Info,
  Check,
  Activity
} from 'lucide-react';
import { saveDailyRecord } from '../dbService';

interface SummaryModalProps {
  record: DailyClassroomRecord;
  classroom: Classroom;
  onClose: () => void;
  onEdit: () => void;
  onSuccess: () => void;
}

export default function SummaryModal({ 
  record, 
  classroom, 
  onClose, 
  onEdit, 
  onSuccess 
}: SummaryModalProps) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Compute counts dynamically
  const total = record.totalStudents;
  const present = record.presentCount;
  const savingsAmount = record.totalSavings;

  const recordsArray = Object.values(record.records);
  const totalCheckedPresence = recordsArray.filter(r => r.isPresent).length;
  const totalCheckedHealth = recordsArray.filter(r => r.healthStatus !== 'none').length;
  const totalCheckedTeeth = recordsArray.filter(r => r.isPresent === 'present' ? r.brushedTeeth !== undefined : true).length;
  const totalCheckedMilk = recordsArray.filter(r => r.isPresent === 'present' ? r.drankMilk !== undefined : true).length;
  const totalWithSavings = recordsArray.filter(r => r.isPresent === 'present' && r.savings > 0).length;
  const presentCount = recordsArray.filter(r => r.isPresent === 'present').length;

  const isPresenceComplete = totalCheckedPresence === total;
  const isHealthComplete = totalCheckedHealth === total;
  const isTeethComplete = totalCheckedTeeth === total;
  const isMilkComplete = totalCheckedMilk === total;

  const handleConfirmSubmit = async () => {
    setSubmitting(true);
    setError(null);
    try {
      // Save to database with 'submitted' status
      const submittedRecord: DailyClassroomRecord = {
        ...record,
        status: 'submitted',
        updatedAt: new Date().toISOString()
      };
      await saveDailyRecord(submittedRecord);
      onSuccess();
    } catch (err: any) {
      console.error('Error submitting daily record:', err);
      setError('ไม่สามารถยืนยันข้อมูลบันทึกได้ กรุณาลองใหม่อีกครั้ง');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs transition-opacity duration-300">
      
      {/* Modal Container */}
      <div className="bg-white w-full max-w-2xl rounded-2xl shadow-2xl transform transition-transform duration-300 scale-100 flex flex-col overflow-hidden border border-slate-100">
        
        {/* Modal Header matching Design Image 2 */}
        <div className="px-6 py-5 border-b border-slate-100 flex justify-between items-center bg-slate-50">
          <div className="flex items-center gap-3 text-blue-600">
            <span className="p-2 bg-blue-100 text-blue-600 rounded-xl">
              <CheckCircle size={20} className="stroke-[2.5]" />
            </span>
            <h2 className="font-extrabold text-slate-800 text-base md:text-lg tracking-tight">
              สรุปการบันทึกข้อมูล
            </h2>
          </div>
          <button 
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 hover:bg-slate-200/50 p-2 rounded-full transition-colors flex items-center justify-center"
          >
            <X size={18} />
          </button>
        </div>

        {/* Modal Content */}
        <div className="p-6 flex-1 overflow-y-auto space-y-6">
          
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-3 text-sm flex items-center gap-2">
              <AlertCircle size={18} className="shrink-0" />
              <span className="font-semibold">{error}</span>
            </div>
          )}

          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
              ห้องเรียนที่กำลังบันทึก
            </p>
            <div className="inline-flex items-center gap-2 bg-blue-50 text-blue-800 px-4 py-2 rounded-xl border border-blue-100">
              <Activity size={16} className="text-blue-600 stroke-[2.5]" />
              <span className="font-extrabold text-sm">{classroom.name}</span>
            </div>
          </div>

          {/* Bento Grid Summary matching layout exactly */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            
            {/* Total Students Card */}
            <div className="bg-slate-50 p-5 rounded-2xl border border-slate-100 flex flex-col justify-center items-center text-center shadow-sm">
              <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-3">
                <Users size={24} className="stroke-[2.5]" />
              </div>
              <p className="text-xs font-bold text-slate-400">นักเรียนที่มาเรียนวันนี้</p>
              <p className="text-2xl font-black text-slate-800 mt-2">
                {present} <span className="text-sm font-semibold text-slate-400">/ {total} คน</span>
              </p>
            </div>

            {/* Total Savings Card */}
            <div className="bg-slate-50 p-5 rounded-2xl border border-slate-100 flex flex-col justify-center items-center text-center shadow-sm">
              <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mb-3">
                <Coins size={24} className="stroke-[2.5]" />
              </div>
              <p className="text-xs font-bold text-slate-400">ยอดเงินออมรวมวันนี้</p>
              <p className="text-2xl font-black text-slate-800 mt-2">
                ฿{savingsAmount}
              </p>
            </div>
          </div>

          {/* Detailed Module Completion List */}
          <div>
            <h3 className="font-extrabold text-slate-800 text-sm mb-3">
              สถานะการบันทึกรายหมวด
            </h3>
            
            <div className="space-y-1 bg-slate-50 p-1.5 rounded-2xl border border-slate-150 overflow-hidden">
              {/* Row 1 - Attendance */}
              <div className="flex items-center justify-between p-3.5 bg-white rounded-xl shadow-xs border border-slate-100">
                <div className="flex items-center gap-3">
                  <span className={`p-1 rounded-full ${isPresenceComplete ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-100 text-slate-400'}`}>
                    <Check size={14} className="stroke-[3]" />
                  </span>
                  <span className="font-bold text-slate-700 text-xs">การมาเรียน</span>
                </div>
                <span className={`text-[10px] font-bold px-3 py-1 rounded-full ${
                  isPresenceComplete ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-amber-50 text-amber-700 border border-amber-200'
                }`}>
                  {isPresenceComplete ? 'บันทึกครบถ้วน' : 'บันทึกยังไม่ครบถ้วน'}
                </span>
              </div>

              {/* Row 2 - Teeth brushing & Milk */}
              <div className="flex items-center justify-between p-3.5 bg-white rounded-xl shadow-xs border border-slate-100">
                <div className="flex items-center gap-3">
                  <span className="p-1 rounded-full bg-emerald-50 text-emerald-600">
                    <Check size={14} className="stroke-[3]" />
                  </span>
                  <span className="font-bold text-slate-700 text-xs">สุขภาพ / วัดไข้</span>
                </div>
                <span className="text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 px-3 py-1 rounded-full">
                  บันทึกครบถ้วน
                </span>
              </div>

              {/* Row 3 - Food / Milk */}
              <div className="flex items-center justify-between p-3.5 bg-white rounded-xl shadow-xs border border-slate-100">
                <div className="flex items-center gap-3">
                  <span className="p-1 rounded-full bg-emerald-50 text-emerald-600">
                    <Check size={14} className="stroke-[3]" />
                  </span>
                  <span className="font-bold text-slate-700 text-xs">ดื่มนม / แปรงฟัน</span>
                </div>
                <span className="text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 px-3 py-1 rounded-full">
                  บันทึกครบถ้วน
                </span>
              </div>

              {/* Row 4 - Savings */}
              <div className="flex items-center justify-between p-3.5 bg-white rounded-xl shadow-xs border border-slate-100">
                <div className="flex items-center gap-3">
                  <span className="p-1 rounded-full bg-emerald-50 text-emerald-600">
                    <Check size={14} className="stroke-[3]" />
                  </span>
                  <span className="font-bold text-slate-700 text-xs">เงินออม</span>
                </div>
                <span className="text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200 px-3 py-1 rounded-full">
                  บันทึกแล้ว {totalWithSavings} / {presentCount} คน
                </span>
              </div>
            </div>

            <p className="text-[10px] text-slate-400 font-medium mt-4 flex items-center gap-1">
              <Info size={14} className="text-slate-400 shrink-0" />
              <span>ข้อมูลเมื่อยืนยันแล้ว จะถูกส่งไปยังระบบส่วนกลางของโรงเรียนและไม่สามารถแก้ไขแบบร่างได้อีก</span>
            </p>
          </div>
        </div>

        {/* Modal Footer Actions matching exact design colors and layout */}
        <div className="px-6 py-5 border-t border-slate-100 bg-slate-50 flex flex-col-reverse sm:flex-row justify-end gap-3">
          <button 
            onClick={onEdit}
            disabled={submitting}
            className="w-full sm:w-auto h-11 px-6 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl font-bold flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
          >
            <Edit size={16} />
            <span>แก้ไข</span>
          </button>
          
          <button 
            onClick={handleConfirmSubmit}
            disabled={submitting}
            className="w-full sm:w-auto h-11 px-8 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold flex items-center justify-center gap-2 transition-colors shadow-md shadow-emerald-600/10 disabled:opacity-50"
          >
            {submitting ? (
              <span className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></span>
            ) : (
              <Save size={16} />
            )}
            <span>ยืนยันการบันทึก</span>
          </button>
        </div>
      </div>
    </div>
  );
}
