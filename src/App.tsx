import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import Navbar from './components/layout/Navbar';

// Lazy load pages
const LandingPage = React.lazy(() => import('./pages/LandingPage'));
const Dashboard = React.lazy(() => import('./pages/Dashboard'));
const CourseExplorer = React.lazy(() => import('./pages/CourseExplorer'));
const LessonPage = React.lazy(() => import('./pages/LessonPage'));
const ProfilePage = React.lazy(() => import('./pages/ProfilePage'));
const AdminDashboard = React.lazy(() => import('./pages/AdminDashboard'));
const ExamSystem = React.lazy(() => import('./pages/ExamSystem'));
const StudyPlanner = React.lazy(() => import('./pages/StudyPlanner'));

const PrivateRoute = ({ children, adminOnly = false }: { children: React.ReactNode, adminOnly?: boolean }) => {
  const { user, profile, loading, isAdmin } = useAuth();
  
  if (loading) return <div className="flex h-screen items-center justify-center font-bold">جاري التحميل...</div>;
  if (!user) return <Navigate to="/welcome" />;
  if (adminOnly && !isAdmin) return <Navigate to="/" />;
  
  return <>{children}</>;
};

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="min-h-screen bg-slate-50">
          <Navbar />
          <main className="container mx-auto px-4 py-8">
            <React.Suspense fallback={<div className="flex h-64 items-center justify-center font-bold">جاري التحميل...</div>}>
              <Routes>
                <Route path="/welcome" element={<LandingPage />} />
                <Route path="/" element={<PrivateRoute><Dashboard /></PrivateRoute>} />
                <Route path="/courses" element={<PrivateRoute><CourseExplorer /></PrivateRoute>} />
                <Route path="/lesson/:lessonId" element={<PrivateRoute><LessonPage /></PrivateRoute>} />
                <Route path="/profile" element={<PrivateRoute><ProfilePage /></PrivateRoute>} />
                <Route path="/exams" element={<PrivateRoute><ExamSystem /></PrivateRoute>} />
                <Route path="/planner" element={<PrivateRoute><StudyPlanner /></PrivateRoute>} />
                <Route path="/admin-dashboard" element={<PrivateRoute adminOnly><AdminDashboard /></PrivateRoute>} />
              </Routes>
            </React.Suspense>
          </main>
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}
