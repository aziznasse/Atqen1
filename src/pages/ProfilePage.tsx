import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useGrades, useEnrollments } from '../hooks/useLMSData';
import { doc, updateDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { Trophy, Award, Target, Calendar, User as UserIcon, BookOpen, ChevronLeft } from 'lucide-react';
import { motion } from 'motion/react';
import { formatDate } from '../lib/utils';
import { UserRole } from '../types';

export default function ProfilePage() {
  const { profile, user } = useAuth();
  const { grades } = useGrades();
  const { enrollments } = useEnrollments(profile?.uid);
  const [updating, setUpdating] = useState(false);

  const handleUpdateGrade = async (gradeId: string) => {
    if (!profile) return;
    setUpdating(true);
    try {
      await updateDoc(doc(db, 'users', profile.uid), { gradeId });
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, `users/${profile.uid}`);
    } finally {
      setUpdating(false);
    }
  };

  if (!profile) return null;

  return (
    <div className="max-w-6xl mx-auto space-y-12 pb-20">
      
      {/* Hero Section */}
      <div className="relative h-58 bg-gradient-to-br from-brand to-brand-dark rounded-3xl overflow-hidden shadow-xl">
        <div className="absolute top-0 right-0 w-full h-full opacity-10 pointer-events-none">
          
                    <BookOpen className="w-64 h-64 -translate-y-0 -translate-x-15 rotate-12" />

        </div>
        
        <div className="relative -bottom-12 right-12 flex items-end gap-6">
          <div className="w-32 h-32 rounded-3xl bg-white p-2 shadow-2xl border-4 border-white">
            {profile.photoURL ? (
              <img src={profile.photoURL} alt="" className="w-full h-full rounded-2xl object-cover" />
            ) : (
              <div className="w-full h-full rounded-2xl bg-brand-light text-brand flex items-center justify-center text-4xl font-black">
                {profile.displayName[0]}
              </div>
            )}
          </div>
          <div className="pb-8">
            <h1 className="text-3xl font-black text-white drop-shadow-md">{profile.displayName}</h1>
            <p className="text-blue-100 flex items-center gap-2">
              <Calendar size={14} /> عضو منذ {formatDate(profile.createdAt)}
            </p>
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-8 pt-12">
        
        {/* Left Col: Main Info */}
        <div className="lg:col-span-2 space-y-8">
          
          {/* Stats Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            <StatBox icon={<Flame color="#f97316" />} label="أطول سلسلة" value={profile.streakCount} />
            <StatBox icon={<Target color="#2563eb" />} label="الدروس المكتملة" value={enrollments.reduce((acc, curr) => acc + (curr.completedLessons?.length || 0), 0)} />
            <StatBox icon={<Trophy color="#eab308" />} label="لوحة الصدارة" value="#12" />
          </div>

          {/* Settings Section */}
          <section className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm space-y-6">
            <h3 className="text-xl font-bold border-r-4 border-brand pr-3 flex items-center gap-2">
              <UserIcon size={20} /> الإعدادات الأكاديمية
            </h3>
            
            <div className="space-y-4">
              <label className="block text-sm font-bold text-slate-700">المرحلة الدراسية الحالية</label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {grades.map(grade => (
                  <button 
                    key={grade.id}
                    onClick={() => handleUpdateGrade(grade.id)}
                    disabled={updating}
                    className={cn(
                      "px-4 py-3 rounded-xl border text-sm font-bold transition-all",
                      profile.gradeId === grade.id 
                        ? "bg-brand text-white border-brand shadow-lg" 
                        : "bg-slate-50 border-slate-200 text-slate-600 hover:border-brand/30"
                    )}
                  >
                    {grade.nameAr}
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-6 border-t border-slate-50">
              <p className="text-sm text-slate-500 mb-2">نوع الحساب: <span className="font-bold text-slate-900">{profile.role === UserRole.ADMIN ? 'مدير نظام' : 'طالب'}</span></p>
              <p className="text-sm text-slate-500">البريد الإلكتروني: <span className="font-medium text-slate-900">{profile.email}</span></p>
            </div>
          </section>
        </div>

        {/* Right Col: Gamification / Badges */}
        <div className="space-y-8">
          <section className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm">
            <h3 className="text-xl font-bold mb-6 flex items-center gap-2">
              <Award className="text-amber-500" /> إنجازاتي
            </h3>
            <div className="grid grid-cols-3 gap-4">
              <BadgeBox icon="🔥" label="البداية القوية" active />
              <BadgeBox icon="🧠" label="الذكاء الخارق" />
              <BadgeBox icon="⚡" label="سرعة البرق" active />
              <BadgeBox icon="🎯" label="دقة 100%" />
              <BadgeBox icon="👑" label="بطل الأسبوع" />
              <BadgeBox icon="🤝" label="صديق المساعد" active />
            </div>
          </section>

          <div className="bg-brand text-white p-8 rounded-3xl shadow-xl shadow-brand/20">
            <h4 className="font-black text-xl mb-2">هل تعلم؟</h4>
            <p className="text-blue-100 italic leading-relaxed">
              "الطلاب الذين يستخدمون ميزة 'المساعد الذكي' يومياً يحصلون على نتائج أفضل بنسبة 30% في الاختبارات الوزارية."
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function StatBox({ icon, label, value }: { icon: React.ReactNode, label: string, value: string | number }) {
  return (
    <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex flex-col items-center text-center">
      <div className="bg-slate-50 p-2 rounded-lg mb-2">{icon}</div>
      <p className="text-2xl font-black">{value}</p>
      <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wide">{label}</p>
    </div>
  );
}

function BadgeBox({ icon, label, active = false }: { icon: string, label: string, active?: boolean }) {
  return (
    <div className={cn(
      "flex flex-col items-center gap-2",
      !active && "opacity-30 grayscale"
    )}>
      <div className={cn(
        "w-14 h-14 rounded-full flex items-center justify-center text-2xl border-2 transition-all",
        active ? "bg-white border-brand shadow-md" : "bg-slate-100 border-slate-200"
      )}>
        {icon}
      </div>
      <span className="text-[9px] font-bold text-center leading-tight">{label}</span>
    </div>
  );
}

function Flame({ color }: { color: string }) {
  return <Award size={20} color={color} />; // Placeholder
}

function cn(...inputs: any[]) {
  return inputs.filter(Boolean).join(' ');
}
