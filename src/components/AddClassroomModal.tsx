import React, { useState } from 'react';
import { addClassroom, addStudent } from '../dbService';
import { X, Plus, Trash2, AlertCircle, Sparkles } from 'lucide-react';
import { Classroom } from '../types';

interface AddClassroomModalProps {
  onClose: () => void;
  onSuccess: (newClass: Classroom) => void;
}

export default function AddClassroomModal({ onClose, onSuccess }: AddClassroomModalProps) {
  const [name, setName] = useState('');
  const [level, setLevel] = useState('K1');
  const [students, setStudents] = useState<{ rollNo: string, prefix: string, firstName: string, lastName: string }[]>([
    { rollNo: '01', prefix: 'ด.ช.', firstName: '', lastName: '' }
  ]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleAddStudentRow = () => {
    const nextRoll = String(students.length + 1).padStart(2, '0');
    setStudents(prev => [
      ...prev,
      { rollNo: nextRoll, prefix: 'ด.ช.', firstName: '', lastName: '' }
    ]);
  };

  const handleRemoveStudentRow = (index: number) => {
    if (students.length === 1) return;
    setStudents(prev => {
      const filtered = prev.filter((_, i) => i !== index);
      // Re-calculate roll numbers
      return filtered.map((s, i) => ({
        ...s,
        rollNo: String(i + 1).padStart(2, '0')
      }));
    });
  };

  const handleStudentFieldChange = (index: number, field: string, value: string) => {
    setStudents(prev => {
      const updated = [...prev];
      updated[index] = {
        ...updated[index],
        [field]: value
      };
      return updated;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name) {
      setError('กรุณาระบุชื่อห้องเรียน');
      return;
    }

    const filledStudents = students.filter(s => s.firstName.trim());
    if (filledStudents.length === 0) {
      setError('กรุณาเพิ่มรายชื่อนักเรียนอย่างน้อย 1 คน');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      // 1. Create classroom
      const newClassroom = await addClassroom(name, level);
      
      // 2. Add students
      for (const s of filledStudents) {
        await addStudent({
          classroomId: newClassroom.id,
          rollNo: s.rollNo,
          prefix: s.prefix,
          firstName: s.firstName,
          lastName: s.lastName
        });
      }

      onSuccess({
        ...newClassroom,
        studentCount: filledStudents.length
      });
    } catch (err: any) {
      console.error(err);
      setError('ไม่สามารถบันทึกข้อมูลห้องเรียนได้ กรุณาลองใหม่อีกครั้ง');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
      <div className="bg-white w-full max-w-xl rounded-2xl shadow-2xl flex flex-col max-h-[90vh] overflow-hidden border border-slate-100">
        
        {/* Header */}
        <div className="px-6 py-5 border-b border-slate-100 flex justify-between items-center bg-slate-50">
          <div className="flex items-center gap-2 text-blue-600">
            <Plus size={18} className="stroke-[2.5]" />
            <h2 className="font-extrabold text-slate-800 text-sm md:text-base">
              เพิ่มข้อมูลห้องเรียนใหม่
            </h2>
          </div>
          <button 
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 hover:bg-slate-200/50 p-1.5 rounded-full"
          >
            <X size={18} />
          </button>
        </div>

        {/* Content Form */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-4">
          {error && (
            <div className="bg-red-50 border border-red-100 text-red-700 rounded-xl p-3 text-xs flex items-center gap-2">
              <AlertCircle size={16} />
              <span className="font-semibold">{error}</span>
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                ชื่อห้องเรียน
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="เช่น อนุบาล 1/2, ป.1/2"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                ระดับชั้น
              </label>
              <select
                value={level}
                onChange={(e) => setLevel(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold focus:bg-white focus:outline-none"
              >
                <option value="K1">อนุบาล 1 (K1)</option>
                <option value="K2">อนุบาล 2 (K2)</option>
                <option value="K3">อนุบาล 3 (K3)</option>
                <option value="P1">ประถมศึกษาปีที่ 1 (P1)</option>
                <option value="P2">ประถมศึกษาปีที่ 2 (P2)</option>
                <option value="P3">ประถมศึกษาปีที่ 3 (P3)</option>
                <option value="P4">ประถมศึกษาปีที่ 4 (P4)</option>
                <option value="P5">ประถมศึกษาปีที่ 5 (P5)</option>
                <option value="P6">ประถมศึกษาปีที่ 6 (P6)</option>
              </select>
            </div>
          </div>

          <div>
            <div className="flex justify-between items-center mb-2">
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                รายชื่อนักเรียนในห้องเรียน
              </label>
              <button
                type="button"
                onClick={handleAddStudentRow}
                className="text-blue-600 hover:text-blue-700 text-xs font-bold flex items-center gap-1"
              >
                <Plus size={14} />
                <span>เพิ่มแถวนักเรียน</span>
              </button>
            </div>

            <div className="space-y-2 max-h-[40vh] overflow-y-auto pr-1">
              {students.map((student, index) => (
                <div key={index} className="flex gap-2 items-center bg-slate-50 p-2.5 rounded-xl border border-slate-200/50">
                  <span className="text-xs font-bold text-slate-400 w-6 text-center">
                    {student.rollNo}
                  </span>
                  
                  <select
                    value={student.prefix}
                    onChange={(e) => handleStudentFieldChange(index, 'prefix', e.target.value)}
                    className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-semibold focus:outline-none w-20"
                  >
                    <option value="ด.ช.">ด.ช.</option>
                    <option value="ด.ญ.">ด.ญ.</option>
                    <option value="นาย">นาย</option>
                    <option value="น.ส.">น.ส.</option>
                  </select>

                  <input
                    type="text"
                    placeholder="ชื่อจริง"
                    required
                    value={student.firstName}
                    onChange={(e) => handleStudentFieldChange(index, 'firstName', e.target.value)}
                    className="flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold focus:outline-none"
                  />

                  <input
                    type="text"
                    placeholder="นามสกุล"
                    required
                    value={student.lastName}
                    onChange={(e) => handleStudentFieldChange(index, 'lastName', e.target.value)}
                    className="flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold focus:outline-none"
                  />

                  <button
                    type="button"
                    disabled={students.length === 1}
                    onClick={() => handleRemoveStudentRow(index)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 disabled:opacity-40"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </form>

        {/* Footer actions */}
        <div className="px-6 py-5 border-t border-slate-100 bg-slate-50 flex justify-end gap-2.5">
          <button
            type="button"
            disabled={loading}
            onClick={onClose}
            className="h-10 px-4 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl font-bold text-xs"
          >
            ยกเลิก
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={handleSubmit}
            className="h-10 px-6 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-xs flex items-center justify-center gap-1 shadow-sm disabled:opacity-50"
          >
            {loading ? (
              <span className="animate-spin rounded-full h-3 w-3 border-2 border-white border-t-transparent"></span>
            ) : (
              <Plus size={14} className="stroke-[2.5]" />
            )}
            <span>สร้างห้องเรียนพร้อมนักเรียน</span>
          </button>
        </div>

      </div>
    </div>
  );
}
