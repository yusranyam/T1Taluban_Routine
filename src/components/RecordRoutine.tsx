import React, { useState, useEffect } from 'react';
import { Classroom, Student, DailyClassroomRecord, StudentRoutineRecord } from '../types';
import { 
  getStudents, 
  getDailyRecord, 
  saveDailyRecord 
} from '../dbService';
import { 
  Check, 
  X, 
  TrendingUp, 
  AlertCircle, 
  Info, 
  Heart, 
  Milk, 
  DollarSign, 
  Save, 
  Eye,
  CheckCircle,
  Award
} from 'lucide-react';

interface RecordRoutineProps {
  classroom: Classroom;
  teacherName: string;
  onOpenSummary: (record: DailyClassroomRecord) => void;
}

export default function RecordRoutine({ 
  classroom, 
  teacherName, 
  onOpenSummary 
}: RecordRoutineProps) {
  const [students, setStudents] = useState<Student[]>([]);
  const [records, setRecords] = useState<Record<string, StudentRoutineRecord>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [currentDate, setCurrentDate] = useState(() => {
    const today = new Date();
    const offset = today.getTimezoneOffset();
    const localToday = new Date(today.getTime() - (offset*60*1000));
    return localToday.toISOString().split('T')[0];
  });
  const [dbRecord, setDbRecord] = useState<DailyClassroomRecord | null>(null);
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  // Fetch students and existing record on mount or change
  useEffect(() => {
    let active = true;

    async function loadData() {
      setLoading(true);
      setMessage(null);
      try {
        const studentList = await getStudents(classroom.id);
        if (!active) return;
        setStudents(studentList);

        // Fetch daily record for classroom and currentDate
        const existingRecord = await getDailyRecord(classroom.id, currentDate);
        if (!active) return;

        setDbRecord(existingRecord);

        // Populate local state
        const initialRecords: Record<string, StudentRoutineRecord> = {};
        
        studentList.forEach(s => {
          if (existingRecord && existingRecord.records[s.id]) {
            initialRecords[s.id] = { ...existingRecord.records[s.id] };
          } else {
            // Default blank/healthy values
            initialRecords[s.id] = {
              isPresent: 'present',
              brushedTeeth: true,
              drankMilk: true,
              healthStatus: 'normal',
              savings: 0,
              recordedBy: '',
              recordedTime: ''
            };
          }
        });
        
        setRecords(initialRecords);
      } catch (err) {
        console.error('Error loading classroom routine data:', err);
        if (active) {
          setMessage({ type: 'error', text: 'เกิดข้อผิดพลาดในการดึงข้อมูลนักเรียนและประวัติการบันทึก' });
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadData();
    return () => {
      active = false;
    };
  }, [classroom.id, currentDate]);

  // Update routine field for specific student
  const updateStudentField = <K extends keyof StudentRoutineRecord>(
    studentId: string, 
    field: K, 
    value: StudentRoutineRecord[K]
  ) => {
    setRecords(prev => ({
      ...prev,
      [studentId]: {
        ...prev[studentId],
        [field]: value,
        // If they became absent, default other things to false
        ...(field === 'isPresent' && value === 'absent' ? {
          brushedTeeth: false,
          drankMilk: false,
          healthStatus: 'none',
          savings: 0
        } : {}),
        // If they became present, restore default positives
        ...(field === 'isPresent' && value === 'present' ? {
          brushedTeeth: true,
          drankMilk: true,
          healthStatus: 'normal'
        } : {})
      }
    }));
  };

  // Bulk operation helpers
  const handleBulkSetPresence = (status: 'present' | 'absent' | 'leave') => {
    setRecords(prev => {
      const updated = { ...prev };
      students.forEach(s => {
        updated[s.id] = {
          ...updated[s.id],
          isPresent: status,
          ...(status === 'absent' ? {
            brushedTeeth: false,
            drankMilk: false,
            healthStatus: 'none',
            savings: 0
          } : {
            brushedTeeth: true,
            drankMilk: true,
            healthStatus: 'normal'
          })
        };
      });
      return updated;
    });
  };

  const handleBulkSetBool = (field: 'brushedTeeth' | 'drankMilk', value: boolean) => {
    setRecords(prev => {
      const updated = { ...prev };
      students.forEach(s => {
        if (updated[s.id].isPresent === 'present') {
          updated[s.id] = {
            ...updated[s.id],
            [field]: value
          };
        }
      });
      return updated;
    });
  };

  // Build DailyClassroomRecord object from local state
  const compileRecord = (status: 'draft' | 'submitted'): DailyClassroomRecord => {
    const recordsList = Object.values(records) as StudentRoutineRecord[];
    const presentStudents = recordsList.filter(r => r.isPresent === 'present');
    const totalSavings = recordsList.reduce((sum, r) => sum + (Number(r.savings) || 0), 0);
    const nowTime = new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' });

    const finalRecords = { ...records };
    students.forEach(s => {
      const current = finalRecords[s.id];
      finalRecords[s.id] = {
        ...current,
        recordedBy: current.recordedBy || teacherName || 'ครูผู้บันทึก',
        recordedTime: current.recordedTime || nowTime
      };
    });

    return {
      id: `${classroom.id}_${currentDate}`,
      classroomId: classroom.id,
      date: currentDate,
      status,
      totalStudents: students.length,
      presentCount: presentStudents.length,
      totalSavings,
      records: finalRecords,
      updatedAt: new Date().toISOString()
    };
  };

  // Save Draft Handler
  const handleSaveDraft = async () => {
    setSaving(true);
    setMessage(null);
    try {
      const compiled = compileRecord('draft');
      await saveDailyRecord(compiled);
      setDbRecord(compiled);
      setMessage({ type: 'success', text: 'บันทึกแบบร่างเรียบร้อยแล้ว' });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      console.error(err);
      setMessage({ type: 'error', text: 'ไม่สามารถบันทึกข้อมูลร่างได้' });
    } finally {
      setSaving(false);
    }
  };

  // Submit and open summary modal handler
  const handleSubmitClick = () => {
    const compiled = compileRecord('submitted');
    onOpenSummary(compiled);
  };

  // Calculated quick stats
  const statsList = Object.values(records) as StudentRoutineRecord[];
  const presentCount = statsList.filter(r => r.isPresent === 'present').length;
  const brushedCount = statsList.filter(r => r.isPresent === 'present' && r.brushedTeeth).length;
  const drankMilkCount = statsList.filter(r => r.isPresent === 'present' && r.drankMilk).length;
  const totalSavings = statsList.reduce((sum, r) => sum + (Number(r.savings) || 0), 0);

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center py-24">
        <div className="animate-spin rounded-full h-10 w-10 border-4 border-blue-600 border-t-transparent"></div>
        <span className="ml-3 text-sm font-semibold text-slate-500">กำลังโหลดข้อมูลนักเรียน...</span>
      </div>
    );
  }

  return (
    <div className="flex-1 max-w-7xl mx-auto w-full flex flex-col gap-6 p-1 md:p-4">
      
      {/* Date and Class Selector Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white border border-slate-200/60 p-5 rounded-2xl shadow-sm">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
            <span>บันทึกกิจวัตรประจำวัน - {classroom.name}</span>
            {dbRecord?.status === 'submitted' && (
              <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 text-[10px] font-bold px-2 py-0.5 rounded-full border border-emerald-200">
                <CheckCircle size={10} />
                <span>ยืนยันข้อมูลแล้ว</span>
              </span>
            )}
          </h2>
          <p className="text-xs text-slate-500 font-medium mt-1">
            ลงเวลาและตรวจประเมิน สุขภาพ การดื่มนม แปรงฟัน และเงินออม ของนักเรียน
          </p>
        </div>

        {/* Date Selector */}
        <div className="flex items-center gap-2">
          <label className="text-xs font-bold text-slate-700 shrink-0">วันที่บันทึก:</label>
          <input
            type="date"
            value={currentDate}
            max={new Date().toISOString().split('T')[0]}
            onChange={(e) => setCurrentDate(e.target.value)}
            className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          />
        </div>
      </div>

      {message && (
        <div className={`border rounded-xl p-4 text-sm flex items-center gap-3 ${
          message.type === 'success' 
            ? 'bg-emerald-50 border-emerald-200 text-emerald-800' 
            : 'bg-red-50 border-red-200 text-red-800'
        }`}>
          {message.type === 'success' ? <CheckCircle size={18} /> : <AlertCircle size={18} />}
          <span className="font-semibold">{message.text}</span>
        </div>
      )}

      {/* Classroom Quick Statistics (Progress Widget) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200/60 p-4 rounded-2xl shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
            {presentCount}
          </div>
          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider leading-none">มาเรียนวันนี้</p>
            <p className="text-base font-black text-slate-800 mt-1">{presentCount} / {students.length} คน</p>
          </div>
        </div>

        <div className="bg-white border border-slate-200/60 p-4 rounded-2xl shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center font-bold">
            {brushedCount}
          </div>
          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider leading-none">แปรงฟันแล้ว</p>
            <p className="text-base font-black text-slate-800 mt-1">{brushedCount} คน</p>
          </div>
        </div>

        <div className="bg-white border border-slate-200/60 p-4 rounded-2xl shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
            {drankMilkCount}
          </div>
          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider leading-none">ดื่มนมแล้ว</p>
            <p className="text-base font-black text-slate-800 mt-1">{drankMilkCount} คน</p>
          </div>
        </div>

        <div className="bg-white border border-slate-200/60 p-4 rounded-2xl shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
            ฿
          </div>
          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider leading-none">ยอดเงินออมวันนี้</p>
            <p className="text-base font-black text-slate-800 mt-1">฿{totalSavings}</p>
          </div>
        </div>
      </div>

      {/* Bulk Setup Utility Buttons */}
      <div className="bg-slate-100 border border-slate-200/50 p-3 rounded-2xl flex flex-wrap gap-2 items-center text-xs">
        <span className="font-bold text-slate-600 px-1">ตั้งค่าด่วน:</span>
        <button
          onClick={() => handleBulkSetPresence('present')}
          className="bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 px-3 py-1 rounded-xl font-bold transition-all shadow-xs"
        >
          มาเรียนทั้งหมด
        </button>
        <button
          onClick={() => handleBulkSetBool('brushedTeeth', true)}
          className="bg-white hover:bg-teal-50 border border-slate-200 hover:border-teal-200 text-teal-700 px-3 py-1 rounded-xl font-bold transition-all shadow-xs"
        >
          แปรงฟันทั้งหมด
        </button>
        <button
          onClick={() => handleBulkSetBool('drankMilk', true)}
          className="bg-white hover:bg-indigo-50 border border-slate-200 hover:border-indigo-200 text-indigo-700 px-3 py-1 rounded-xl font-bold transition-all shadow-xs"
        >
          ดื่มนมทั้งหมด
        </button>
      </div>

      {/* Classroom students checklist table */}
      <div className="bg-white border border-slate-200/60 rounded-2xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[850px]">
            <thead>
              <tr className="bg-slate-50/50 border-b border-slate-200/60 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="py-4 px-5 w-16">เลขที่</th>
                <th className="py-4 px-4 min-w-[180px]">ชื่อ-สกุล</th>
                <th className="py-4 px-4 text-center w-48">การมาเรียน</th>
                <th className="py-4 px-4 text-center w-28">แปรงฟัน</th>
                <th className="py-4 px-4 text-center w-28">ดื่มนม</th>
                <th className="py-4 px-4 text-center w-44">ตรวจสุขภาพ / วัดไข้</th>
                <th className="py-4 px-4 text-center w-36">เงินออม (บาท)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {students.map((s) => {
                const r = records[s.id] || {
                  isPresent: 'present',
                  brushedTeeth: true,
                  drankMilk: true,
                  healthStatus: 'normal',
                  savings: 0
                };

                const isAbsent = r.isPresent === 'absent';
                const isLeave = r.isPresent === 'leave';

                return (
                  <tr 
                    key={s.id} 
                    className={`hover:bg-slate-50/40 transition-colors ${
                      isAbsent ? 'bg-red-50/20 text-slate-400' : isLeave ? 'bg-amber-50/20 text-slate-500' : ''
                    }`}
                  >
                    {/* No./Roll No. */}
                    <td className="py-3 px-5 font-bold text-slate-400">
                      {s.rollNo}
                    </td>

                    {/* Student full name */}
                    <td className="py-3 px-4 font-bold text-slate-800">
                      <span>{s.prefix} {s.firstName} {s.lastName}</span>
                      {isAbsent && <span className="ml-2 text-[10px] text-red-500 font-bold">(ขาดเรียน)</span>}
                      {isLeave && <span className="ml-2 text-[10px] text-amber-600 font-bold">(ลาเรียน)</span>}
                    </td>

                    {/* Attendance selection */}
                    <td className="py-3 px-4">
                      <div className="flex justify-center bg-slate-100 p-0.5 rounded-xl border border-slate-200/50 max-w-[170px] mx-auto">
                        <button
                          onClick={() => updateStudentField(s.id, 'isPresent', 'present')}
                          className={`flex-1 py-1 rounded-lg text-[10px] font-bold transition-all ${
                            r.isPresent === 'present'
                              ? 'bg-blue-600 text-white shadow-xs'
                              : 'text-slate-500 hover:text-slate-800'
                          }`}
                        >
                          มาเรียน
                        </button>
                        <button
                          onClick={() => updateStudentField(s.id, 'isPresent', 'absent')}
                          className={`flex-1 py-1 rounded-lg text-[10px] font-bold transition-all ${
                            r.isPresent === 'absent'
                              ? 'bg-red-600 text-white shadow-xs'
                              : 'text-slate-500 hover:text-slate-800'
                          }`}
                        >
                          ขาด
                        </button>
                        <button
                          onClick={() => updateStudentField(s.id, 'isPresent', 'leave')}
                          className={`flex-1 py-1 rounded-lg text-[10px] font-bold transition-all ${
                            r.isPresent === 'leave'
                              ? 'bg-amber-500 text-white shadow-xs'
                              : 'text-slate-500 hover:text-slate-800'
                          }`}
                        >
                          ลา
                        </button>
                      </div>
                    </td>

                    {/* Brushed Teeth check button */}
                    <td className="py-3 px-4 text-center">
                      <button
                        disabled={isAbsent || isLeave}
                        onClick={() => updateStudentField(s.id, 'brushedTeeth', !r.brushedTeeth)}
                        className={`w-8 h-8 rounded-full border flex items-center justify-center mx-auto transition-all ${
                          isAbsent || isLeave
                            ? 'bg-slate-100 border-slate-200 text-slate-300'
                            : r.brushedTeeth
                            ? 'bg-teal-50 border-teal-200 text-teal-600 hover:bg-teal-100/70 shadow-xs'
                            : 'bg-white border-slate-200 text-slate-400 hover:bg-slate-50'
                        }`}
                      >
                        {r.brushedTeeth ? <Check size={16} className="stroke-[3]" /> : <X size={16} />}
                      </button>
                    </td>

                    {/* Drank milk check button */}
                    <td className="py-3 px-4 text-center">
                      <button
                        disabled={isAbsent || isLeave}
                        onClick={() => updateStudentField(s.id, 'drankMilk', !r.drankMilk)}
                        className={`w-8 h-8 rounded-full border flex items-center justify-center mx-auto transition-all ${
                          isAbsent || isLeave
                            ? 'bg-slate-100 border-slate-200 text-slate-300'
                            : r.drankMilk
                            ? 'bg-indigo-50 border-indigo-200 text-indigo-600 hover:bg-indigo-100/70 shadow-xs'
                            : 'bg-white border-slate-200 text-slate-400 hover:bg-slate-50'
                        }`}
                      >
                        {r.drankMilk ? <Check size={16} className="stroke-[3]" /> : <X size={16} />}
                      </button>
                    </td>

                    {/* Health Status check list */}
                    <td className="py-3 px-4 text-center">
                      <div className="flex justify-center gap-1.5 mx-auto">
                        <button
                          disabled={isAbsent || isLeave}
                          onClick={() => updateStudentField(s.id, 'healthStatus', 'normal')}
                          className={`px-2.5 py-1.5 rounded-full text-[10px] font-bold border transition-all ${
                            isAbsent || isLeave
                              ? 'bg-slate-100 border-slate-100 text-slate-300'
                              : r.healthStatus === 'normal'
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                              : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'
                          }`}
                        >
                          ปกติ
                        </button>
                        <button
                          disabled={isAbsent || isLeave}
                          onClick={() => updateStudentField(s.id, 'healthStatus', 'fever')}
                          className={`px-2.5 py-1.5 rounded-full text-[10px] font-bold border transition-all ${
                            isAbsent || isLeave
                              ? 'bg-slate-100 border-slate-100 text-slate-300'
                              : r.healthStatus === 'fever'
                              ? 'bg-red-50 border-red-200 text-red-700 animation-pulse'
                              : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'
                          }`}
                        >
                          มีไข้
                        </button>
                      </div>
                    </td>

                    {/* Student Daily Savings Input */}
                    <td className="py-3 px-4">
                      <div className="relative max-w-[100px] mx-auto">
                        <div className="absolute inset-y-0 left-0 pl-2.5 flex items-center pointer-events-none text-slate-400">
                          <span className="text-[10px] font-bold">฿</span>
                        </div>
                        <input
                          type="number"
                          min="0"
                          disabled={isAbsent || isLeave}
                          value={r.savings || ''}
                          onChange={(e) => updateStudentField(s.id, 'savings', Math.max(0, parseInt(e.target.value) || 0))}
                          placeholder="0"
                          className="pl-6 pr-2.5 py-1 w-full text-center rounded-xl border border-slate-200 bg-slate-50 font-bold text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:opacity-40"
                        />
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Info footer line matching Image 2 note */}
        <div className="px-5 py-4 border-t border-slate-100 bg-slate-50/50 flex items-center justify-between text-[11px] text-slate-400">
          <span className="flex items-center gap-1">
            <Info size={14} className="text-slate-400" />
            <span>ข้อมูลเมื่อบันทึกแบบร่างจะคงอยู่บนระบบ และแก้ไขได้ตลอดเวลาจนกว่าจะกดส่งข้อยืนยันการบันทึก</span>
          </span>
          <span className="font-bold text-slate-500">
            จำนวนทั้งหมด {students.length} คน
          </span>
        </div>
      </div>

      {/* Routine Record Form Action buttons */}
      <div className="flex flex-col-reverse sm:flex-row justify-end gap-3 mb-8">
        <button
          onClick={handleSaveDraft}
          disabled={saving}
          className="h-12 px-6 bg-white border border-slate-200 hover:border-slate-300 text-slate-700 rounded-xl font-bold flex items-center justify-center gap-2 transition-all shadow-xs disabled:opacity-50"
        >
          <Save size={18} />
          <span>บันทึกแบบร่าง (Draft)</span>
        </button>

        <button
          onClick={handleSubmitClick}
          className="h-12 px-8 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold flex items-center justify-center gap-2 transition-all shadow-md shadow-blue-600/10"
        >
          <Eye size={18} />
          <span>ดูสรุปและยืนยันข้อมูล</span>
        </button>
      </div>
    </div>
  );
}
