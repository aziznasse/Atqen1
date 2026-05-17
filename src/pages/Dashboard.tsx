import React from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useEnrollments, useSubjects, useLessons } from '../hooks/useLMSData';
import { Flame, Star, Book, ChevronLeft, Play, Award } from 'lucide-react';
import { motion } from 'motion/react';
import { Link } from 'react-router-dom';
import { cn } from '../lib/utils';

export default function Dashboard() {
  const { profile } = useAuth();
  const { subjects } = useSubjects(profile?.gradeId);
  const { enrollments } = useEnrollments(profile?.uid);
  const { lessons } = useLessons();

  const latestLessons = [...lessons]
    .sort((a: any, b: any) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime())
    .slice(0, 3);

  const getSubjectProgress = (subjectId: string) => {
    const enrollment = enrollments.find(e => e.subjectId === subjectId);
    return enrollment?.progress || 0;
  };

  return (
    <div className="space-y-8">
      {/* Header Section */}
      <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 mb-2">أهلاً بك، {profile?.displayName} نورت المكان </h1>
          <p className="text-slate-500">تابع تقدمك واستكمل دروسك اليوم.</p>
        </div>
        
        <div className="flex items-center gap-3">
          <StatCard 
            icon={<Flame className="text-orange-500" />} 
            label="سلسلة أيام" 
            value={profile?.streakCount || 0} 
            color="bg-orange-50"
          />
          <StatCard 
            icon={<Star className="text-amber-500" />} 
            label="النقاط" 
            value={profile?.points || 0} 
            color="bg-amber-50"
          />
        </div>
      </header>

      {/* Main Grid */}
      <div className="grid lg:grid-cols-3 gap-8">
        
        {/* Course Progress */}
        <div className="lg:col-span-2 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold flex items-center gap-2">
              <Book className="text-brand" size={20} />
              موادي الدراسية
            </h2>
            <Link to="/courses" className="text-brand text-sm font-semibold hover:underline">عرض الكل</Link>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            {subjects.length > 0 ? subjects.map(subject => (
              <SubjectProgressCard 
                key={subject.id}
                subject={subject}
                progress={getSubjectProgress(subject.id)}
              />
            )) : (
              <div className="col-span-2 p-12 bg-white rounded-3xl border border-dashed border-slate-300 text-center text-slate-500">
                لا توجد مواد مضافة بعد لمرحلتك الدراسية.
              </div>
            )}
          </div>

          {latestLessons.length > 0 && (
            <div className="space-y-4 pt-4">
              <h2 className="text-xl font-bold flex items-center gap-2">
                <Play className="text-brand" size={20} />
                أحدث الدروس المضافة
              </h2>
              <div className="grid sm:grid-cols-3 gap-4">
                {latestLessons.map((lesson: any) => (
                  <Link 
                    key={lesson.id} 
                    to={`/lesson/${lesson.id}`}
                    className="group bg-white rounded-2xl border border-slate-100 overflow-hidden shadow-sm hover:shadow-md transition-all"
                  >
                    <div className="aspect-video relative overflow-hidden">
                      <img src={lesson.thumbnail} alt="" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                      <div className="absolute inset-0 bg-black/20 group-hover:bg-black/0 transition-colors" />
                    </div>
                    <div className="p-3">
                      <h3 className="font-bold text-sm text-slate-800 line-clamp-1">{lesson.title}</h3>
                      <p className="text-[10px] text-slate-500 mt-1">{new Date(lesson.createdAt).toLocaleDateString('ar-YE')}</p>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Sidebar Context */}
        <div className="space-y-6">
          <h2 className="text-xl font-bold">توصيات ذكية</h2>
          <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm space-y-4">
            <p className="text-sm text-slate-600 leading-relaxed italic">
              "ابدأ يومك بمراجعة سريعة للدروس السابقة، ثم انتقل إلى درس جديد لتعزيز فهمك. الاستمرارية هي مفتاح النجاح!"
            </p>
            <Link to="/courses" className="block">
            <div className="p-4 bg-brand-light rounded-2xl flex items-center gap-3">
             
              <div className="w-10 h-10 bg-brand rounded-xl flex items-center justify-center text-white">
                <Play size={18} fill="currentColor" />
              </div>
              <div className="flex-1">
                
                <p className="text-sm font-bold text-slate-900">هيا نتعلم </p>
               
              
             
                <p className="text-xs text-slate-500">   </p>
              
              </div>
              <ChevronLeft size={18} className="text-slate-400" />
           
            </div> </Link>
          </div>

          <div className="bg-gradient-to-br from-brand to-brand-dark rounded-3xl p-6 text-white overflow-hidden relative">
            <div className="relative z-10">
              <h3 className="font-bold text-lg mb-2">استعد للوزاري</h3>
              <p className="text-blue-100 text-sm mb-4">اختبر نفسك بنماذج امتحانات حقيقية للأعوام السابقة.</p>
              <Link to="/exams" className="inline-block px-4 py-2 bg-white text-brand rounded-xl text-sm font-bold shadow-lg">
                بدء الاختبار
              </Link>
            </div>
            <Award className="absolute -bottom-4 -left-4 w-32 h-32 text-white/10 rotate-12" />
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({ icon, label, value, color }: { icon: React.ReactNode, label: string, value: number, color: string }) {
  return (
    <div className={cn("px-4 py-3 rounded-2xl flex items-center gap-3 border border-slate-100 shadow-sm bg-white")}>
      <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center", color)}>
        {icon}
      </div>
      <div>
        <p className="text-2xl font-bold leading-none">{value}</p>
        <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold mt-1">{label}</p>
      </div>
    </div>
  );
}

function SubjectProgressCard({ subject, progress }: { subject: any, progress: number }) {
  return (
    <motion.div 
      whileHover={{ scale: 1.02 }}
      className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm"
    >
      <div className="flex items-center gap-4 mb-4">
        <div className="w-12 h-12 rounded-2xl bg-slate-50 flex items-center justify-center text-2xl">
          {subject.icon || '📚'}
        </div>
        <div className="flex-1">
          <h3 className="font-bold text-slate-900">{subject.nameAr}</h3>
          <p className="text-xs text-slate-500">إنجاز: {progress}%</p>
        </div>
      </div>
      <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
        <motion.div 
          initial={{ width: 0 }}
          animate={{ width: `${progress}%` }}
          className="h-full bg-brand rounded-full"
        />
      </div>
    </motion.div>
  );
}
