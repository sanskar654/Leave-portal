import { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import AuthPage from './pages/AuthPage';
import EmployeeDashboard from './pages/EmployeeDashboard';
import ManagerDashboard from './pages/ManagerDashboard';
import LeaveBalances from './pages/LeaveBalances';

// ─── Cinematic Loading Screen ─────────────────────────────────────────────────
function LoadingScreen() {
  return (
    <div className="min-h-screen bg-[#030712] flex flex-col items-center justify-center gap-6">
      {/* Pulsating ring + logo */}
      <div className="relative flex items-center justify-center">
        <span className="absolute inline-flex h-20 w-20 rounded-full bg-violet-600/30 animate-ping" />
        <div className="relative w-16 h-16 rounded-2xl bg-gradient-to-tr from-violet-600 to-indigo-600 flex items-center justify-center shadow-2xl shadow-violet-600/40">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="white" className="w-9 h-9">
            <path d="M8 2v4H4a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-4V2H8zm0 2h8v2H8V4zM4 8h16v10H4V8zm4 2v2h8v-2H8zm0 4v2h5v-2H8z" />
          </svg>
        </div>
      </div>

      <div className="text-center">
        <h1
          className="text-3xl font-black text-white tracking-tight"
          style={{ fontFamily: 'Outfit, sans-serif', letterSpacing: '-0.04em' }}
        >
          Leave <span className="bg-gradient-to-r from-violet-400 to-cyan-400 bg-clip-text text-transparent">Portal</span>
        </h1>
        <p className="text-slate-500 text-sm mt-1">Authenticating your session...</p>
      </div>

      {/* Progress bar */}
      <div className="w-48 h-1 bg-slate-800 rounded-full overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-violet-600 to-cyan-500 rounded-full"
          style={{
            width: '70%',
            animation: 'progressBar 1.5s ease-in-out infinite alternate',
          }}
        />
      </div>

      <style>{`
        @keyframes progressBar {
          from { width: 20%; }
          to { width: 90%; }
        }
      `}</style>
    </div>
  );
}

// ─── App Content ─────────────────────────────────────────────────────────────
function AppContent() {
  const { user, loading, logout } = useAuth();
  const [darkMode, setDarkMode] = useState(() => {
    return localStorage.getItem('darkMode') === 'true';
  });

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    localStorage.setItem('darkMode', darkMode);
  }, [darkMode]);

  const toggleDarkMode = () => setDarkMode(prev => !prev);

  if (loading) return <LoadingScreen />;

  if (!user) return <AuthPage />;

  if (user.role === 'manager') {
    return (
      <Router>
        <Routes>
          <Route path="/" element={<ManagerDashboard darkMode={darkMode} toggleDarkMode={toggleDarkMode} user={user} logout={logout} />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Router>
    );
  }

  return (
    <Router>
      <Routes>
        <Route path="/" element={<EmployeeDashboard darkMode={darkMode} toggleDarkMode={toggleDarkMode} user={user} logout={logout} />} />
        <Route path="/leave-balances" element={<LeaveBalances darkMode={darkMode} toggleDarkMode={toggleDarkMode} user={user} logout={logout} />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
}

// ─── Root App ─────────────────────────────────────────────────────────────────
function App() {
  return (
    <AuthProvider>
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 4000,
          style: {
            background: '#1e1b4b',
            color: '#e0e7ff',
            border: '1px solid rgba(139,92,246,0.3)',
            borderRadius: '14px',
            fontFamily: 'Outfit, sans-serif',
            fontWeight: '600',
            fontSize: '14px',
            padding: '14px 18px',
            boxShadow: '0 20px 50px rgba(0,0,0,0.5), 0 0 0 1px rgba(139,92,246,0.2)',
          },
          success: {
            iconTheme: { primary: '#10b981', secondary: '#064e3b' },
            style: {
              border: '1px solid rgba(16,185,129,0.3)',
            },
          },
          error: {
            iconTheme: { primary: '#ef4444', secondary: '#450a0a' },
            style: {
              border: '1px solid rgba(239,68,68,0.3)',
            },
          },
        }}
      />
      <AppContent />
    </AuthProvider>
  );
}

export default App;
