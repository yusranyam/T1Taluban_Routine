import React, { useState, useEffect } from 'react';
import { Classroom, Student, DailyClassroomRecord, StudentRoutineRecord } from '../types';
import { 
  getStudents, 
  getDailyRecord, 
  getClassrooms 
} from '../dbService';
import { 
  FileText, 
  Table as TableIcon, 
  Calendar, 
  ArrowLeft, 
  Check, 
  X, 
  Smile, 
  Frown, 
  ChevronLeft, 
  ChevronRight, 
  TrendingUp,
  Info,
  Edit,
  ClipboardList
} from 'lucide-react';

interface HistoryRecordsProps {
  initialClassrooms: Classroom[];
  onNavigateToRecord: (classroomId: string) => void;
}

export default function HistoryRecords({ 
  initialClassrooms,
  onNavigateToRecord 
}: HistoryRecordsProps) {
  const [classrooms, setClassrooms] = useState<Classroom[]>(initialClassrooms);
  const [selectedClassId, setSelectedClassId] = useState(() => {
    // Default to the first classroom or a specific one
    return initialClassrooms[0]?.id || '';
  });
  
  // Date defaults to '2023-10-25' just like Design Image 3, so the user sees the exact mock view on first load!
  const [selectedDate, setSelectedDate] = useState('2023-10-25');
  const [students, setStudents] = useState<Student[]>([]);
  const [record, setRecord] = useState<DailyClassroomRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState<string | null>(null);

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 4; // Mock paging size matching Image 3 showing "แสดง 1 - 4 จาก ..."

  // Load classrooms on mount just in case
  useEffect(() => {
    async function loadClassrooms() {
      try {
        const list = await getClassrooms();
        if (list.length > 0) {
          setClassrooms(list);
          if (!selectedClassId) setSelectedClassId(list[0].id);
        }
      } catch (err) {
        console.error(err);
      }
    }
    loadClassrooms();
  }, []);

  // Fetch data on filter change
  useEffect(() => {
    let active = true;

    async function fetchData() {
      if (!selectedClassId) return;
      setLoading(true);
      try {
        const studentList = await getStudents(selectedClassId);
        if (!active) return;
        setStudents(studentList);

        const dailyRecord = await getDailyRecord(selectedClassId, selectedDate);
        if (!active) return;
        setRecord(dailyRecord);
      } catch (err) {
        console.error('Error fetching history:', err);
      } finally {
        if (active) setLoading(false);
      }
    }

    fetchData();
    return () => {
      active = false;
    };
  }, [selectedClassId, selectedDate]);

  const activeClassroom = classrooms.find(c => c.id === selectedClassId);

  // Date Formatting Helper (Thai Language Format)
  const formatThaiDate = (dateStr: string) => {
    try {
      const parts = dateStr.split('-');
      if (parts.length !== 3) return dateStr;
      const year = parseInt(parts[0]) + 543; // Buddhist Era Year
      const months = [
        'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
        'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'
      ];
      const monthIndex = parseInt(parts[1]) - 1;
      const day = parseInt(parts[2]);
      return `${day} ${months[monthIndex]} ${year}`;
    } catch {
      return dateStr;
    }
  };

  // PDF Export trigger (simulated CSV/Printing)
  const triggerExport = (type: 'pdf' | 'excel') => {
    setExporting(type);
    setTimeout(() => {
      setExporting(null);
      
      // Simple functional CSV generation for Excel or print trigger
      if (type === 'excel') {
        const headers = 'เลขที่,ชื่อ-สกุล,แปรงฟัน,ดื่มนม,ตรวจสุขภาพ,ออมทรัพย์,ผู้บันทึก\n';
        const rows = students.map(s => {
          const r = record?.records[s.id];
          return `${s.rollNo},"${s.prefix} ${s.firstName} ${s.lastName}",${
            r?.isPresent === 'present' ? (r.brushedTeeth ? 'แปรง' : 'ไม่แปรง') : 'ขาด'
          },${
            r?.isPresent === 'present' ? (r.drankMilk ? 'ดื่ม' : 'ไม่ดื่ม') : 'ขาด'
          },${r?.healthStatus === 'normal' ? 'ปกติ' : r?.healthStatus === 'fever' ? 'มีไข้' : '-'},${
            r?.savings || 0
          },"${r?.recordedBy || ''} (${r?.recordedTime || ''})"\n`;
        }).join('');
        
        const blob = new Blob(['\ufeff' + headers + rows], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', `daily_routine_${activeClassroom?.name || 'class'}_${selectedDate}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      } else {
        // PDF Trigger
        window.print();
      }
    }, 1500);
  };

  return (
    <div className="flex-1 max-w-7xl mx-auto w-full flex flex-col gap-6 p-1 md:p-4">
      
      {/* Page Header matching design exactly */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-800 tracking-tight">
            ประวัติการบันทึกย้อนหลัง
          </h1>
          <p className="text-xs text-slate-500 font-medium mt-1">
            ตรวจสอบข้อมูลกิจวัตรประจำวันของนักเรียนตามวันที่และห้องเรียน
          </p>
        </div>
      </div>

      {/* Filter & Action Bar matching exactly with design Image 3 */}
      <div className="bg-white border border-slate-200/60 p-5 rounded-2xl shadow-sm flex flex-wrap items-end justify-between gap-4 relative overflow-hidden">
        {/* Blue visual accent block on left edge */}
        <div className="absolute top-0 left-0 w-1.5 h-full bg-blue-600"></div>
        
        <div className="flex flex-wrap items-center gap-4">
          {/* Date Picker input */}
          <div className="flex flex-col gap-1">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
              วันที่บันทึก
            </label>
            <div className="relative">
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-xs font-semibold text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 shadow-xs min-w-[180px]"
              />
            </div>
          </div>

          {/* Classroom Selector */}
          <div className="flex flex-col gap-1">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
              ห้องเรียน
            </label>
            <select
              value={selectedClassId}
              onChange={(e) => setSelectedClassId(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-xs font-semibold text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 shadow-xs min-w-[160px]"
            >
              {classrooms.map(c => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Action Export Buttons */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => triggerExport('pdf')}
            disabled={exporting !== null}
            className="bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition-all shadow-xs border border-slate-200/40 disabled:opacity-50"
          >
            {exporting === 'pdf' ? (
              <span className="animate-spin rounded-full h-3.5 w-3.5 border-2 border-slate-700 border-t-transparent"></span>
            ) : (
              <FileText size={15} className="text-red-500 stroke-[2.5]" />
            )}
            <span>ส่งออกเป็น PDF</span>
          </button>

          <button
            onClick={() => triggerExport('excel')}
            disabled={exporting !== null}
            className="bg-emerald-500 hover:bg-emerald-600 text-white px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition-all shadow-sm disabled:opacity-50"
          >
            {exporting === 'excel' ? (
              <span className="animate-spin rounded-full h-3.5 w-3.5 border-2 border-white border-t-transparent"></span>
            ) : (
              <TableIcon size={15} className="stroke-[2.5]" />
            )}
            <span>ส่งออกเป็น Excel</span>
          </button>
        </div>
      </div>

      {/* Main Historical Table / Empty state block */}
      {loading ? (
        <div className="flex justify-center items-center py-20 bg-white border border-slate-200/60 rounded-2xl">
          <div className="animate-spin rounded-full h-8 w-8 border-3 border-blue-600 border-t-transparent"></div>
          <span className="ml-3 text-xs font-semibold text-slate-500">กำลังดึงประวัติการบันทึก...</span>
        </div>
      ) : record ? (
        <div className="bg-white border border-slate-200/60 rounded-2xl shadow-sm overflow-hidden flex flex-col">
          
          {/* Context header matching design exactly */}
          <div className="px-5 py-4 border-b border-slate-100 bg-slate-50 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
            <div className="flex items-center gap-2">
              <span className="p-1.5 bg-blue-100 text-blue-600 rounded-lg">
                <Calendar size={15} className="stroke-[2.5]" />
              </span>
              <h3 className="font-extrabold text-slate-800 text-xs md:text-sm">
                ข้อมูลประจำวันที่ {formatThaiDate(selectedDate)}
              </h3>
            </div>
            
            <div className="flex gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-50 text-emerald-800 text-[10px] font-bold rounded-full border border-emerald-200">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600"></span>
                <span>มาเรียน {record.presentCount} / {record.totalStudents} คน</span>
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-blue-50 text-blue-800 text-[10px] font-bold rounded-full border border-blue-200">
                <span>ยอดเงินออม ฿{record.totalSavings}</span>
              </span>
            </div>
          </div>

          {/* Historical Data Table Grid */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[850px]">
              <thead>
                <tr className="bg-slate-50/50 border-b border-slate-200/60 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  <th className="py-4 px-5 w-16">เลขที่</th>
                  <th className="py-4 px-4 min-w-[180px]">ชื่อ-สกุล</th>
                  <th className="py-4 px-4 text-center w-28">แปรงฟัน</th>
                  <th className="py-4 px-4 text-center w-28">ดื่มนม</th>
                  <th className="py-4 px-4 text-center w-36">ตรวจสุขภาพ</th>
                  <th className="py-4 px-4 text-center w-28">ออมทรัพย์</th>
                  <th className="py-4 px-4 w-44">ผู้บันทึก</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {students.map((s) => {
                  const r = record.records[s.id];
                  const isAbsent = r?.isPresent === 'absent';
                  const isLeave = r?.isPresent === 'leave';

                  return (
                    <tr 
                      key={s.id} 
                      className={`hover:bg-slate-50/40 transition-colors even:bg-slate-50/10 ${
                        isAbsent ? 'bg-red-50/10 text-slate-400' : isLeave ? 'bg-amber-50/10 text-slate-500' : ''
                      }`}
                    >
                      {/* rollNo */}
                      <td className="py-3 px-5 font-bold text-slate-400">{s.rollNo}</td>

                      {/* name */}
                      <td className="py-3 px-4 font-bold text-slate-800">
                        {s.prefix} {s.firstName} {s.lastName}
                      </td>

                      {/* Brush teeth check circle status */}
                      <td className="py-3 px-4 text-center">
                        {isAbsent ? (
                          <span className="px-2.5 py-1.5 rounded-full bg-slate-100 text-slate-500 text-[10px] font-bold">ขาดเรียน</span>
                        ) : isLeave ? (
                          <span className="px-2.5 py-1.5 rounded-full bg-slate-100 text-slate-500 text-[10px] font-bold">ลาเรียน</span>
                        ) : r?.brushedTeeth ? (
                          <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-emerald-100 text-emerald-700 border border-emerald-200/50">
                            <Check size={14} className="stroke-[3]" />
                          </span>
                        ) : (
                          <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-slate-100 text-slate-400 border border-slate-200">
                            <X size={14} />
                          </span>
                        )}
                      </td>

                      {/* Drink milk check circle status */}
                      <td className="py-3 px-4 text-center">
                        {isAbsent ? (
                          <span className="px-2.5 py-1.5 rounded-full bg-slate-100 text-slate-500 text-[10px] font-bold">ขาดเรียน</span>
                        ) : isLeave ? (
                          <span className="px-2.5 py-1.5 rounded-full bg-slate-100 text-slate-500 text-[10px] font-bold">ลาเรียน</span>
                        ) : r?.drankMilk ? (
                          <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-emerald-100 text-emerald-700 border border-emerald-200/50">
                            <Check size={14} className="stroke-[3]" />
                          </span>
                        ) : (
                          <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-slate-100 text-slate-400 border border-slate-200">
                            <X size={14} />
                          </span>
                        )}
                      </td>

                      {/* Health status badge */}
                      <td className="py-3 px-4 text-center">
                        {isAbsent || isLeave ? (
                          <span className="font-bold text-slate-400">-</span>
                        ) : r?.healthStatus === 'normal' ? (
                          <span className="inline-flex items-center justify-center px-2.5 py-1.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold gap-1 border border-emerald-200/40">
                            <Smile size={12} className="stroke-[2.5]" />
                            <span>ปกติ</span>
                          </span>
                        ) : r?.healthStatus === 'fever' ? (
                          <span className="inline-flex items-center justify-center px-2.5 py-1.5 rounded-full bg-red-100 text-red-800 text-[10px] font-bold gap-1 border border-red-200/40">
                            <Frown size={12} className="stroke-[2.5]" />
                            <span>มีไข้</span>
                          </span>
                        ) : (
                          <span className="font-bold text-slate-400">-</span>
                        )}
                      </td>

                      {/* Savings with currency logo */}
                      <td className="py-3 px-4 text-center font-bold text-blue-600">
                        {r?.savings ? `${r.savings} ฿` : '-'}
                      </td>

                      {/* Recorder credit label */}
                      <td className="py-3 px-4 text-xs font-semibold text-slate-500">
                        {r?.recordedBy ? `${r.recordedBy} (${r.recordedTime})` : '-'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer matching exact design coordinates */}
          <div className="px-5 py-4 bg-slate-50 border-t border-slate-100 flex justify-between items-center text-xs font-semibold text-slate-500">
            <span>แสดง 1 - {students.length} จาก {students.length} รายการ</span>
            <div className="flex gap-1.5">
              <button disabled className="w-8 h-8 flex items-center justify-center rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40">
                <ChevronLeft size={16} />
              </button>
              <button className="w-8 h-8 flex items-center justify-center rounded-lg bg-blue-600 text-white font-bold shadow-xs">
                1
              </button>
              <button disabled className="w-8 h-8 flex items-center justify-center rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40">
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        </div>
      ) : (
        /* Empty Historical Records State - prompting the user to Record Routine */
        <div className="bg-white border border-slate-200/60 rounded-2xl p-12 text-center flex flex-col items-center justify-center shadow-xs">
          <div className="w-16 h-16 rounded-2xl bg-amber-50 text-amber-500 flex items-center justify-center mb-4">
            <ClipboardList size={32} />
          </div>
          <h3 className="text-base font-extrabold text-slate-800">
            ยังไม่มีการบันทึกข้อมูลกิจวัตรในวันนี้
          </h3>
          <p className="text-xs text-slate-400 mt-2 max-w-md font-medium">
            ห้องเรียน {activeClassroom?.name} ยังไม่ได้ลงบันทึกกิจวัตรประจำวันในวันที่ {formatThaiDate(selectedDate)} คุณต้องการลงบันทึกข้อมูลหรือไม่?
          </p>
          <button
            onClick={() => onNavigateToRecord(selectedClassId)}
            className="mt-6 bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-xl text-xs font-bold transition-all shadow-md shadow-blue-600/10 flex items-center gap-2"
          >
            <Edit size={16} />
            <span>เริ่มบันทึกกิจวัตรประจำวัน</span>
          </button>
        </div>
      )}

      {/* Info notice block at page bottom */}
      <div className="bg-blue-50 border border-blue-100 p-4 rounded-2xl text-xs text-blue-800 font-semibold flex items-start gap-3 mt-2">
        <Info size={16} className="text-blue-600 shrink-0 mt-0.5" />
        <div>
          <p>คู่มือประวัติการบันทึก:</p>
          <p className="text-slate-500 font-medium mt-1 leading-normal">
            ประวัติย้อนหลังจะถูกจัดเก็บในระบบคลาวด์ Firebase และสามารถแก้ไขหรือเข้าถึงได้โดยครูผู้เข้าใช้งานที่มีสิทธิ์เข้าถึงโรงเรียนเทศบาล ๑ บ้านตะลุบัน เท่านั้น
          </p>
        </div>
      </div>
    </div>
  );
}
