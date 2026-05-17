import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useGrades, useSubjects, useLessons } from '../hooks/useLMSData';
import { collection, addDoc, doc, updateDoc, deleteDoc, getDocs, query, where } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { Plus, Trash2, Edit, Save, X, ExternalLink, LayoutDashboard, BookOpen, Users, Play, AlertCircle, FileText, Upload, CheckCircle2, Loader2, Archive } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';
import { processReferenceMaterial } from '../services/ragService';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { storage } from '../lib/firebase';
import { ReferenceMaterial, ExamArchive } from '../types';

export default function AdminDashboard() {
  const { isAdmin } = useAuth();
  const { grades } = useGrades();
  const [selectedGrade, setSelectedGrade] = useState('');
  const { subjects } = useSubjects(selectedGrade);
  const [activeTab, setActiveTab] = useState<'analytics' | 'addLesson' | 'manageLessons' | 'grades' | 'references' | 'examArchives'>('analytics');
  
  // Analytics State
  const [stats, setStats] = useState({ students: 0, lessons: 0, subjects: 0 });

  useEffect(() => {
    const fetchStats = async () => {
      const sSnap = await getDocs(collection(db, 'subjects'));
      const lSnap = await getDocs(collection(db, 'lessons'));
      const uSnap = await getDocs(query(collection(db, 'users'), where('role', '==', 'student')));
      setStats({
        subjects: sSnap.size,
        lessons: lSnap.size,
        students: uSnap.size
      });
    };
    if (isAdmin) fetchStats();
  }, [isAdmin]);

  if (!isAdmin) return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center p-8 bg-red-50 rounded-3xl border border-red-100">
      <AlertCircle size={64} className="text-red-500 mb-6" />
      <h1 className="text-3xl font-black text-red-900 mb-2">غير مصرح لك</h1>
      <p className="text-red-600">هذه المنطقة مخصصة لمدراء منصة  اتقِن فقط.</p>
    </div>
  );

  return (
    <div className="flex flex-col md:flex-row gap-8">
      {/* Admin Sidebar */}
      <aside className="md:w-64 space-y-2">
        <AdminSidebarItem 
          active={activeTab === 'analytics'} 
          onClick={() => setActiveTab('analytics')}
          icon={<LayoutDashboard size={20} />} 
          label=" الإحصائيات" 
        />
        <AdminSidebarItem 
          active={activeTab === 'addLesson'} 
          onClick={() => setActiveTab('addLesson')}
          icon={<Plus size={20} />} 
          label=" إضافة درس" 
        />
        <AdminSidebarItem 
          active={activeTab === 'manageLessons'} 
          onClick={() => setActiveTab('manageLessons')}
          icon={<BookOpen size={20} />} 
          label=" إدارة الدروس" 
        />
        <AdminSidebarItem 
          active={activeTab === 'grades'} 
          onClick={() => setActiveTab('grades')}
          icon={<Users size={20} />} 
          label=" المراحل والمواد" 
        />
        <div className="pt-4 pb-2 text-xs font-bold text-slate-400 uppercase tracking-widest px-4">إدارة المحتوى المتقدم</div>
        <AdminSidebarItem 
          active={activeTab === 'references'} 
          onClick={() => setActiveTab('references')}
          icon={<BookOpen size={20} />} 
          label=" مراجع الشرح (RAG)" 
        />
        <AdminSidebarItem 
          active={activeTab === 'examArchives'} 
          onClick={() => setActiveTab('examArchives')}
          icon={<LayoutDashboard size={20} />} 
          label=" أرشيف الامتحانات" 
        />
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 space-y-8 pb-20">
        <AnimatePresence mode="wait">
          {activeTab === 'analytics' && (
            <motion.div 
              key="stats"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="grid gap-6"
            >
              <h2 className="text-2xl font-black">إحصائيات المنصة</h2>
              <div className="grid sm:grid-cols-3 gap-6">
                <StatCard label="إجمالي الطلاب" value={stats.students} icon={<Users className="text-blue-500" />} />
                <StatCard label="الدروس المرفوعة" value={stats.lessons} icon={<Play className="text-green-500" />} />
                <StatCard label="المواد الدراسية" value={stats.subjects} icon={<BookOpen className="text-purple-500" />} />
              </div>
            </motion.div>
          )}

          {activeTab === 'addLesson' && <AddLesson gradeId={selectedGrade} setGradeId={setSelectedGrade} grades={grades} subjects={subjects} />}
          
          {activeTab === 'manageLessons' && <ManageLessons gradeId={selectedGrade} setGradeId={setSelectedGrade} grades={grades} subjects={subjects} />}
          
          {activeTab === 'grades' && <GradeManager grades={grades} selectedGrade={selectedGrade} setSelectedGrade={setSelectedGrade} subjects={subjects} />}

          {activeTab === 'references' && <CurriculumReferences grades={grades} subjects={subjects} selectedGrade={selectedGrade} setSelectedGrade={setSelectedGrade} />}

          {activeTab === 'examArchives' && <ExamArchives grades={grades} subjects={subjects} selectedGrade={selectedGrade} setSelectedGrade={setSelectedGrade} />}
        </AnimatePresence>
      </main>
    </div>
  );
}

function AddLesson({ gradeId, setGradeId, grades, subjects }: any) {
  const [newLesson, setNewLesson] = useState({ title: '', description: '', youtubeUrl: '', subjectId: '', order: 0 });
  const [videoId, setVideoId] = useState('');

  const extractVideoId = (url: string) => {
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
    const match = url.match(regExp);
    return (match && match[2].length === 11) ? match[2] : '';
  };

  useEffect(() => {
    if (newLesson.youtubeUrl) {
      const id = extractVideoId(newLesson.youtubeUrl);
      setVideoId(id);
    }
  }, [newLesson.youtubeUrl]);

  const handleAddLesson = async () => {
    if (!newLesson.title || !videoId || !newLesson.subjectId) {
      alert("يرجى ملء جميع الحقول المطلوبة واختيار المادة");
      return;
    }
    try {
      await addDoc(collection(db, 'lessons'), { 
        title: newLesson.title,
        description: newLesson.description,
        youtubeId: videoId,
        thumbnail: `https://img.youtube.com/vi/${videoId}/0.jpg`,
        gradeId: gradeId,
        subjectId: newLesson.subjectId,
        order: newLesson.order || 0,
        createdAt: new Date().toISOString()
      });
      setNewLesson({ title: '', description: '', youtubeUrl: '', subjectId: '', order: 0 });
      setVideoId('');
      alert('تمت إضافة الدرس بنجاح!');
    } catch (e) { handleFirestoreError(e, OperationType.CREATE, 'lessons'); }
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-8">
      <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm space-y-6">
        <h2 className="text-xl font-black">إضافة درس جديد</h2>
        <div className="grid md:grid-cols-2 gap-4">
          <input 
            value={newLesson.title}
            onChange={e => setNewLesson({...newLesson, title: e.target.value})}
            placeholder="عنوان الدرس" 
            className="md:col-span-2 bg-slate-50 border-none rounded-2xl px-4 py-3 focus:ring-2 focus:ring-brand"
          />
          <textarea 
            value={newLesson.description}
            onChange={e => setNewLesson({...newLesson, description: e.target.value})}
            placeholder="وصف الدرس بالتفصيل..." 
            className="md:col-span-2 bg-slate-50 border-none rounded-2xl px-4 py-3 h-24 focus:ring-2 focus:ring-brand"
          />
          <div className="space-y-4">
            <input 
              value={newLesson.youtubeUrl}
              onChange={e => setNewLesson({...newLesson, youtubeUrl: e.target.value})}
              placeholder="رابط يوتيوب (URL)" 
              className="w-full bg-slate-50 border-none rounded-2xl px-4 py-3 focus:ring-2 focus:ring-brand"
            />
            {videoId && (
              <div className="space-y-2">
                <p className="text-sm font-bold text-slate-500">معاينة الفيديو:</p>
                <div className="aspect-video w-full rounded-2xl overflow-hidden bg-black shadow-inner">
                  <iframe className="w-full h-full" src={`https://www.youtube.com/embed/${videoId}`} />
                </div>
              </div>
            )}
          </div>
          <div className="space-y-4">
            <select 
              value={gradeId}
              onChange={e => setGradeId(e.target.value)}
              className="w-full bg-slate-50 border-none rounded-2xl px-4 py-3 focus:ring-2 focus:ring-brand"
            >
              <option value="">اختر الصف</option>
              {grades.map((g:any) => <option key={g.id} value={g.id}>{g.nameAr}</option>)}
            </select>
            <select 
              value={newLesson.subjectId}
              onChange={e => setNewLesson({...newLesson, subjectId: e.target.value})}
              disabled={!gradeId}
              className="w-full bg-slate-50 border-none rounded-2xl px-4 py-3 focus:ring-2 focus:ring-brand disabled:opacity-50"
            >
              <option value="">اختر المادة</option>
              {subjects.map((s:any) => <option key={s.id} value={s.id}>{s.nameAr}</option>)}
            </select>
            <button 
              onClick={handleAddLesson}
              className="w-full bg-brand text-white py-4 rounded-2xl font-black shadow-lg shadow-brand/20 hover:scale-[1.02] transition-transform"
            >
              حفظ ونشر الدرس
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

function ManageLessons({ gradeId, setGradeId, grades, subjects }: any) {
  const [selectedSubjectId, setSelectedSubjectId] = useState('');
  const { lessons } = useLessons(selectedSubjectId || undefined);

  const handleDeleteLesson = async (id: string) => {
    if (window.confirm('هل أنت متأكد من حذف هذا الدرس؟')) {
      await deleteDoc(doc(db, 'lessons', id));
    }
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <div className="flex gap-4">
        <select 
          value={gradeId}
          onChange={e => setGradeId(e.target.value)}
          className="flex-1 bg-white border border-slate-200 rounded-2xl px-4 py-3"
        >
          <option value="">اختر الصف</option>
          {grades.map((g:any) => <option key={g.id} value={g.id}>{g.nameAr}</option>)}
        </select>
        <select 
          value={selectedSubjectId}
          onChange={e => setSelectedSubjectId(e.target.value)}
          disabled={!gradeId}
          className="flex-1 bg-white border border-slate-200 rounded-2xl px-4 py-3 disabled:opacity-50"
        >
          <option value="">اختر المادة</option>
          {subjects.map((s:any) => <option key={s.id} value={s.id}>{s.nameAr}</option>)}
        </select>
      </div>

      <div className="space-y-4">
        <h3 className="font-bold">قائمة الدروس ({lessons.length})</h3>
        {lessons.length > 0 ? (
          <div className="grid gap-4">
            {lessons.map((l:any) => (
              <div key={l.id} className="bg-white p-4 rounded-2xl border border-slate-100 flex items-center justify-between group">
                <div className="flex items-center gap-4">
                  <img src={l.thumbnail} className="w-24 h-14 rounded-lg object-cover" />
                  <div>
                    <h4 className="font-bold text-slate-800">{l.title}</h4>
                    <p className="text-xs text-slate-500">Video ID: {l.youtubeId}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button className="p-2 text-slate-400 hover:text-brand hover:bg-brand-light rounded-lg transition-colors"><Edit size={18} /></button>
                  <button onClick={() => handleDeleteLesson(l.id)} className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"><Trash2 size={18} /></button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-20 bg-white rounded-3xl border border-dashed border-slate-200 text-slate-400">
            {selectedSubjectId ? "لا توجد دروس لهذه المادة بعد." : "يرجى اختيار المرحلة والمادة أولاً."}
          </div>
        )}
      </div>
    </motion.div>
  );
}

function GradeManager({ grades, selectedGrade, setSelectedGrade, subjects }: any) {
  const [newGrade, setNewGrade] = useState({ nameAr: '' });
  const [newSubject, setNewSubject] = useState({ nameAr: '', icon: '📚' });

  const handleAddGrade = async () => {
    if (!newGrade.nameAr) return;
    await addDoc(collection(db, 'grades'), newGrade);
    setNewGrade({ nameAr: '' });
  };

  const handleAddSubject = async () => {
    if (!newSubject.nameAr || !selectedGrade) return;
    await addDoc(collection(db, 'subjects'), { ...newSubject, gradeId: selectedGrade });
    setNewSubject({ nameAr: '', icon: '📚' });
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-8">
      <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm">
        <h2 className="text-xl font-black mb-4">المراحل الدراسية</h2>
        <div className="flex gap-2 p-2 bg-slate-50 rounded-2xl overflow-x-auto">
          {grades.map((g:any) => (
            <button 
              key={g.id} 
              onClick={() => setSelectedGrade(g.id)}
              className={cn("px-6 py-2 rounded-xl font-bold transition-all whitespace-nowrap", selectedGrade === g.id ? "bg-brand text-white" : "text-slate-500 hover:bg-slate-100")}
            >
              {g.nameAr}
            </button>
          ))}
          <div className="flex gap-2">
            <input 
              value={newGrade.nameAr}
              onChange={e => setNewGrade({ nameAr: e.target.value })}
              className="bg-white border rounded-xl px-4 py-1 text-sm outline-none" 
              placeholder="+ صف جديد" 
            />
            <button onClick={handleAddGrade} className="bg-slate-200 p-2 rounded-xl"><Plus size={16} /></button>
          </div>
        </div>
      </div>

      {selectedGrade && (
        <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm">
          <h2 className="text-xl font-black mb-6">المواد لهذه المرحلة</h2>
          <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-4 mb-8">
            {subjects.map((s:any) => (
              <div key={s.id} className="p-4 bg-slate-50 rounded-2xl border border-slate-100 flex items-center justify-between">
                <span className="font-bold">{s.icon} {s.nameAr}</span>
                <button className="text-slate-300 hover:text-red-500"><Trash2 size={16} /></button>
              </div>
            ))}
          </div>
          <div className="flex gap-4">
            <input value={newSubject.nameAr} onChange={e => setNewSubject({...newSubject, nameAr: e.target.value})} className="flex-1 bg-slate-50 rounded-xl px-4 py-3" placeholder="اسم المادة" />
            <button onClick={handleAddSubject} className="bg-brand text-white px-8 py-3 rounded-xl font-bold">إضافة مادة</button>
          </div>
        </div>
      )}
    </motion.div>
  );
}

function AdminSidebarItem({ active, onClick, icon, label }: any) {
  return (
    <button 
      onClick={onClick}
      className={cn(
        "w-full flex items-center gap-3 px-4 py-3 rounded-2xl font-bold transition-all",
        active ? "bg-brand text-white shadow-lg shadow-brand/10" : "text-slate-500 hover:bg-slate-100 hover:text-slate-900"
      )}
    >
      {icon}
      <span>{label}</span>
      {active && <div className="mr-auto w-1.5 h-1.5 rounded-full bg-white" />}
    </button>
  );
}

function StatCard({ label, value, icon }: any) {
  return (
    <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm flex items-center gap-4">
      <div className="w-14 h-14 rounded-2xl bg-slate-50 flex items-center justify-center text-2xl shadow-inner">
        {icon}
      </div>
      <div>
        <p className="text-3xl font-black text-slate-900 leading-none">{value}</p>
        <p className="text-slate-500 text-xs font-bold mt-1 uppercase tracking-wider">{label}</p>
      </div>
    </div>
  );
}

function CurriculumReferences({ grades, subjects, selectedGrade, setSelectedGrade }: any) {
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [existingRefs, setExistingRefs] = useState<ReferenceMaterial[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchRefs();
  }, [selectedGrade, subjectId]);

  const fetchRefs = async () => {
    setLoading(true);
    try {
      let q = query(collection(db, 'referenceMaterials'));
      if (subjectId) {
        q = query(collection(db, 'referenceMaterials'), where('subjectId', '==', subjectId));
      }
      const snap = await getDocs(q);
      setExistingRefs(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as ReferenceMaterial)));
    } finally {
      setLoading(false);
    }
  };

  const handleUpload = async () => {
    if (!file || !subjectId || !title) {
      alert('يرجى ملء جميع الحقول واختيار الملف');
      return;
    }
    setIsUploading(true);
    try {
      await processReferenceMaterial(file, subjectId, title);
      alert('تم رفع المعالجة بنجاح! جاري تحويلها إلى متجهات (Vectors)');
      setFile(null);
      setTitle('');
      fetchRefs();
    } catch (e) {
      alert('فشل الرفع والمعالجة');
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-8">
      <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm space-y-6">
        <div className="flex items-center gap-3">
          <BookOpen className="text-brand" />
          <h2 className="text-xl font-black">إدارة المراجع المعتمدة للشرح (RAG)</h2>
        </div>
        <p className="text-sm text-slate-500">هذه الملفات تستخدمها أداة "فهمني" (الذكاء الاصطناعي) كقاعدة معرفية للإجابة على الطلاب.</p>
        
        <div className="grid md:grid-cols-2 gap-4">
          <div className="space-y-4">
            <select 
              value={selectedGrade} 
              onChange={e => setSelectedGrade(e.target.value)}
              className="w-full bg-slate-50 border-none rounded-2xl px-4 py-3 focus:ring-2 focus:ring-brand"
            >
              <option value="">اختر الصف</option>
              {grades.map((g:any) => <option key={g.id} value={g.id}>{g.nameAr}</option>)}
            </select>
            <select 
              value={subjectId} 
              onChange={e => setSubjectId(e.target.value)}
              className="w-full bg-slate-50 border-none rounded-2xl px-4 py-3 focus:ring-2 focus:ring-brand disabled:opacity-50"
              disabled={!selectedGrade}
            >
              <option value="">اختر المادة</option>
              {subjects.map((s:any) => <option key={s.id} value={s.id}>{s.nameAr}</option>)}
            </select>
            <input 
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="اسم المرجع (مثلاً: ملخص الفيزياء - الوحدة الأولى)" 
              className="w-full bg-slate-50 border-none rounded-2xl px-4 py-3 focus:ring-2 focus:ring-brand"
            />
          </div>
          <div className="border-2 border-dashed border-slate-200 rounded-3xl p-8 flex flex-col items-center justify-center text-center space-y-4 hover:border-brand transition-colors relative h-full">
            <Upload className="text-slate-300" size={48} />
            {file ? (
              <div className="text-brand font-bold">{file.name}</div>
            ) : (
              <div className="text-slate-400">اسحب ملف PDF هنا أو انقر للإختيار</div>
            )}
            <input 
              type="file" 
              accept=".pdf"
              onChange={e => setFile(e.target.files?.[0] || null)}
              className="absolute inset-0 opacity-0 cursor-pointer"
            />
          </div>
        </div>
        
        <button 
          onClick={handleUpload}
          disabled={isUploading || !file || !subjectId}
          className="w-full bg-brand text-white py-4 rounded-2xl font-black shadow-lg shadow-brand/20 hover:scale-[1.02] transition-transform disabled:opacity-50 disabled:scale-100 flex items-center justify-center gap-2"
        >
          {isUploading ? <><Loader2 className="animate-spin" /> جاري الرفع والمعالجة (OCR + Embedding)...</> : <>بدء معالجة المرجع</>}
        </button>
      </div>

      <div className="space-y-4">
        <h3 className="font-bold">المراجع المرفوعة ({existingRefs.length})</h3>
        <div className="grid gap-4">
          {loading ? <div className="text-center py-10">جاري التحميل...</div> : existingRefs.map(ref => (
            <div key={ref.id} className="bg-white p-4 rounded-2xl border border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 bg-slate-50 rounded-xl flex items-center justify-center text-brand">
                  <FileText size={20} />
                </div>
                <div>
                  <h4 className="font-bold">{ref.title}</h4>
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span>{ref.fileName}</span>
                    <span className="w-1 h-1 rounded-full bg-slate-300"></span>
                    <span className={cn("px-2 py-0.5 rounded-full text-[10px] font-bold uppercase", 
                      ref.status === 'ready' ? "bg-green-100 text-green-700" : "bg-yellow-100 text-yellow-700")}>
                      {ref.status === 'ready' ? "جاهز للاستخدام" : "جاري المعالجة"}
                    </span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <a href={ref.fileUrl} target="_blank" className="p-2 text-slate-400 hover:text-brand hover:bg-brand-light rounded-lg transition-colors"><ExternalLink size={18} /></a>
                <button className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"><Trash2 size={18} /></button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </motion.div>
  );
}

function ExamArchives({ grades, subjects, selectedGrade, setSelectedGrade }: any) {
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [year, setYear] = useState('');
  const [session, setSession] = useState('الدور الأول');
  const [isUploading, setIsUploading] = useState(false);
  const [archives, setArchives] = useState<ExamArchive[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchArchives();
  }, [selectedGrade, subjectId]);

  const fetchArchives = async () => {
    setLoading(true);
    try {
      let q = query(collection(db, 'examArchives'));
      if (subjectId) q = query(collection(db, 'examArchives'), where('subjectId', '==', subjectId));
      const snap = await getDocs(q);
      setArchives(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as ExamArchive)));
    } finally {
      setLoading(false);
    }
  };

  const handleUpload = async () => {
    if (!file || !subjectId || !year || !title) {
      alert('يرجى ملء جميع الحقول');
      return;
    }
    setIsUploading(true);
    try {
      const storageRef = ref(storage, `exams/${subjectId}/${year}_${file.name}`);
      const uploadResult = await uploadBytes(storageRef, file);
      const url = await getDownloadURL(uploadResult.ref);

      await addDoc(collection(db, 'examArchives'), {
        title,
        subjectId,
        year,
        session,
        fileUrl: url,
        createdAt: new Date().toISOString()
      });

      alert('تم الرفع للأرشيف بنجاح');
      setFile(null);
      setTitle('');
      fetchArchives();
    } catch (e) {
      alert('فشل الرفع');
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-8">
      <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm space-y-6">
        <div className="flex items-center gap-3">
          <Archive className="text-purple-500" />
          <h2 className="text-xl font-black">أرشيف الامتحانات الوزارية السابقة</h2>
        </div>
        
        <div className="grid md:grid-cols-2 gap-4">
          <div className="space-y-4">
            <select value={selectedGrade} onChange={e => setSelectedGrade(e.target.value)} className="w-full bg-slate-50 border-none rounded-2xl px-4 py-3 focus:ring-2 focus:ring-brand">
              <option value="">اختر الصف</option>
              {grades.map((g:any) => <option key={g.id} value={g.id}>{g.nameAr}</option>)}
            </select>
            <select value={subjectId} onChange={e => setSubjectId(e.target.value)} className="w-full bg-slate-50 border-none rounded-2xl px-4 py-3 focus:ring-2 focus:ring-brand disabled:opacity-50" disabled={!selectedGrade}>
              <option value="">اختر المادة</option>
              {subjects.map((s:any) => <option key={s.id} value={s.id}>{s.nameAr}</option>)}
            </select>
            <div className="flex gap-2">
              <input value={year} onChange={e => setYear(e.target.value)} placeholder="السنة (مثلاً: 2023)" className="flex-1 bg-slate-50 border-none rounded-2xl px-4 py-3 focus:ring-2 focus:ring-brand" />
              <select value={session} onChange={e => setSession(e.target.value)} className="flex-1 bg-slate-50 border-none rounded-2xl px-4 py-3 focus:ring-2 focus:ring-brand">
                <option value="الدور الأول">الدور الأول</option>
                <option value="الدور الثاني">الدور الثاني</option>
              </select>
            </div>
            <input value={title} onChange={e => setTitle(e.target.value)} placeholder="عنوان الملف (اختياري)" className="w-full bg-slate-50 border-none rounded-2xl px-4 py-3 focus:ring-2 focus:ring-brand" />
          </div>
          <div className="border-2 border-dashed border-slate-200 rounded-3xl p-8 flex flex-col items-center justify-center text-center space-y-4 hover:border-brand transition-colors relative h-full">
            <Upload className="text-slate-300" size={48} />
            {file ? <div className="text-brand font-bold">{file.name}</div> : <div className="text-slate-400">ملف الامتحان (PDF)</div>}
            <input type="file" accept=".pdf" onChange={e => setFile(e.target.files?.[0] || null)} className="absolute inset-0 opacity-0 cursor-pointer" />
          </div>
        </div>
        
        <button onClick={handleUpload} disabled={isUploading || !file || !subjectId} className="w-full bg-purple-600 text-white py-4 rounded-2xl font-black shadow-lg shadow-purple-600/20 hover:scale-[1.02] transition-transform disabled:opacity-50 disabled:scale-100">
          {isUploading ? "جاري الرفع..." : "حفظ في الأرشيف"}
        </button>
      </div>

      <div className="space-y-4">
        <h3 className="font-bold">أرشيف الامتحانات ({archives.length})</h3>
        <div className="grid gap-4">
          {loading ? <div className="text-center py-10">جاري التحميل...</div> : archives.map(arc => (
            <div key={arc.id} className="bg-white p-4 rounded-2xl border border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 bg-purple-50 rounded-xl flex items-center justify-center text-purple-600">
                  <Archive size={20} />
                </div>
                <div>
                  <h4 className="font-bold">{arc.title || `${arc.year} - ${arc.session}`}</h4>
                  <p className="text-xs text-slate-500 uppercase tracking-wider">{arc.year} • {arc.session}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <a href={arc.fileUrl} target="_blank" className="p-2 text-slate-400 hover:text-brand hover:bg-brand-light rounded-lg transition-colors"><ExternalLink size={18} /></a>
                <button className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"><Trash2 size={18} /></button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </motion.div>
  );
}
