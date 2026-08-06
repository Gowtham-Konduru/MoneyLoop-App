import { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { apiService } from './services/api';
import {
  LayoutDashboard, MessageSquare, Wallet,
  Menu, X, LogOut, ChevronDown, User,
  History, BarChart3, Settings as SettingsIcon
} from 'lucide-react';
import MoneyLoopLogo from './components/ui/MoneyLoopLogo';
import Dashboard from './components/Dashboard';
import AIChat from './components/AIChat';
import Transactions from './components/Transactions';
import Budget from './components/Budget';
import Analytics from './components/Analytics';
import LandingPage from './components/LandingPage';
import Auth from './components/Auth';
import Profile from './components/Profile';
import Settings from './components/Settings';
import { FinanceProvider } from './context/FinanceContext';
import { SettingsProvider } from './context/SettingsContext';
import { Toaster, toast } from 'sonner';

type NavItem = 'dashboard' | 'ai-chat' | 'transactions' | 'budget' | 'profile' | 'analytics' | 'settings';

const navItems = [
  { id: 'dashboard' as NavItem, label: 'Home', icon: LayoutDashboard },
  { id: 'budget' as NavItem, label: 'Budget', icon: Wallet },
  { id: 'analytics' as NavItem, label: 'Analytics', icon: BarChart3 },
  { id: 'ai-chat' as NavItem, label: 'AI Chat', icon: MessageSquare },
  { id: 'transactions' as NavItem, label: 'History', icon: History },
];

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState<{ name: string, email: string, subscription_tier?: string } | null>(null);
  const [authMode, setAuthMode] = useState<'login' | 'register' | 'forgot-password' | 'verify-otp' | 'reset-password' | null>(null);
  const [activeView, setActiveView] = useState<NavItem>('dashboard');
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [isLoadingUser, setIsLoadingUser] = useState(true);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  const claimPendingSubscription = async (currentUser: any) => {
    const pendingRaw = localStorage.getItem('pending_payment');
    if (!pendingRaw) return;
    try {
      const pending = JSON.parse(pendingRaw);
      const response = await apiService.claimSubscription(pending.plan, pending.sessionId);
      if (response.success) {
        localStorage.removeItem('pending_payment');
        const updatedUser = { ...currentUser, subscription_tier: pending.plan };
        setUser(updatedUser);
        toast.success(`Successfully activated your ${pending.plan === 'pro' ? 'Pro' : 'Family'} plan!`);
      }
    } catch (error: any) {
      console.error('Error claiming pending subscription:', error);
      toast.error('Failed to claim pending subscription: ' + (error.message || error));
    }
  };

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const response = await apiService.getCurrentUser();
        if (response.success && response.data) {
          const u = response.data.user as any;
          const subTier = u.subscription_tier || u.subscriptionTier || 'free';
          const updatedUser = {
            name: u.username || u.firstName,
            email: u.email,
            subscription_tier: subTier
          };
          setUser(updatedUser);
          setIsAuthenticated(true);
          await claimPendingSubscription(updatedUser);
        }
      } catch {
        // Not authenticated
      } finally {
        setIsLoadingUser(false);
      }
    };
    checkAuth();
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const paymentSuccess = params.get('payment_success');
    const plan = params.get('plan');
    const sessionId = params.get('session_id');
    if (paymentSuccess === 'true' && plan && sessionId) {
      localStorage.setItem('pending_payment', JSON.stringify({ plan, sessionId }));
      window.history.replaceState({}, document.title, window.location.pathname);
      setAuthMode('register');
      setTimeout(() => {
        toast.success(
          `Payment verified! Please sign up or sign in to activate your ${plan === 'pro' ? 'Pro' : 'Family'} plan.`,
          { duration: 6000 }
        );
      }, 500);
    }
  }, []);

  const handleLogout = async () => {
    try { await apiService.logout(); } catch { }
    setIsAuthenticated(false);
    setUser(null);
    setAuthMode(null);
  };

  const handleNavClick = (id: NavItem) => {
    setActiveView(id);
    setIsMobileSidebarOpen(false);
    setIsProfileMenuOpen(false);
  };

  // â”€â”€ Loading â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  if (isLoadingUser) {
    return (
      <div className="flex h-dvh w-full items-center justify-center bg-gray-50">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" />
      </div>
    );
  }

  // â”€â”€ Unauthenticated â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  if (!isAuthenticated) {
    return (
      <SettingsProvider>
        <FinanceProvider>
          {authMode ? (
            <Auth
              mode={authMode}
              onLogin={async (userData) => {
                setUser(userData);
                setIsAuthenticated(true);
                await claimPendingSubscription(userData);
              }}
              onBack={() => setAuthMode(null)}
              onSwitchMode={(newMode) => setAuthMode(newMode)}
            />
          ) : (
            <LandingPage
              onAuth={(mode) => setAuthMode(mode)}
              onDemoLogin={() => {
                setUser({ name: 'Demo User', email: 'demo@moneyloop.in', subscription_tier: 'free' });
                setIsAuthenticated(true);
              }}
            />
          )}
        </FinanceProvider>
      </SettingsProvider>
    );
  }

  // â”€â”€ Content â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const renderContent = () => {
    switch (activeView) {
      case 'dashboard':
        return <Dashboard user={user} onLogout={handleLogout} onViewTransactions={() => setActiveView('transactions')} onNavigateToSettings={() => setActiveView('settings')} />;
      case 'ai-chat':
        return <AIChat onComplete={() => setActiveView('dashboard')} />;
      case 'transactions':
        return <Transactions />;
      case 'budget':
        return <Budget />;
      case 'analytics':
        return <Analytics />;
      case 'profile':
        return <Profile user={user} onLogout={handleLogout} />;
      case 'settings':
        return <Settings user={user} onBack={() => setActiveView('dashboard')} onLogout={handleLogout} />;
      default:
        return <Dashboard user={user} onLogout={handleLogout} />;
    }
  };

  // â”€â”€ Authenticated Shell â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  return (
    <SettingsProvider>
      <FinanceProvider>
        {/*
          Root: h-dvh = dynamic viewport height â€” stays stable when mobile browser
          address bar slides in/out (unlike h-screen which causes layout jumps).
        */}
        <div className="flex flex-col md:flex-row h-dvh w-full bg-gradient-to-br from-gray-50 to-[#1B4FFF]/5 overflow-hidden">

          {/* â”€â”€ Desktop Sidebar â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
          <aside
            className={`hidden md:flex flex-col flex-shrink-0 bg-gradient-to-b from-white to-[#00C896]/10 border-r border-gray-100 shadow-xl transition-all duration-300 ${isSidebarOpen ? 'w-72' : 'w-24'}`}
          >
            <div className="p-6 border-b-2 border-gray-200 flex-shrink-0">
              {isSidebarOpen ? (
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <motion.div
                      whileHover={{ rotate: 360 }}
                      transition={{ duration: 0.5 }}
                      className="p-3 bg-gradient-to-br from-[#1B4FFF] to-[#00C896] rounded-2xl shadow-lg"
                    >
                      <MoneyLoopLogo size="md" className="text-white" />
                    </motion.div>
                    <div>
                      <h1 className="text-2xl font-bold bg-gradient-to-r from-[#1B4FFF] to-[#00C896] bg-clip-text text-transparent">
                        MoneyLoop
                      </h1>
                      <p className="text-xs text-gray-600 font-medium">AI Finance</p>
                    </div>
                  </div>
                  <motion.button
                    onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                    className="p-2 hover:bg-gray-100 rounded-xl transition-colors"
                    animate={{ rotate: isSidebarOpen ? 180 : 0 }}
                    transition={{ duration: 0.3 }}
                  >
                    <Menu className="w-5 h-5 text-gray-600" />
                  </motion.button>
                </div>
              ) : (
                <div className="flex justify-center">
                  <motion.button
                    onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                    className="p-2 hover:bg-gray-100 rounded-xl transition-colors"
                    animate={{ rotate: isSidebarOpen ? 180 : 0 }}
                    transition={{ duration: 0.3 }}
                  >
                    <Menu className="w-5 h-5 text-gray-600" />
                  </motion.button>
                </div>
              )}
            </div>

            <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeView === item.id;
                return (
                  <motion.button
                    key={item.id}
                    whileHover={{ x: isSidebarOpen ? 6 : 0, scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => handleNavClick(item.id)}
                    className={`w-full flex ${isSidebarOpen ? 'items-center gap-3 px-5' : 'justify-center'} py-4 rounded-2xl font-semibold transition-all ${isActive
                      ? 'bg-gradient-to-r from-[#1B4FFF] to-[#00C896] text-white shadow-xl shadow-[#1B4FFF]/30'
                      : 'text-gray-700 hover:bg-white/80 hover:shadow-md border border-transparent hover:border-gray-200'
                    }`}
                    title={!isSidebarOpen ? item.label : ''}
                  >
                    <Icon className="w-5 h-5 flex-shrink-0" />
                    {isSidebarOpen && <span>{item.label}</span>}
                  </motion.button>
                );
              })}
            </nav>

            {/* Desktop Profile Dropdown */}
            <div className="p-4 border-t-2 border-gray-100 bg-white/50 backdrop-blur-md relative flex-shrink-0">
              {isProfileMenuOpen && isSidebarOpen && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setIsProfileMenuOpen(false)} />
                  <motion.div
                    initial={{ opacity: 0, y: 10, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    className="absolute bottom-20 left-4 right-4 bg-white rounded-2xl shadow-2xl border border-gray-100 p-2 z-20 overflow-hidden"
                  >
                    <button onClick={() => handleNavClick('profile')} className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-indigo-50 text-gray-700 hover:text-indigo-600 transition-all group">
                      <div className="p-2 rounded-lg bg-indigo-50 group-hover:bg-indigo-100 text-indigo-600"><User className="w-4 h-4" /></div>
                      <span className="text-sm font-bold">View Profile</span>
                    </button>
                    <button onClick={() => handleNavClick('settings')} className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-violet-50 text-gray-700 hover:text-violet-600 transition-all group">
                      <div className="p-2 rounded-lg bg-violet-50 group-hover:bg-violet-100 text-violet-600"><SettingsIcon className="w-4 h-4" /></div>
                      <span className="text-sm font-bold">Settings</span>
                    </button>
                    <button onClick={() => { setIsProfileMenuOpen(false); handleLogout(); }} className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-red-50 text-gray-700 hover:text-red-600 transition-all group">
                      <div className="p-2 rounded-lg bg-red-50 group-hover:bg-red-100 text-red-600"><LogOut className="w-4 h-4" /></div>
                      <span className="text-sm font-bold">Logout</span>
                    </button>
                  </motion.div>
                </>
              )}
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => isSidebarOpen && setIsProfileMenuOpen(!isProfileMenuOpen)}
                className={`w-full flex ${isSidebarOpen ? 'items-center gap-3' : 'justify-center'} p-3 rounded-2xl bg-white border shadow-sm transition-all ${isProfileMenuOpen ? 'border-indigo-300 ring-4 ring-indigo-50' : 'border-gray-100'}`}
              >
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#1B4FFF] to-[#00C896] flex items-center justify-center text-white font-bold shadow-md flex-shrink-0">
                  {user?.name?.charAt(0).toUpperCase() || 'U'}
                </div>
                {isSidebarOpen && (
                  <>
                    <div className="flex-1 min-w-0 text-left">
                      <p className="text-sm font-bold text-gray-900 truncate">{user?.name || 'User'}</p>
                      <p className="text-[10px] text-gray-500 truncate font-medium">{user?.email || 'user@email.com'}</p>
                    </div>
                    <ChevronDown className={`w-4 h-4 text-gray-400 transition-transform duration-300 ${isProfileMenuOpen ? 'rotate-180' : ''}`} />
                  </>
                )}
              </motion.button>
            </div>
          </aside>

          {/* â”€â”€ Mobile Header â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
          <div className="md:hidden flex items-center justify-between px-4 py-3 pt-[calc(0.75rem+env(safe-area-inset-top))] bg-gradient-to-r from-[#1B4FFF] to-[#00C896] shadow-lg flex-shrink-0">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-white/20 rounded-xl">
                <MoneyLoopLogo size="sm" className="text-white" />
              </div>
              <div>
                <h1 className="text-lg font-bold text-white leading-tight">MoneyLoop</h1>
                <p className="text-[10px] text-white/80 leading-tight">AI Finance</p>
              </div>
            </div>
            {/* Avatar button â†’ opens slide-in panel */}
            <button
              onClick={() => setIsMobileSidebarOpen(true)}
              className="w-9 h-9 rounded-xl bg-white/25 flex items-center justify-center text-white font-bold text-sm border border-white/30"
            >
              {user?.name?.charAt(0).toUpperCase() || 'U'}
            </button>
          </div>

          {/* â”€â”€ Mobile Slide-in Panel â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
          {isMobileSidebarOpen && (
            <>
              <div
                className="md:hidden fixed inset-0 bg-black/40 z-40"
                onClick={() => setIsMobileSidebarOpen(false)}
              />
              <motion.div
                initial={{ x: '100%' }}
                animate={{ x: 0 }}
                transition={{ type: 'spring', damping: 28, stiffness: 300 }}
                className="md:hidden fixed top-0 right-0 bottom-0 w-[85%] max-w-[320px] bg-white z-50 shadow-2xl flex flex-col"
              >
                <div className="flex items-center justify-between p-5 pt-[calc(1.25rem+env(safe-area-inset-top))] border-b border-gray-100 bg-gradient-to-r from-[#1B4FFF]/5 to-[#00C896]/5 flex-shrink-0">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#1B4FFF] to-[#00C896] flex items-center justify-center text-white font-bold shadow-md">
                      {user?.name?.charAt(0).toUpperCase() || 'U'}
                    </div>
                    <div>
                      <p className="font-bold text-gray-900 text-sm">{user?.name || 'User'}</p>
                      <p className="text-xs text-gray-500 truncate max-w-[150px]">{user?.email}</p>
                    </div>
                  </div>
                  <button onClick={() => setIsMobileSidebarOpen(false)} className="p-2 hover:bg-gray-100 rounded-xl transition-colors">
                    <X className="w-5 h-5 text-gray-500" />
                  </button>
                </div>

                <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
                  {navItems.map((item) => {
                    const Icon = item.icon;
                    const isActive = activeView === item.id;
                    return (
                      <button
                        key={item.id}
                        onClick={() => handleNavClick(item.id)}
                        className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-semibold transition-all ${isActive
                          ? 'bg-gradient-to-r from-[#1B4FFF] to-[#00C896] text-white shadow-lg'
                          : 'text-gray-600 hover:bg-gray-100'
                        }`}
                      >
                        <Icon className="w-5 h-5 flex-shrink-0" />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                  <div className="border-t border-gray-100 pt-3 mt-3 space-y-1">
                    <button
                      onClick={() => handleNavClick('profile')}
                      className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-semibold transition-all ${activeView === 'profile' ? 'bg-gradient-to-r from-[#1B4FFF] to-[#00C896] text-white shadow-lg' : 'text-gray-600 hover:bg-gray-100'}`}
                    >
                      <User className="w-5 h-5 flex-shrink-0" />
                      <span>Profile</span>
                    </button>
                    <button
                      onClick={() => handleNavClick('settings')}
                      className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-semibold transition-all ${activeView === 'settings' ? 'bg-gradient-to-r from-[#1B4FFF] to-[#00C896] text-white shadow-lg' : 'text-gray-600 hover:bg-gray-100'}`}
                    >
                      <SettingsIcon className="w-5 h-5 flex-shrink-0" />
                      <span>Settings</span>
                    </button>
                  </div>
                </nav>

                <div className="p-4 border-t border-gray-100 flex-shrink-0 pb-[calc(1rem+env(safe-area-inset-bottom))]">
                  <button
                    onClick={() => { setIsMobileSidebarOpen(false); handleLogout(); }}
                    className="w-full flex items-center justify-center gap-3 px-4 py-4 rounded-2xl bg-red-50 hover:bg-red-100 text-red-600 font-bold transition-all border border-red-100 shadow-sm"
                  >
                    <LogOut className="w-5 h-5 flex-shrink-0" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </motion.div>
            </>
          )}

          {/* â”€â”€ Main Content â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
               KEY FIX: AnimatePresence mode="wait" has been removed entirely.
               That was causing the full-screen blink/flash on every tab switch.
               Now we use a simple keyed motion.div with ONLY opacity transition
               (no y-slide) â€” 150ms, barely perceptible, no flash.
               pb-20 ensures content clears the fixed 80px bottom nav on mobile.
          â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
          <main className={`flex-1 flex flex-col min-h-0 ${activeView !== 'ai-chat' ? 'overflow-y-auto overscroll-contain' : 'overflow-hidden'} pb-[calc(5rem+env(safe-area-inset-bottom))] md:pb-0`}>
            <motion.div
              key={activeView}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.15 }}
              className="flex-1 min-h-0 flex flex-col"
            >
              {renderContent()}
            </motion.div>
          </main>

          {/* â”€â”€ Mobile Bottom Navigation â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
               grid-cols-5 (was grid-cols-4) to correctly fit all 5 items.
               pb-safe adds env(safe-area-inset-bottom) for notched phones.
          â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
          <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 shadow-2xl z-30 pb-[env(safe-area-inset-bottom)]">
            <div className="grid grid-cols-5">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeView === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => handleNavClick(item.id)}
                    className={`flex flex-col items-center gap-0.5 pt-2 pb-1 transition-colors ${isActive ? 'text-[#1B4FFF]' : 'text-gray-400'}`}
                  >
                    <span className={`flex items-center justify-center w-10 h-7 rounded-full transition-all ${isActive ? 'bg-gradient-to-r from-[#1B4FFF] to-[#00C896] shadow-md' : ''}`}>
                      <Icon style={{ width: 18, height: 18 }} className={isActive ? 'text-white' : ''} />
                    </span>
                    <span className={`text-[9px] font-semibold leading-none ${isActive ? 'text-[#1B4FFF]' : 'text-gray-400'}`}>
                      {item.label.split(' ')[0]}
                    </span>
                  </button>
                );
              })}
            </div>
          </nav>

        </div>
        <Toaster position="top-right" richColors />
      </FinanceProvider>
    </SettingsProvider>
  );
}

