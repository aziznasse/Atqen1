import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Calendar, Clock, Book, ChevronRight, ChevronLeft, Loader2, Save, Trash2, CheckCircle2, AlertCircle } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useSubjects } from '../hooks/useLMSData';
import { generateStudyPlanWithAI } from '../services/plannerService';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { collection, addDoc, serverTimestamp, query, where, getDocs, deleteDoc, doc } from 'firebase/firestore';
import { DailySchedule, StudyPlan, Subject } from '../types';
import { cn } from '../lib/utils';
import { format, addDays, isSameDay, parseISO } from 'date-fns';
import { ar } from 'date-fns/locale';

type Step = 'dates' | 'preferences' | 'subjects' | 'generating' | 'result';

export default function StudyPlanner() {
  const { user, profile } = useAuth();
  const { subjects, loading: subjectsLoading } = useSubjects(profile?.gradeId);
  const [step, setStep] = useState<Step>('dates');
  const [existingPlans, setExistingPlans] = useState<StudyPlan[]>([]);
  const [loadingPlans, setLoadingPlans] = useState(true);

  // Form State
  const [startDate, setStartDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [endDate, setEndDate] = useState(format(addDays(new Date(), 30), 'yyyy-MM-dd'));
  const [dailyHours, setDailyHours] = useState(4);
  const [blackoutDates, setBlackoutDates] = useState<string[]>([]);
  const [selectedSubjectIds, setSelectedSubjectIds] = useState<string[]>([]);
  
  // Result State
  const [generatedSchedule, setGeneratedSchedule] = useState<DailySchedule[] | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchExistingPlans();
  }, [user]);

  const fetchExistingPlans = async () => {
    if (!user) return;
    try {
      const q = query(collection(db, 'studyPlans'), where('userId', '==', user.uid));
      const snapshot = await getDocs(q);
      setExistingPlans(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as StudyPlan)));
    } catch (e) {
      handleFirestoreError(e, OperationType.GET, 'studyPlans');
    } finally {
      setLoadingPlans(false);
    }
  };

  const handleGenerate = async () => {
    if (selectedSubjectIds.length === 0) {
      setError('يرجى اختيار مادة واحدة على الأقل');
      return;
    }
    
    setStep('generating');
    setIsGenerating(true);
    setError(null);
    
    try {
      const schedule = await generateStudyPlanWithAI(
        user!.uid,
        startDate,
        endDate,
        dailyHours,
        blackoutDates,
        selectedSubjectIds
      );
      setGeneratedSchedule(schedule);
      setStep('result');
    } catch (err: any) {
      setError(err.message || 'فشل توليد الخطة الدراسية');
      setStep('subjects');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSavePlan = async () => {
    if (!generatedSchedule || !user) return;
    
    try {
      const plan: Omit<StudyPlan, 'id'> = {
        userId: user.uid,
        startDate,
        endDate,
        dailyHours,
        blackoutDates,
        selectedSubjects: selectedSubjectIds.map(id => subjects.find(s => s.id === id)?.nameAr || id),
        schedule: generatedSchedule,
        createdAt: new Date().toISOString()
      };
      
      await addDoc(collection(db, 'studyPlans'), {
        ...plan,
        createdAt: serverTimestamp()
      });
      
      alert('تم حفظ الخطة بنجاح!');
      fetchExistingPlans();
      setStep('dates');
      setGeneratedSchedule(null);
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, 'studyPlans');
    }
  };

  const deletePlan = async (id: string) => {
    if (!confirm('هل أنت متأكد من حذف هذه الخطة؟')) return;
    try {
      await deleteDoc(doc(db, 'studyPlans', id));
      fetchExistingPlans();
    } catch (e) {
      handleFirestoreError(e, OperationType.DELETE, 'studyPlans');
    }
  };

  const toggleBlackoutDate = (dateStr: string) => {
    setBlackoutDates(prev => 
      prev.includes(dateStr) ? prev.filter(d => d !== dateStr) : [...prev, dateStr]
    );
  };

  const toggleSubject = (id: string) => {
    setSelectedSubjectIds(prev => 
      prev.includes(id) ? prev.filter(s => s !== id) : [...prev, id]
    );
  };

  return (
    <div className="max-w-4xl mx-auto py-8 px-4" dir="rtl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900 mb-2">مخطط المذاكرة الذكي</h1>
        <p className="text-slate-600">أنشئ خطة دراسية مخصصة لك باستخدام الذكاء الاصطناعي لتغطية المنهج الدراسي بكفاءة.</p>
      </div>

      <AnimatePresence mode="wait">
        {step === 'dates' && (
          <motion.div
            key="dates"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="bg-white p-8 rounded-2xl shadow-sm border border-slate-200"
          >
            <div className="flex items-center gap-3 mb-6">
              <div className="bg-brand-light p-2 rounded-lg text-brand">
                <Calendar size={24} />
              </div>
              <h2 className="text-xl font-bold">تحديد النطاق الزمني</h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">تاريخ البدء</label>
                <input 
                  type="date" 
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full p-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand focus:border-brand outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">تاريخ الانتهاء (موعد الامتحانات)</label>
                <input 
                  type="date" 
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full p-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand focus:border-brand outline-none"
                />
              </div>
            </div>

            {existingPlans.length > 0 && (
              <div className="mb-8">
                <h3 className="text-sm font-semibold text-slate-500 mb-4 uppercase tracking-wider">خططك الحالية</h3>
                <div className="space-y-3">
                  {existingPlans.map(plan => (
                    <div key={plan.id} className="flex items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-100">
                      <div>
                        <p className="font-bold">خطة {plan.selectedSubjects.join(' و ')}</p>
                        <p className="text-xs text-slate-500">من {plan.startDate} إلى {plan.endDate}</p>
                      </div>
                      <button 
                        onClick={() => deletePlan(plan.id!)}
                        className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex justify-end">
              <button 
                onClick={() => setStep('preferences')}
                className="flex items-center gap-2 bg-brand text-white px-6 py-3 rounded-xl font-bold hover:bg-brand-dark transition-all"
              >
                المتابعة
                <ChevronLeft size={20} />
              </button>
            </div>
          </motion.div>
        )}

        {step === 'preferences' && (
          <motion.div
            key="preferences"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="bg-white p-8 rounded-2xl shadow-sm border border-slate-200"
          >
            <div className="flex items-center gap-3 mb-6">
              <div className="bg-brand-light p-2 rounded-lg text-brand">
                <Clock size={24} />
              </div>
              <h2 className="text-xl font-bold">تفضيلات المذاكرة</h2>
            </div>

            <div className="mb-8">
              <label className="block text-sm font-medium text-slate-700 mb-2">
                ساعات المذاكرة اليومية: <span className="text-brand font-bold">{dailyHours} ساعات</span>
              </label>
              <input 
                type="range" 
                min="1" 
                max="12" 
                value={dailyHours}
                onChange={(e) => setDailyHours(parseInt(e.target.value))}
                className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-brand"
              />
              <div className="flex justify-between text-xs text-slate-400 mt-2">
                <span>1 ساعة</span>
                <span>12 ساعة</span>
              </div>
            </div>

            <div className="mb-8">
              <label className="block text-sm font-medium text-slate-700 mb-4">أيام الاستثناء (أيام لا تستطيع المذاكرة فيها)</label>
              <div className="grid grid-cols-7 gap-2">
                {/* Simplified calendar for blackout selection - next 14 days for demo */}
                {Array.from({ length: 21 }).map((_, i) => {
                  const date = addDays(new Date(), i);
                  const dateStr = format(date, 'yyyy-MM-dd');
                  const isSelected = blackoutDates.includes(dateStr);
                  const isFriday = date.getDay() === 5;
                  
                  return (
                    <button
                      key={dateStr}
                      onClick={() => toggleBlackoutDate(dateStr)}
                      className={cn(
                        "p-2 rounded-lg text-center text-xs transition-all border",
                        isSelected 
                          ? "bg-red-100 border-red-200 text-red-700 font-bold" 
                          : isFriday 
                            ? "bg-slate-50 border-slate-200 text-slate-600"
                            : "bg-white border-slate-100 text-slate-800 hover:border-brand"
                      )}
                    >
                      <div className="opacity-50">{format(date, 'EEE', { locale: ar })}</div>
                      <div>{format(date, 'd')}</div>
                    </button>
                  );
                })}
              </div>
              <p className="text-xs text-slate-500 mt-3">انقر على الأيام التي ترغب في استثنائها من الجدول (مثلاً أيام الجمعة أو المناسبات).</p>
            </div>

            <div className="flex justify-between mt-8">
              <button 
                onClick={() => setStep('dates')}
                className="flex items-center gap-2 text-slate-600 px-6 py-3 font-bold hover:text-slate-900"
              >
                <ChevronRight size={20} />
                رجوع
              </button>
              <button 
                onClick={() => setStep('subjects')}
                className="flex items-center gap-2 bg-brand text-white px-6 py-3 rounded-xl font-bold hover:bg-brand-dark transition-all"
              >
                تحديد المواد
                <ChevronLeft size={20} />
              </button>
            </div>
          </motion.div>
        )}

        {step === 'subjects' && (
          <motion.div
            key="subjects"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="bg-white p-8 rounded-2xl shadow-sm border border-slate-200"
          >
            <div className="flex items-center gap-3 mb-6">
              <div className="bg-brand-light p-2 rounded-lg text-brand">
                <Book size={24} />
              </div>
              <h2 className="text-xl font-bold">اختيار المواد</h2>
            </div>

            {error && (
              <div className="mb-6 p-4 bg-red-50 border border-red-100 rounded-xl flex items-center gap-3 text-red-700 text-sm font-medium">
                <AlertCircle size={18} />
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
              {subjectsLoading ? (
                <div className="col-span-full py-12 flex justify-center">
                  <Loader2 className="animate-spin text-brand" size={32} />
                </div>
              ) : subjects.map(subject => (
                <button
                  key={subject.id}
                  onClick={() => toggleSubject(subject.id)}
                  className={cn(
                    "flex items-center justify-between p-4 rounded-xl border-2 transition-all text-right",
                    selectedSubjectIds.includes(subject.id)
                      ? "border-brand bg-brand-light text-brand shadow-sm"
                      : "border-slate-100 bg-white hover:border-slate-200 text-slate-700"
                  )}
                >
                  <div className="flex items-center gap-3">
                    <div className={cn(
                      "w-10 h-10 rounded-full flex items-center justify-center",
                      selectedSubjectIds.includes(subject.id) ? "bg-brand text-white" : "bg-slate-100 text-slate-500"
                    )}>
                      {subject.icon ? <span className="text-xl">{subject.icon}</span> : <Book size={20} />}
                    </div>
                    <span className="font-bold">{subject.nameAr}</span>
                  </div>
                  {selectedSubjectIds.includes(subject.id) && <CheckCircle2 size={20} />}
                </button>
              ))}
            </div>

            <div className="flex justify-between mt-8">
              <button 
                onClick={() => setStep('preferences')}
                className="flex items-center gap-2 text-slate-600 px-6 py-3 font-bold hover:text-slate-900"
              >
                <ChevronRight size={20} />
                رجوع
              </button>
              <button 
                onClick={handleGenerate}
                disabled={isGenerating || selectedSubjectIds.length === 0}
                className="flex items-center gap-2 bg-brand text-white px-8 py-3 rounded-xl font-bold hover:bg-brand-dark transition-all disabled:opacity-50 disabled:cursor-not-allowed group"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="animate-spin" size={20} />
                    جاري التوليد...
                  </>
                ) : (
                  <>
                    إنشاء الخطة بالذكاء الاصطناعي
                    <motion.span animate={{ x: [0, -5, 0] }} transition={{ repeat: Infinity, duration: 1.5 }}>
                      <ChevronLeft size={20} />
                    </motion.span>
                  </>
                )}
              </button>
            </div>
          </motion.div>
        )}

        {step === 'generating' && (
          <motion.div
            key="generating"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex flex-col items-center justify-center py-20 text-center"
          >
            <div className="relative mb-8">
              <motion.div 
                animate={{ rotate: 360 }}
                transition={{ duration: 10, repeat: Infinity, ease: "linear" }}
                className="w-32 h-32 rounded-full border-4 border-slate-100 border-t-brand"
              />
              <div className="absolute inset-0 flex items-center justify-center">
                <Book className="text-brand" size={40} />
              </div>
            </div>
            <h2 className="text-2xl font-bold mb-4">جاري تحليل المنهج وتوليد الخطط...</h2>
            <div className="space-y-2 max-w-sm">
              <p className="text-slate-500 animate-pulse">نحن نحسب الساعات المطلوبة لكل مادة...</p>
              <p className="text-slate-400 text-sm">نراعي أيام الإجازة التي حددتها.</p>
              <p className="text-slate-400 text-sm italic">"الذكاء الاصطناعي يقوم بتوزيع الدروس بشكل منطقي"</p>
            </div>
          </motion.div>
        )}

        {step === 'result' && generatedSchedule && (
          <motion.div
            key="result"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
          >
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold mb-1">خطتك الدراسية المقترحة</h2>
                <p className="text-sm text-slate-500">تم توزيع المنهج بنجاح على {generatedSchedule.length} يوماً دراسياً.</p>
              </div>
              <div className="flex gap-3">
                <button 
                  onClick={() => setStep('subjects')}
                  className="px-4 py-2 text-slate-600 font-bold hover:bg-slate-50 rounded-xl transition-colors"
                >
                  إعادة المحاولة
                </button>
                <button 
                  onClick={handleSavePlan}
                  className="flex items-center gap-2 bg-green-600 text-white px-6 py-2 rounded-xl font-bold hover:bg-green-700 transition-all shadow-md active:scale-95"
                >
                  <Save size={18} />
                  حفظ الخطة
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {generatedSchedule.map((day, idx) => (
                <motion.div
                  key={idx}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.05 }}
                  className="bg-white p-6 rounded-2xl border border-slate-100 hover:border-brand-light transition-colors group"
                >
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-400 group-hover:text-brand transition-colors">
                      {day.dayLabel}
                    </span>
                    <span className="text-sm font-semibold text-slate-600 py-1 px-3 bg-slate-50 rounded-full">
                      {day.date}
                    </span>
                  </div>
                  <div className="space-y-3">
                    {day.tasks.map((task, tidx) => (
                      <div key={tidx} className="bg-slate-50 p-3 rounded-xl flex items-start gap-3">
                        <div className="mt-1 bg-white p-1.5 rounded-lg shadow-sm">
                          <CheckCircle2 size={16} className="text-brand" />
                        </div>
                        <div>
                          <p className="text-xs font-bold text-brand mb-1">{task.subject}</p>
                          <p className="text-sm font-medium text-slate-800">{task.topic}</p>
                          <p className="text-[10px] text-slate-400 mt-1 flex items-center gap-1">
                            <Clock size={10} />
                            {task.duration}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
