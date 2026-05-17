import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BookOpen, LayoutDashboard, Settings, LogOut, Award } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { auth } from '../../lib/firebase';
import { cn } from '../../lib/utils';
import ss from '../../png/logo.png';



export default function Navbar() {
  const { user, profile, isAdmin, loading } = useAuth();
  const navigate = useNavigate();

  React.useEffect(() => {
    // Proactive redirect for admin users if they land on student-only pages
    const studentOnlyPaths = ['/', '/courses', '/exams'];
    if (!loading && user && isAdmin && studentOnlyPaths.includes(window.location.pathname)) {
      navigate('/admin-dashboard');
    }
  }, [user, isAdmin, loading, navigate]);

  const handleLogout = async () => {
    await auth.signOut();
    navigate('/welcome');
  };

  if (!user) return null;

  return (
    <nav id="main-nav" className="sticky top-0 z-50 bg-white border-b border-slate-200">
      <div className="container mx-auto px-4">
        <div className="flex h-16 items-center justify-between">
          <div className="flex items-center gap-8">
            <Link to={isAdmin ? "/admin-dashboard" : "/"} className="flex items-center gap-2">
              <img src={ss} alt="Logo" height="60px" width="120" /> 
              <span className="text-xl font-bold text-slate-800 hidden md:block">  </span>
            </Link>

            <div className="hidden md:flex items-center gap-1">
              {!isAdmin ? (
                <>
                  <NavLink to="/" icon={<LayoutDashboard size={18} />}>الرئيسية</NavLink>
                  <NavLink to="/courses" icon={<BookOpen size={18} />}>الدروس</NavLink>
                  <NavLink to="/exams" icon={<Award size={18} />}>الاختبارات الوزارية</NavLink>
                  <Link 
                    to="/planner" 
                    className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold transition-all bg-brand text-white hover:bg-brand-dark shadow-sm hover:shadow-md mr-2"
                  >
                    أنشئ خطتي الدراسية
                  </Link>
                </>
              ) : (
                <NavLink to="/admin-dashboard" icon={<Settings size={18} />}>لوحة الإدارة</NavLink>
              )}
            </div>
          </div>

          <div className="flex items-center gap-4">
            <Link to="/profile" className="flex items-center gap-3 p-1 pr-3 rounded-full hover:bg-slate-100 transition-colors">
              <div className="text-right hidden sm:block">
                <p className="text-sm font-semibold">{profile?.displayName}</p>
                <p className="text-xs text-slate-500">{profile?.points} نقطة</p>
              </div>
              {profile?.photoURL ? (
                <img src={profile.photoURL} alt="" className="w-9 h-9 rounded-full border border-slate-200" />
              ) : (
                <div className="w-9 h-9 rounded-full bg-brand-light text-brand flex items-center justify-center font-bold">
                  {profile?.displayName?.[0]}
                </div>
              )}
            </Link>
            
            <button 
              onClick={handleLogout}
              className="p-2 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
              title="تسجيل الخروج"
            >
              <LogOut size={20} />
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
}

function NavLink({ to, icon, children }: { to: string, icon: React.ReactNode, children: React.ReactNode }) {
  const isActive = window.location.pathname === to;
  return (
    <Link
      to={to}
      className={cn(
        "flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors",
        isActive ? "text-brand bg-brand-light" : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
      )}
    >
      {icon}
      {children}
    </Link>
  );
}
