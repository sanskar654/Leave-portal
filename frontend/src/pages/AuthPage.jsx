import { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Lock, Mail, UserPlus, Loader2, Eye, EyeOff, ShieldCheck, User, BriefcaseBusiness } from 'lucide-react';
import ShapeGrid from '../components/ShapeGrid';

// ─── Floating Orb Component ───────────────────────────────────────────────────
const FloatingOrb = ({ className, style }) => (
  <div
    className={`absolute rounded-full blur-3xl pointer-events-none ${className}`}
    style={style}
  />
);

// ─── Auth Page ────────────────────────────────────────────────────────────────
const AuthPage = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [formData, setFormData] = useState({ name: '', email: '', password: '', role: 'employee' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const { login, register } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      if (isLogin) {
        await login(formData.email, formData.password);
      } else {
        await register(formData.name, formData.email, formData.password, formData.role);
      }
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again!');
    } finally {
      setLoading(false);
    }
  };

  const handleToggle = () => {
    setIsLogin(!isLogin);
    setError('');
    setFormData({ name: '', email: '', password: '', role: 'employee' });
  };

  return (
    <div className="min-h-screen relative overflow-hidden flex items-center justify-center bg-[#030712] py-12">
      {/* ─── ShapeGrid Background Animation ─────────────────────────────────── */}
      <div className="absolute inset-0 w-full h-full">
        <ShapeGrid
          speed={0.5}
          squareSize={40}
          direction="diagonal"
          borderColor="#2F293A"
          hoverFillColor="#222"
          shape="square"
          hoverTrailAmount={0}
        />
      </div>

      {/* ─── Animated Background Orbs ─────────────────────────────────────── */}
      <FloatingOrb
        className="w-[500px] h-[500px] bg-violet-600/20 animate-float"
        style={{ top: '-120px', left: '-120px', animationDelay: '0s', animationDuration: '10s' }}
      />
      <FloatingOrb
        className="w-[400px] h-[400px] bg-indigo-600/15 animate-float"
        style={{ bottom: '-100px', right: '-80px', animationDelay: '3s', animationDuration: '12s' }}
      />
      <FloatingOrb
        className="w-[300px] h-[300px] bg-cyan-500/10 animate-float"
        style={{ top: '50%', left: '60%', animationDelay: '6s', animationDuration: '9s' }}
      />

      {/* ─── Subtle Grid Overlay ──────────────────────────────────────────── */}
      <div
        className="absolute inset-0 opacity-[0.03]"
        style={{
          backgroundImage: `linear-gradient(rgba(139,92,246,0.8) 1px, transparent 1px), linear-gradient(90deg, rgba(139,92,246,0.8) 1px, transparent 1px)`,
          backgroundSize: '48px 48px',
        }}
      />

      {/* ─── Auth Card ────────────────────────────────────────────────────── */}
      <div className="relative z-10 w-full max-w-md px-4 animate-slide-up">

        {/* Brand Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl mb-4 animate-pulse-glow overflow-hidden">
            <img 
              src="/logo.jpg" 
              alt="Logo" 
              className="w-full h-full object-cover"
            />
          </div>
          <h1 className="text-4xl font-black text-white tracking-tight" style={{ fontFamily: 'Outfit, sans-serif', letterSpacing: '-0.04em' }}>
            Leave Portal
          </h1>
          <p className="text-slate-400 text-sm mt-1 font-medium">Streamlined Employee Leave Management</p>
        </div>

        {/* Glass Card */}
        <div className="rounded-3xl border border-white/20 bg-slate-900/80 backdrop-blur-3xl shadow-2xl overflow-hidden"
             style={{ boxShadow: '0 30px 80px rgba(0,0,0,0.6), 0 0 0 1px rgba(255,255,255,0.1), 0 0 60px rgba(139,92,246,0.2)' }}>

          {/* Tab Toggle */}
          <div className="flex border-b border-white/10">
            <button
              onClick={() => { setIsLogin(true); setError(''); setFormData({ name: '', email: '', password: '', role: 'employee' }); }}
              className={`flex-1 py-4 text-sm font-bold tracking-wide transition-all duration-300 ${
                isLogin
                  ? 'text-white bg-white/5 border-b-2 border-violet-500'
                  : 'text-slate-500 hover:text-slate-300'
              }`}
            >
              Sign In
            </button>
            <button
              onClick={() => { setIsLogin(false); setError(''); setFormData({ name: '', email: '', password: '', role: 'employee' }); }}
              className={`flex-1 py-4 text-sm font-bold tracking-wide transition-all duration-300 flex items-center justify-center gap-2 ${
                !isLogin
                  ? 'text-white bg-white/5 border-b-2 border-violet-500'
                  : 'text-slate-500 hover:text-slate-300'
              }`}
            >
              <UserPlus className="w-4 h-4" />
              Create Account
            </button>
          </div>

          {/* Form Body */}
          <div className="p-8">
            <div className="mb-6">
              <h2 className="text-xl font-bold text-white" style={{ fontFamily: 'Outfit, sans-serif' }}>
                {isLogin ? '👋 Welcome back!' : '🚀 Join Leave Portal'}
              </h2>
              <p className="text-slate-400 text-sm mt-1">
                {isLogin ? 'Sign in to access your dashboard.' : 'Create your account to get started.'}
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">

              {/* Error Alert */}
              {error && (
                <div className="flex items-center gap-3 p-4 bg-rose-500/10 border border-rose-500/30 text-rose-300 rounded-xl text-sm font-medium animate-slide-up">
                  <div className="w-5 h-5 bg-rose-500 rounded-full flex items-center justify-center flex-shrink-0">
                    <span className="text-white text-xs font-bold">!</span>
                  </div>
                  {error}
                </div>
              )}

              {/* Name Field — Sign Up Only */}
              {!isLogin && (
                <div className="space-y-2">
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest">Full Name</label>
                  <div className="relative">
                    <User className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 w-4 h-4" />
                    <input
                      type="text"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className="w-full pl-11 pr-4 py-3.5 bg-white/5 border border-white/10 rounded-xl text-white placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-violet-500/30 focus:border-violet-500/60 transition-all duration-300 text-sm"
                      placeholder="Your full name"
                      required
                    />
                  </div>
                </div>
              )}

              {/* Role Selector — Sign Up Only */}
              {!isLogin && (
                <div className="space-y-2">
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest">I am a...</label>
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      { value: 'employee', label: 'Employee', icon: User, desc: 'Submit & track leave' },
                      { value: 'manager', label: 'Manager', icon: BriefcaseBusiness, desc: 'Review & approve' }
                    ].map(({ value, label, icon: Icon, desc }) => (
                      <button
                        key={value}
                        type="button"
                        onClick={() => setFormData({ ...formData, role: value })}
                        className={`p-4 rounded-xl border-2 transition-all duration-300 text-left group ${
                          formData.role === value
                            ? value === 'employee'
                              ? 'border-violet-500/70 bg-violet-500/10 text-white'
                              : 'border-emerald-500/70 bg-emerald-500/10 text-white'
                            : 'border-white/10 bg-white/3 text-slate-500 hover:border-white/20 hover:text-slate-300'
                        }`}
                      >
                        <Icon className={`w-5 h-5 mb-2 ${formData.role === value ? (value === 'employee' ? 'text-violet-400' : 'text-emerald-400') : 'text-slate-600 group-hover:text-slate-400'}`} />
                        <div className="font-bold text-sm">{label}</div>
                        <div className={`text-[11px] mt-0.5 ${formData.role === value ? 'opacity-80' : 'opacity-60'}`}>{desc}</div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Email */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest">Work Email</label>
                <div className="relative">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 w-4 h-4" />
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full pl-11 pr-4 py-3.5 bg-white/5 border border-white/10 rounded-xl text-white placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-violet-500/30 focus:border-violet-500/60 transition-all duration-300 text-sm"
                    placeholder="you@company.com"
                    required
                  />
                </div>
              </div>

              {/* Password */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest">Password</label>
                <div className="relative">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 w-4 h-4" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    className="w-full pl-11 pr-12 py-3.5 bg-white/5 border border-white/10 rounded-xl text-white placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-violet-500/30 focus:border-violet-500/60 transition-all duration-300 text-sm"
                    placeholder="••••••••"
                    required
                    minLength={6}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {!isLogin && (
                  <p className="text-slate-600 text-xs">Minimum 6 characters required</p>
                )}
              </div>

              {/* Submit */}
              <button
                type="submit"
                disabled={loading}
                className="w-full gradient-btn text-white font-bold py-4 px-6 rounded-xl flex items-center justify-center gap-2 text-sm tracking-wide disabled:opacity-50 disabled:cursor-not-allowed"
                style={{ fontFamily: 'Outfit, sans-serif', letterSpacing: '0.04em' }}
              >
                {loading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Please wait...
                  </>
                ) : (
                  <>
                    {isLogin ? '→ Sign In to Dashboard' : '🚀 Create My Account'}
                  </>
                )}
              </button>
            </form>

            {/* Toggle Footer */}
            <div className="mt-6 text-center">
              <p className="text-slate-500 text-sm">
                {isLogin ? "Don't have an account?" : 'Already have an account?'}
              </p>
              <button
                onClick={handleToggle}
                className="mt-1 text-violet-400 font-bold hover:text-violet-300 transition-colors duration-200 text-sm"
              >
                {isLogin ? ' Create Account' : '← Back to Sign In'}
              </button>
            </div>
          </div>
        </div>

        {/* Footer trust badge */}
        <div className="mt-6 flex items-center justify-center gap-2 text-slate-600 text-xs">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
          <span>Secured with JWT Authentication & bcrypt encryption</span>
        </div>
      </div>
    </div>
  );
};

export default AuthPage;
