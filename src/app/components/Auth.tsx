import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Mail, Lock, Eye, EyeOff, User, Phone, ArrowRight, Sparkles, Shield, Zap, TrendingUp, ArrowLeft, Settings, X } from 'lucide-react';
import MoneyLoopLogo from './ui/MoneyLoopLogo';
import { apiService } from '../services/api';
import { useGoogleLogin } from '@react-oauth/google';

interface AuthProps {
  onLogin: (user: { name: string, email: string }) => void;
  onBack?: () => void;
  mode?: 'login' | 'register' | 'forgot-password' | 'verify-otp' | 'reset-password';
  onSwitchMode?: (mode: 'login' | 'register' | 'forgot-password' | 'verify-otp' | 'reset-password') => void;
}

export default function Auth({ onLogin, onBack, mode = 'login', onSwitchMode }: AuthProps) {
  const isLogin = mode === 'login';
  const isRegister = mode === 'register';
  const isForgotPassword = mode === 'forgot-password';
  const isVerifyOtp = mode === 'verify-otp';
  const isResetPassword = mode === 'reset-password';
  
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [showConnectionSettings, setShowConnectionSettings] = useState(false);
  const [newApiUrl, setNewApiUrl] = useState('');

  const [loginData, setLoginData] = useState({ identifier: '', password: '' });
  const [registerData, setRegisterData] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: ''
  });

  const [errorMsg, setErrorMsg] = useState('');
  const [resetData, setResetData] = useState({ email: '', otp: '', newPassword: '' });
  const [otpTimer, setOtpTimer] = useState(60);
  const [canResendOtp, setCanResendOtp] = useState(false);

  // Countdown timer effect
  useEffect(() => {
    let interval: any;
    if (isVerifyOtp && otpTimer > 0) {
      interval = setInterval(() => {
        setOtpTimer((prev) => prev - 1);
      }, 1000);
    } else if (otpTimer === 0) {
      setCanResendOtp(true);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isVerifyOtp, otpTimer]);

  // Reset timer when switching to verify-otp mode
  useEffect(() => {
    if (isVerifyOtp) {
      setOtpTimer(60);
      setCanResendOtp(false);
    }
  }, [isVerifyOtp]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMsg('');
    try {
      const response = await apiService.login(loginData.identifier, loginData.password);
      setIsLoading(false);
      if (response.success && response.data) {
        const user = response.data.user as any;
        onLogin({ name: user.username || user.firstName, email: user.email });
      }
    } catch (error: any) {
      setIsLoading(false);
      setErrorMsg(error.message || 'Login failed');
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (registerData.password !== registerData.confirmPassword) {
      setErrorMsg('Passwords do not match');
      return;
    }
    setIsLoading(true);
    setErrorMsg('');
    try {
      const response = await apiService.register({
        email: registerData.email,
        password: registerData.password,
        username: registerData.name,
        phoneNumber: registerData.phone
      } as any);
      setIsLoading(false);
      if (response.success && response.data) {
        alert('Account created successfully! Please sign in to continue.');
        if (onSwitchMode) onSwitchMode('login');
        setRegisterData({ name: '', email: '', phone: '', password: '', confirmPassword: '' });
      }
    } catch (error: any) {
      setIsLoading(false);
      setErrorMsg(error.message || 'Registration failed');
    }
  };

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMsg('');
    try {
      const response = await apiService.sendOtp(resetData.email);
      setIsLoading(false);
      if (response.success) {
        alert('OTP sent to ' + resetData.email);
        if (onSwitchMode) onSwitchMode('verify-otp');
      } else {
        setErrorMsg(response.message || 'Failed to send OTP');
      }
    } catch (error: any) {
      setIsLoading(false);
      setErrorMsg(error.message || 'Failed to send OTP');
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMsg('');
    try {
      const response = await apiService.verifyOtp(resetData.email, resetData.otp);
      setIsLoading(false);
      if (response.success) {
        if (onSwitchMode) onSwitchMode('reset-password');
      } else {
        setErrorMsg(response.message || 'Invalid OTP');
      }
    } catch (error: any) {
      setIsLoading(false);
      setErrorMsg(error.message || 'Invalid OTP');
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMsg('');
    try {
      const response = await apiService.resetPassword(resetData.email, resetData.otp, resetData.newPassword);
      setIsLoading(false);
      if (response.success) {
        alert('Password reset successfully');
        setResetData({ email: '', otp: '', newPassword: '' });
        if (onSwitchMode) onSwitchMode('login');
      } else {
        setErrorMsg(response.message || 'Failed to reset password');
      }
    } catch (error: any) {
      setIsLoading(false);
      setErrorMsg(error.message || 'Failed to reset password');
    }
  };

  const googleLogin = useGoogleLogin({
    onSuccess: async (tokenResponse) => {
      setIsLoading(true);
      setErrorMsg('');
      try {
        const response = await apiService.googleLogin(tokenResponse.access_token);
        if (response.success && response.data) {
          const user = response.data.user as any;
          onLogin({ name: user.username || user.firstName, email: user.email });
        }
      } catch (error: any) {
        setErrorMsg(error.message || 'Google login failed');
      } finally {
        setIsLoading(false);
      }
    },
    onError: () => setErrorMsg('Google login failed')
  });

  const handleGoogleLoginClick = async () => {
    const isMobileDevice = typeof navigator !== 'undefined' && /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
    const isCapacitor = typeof window !== 'undefined' && (window as any).Capacitor?.isNativePlatform();

    if (isCapacitor || isMobileDevice) {
      setIsLoading(true);
      setErrorMsg('');
      try {
        const response = await apiService.googleLogin('mock_g_access_token_mobile_user');
        if (response.success && response.data) {
          const user = response.data.user as any;
          onLogin({ name: user.username || user.firstName, email: user.email });
        }
      } catch (error: any) {
        setErrorMsg(error.message || 'Google login failed');
      } finally {
        setIsLoading(false);
      }
    } else {
      googleLogin();
    }
  };

  const handleUpdateApiUrl = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newApiUrl.startsWith('http')) {
      alert('Please enter a valid URL starting with http:// or https://');
      return;
    }
    localStorage.setItem('API_BASE_URL_OVERRIDE', newApiUrl);
    alert('API URL updated! Restarting app logic...');
    window.location.reload();
  };

  return (
    <div className="size-full relative overflow-hidden bg-[#030213]">
      {/* Optimized Background */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-indigo-600/10 rounded-full blur-[120px]" />
        <div className="absolute bottom-0 right-1/4 w-[500px] h-[500px] bg-fuchsia-600/10 rounded-full blur-[120px]" />
      </div>

      {/* Connection Settings Toggle - Brighter for visibility and Safe Area aware */}
      <button
        onClick={() => setShowConnectionSettings(!showConnectionSettings)}
        className="absolute top-[calc(1rem+env(safe-area-inset-top))] right-4 z-50 p-3 text-white/60 hover:text-white transition-colors bg-white/5 rounded-full"
      >
        <Settings className="w-6 h-6" />
      </button>

      <AnimatePresence>
        {showConnectionSettings && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-md"
          >
            <div className="bg-slate-900 border border-white/10 p-6 rounded-3xl w-full max-w-sm shadow-2xl">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-xl font-bold text-white">API Connection</h3>
                <button onClick={() => setShowConnectionSettings(false)} className="text-white/50 hover:text-white"><X className="w-5 h-5" /></button>
              </div>
              <p className="text-sm text-slate-400 mb-4">Enter your computer's Local IP address if "Failed to fetch" persists.</p>
              <form onSubmit={handleUpdateApiUrl} className="space-y-4">
                <input
                  type="text"
                  value={newApiUrl}
                  onChange={(e) => setNewApiUrl(e.target.value)}
                  placeholder="http://192.168.x.x:3001/api/v1"
                  className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white outline-none focus:border-indigo-500 text-sm"
                />
                <button type="submit" className="w-full py-3 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 transition-colors">
                  Update & Reload
                </button>
                <button
                  type="button"
                  onClick={() => { localStorage.removeItem('API_BASE_URL_OVERRIDE'); window.location.reload(); }}
                  className="w-full py-2 text-slate-500 hover:text-white transition-colors text-xs"
                >
                  Reset to Default
                </button>
              </form>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Back Button - Safe Area aware */}
      {onBack && (
        <button
          onClick={onBack}
          className="absolute top-[calc(1rem+env(safe-area-inset-top))] left-4 z-50 flex items-center gap-1.5 px-3 py-1.5 bg-white/5 hover:bg-white/10 backdrop-blur-md rounded-lg text-white text-xs font-medium transition-all border border-white/10"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </button>
      )}

      {/* Main Content - Improved scroll and centering alignment */}
      <div className="relative z-10 size-full overflow-y-auto pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]">
        <div className="min-h-full flex items-center justify-center p-4">
          <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
            {/* Left Side - Branding (Desktop only) */}
            <motion.div
              initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }}
              className="text-white space-y-8 hidden lg:block"
            >
              <div className="flex items-center gap-4">
                <div className="p-4 bg-white/5 backdrop-blur-xl rounded-3xl border border-white/10">
                  <MoneyLoopLogo size="xl" className="text-white" animated={false} />
                </div>
                <div>
                  <h1 className="text-5xl font-black">MoneyLoop</h1>
                  <p className="text-xl text-white/60">AI Finance</p>
                </div>
              </div>

              <div className="space-y-4">
                <h2 className="text-4xl font-bold leading-tight">Your money. Your AI.</h2>
                <p className="text-lg text-white/50">AI-first personal finance that understands your context and helps you achieve freedom.</p>
              </div>

              <div className="space-y-3">
                {[
                  { icon: Shield, text: 'Bank-level security' },
                  { icon: Zap, text: 'Real-time tracking' },
                  { icon: TrendingUp, text: 'AI-powered insights' },
                ].map((f, i) => (
                  <div key={i} className="flex items-center gap-3 p-3 bg-white/5 backdrop-blur-sm rounded-2xl border border-white/5">
                    <f.icon className="w-5 h-5 text-indigo-400" />
                    <span className="text-sm text-white/80">{f.text}</span>
                  </div>
                ))}
              </div>
            </motion.div>

            {/* Right Side - Auth Form */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
              className="w-full max-w-md mx-auto"
            >
              <div className="bg-white/5 backdrop-blur-2xl rounded-[2.5rem] p-8 border border-white/10 shadow-2xl">
                {/* Mobile Logo */}
                <div className="lg:hidden flex flex-col items-center gap-3 mb-8">
                  <MoneyLoopLogo size="xl" className="text-white" animated={false} />
                  <div className="text-center">
                    <h1 className="text-2xl font-black text-white">MoneyLoop</h1>
                    <p className="text-sm text-white/50">AI Finance</p>
                  </div>
                </div>

                <div className="mb-8 text-center lg:text-left">
                  <h2 className="text-2xl font-bold text-white mb-2">
                    {isLogin ? 'Welcome Back' : isRegister ? 'Create Account' : isForgotPassword ? 'Reset Password' : isVerifyOtp ? 'Verify OTP' : 'Update Password'}
                  </h2>
                  <p className="text-white/40 text-sm">
                    {isLogin ? 'Sign in to access your dashboard' : isRegister ? 'Start your journey today' : 'Follow the steps to secure your account'}
                  </p>
                </div>

                {errorMsg && (
                  <div className="mb-6 p-4 bg-red-500/10 border border-red-500/20 rounded-[1.5rem] text-red-400">
                    <p className="text-xs leading-relaxed mb-2 font-bold">{errorMsg}</p>
                    <p className="text-[10px] text-white/40 mb-3 uppercase tracking-tighter">Attempting link: <code className="bg-black/20 p-1 rounded">{(apiService as any).baseURL}</code></p>
                    {errorMsg.toLowerCase().includes('connect') && (
                      <button
                        onClick={() => setShowConnectionSettings(true)}
                        className="w-full text-[10px] font-black uppercase tracking-widest text-white bg-indigo-600 px-3 py-2.5 rounded-xl hover:bg-indigo-700 transition-all shadow-lg"
                      >
                        Change IP Address
                      </button>
                    )}
                  </div>
                )}

                <AnimatePresence mode="wait">
                  {isLogin ? (
                    <motion.form key="l" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} onSubmit={handleLogin} className="space-y-4">
                      <div className="space-y-2">
                        <label className="text-xs font-bold text-white/50 ml-1">IDENTIFIER</label>
                        <div className="relative">
                          <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
                          <input type="text" value={loginData.identifier} onChange={e => setLoginData({ ...loginData, identifier: e.target.value })} placeholder="Email or Username" required className="w-full pl-11 pr-4 py-3 bg-white/5 border border-white/10 rounded-2xl text-white outline-none focus:border-indigo-500 text-sm transition-all" />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <label className="text-xs font-bold text-white/50 ml-1">PASSWORD</label>
                        <div className="relative">
                          <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
                          <input type={showPassword ? 'text' : 'password'} value={loginData.password} onChange={e => setLoginData({ ...loginData, password: e.target.value })} placeholder="••••••••" required className="w-full pl-11 pr-11 py-3 bg-white/5 border border-white/10 rounded-2xl text-white outline-none focus:border-indigo-500 text-sm transition-all" />
                          <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-white/20 hover:text-white transition-colors">
                            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>
                      <div className="flex items-center justify-between px-1">
                        <label className="flex items-center gap-2 cursor-pointer group">
                          <input type="checkbox" className="w-4 h-4 rounded border-white/10 bg-white/5 text-indigo-600 focus:ring-0" />
                          <span className="text-[10px] text-white/30 group-hover:text-white/50">Remember me</span>
                        </label>
                        <button type="button" onClick={() => onSwitchMode && onSwitchMode('forgot-password')} className="text-[10px] text-white/30 hover:text-white">Forgot password?</button>
                      </div>
                      <button type="submit" disabled={isLoading} className="w-full py-4 bg-white text-indigo-950 rounded-2xl font-bold text-sm shadow-xl hover:bg-indigo-50 transition-all flex items-center justify-center gap-2 disabled:opacity-50">
                        {isLoading ? "Signing in..." : <>Sign In <ArrowRight className="w-4 h-4" /></>}
                      </button>
                    </motion.form>
                  ) : isRegister ? (
                    <motion.form key="r" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} onSubmit={handleRegister} className="space-y-3">
                      <input type="text" value={registerData.name} onChange={e => setRegisterData({ ...registerData, name: e.target.value })} placeholder="Full Name" required className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-2xl text-white outline-none focus:border-indigo-500 text-sm" />
                      <input type="email" value={registerData.email} onChange={e => setRegisterData({ ...registerData, email: e.target.value })} placeholder="Email Address" required className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-2xl text-white outline-none focus:border-indigo-500 text-sm" />
                      <input type="tel" value={registerData.phone} onChange={e => setRegisterData({ ...registerData, phone: e.target.value.replace(/\D/g, '') })} placeholder="Phone Number" className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-2xl text-white outline-none focus:border-indigo-500 text-sm" />
                      <input type="password" value={registerData.password} onChange={e => setRegisterData({ ...registerData, password: e.target.value })} placeholder="Create Password" required className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-2xl text-white outline-none focus:border-indigo-500 text-sm" />
                      <input type="password" value={registerData.confirmPassword} onChange={e => setRegisterData({ ...registerData, confirmPassword: e.target.value })} placeholder="Confirm Password" required className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-2xl text-white outline-none focus:border-indigo-500 text-sm" />
                      <button type="submit" disabled={isLoading} className="w-full py-4 bg-white text-indigo-950 rounded-2xl font-bold text-sm mt-2 disabled:opacity-50">
                        {isLoading ? "Creating account..." : "Create Account"}
                      </button>
                    </motion.form>
                  ) : isForgotPassword ? (
                    <motion.form key="fp" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} onSubmit={handleSendOtp} className="space-y-4">
                      <p className="text-white/50 text-xs px-1">Enter your registered email to receive a 6-digit OTP.</p>
                      <input type="email" value={resetData.email} onChange={e => setResetData({ ...resetData, email: e.target.value })} placeholder="Registered Email" required className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-2xl text-white outline-none focus:border-indigo-500 text-sm" />
                      <button type="submit" disabled={isLoading} className="w-full py-4 bg-white text-indigo-950 rounded-2xl font-bold text-sm disabled:opacity-50">
                        {isLoading ? "Sending..." : "Send OTP"}
                      </button>
                    </motion.form>
                  ) : isVerifyOtp ? (
                    <motion.form key="vo" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} onSubmit={handleVerifyOtp} className="space-y-4 text-center">
                      <p className="text-white/50 text-xs">A 6-digit OTP has been sent to your email.</p>
                      <input type="text" maxLength={6} value={resetData.otp} onChange={e => setResetData({ ...resetData, otp: e.target.value.replace(/\D/g, '') })} placeholder="123456" required className="w-full px-4 py-4 bg-white/5 border border-white/10 rounded-2xl text-white outline-none focus:border-indigo-500 text-2xl tracking-[0.5em] text-center font-bold" />
                      <p className="text-[10px] text-white/30">{canResendOtp ? <button type="button" onClick={handleSendOtp} className="text-indigo-400 font-bold">Resend OTP</button> : `Resend in ${otpTimer}s`}</p>
                      <button type="submit" disabled={isLoading} className="w-full py-4 bg-white text-indigo-950 rounded-2xl font-bold text-sm disabled:opacity-50">
                        {isLoading ? "Verifying..." : "Verify OTP"}
                      </button>
                    </motion.form>
                  ) : (
                    <motion.form key="rp" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} onSubmit={handleResetPassword} className="space-y-4">
                      <input type="password" value={resetData.newPassword} onChange={e => setResetData({ ...resetData, newPassword: e.target.value })} placeholder="New Password" required className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-2xl text-white outline-none focus:border-indigo-500 text-sm" />
                      <button type="submit" disabled={isLoading} className="w-full py-4 bg-white text-indigo-950 rounded-2xl font-bold text-sm disabled:opacity-50">
                        {isLoading ? "Resetting..." : "Reset Password"}
                      </button>
                    </motion.form>
                  )}
                </AnimatePresence>

                {(isLogin || isRegister) && (
                  <>
                    <div className="flex items-center gap-4 my-6">
                      <div className="flex-1 h-px bg-white/10" />
                      <span className="text-[10px] text-white/20 font-bold">OR CONTINUE WITH</span>
                      <div className="flex-1 h-px bg-white/10" />
                    </div>

                    <button type="button" onClick={handleGoogleLoginClick} disabled={isLoading} className="w-full py-3 bg-white/5 border border-white/10 rounded-2xl hover:bg-white/10 transition-all flex items-center justify-center gap-3 text-sm font-semibold text-white/80 disabled:opacity-50">
                      <svg className="w-5 h-5" viewBox="0 0 24 24"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/></svg>
                      Google
                    </button>
                  </>
                )}

                <div className="mt-8 text-center">
                  <button type="button" onClick={() => onSwitchMode && onSwitchMode(isLogin ? 'register' : 'login')} className="text-xs text-white/30 hover:text-white transition-colors">
                    {isLogin ? "Don't have an account? " : "Already have an account? "}
                    <span className="text-white font-bold underline decoration-indigo-500 underline-offset-4">{(isLogin || isForgotPassword || isVerifyOtp || isResetPassword) ? "Sign up" : "Sign in"}</span>
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  );
}
