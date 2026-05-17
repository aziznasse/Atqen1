import React from 'react';
import { useNavigate } from 'react-router-dom';
import { LogIn, GraduationCap, Brain, Trophy, ShieldCheck } from 'lucide-react';
import { signInWithGoogle } from '../lib/firebase';
import { useAuth } from '../contexts/AuthContext';
import { motion } from 'motion/react';

export default function LandingPage() {
  const navigate = useNavigate();
  const { user, isAdmin } = useAuth();

  React.useEffect(() => {
    if (user) {
      navigate(isAdmin ? '/admin-dashboard' : '/');
    }
  }, [user, isAdmin, navigate]);

  const handleLogin = async () => {
    try {
      await signInWithGoogle();
    } catch (error) {
      console.error(error);
    }
  };

  const handleAdminLoginStub = () => {
    // For demo, we still use Google Login but in a real enterprise setup 
    // we would use email/password for admins.
    // I will show a toast/alert or just use the same login and ensure Firestore role is set.
    handleLogin();
  };

  return (
    <div
     
    >
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-3xl"
      >
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-brand-light text-brand font-semibold text-sm mb-6">
          <GraduationCap size={18} />
          منصة اتقِن - رفيقك نحو النجاح في الوزاري
        </div>
        
        <h1 className="text-5xl md:text-6xl font-extrabold text-slate-900 mb-6 leading-tight">
          استعد لاختباراتك <span className="text-brand">بذكاء</span> وبساطة
        </h1>
        
        <p className="text-xl text-slate-600 mb-10 max-w-2xl mx-auto">
          أول منصة تعليمية يمنية مدعومة بالذكاء الاصطناعي مخصصة لطلاب  الثانوية . دروس، اختبارات، ومساعد ذكي معك على مدار الساعة.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <button
            onClick={handleLogin}
            className="flex items-center gap-3 px-8 py-4 bg-brand text-white rounded-2xl font-bold text-lg hover:bg-brand-dark transition-all transform hover:scale-105 shadow-xl shadow-brand/20"
          >
            <LogIn size={22} />
             هيا نتعلم 
          </button>
         
        </div>
      </motion.div>

      <div className="grid md:grid-cols-3 gap-8 mt-24 max-w-6xl w-full">
        <FeatureCard 
          icon={<Brain className="text-purple-600" />}
          title="ذكاء اصطناعي"
          description="توليد تلقائي للاختبارات من الدروس، ومساعد ذكي لشرح الأفكار الصعبة."
        />
        <FeatureCard 
          icon={<Trophy className="text-amber-500" />}
          title="نظام تحفيزي"
          description="نقاط، أوسمة، ولوحة صدارة للمنافسة مع زملائك من كل أنحاء اليمن."
        />
        <FeatureCard 
          icon={<ShieldCheck className="text-green-600" />}
          title="نماذج وزارية"
          description="محاكاة حقيقية للاختبارات الوزارية مع تصحيح تلقائي وتحليل للأداء."
        />
      </div>
    </div>
  );
}

function FeatureCard({ icon, title, description }: { icon: React.ReactNode, title: string, description: string }) {
  return (
    <motion.div 
      whileHover={{ y: -5 }}
      className="p-8 bg-white rounded-3xl border border-slate-100 shadow-sm text-right"
    >
      <div className="w-12 h-12 rounded-2xl bg-slate-50 flex items-center justify-center mb-6">
        {icon}
      </div>
      <h3 className="text-xl font-bold mb-3">{title}</h3>
      <p className="text-slate-500 leading-relaxed">{description}</p>
    </motion.div>
  );
}
