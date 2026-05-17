import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useGrades, useSubjects, useLessons } from '../hooks/useLMSData';
import { ChevronDown, Play, FileText, CheckCircle2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';

export default function CourseExplorer() {
  const { profile } = useAuth();
  const { grades } = useGrades();
  const { subjects } = useSubjects(profile?.gradeId);
  const [selectedSubject, setSelectedSubject] = useState<string | null>(null);
  const { lessons } = useLessons(selectedSubject || undefined);

  return (
    <div className="space-y-8">
      <header className="text-center max-w-2xl mx-auto py-8">
        <h1 className="text-3xl font-bold mb-4">استكشف المنهج الدراسي</h1>
        <p className="text-slate-600">اختر المادة والدرس الذي تريد تعلمه اليوم بذكاء.</p>
      </header>

      {/* Subject Filter */}
      <div className="flex flex-wrap items-center justify-center gap-3">
        {subjects.map(subject => (
          <button
            key={subject.id}
            onClick={() => setSelectedSubject(subject.id)}
            className={`px-6 py-3 rounded-2xl font-bold transition-all ${
              selectedSubject === subject.id 
              ? 'bg-brand text-white shadow-lg shadow-brand/20' 
              : 'bg-white text-slate-600 border border-slate-200 hover:border-brand/50'
            }`}
          >
            {subject.nameAr}
          </button>
        ))}
      </div>

      {/* Lesson List */}
      <div className="max-w-4xl mx-auto space-y-4">
        {selectedSubject ? (
          lessons.length > 0 ? (
            lessons.map((lesson, index) => (
              <LessonListItem key={lesson.id} lesson={lesson} index={index + 1} />
            ))
          ) : (
            <div className="text-center py-12 text-slate-400">لا توجد دروس مضافة لهذا القسم بعد.</div>
          )
        ) : (
          <div className="text-center py-12 text-slate-400 font-bold">يرجى اختيار مادة لعرض الدروس.</div>
        )}
      </div>
    </div>
  );
}

function LessonListItem({ lesson, index }: { lesson: any, index: number }) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="bg-white rounded-3xl border border-slate-100 overflow-hidden shadow-sm">
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between p-4 sm:p-6 hover:bg-slate-50 transition-colors"
      >
        <div className="flex items-center gap-4">
          <div className="hidden sm:flex w-10 h-10 rounded-xl bg-slate-100 items-center justify-center text-slate-500 font-bold">
            {index}
          </div>
          {lesson.thumbnail && (
            <div className="w-24 h-14 rounded-xl overflow-hidden shadow-sm border border-slate-100 shrink-0">
              <img src={lesson.thumbnail} alt="" className="w-full h-full object-cover" />
            </div>
          )}
          <div className="text-right">
            <h3 className="font-bold text-slate-900 group-hover:text-brand transition-colors">{lesson.title}</h3>
            <p className="text-xs text-slate-500 line-clamp-1">{lesson.description}</p>
          </div>
        </div>
        <ChevronDown className={`text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="border-t border-slate-50 bg-slate-50/50 p-6"
          >
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-6">
                <div className="flex items-center gap-2 text-sm text-slate-600">
                  <Play size={16} className="text-brand" />
                  <span>فيديو تعليمي</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-slate-600">
                  <FileText size={16} className="text-brand" />
                  <span>اختبار تقييمي</span>
                </div>
              </div>
              <Link 
                to={`/lesson/${lesson.id}`}
                className="px-6 py-2 bg-brand text-white rounded-xl font-bold hover:bg-brand-dark transition-colors"
              >
                ابدأ الدرس
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
