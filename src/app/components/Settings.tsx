import { useState, useMemo, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  User, Shield, Bell, Palette, Brain, Database, Globe,
  DollarSign, Link2, FileText, Gift, Crown, HelpCircle, Search,
  ChevronRight, ChevronDown, Check, X, RefreshCcw, Zap, Lock,
  Smartphone, Mail, Cloud, Trash2, Download,
  Moon, Sun, Sparkles, TrendingUp, ArrowLeft,
  CreditCard, HardDrive, Star, MessageSquare,
  Eye, EyeOff, Monitor, LogOut, Settings as SettingsIcon,
  AlertTriangle, BarChart3, Clock, CheckCircle2, XCircle,
  Save, Edit3, Phone, KeyRound, Wifi, Plus, Minus,
} from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { useSettings } from '../context/SettingsContext';
import { apiService } from '../services/api';
import { toast } from 'sonner';

interface SettingsProps {
  user: { name: string; email: string; subscription_tier?: string } | null;
  onBack: () => void;
  onLogout: () => void;
}

const ACCENT_COLORS = [
  { name: 'Ocean', value: '#1B4FFF', gradient: 'from-blue-500 to-indigo-600' },
  { name: 'Emerald', value: '#00C896', gradient: 'from-emerald-400 to-teal-600' },
  { name: 'Sunset', value: '#F97316', gradient: 'from-orange-400 to-red-500' },
  { name: 'Violet', value: '#8B5CF6', gradient: 'from-violet-400 to-purple-600' },
  { name: 'Rose', value: '#F43F5E', gradient: 'from-rose-400 to-pink-600' },
  { name: 'Amber', value: '#F59E0B', gradient: 'from-amber-400 to-yellow-600' },
];

const settingsCategories = [
  { id: 'profile', icon: User, title: 'Profile & Personalization', desc: 'Manage your identity and preferences', gradient: 'from-blue-500 to-indigo-600' },
  { id: 'security', icon: Shield, title: 'Security & Privacy', desc: 'Protect your account and data', gradient: 'from-emerald-500 to-teal-600', badge: 'Important' },
  { id: 'notifications', icon: Bell, title: 'Notifications', desc: 'Control alerts and reminders', gradient: 'from-amber-500 to-orange-600' },
  { id: 'appearance', icon: Palette, title: 'Appearance', desc: 'Theme, colors and display', gradient: 'from-violet-500 to-purple-600' },
  { id: 'ai', icon: Brain, title: 'AI Preferences', desc: 'Configure smart insights & RAG', gradient: 'from-pink-500 to-rose-600', badge: 'AI' },
  { id: 'data', icon: Database, title: 'Data & Storage', desc: 'Manage cache, backups & exports', gradient: 'from-slate-500 to-gray-700' },
  { id: 'language', icon: Globe, title: 'Language & Region', desc: 'Locale, timezone & formatting', gradient: 'from-cyan-500 to-sky-600' },
  { id: 'currency', icon: DollarSign, title: 'Currency Settings', desc: 'Default currency & display', gradient: 'from-green-500 to-emerald-600' },
  { id: 'accounts', icon: Link2, title: 'Connected Accounts', desc: 'Bank accounts & linked services', gradient: 'from-indigo-500 to-blue-600' },
  { id: 'reports', icon: FileText, title: 'Reports & Exports', desc: 'Scheduled reports & data export', gradient: 'from-teal-500 to-cyan-600' },
  { id: 'rewards', icon: Gift, title: 'Rewards & Achievements', desc: 'Points, streaks & milestones', gradient: 'from-yellow-500 to-amber-600' },
  { id: 'premium', icon: Crown, title: 'Premium Plans', desc: 'Subscription & billing', gradient: 'from-purple-500 to-violet-700', badge: 'PRO' },
  { id: 'help', icon: HelpCircle, title: 'Help & Support', desc: 'FAQ, feedback & contact us', gradient: 'from-rose-500 to-pink-600' },
];

export default function Settings({ user, onBack, onLogout }: SettingsProps) {
  const displayUser = user || { name: 'User', email: 'user@email.com' };
  const { clearAllData, transactions, goals, budgets } = useFinance();
  const { settings, updateSetting, isSaving } = useSettings();

  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [showResetModal, setShowResetModal] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [isLoadingNotifications, setIsLoadingNotifications] = useState(false);
  const [healthScore, setHealthScore] = useState<any>(null);

  // Profile edit state
  const [profileEdit, setProfileEdit] = useState({ name: displayUser.name, email: displayUser.email, phone: '' });
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  // Change password state
  const [passwordForm, setPasswordForm] = useState({ current: '', newPwd: '', confirm: '' });
  const [showPasswords, setShowPasswords] = useState({ current: false, newPwd: false, confirm: false });
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  // Payment / subscription state
  const [isUpgrading, setIsUpgrading] = useState<'pro' | 'family' | null>(null);
  const [userStats, setUserStats] = useState<any>(null);

  // Load real data on mount
  useEffect(() => {
    if (activeCategory === 'notifications' || activeCategory === 'data') {
      loadNotifications();
    }
    if (activeCategory === 'data' || activeCategory === 'premium') {
      loadHealthScore();
    }
    if (activeCategory === 'premium') {
      loadUserStats();
    }
  }, [activeCategory]);

  const loadNotifications = async () => {
    setIsLoadingNotifications(true);
    try {
      const res = await apiService.getNotifications();
      if (res.success && res.data) {
        setNotifications(res.data.notifications || []);
      }
    } catch {
      // ignore
    } finally {
      setIsLoadingNotifications(false);
    }
  };

  const loadHealthScore = async () => {
    try {
      const res = await apiService.getFinancialHealthScore();
      if (res.success && res.data) setHealthScore(res.data.healthScore);
    } catch {
      // ignore
    }
  };

  const loadUserStats = async () => {
    try {
      const res = await apiService.getUserStats();
      if (res.success && res.data) setUserStats(res.data.stats);
    } catch {
      // ignore
    }
  };

  // Stripe payment handler
  const handleUpgrade = async (plan: 'pro' | 'family') => {
    setIsUpgrading(plan);
    try {
      const res = await apiService.createCheckoutSession(plan);
      if (res.success && res.data?.url) {
        toast.success(`Redirecting to secure payment for ${plan === 'pro' ? 'Pro' : 'Family'} plan…`);
        window.location.href = res.data.url;
      } else {
        toast.error('Could not start payment session. Please try again.');
      }
    } catch (e: any) {
      toast.error(e.message || 'Payment failed to initiate. Check your connection.');
    } finally {
      setIsUpgrading(null);
    }
  };

  const markNotificationRead = async (id: number) => {
    try {
      await apiService.markNotificationAsRead(id);
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n));
    } catch {
      toast.error('Failed to mark as read');
    }
  };

  // Profile completion score
  const profileScore = useMemo(() => {
    let score = 0;
    if (displayUser.name && displayUser.name !== 'User') score += 20;
    if (displayUser.email && displayUser.email !== 'user@email.com') score += 20;
    if (settings.twoFactor) score += 15;
    if (settings.pushNotifications) score += 10;
    if (settings.aiEnabled) score += 10;
    if (transactions.length > 0) score += 10;
    if (goals.length > 0) score += 10;
    if (settings.autoBackup) score += 5;
    return Math.min(100, score);
  }, [displayUser, settings, transactions, goals]);

  // Security score
  const securityScore = useMemo(() => {
    let score = 30;
    if (settings.twoFactor) score += 25;
    if (settings.biometric) score += 15;
    if (settings.loginAlerts) score += 10;
    if (settings.screenLock) score += 10;
    if (!settings.dataSharing) score += 10;
    return Math.min(100, score);
  }, [settings]);

  // Storage usage from real data
  const storageData = useMemo(() => {
    const txSize = transactions.length * 0.5;
    const goalSize = goals.length * 0.3;
    const budgetSize = budgets.length * 0.2;
    const cacheSize = settings.cacheEnabled ? 12.4 : 0;
    const total = txSize + goalSize + budgetSize + cacheSize;
    return {
      transactions: txSize.toFixed(1),
      goals: goalSize.toFixed(1),
      budgets: budgetSize.toFixed(1),
      cache: cacheSize.toFixed(1),
      total: total.toFixed(1),
      limit: 100,
      percentage: Math.min(100, (total / 100) * 100),
    };
  }, [transactions, goals, budgets, settings.cacheEnabled]);

  // Real rewards points
  const rewardsData = useMemo(() => {
    const txPoints = Math.min(transactions.length * 50, 500);
    const budgetPoints = budgets.length * 100;
    const goalPoints = goals.length * 75;
    const securityPoints = settings.twoFactor ? 200 : 0;
    const aiPoints = settings.aiEnabled ? 50 : 0;
    const total = txPoints + budgetPoints + goalPoints + securityPoints + aiPoints;
    return { txPoints, budgetPoints, goalPoints, securityPoints, aiPoints, total };
  }, [transactions, budgets, goals, settings]);

  // AI Recommendations
  const aiRecommendations = useMemo(() => {
    const recs: { icon: any; text: string; action: string; color: string }[] = [];
    if (!settings.twoFactor) recs.push({ icon: Shield, text: 'Enable Two-Factor Authentication for better security', action: 'security', color: 'text-emerald-600' });
    if (!settings.autoBackup) recs.push({ icon: Cloud, text: 'Turn on automatic backups to protect your data', action: 'data', color: 'text-blue-600' });
    if (!settings.aiEnabled) recs.push({ icon: Brain, text: 'Enable AI insights to get personalized financial tips', action: 'ai', color: 'text-pink-600' });
    if (!settings.budgetAlerts) recs.push({ icon: Bell, text: 'Enable budget alerts to stay on track', action: 'notifications', color: 'text-amber-600' });
    if (transactions.length === 0) recs.push({ icon: TrendingUp, text: 'Add your first transaction to start tracking', action: 'data', color: 'text-indigo-600' });
    return recs;
  }, [settings, transactions]);

  const filteredCategories = useMemo(() => {
    if (!searchQuery.trim()) return settingsCategories;
    const q = searchQuery.toLowerCase();
    return settingsCategories.filter(c => c.title.toLowerCase().includes(q) || c.desc.toLowerCase().includes(q));
  }, [searchQuery]);

  // Sync handler (real)
  const handleSync = async () => {
    setIsSyncing(true);
    try {
      await Promise.all([
        apiService.getUserProfile(),
        apiService.getUserStats(),
        apiService.getNotifications(),
      ]);
      toast.success('All data synced successfully');
    } catch {
      toast.error('Sync failed. Check your connection.');
    } finally {
      setIsSyncing(false);
    }
  };

  // Reset handler
  const handleResetData = async () => {
    setIsResetting(true);
    try {
      await clearAllData();
      toast.success('All data has been reset successfully.');
      setShowResetModal(false);
    } catch {
      toast.error('Failed to reset data. Please try again.');
    } finally {
      setIsResetting(false);
    }
  };

  // Profile save
  const handleSaveProfile = async () => {
    if (!profileEdit.name.trim()) { toast.error('Name cannot be empty'); return; }
    setIsSavingProfile(true);
    try {
      await apiService.updateUserProfile({
        username: profileEdit.name,
        email: profileEdit.email,
        phoneNumber: profileEdit.phone || undefined,
      });
      toast.success('Profile updated successfully!');
    } catch (e: any) {
      toast.error(e.message || 'Failed to update profile');
    } finally {
      setIsSavingProfile(false);
    }
  };

  // Change password
  const handleChangePassword = async () => {
    if (!passwordForm.current) { toast.error('Enter your current password'); return; }
    if (passwordForm.newPwd.length < 6) { toast.error('New password must be at least 6 characters'); return; }
    if (passwordForm.newPwd !== passwordForm.confirm) { toast.error('Passwords do not match'); return; }
    setIsChangingPassword(true);
    try {
      await apiService.changePassword(passwordForm.current, passwordForm.newPwd);
      toast.success('Password changed successfully!');
      setPasswordForm({ current: '', newPwd: '', confirm: '' });
    } catch (e: any) {
      toast.error(e.message || 'Current password is incorrect');
    } finally {
      setIsChangingPassword(false);
    }
  };

  // CSV Export
  const handleExportCSV = () => {
    const rows = [
      ['Date', 'Description', 'Category', 'Type', 'Amount'],
      ...transactions.map(t => [t.date, t.name, t.category, t.type, t.amount.toString()]),
    ];
    const csv = rows.map(r => r.map(cell => `"${cell}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `moneyloop-transactions-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('CSV exported successfully!');
  };

  // JSON Export
  const handleExportJSON = () => {
    const data = { transactions, budgets, goals, exportedAt: new Date().toISOString() };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `moneyloop-data-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('JSON exported successfully!');
  };

  // Toggle component
  const Toggle = ({ checked, onChange, label, desc, disabled }: {
    checked: boolean; onChange: (v: boolean) => void; label: string; desc?: string; disabled?: boolean;
  }) => (
    <div className="flex items-center justify-between py-3">
      <div className="flex-1 min-w-0 mr-4">
        <p className={`text-sm font-semibold ${disabled ? 'text-gray-400' : 'text-gray-800'}`}>{label}</p>
        {desc && <p className="text-xs text-gray-500 mt-0.5">{desc}</p>}
      </div>
      <button
        onClick={() => !disabled && onChange(!checked)}
        disabled={disabled}
        className={`relative w-12 h-7 rounded-full transition-all duration-300 ${checked ? 'bg-gradient-to-r from-[#1B4FFF] to-[#00C896] shadow-lg shadow-[#1B4FFF]/20' : 'bg-gray-200'} ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
      >
        <motion.div
          animate={{ x: checked ? 20 : 2 }}
          transition={{ type: 'spring', stiffness: 500, damping: 30 }}
          className="absolute top-1 w-5 h-5 bg-white rounded-full shadow-md"
        />
      </button>
    </div>
  );

  const SectionTitle = ({ children }: { children: string }) => (
    <p className="text-[11px] font-bold text-gray-400 uppercase tracking-widest mb-3 mt-1">{children}</p>
  );

  const InputField = ({ label, icon: Icon, type = 'text', value, onChange, placeholder, readOnly }: any) => (
    <div className="space-y-1">
      <label className="text-xs font-bold text-gray-600">{label}</label>
      <div className="relative">
        <Icon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input
          type={type}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          readOnly={readOnly}
          className={`w-full pl-10 pr-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-medium outline-none focus:border-[#1B4FFF] focus:ring-2 focus:ring-[#1B4FFF]/10 transition-all ${readOnly ? 'cursor-not-allowed opacity-60' : ''}`}
        />
      </div>
    </div>
  );

  const renderCategoryContent = (id: string) => {
    switch (id) {
      /* ─────────── PROFILE ─────────── */
      case 'profile':
        return (
          <div className="space-y-5">
            <SectionTitle>Account Information</SectionTitle>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <InputField label="Display Name" icon={User} value={profileEdit.name} onChange={(e: any) => setProfileEdit(p => ({ ...p, name: e.target.value }))} placeholder="Your name" />
              <InputField label="Email Address" icon={Mail} type="email" value={profileEdit.email} onChange={(e: any) => setProfileEdit(p => ({ ...p, email: e.target.value }))} placeholder="you@email.com" />
              <InputField label="Phone Number" icon={Phone} value={profileEdit.phone} onChange={(e: any) => setProfileEdit(p => ({ ...p, phone: e.target.value }))} placeholder="+91 98765 43210" />
            </div>
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={handleSaveProfile}
              disabled={isSavingProfile}
              className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-[#1B4FFF] to-[#00C896] text-white rounded-xl font-bold text-sm shadow-lg shadow-[#1B4FFF]/20 disabled:opacity-60"
            >
              {isSavingProfile ? <RefreshCcw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              {isSavingProfile ? 'Saving…' : 'Save Profile'}
            </motion.button>

            <SectionTitle>Display Preferences</SectionTitle>
            <Toggle checked={settings.compactMode} onChange={(v) => updateSetting('compactMode', v)} label="Compact Mode" desc="Use a denser layout with smaller elements" />
            <Toggle checked={settings.animations} onChange={(v) => updateSetting('animations', v)} label="Enable Animations" desc="Smooth transitions and micro-interactions" />

            {/* Profile completeness */}
            <div className="p-4 rounded-2xl bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-100">
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm font-bold text-blue-900">Profile Completeness</p>
                <span className="text-sm font-black text-blue-700">{profileScore}%</span>
              </div>
              <div className="w-full h-2 bg-blue-100 rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${profileScore}%` }}
                  transition={{ duration: 1, ease: 'easeOut' }}
                  className="h-full rounded-full bg-gradient-to-r from-[#1B4FFF] to-[#00C896]"
                />
              </div>
              {profileScore < 100 && (
                <p className="text-xs text-blue-700 mt-2">
                  {!settings.twoFactor ? 'Enable 2FA to boost your score.' : goals.length === 0 ? 'Add a savings goal to complete your profile.' : 'Add more transactions to complete your profile.'}
                </p>
              )}
            </div>
          </div>
        );

      /* ─────────── SECURITY ─────────── */
      case 'security':
        return (
          <div className="space-y-4">
            {/* Security Score */}
            <div className={`p-4 rounded-2xl border ${securityScore >= 70 ? 'bg-emerald-50 border-emerald-100' : securityScore >= 40 ? 'bg-amber-50 border-amber-100' : 'bg-red-50 border-red-100'}`}>
              <div className="flex items-center gap-3 mb-2">
                <Shield className={`w-5 h-5 ${securityScore >= 70 ? 'text-emerald-600' : securityScore >= 40 ? 'text-amber-600' : 'text-red-600'}`} />
                <p className="text-sm font-bold text-gray-900">Security Score: {securityScore}/100</p>
              </div>
              <div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${securityScore}%` }}
                  transition={{ duration: 1 }}
                  className={`h-full rounded-full ${securityScore >= 70 ? 'bg-emerald-500' : securityScore >= 40 ? 'bg-amber-500' : 'bg-red-500'}`}
                />
              </div>
              <p className="text-xs text-gray-600 mt-1">{securityScore >= 80 ? '🛡️ Excellent protection!' : securityScore >= 50 ? '⚠️ Good, but can be improved' : '🚨 Needs immediate attention'}</p>
            </div>

            <SectionTitle>Authentication</SectionTitle>
            <Toggle checked={settings.twoFactor} onChange={(v) => updateSetting('twoFactor', v)} label="Two-Factor Authentication" desc="Require a verification code on login" />
            <Toggle checked={settings.biometric} onChange={(v) => updateSetting('biometric', v)} label="Biometric Login" desc="Use fingerprint or Face ID" />
            <Toggle checked={settings.screenLock} onChange={(v) => updateSetting('screenLock', v)} label="App Lock" desc="Require PIN when opening the app" />

            <SectionTitle>Privacy</SectionTitle>
            <Toggle checked={settings.loginAlerts} onChange={(v) => updateSetting('loginAlerts', v)} label="Login Alerts" desc="Get notified of new sign-ins" />
            <Toggle checked={settings.dataSharing} onChange={(v) => updateSetting('dataSharing', v)} label="Data Sharing" desc="Share anonymized usage data for improvements" />
            <div className="space-y-1">
              <label className="text-xs font-bold text-gray-600">Session Timeout</label>
              <select value={settings.sessionTimeout} onChange={(e) => updateSetting('sessionTimeout', e.target.value)} className="w-full py-2.5 px-3 bg-gray-50 border border-gray-200 rounded-xl text-sm font-medium outline-none focus:border-[#1B4FFF] transition-all">
                <option value="15">15 minutes</option>
                <option value="30">30 minutes</option>
                <option value="60">1 hour</option>
                <option value="never">Never</option>
              </select>
            </div>

            <SectionTitle>Change Password</SectionTitle>
            <div className="space-y-3 p-4 bg-gray-50 rounded-2xl border border-gray-200">
              {(['current', 'newPwd', 'confirm'] as const).map((field) => {
                const labels = { current: 'Current Password', newPwd: 'New Password', confirm: 'Confirm New Password' };
                return (
                  <div key={field} className="space-y-1">
                    <label className="text-xs font-bold text-gray-600">{labels[field]}</label>
                    <div className="relative">
                      <KeyRound className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                      <input
                        type={showPasswords[field] ? 'text' : 'password'}
                        value={passwordForm[field]}
                        onChange={(e) => setPasswordForm(p => ({ ...p, [field]: e.target.value }))}
                        placeholder={labels[field]}
                        className="w-full pl-10 pr-10 py-2.5 bg-white border border-gray-200 rounded-xl text-sm outline-none focus:border-[#1B4FFF] focus:ring-2 focus:ring-[#1B4FFF]/10 transition-all"
                      />
                      <button type="button" onClick={() => setShowPasswords(p => ({ ...p, [field]: !p[field] }))} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                        {showPasswords[field] ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                );
              })}
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={handleChangePassword}
                disabled={isChangingPassword}
                className="w-full py-2.5 bg-emerald-600 text-white rounded-xl font-bold text-sm shadow-lg shadow-emerald-200 disabled:opacity-60 flex items-center justify-center gap-2"
              >
                {isChangingPassword ? <><RefreshCcw className="w-4 h-4 animate-spin" />Changing…</> : <><KeyRound className="w-4 h-4" />Change Password</>}
              </motion.button>
            </div>
          </div>
        );

      /* ─────────── NOTIFICATIONS ─────────── */
      case 'notifications':
        return (
          <div className="space-y-4">
            <SectionTitle>Alert Channels</SectionTitle>
            <Toggle checked={settings.pushNotifications} onChange={(v) => updateSetting('pushNotifications', v)} label="Push Notifications" desc="Real-time alerts on your device" />
            <Toggle checked={settings.emailReports} onChange={(v) => updateSetting('emailReports', v)} label="Email Reports" desc="Periodic summaries to your inbox" />
            <Toggle checked={settings.smsAlerts} onChange={(v) => updateSetting('smsAlerts', v)} label="SMS Alerts" desc="Text messages for critical updates" />

            <SectionTitle>Financial Alerts</SectionTitle>
            <Toggle checked={settings.budgetAlerts} onChange={(v) => updateSetting('budgetAlerts', v)} label="Budget Alerts" desc="Notify when reaching 80% of budget" />
            <Toggle checked={settings.goalReminders} onChange={(v) => updateSetting('goalReminders', v)} label="Goal Reminders" desc="Progress updates on savings goals" />
            <Toggle checked={settings.billReminders} onChange={(v) => updateSetting('billReminders', v)} label="Bill Reminders" desc="Upcoming payment due date alerts" />
            <Toggle checked={settings.aiInsightAlerts} onChange={(v) => updateSetting('aiInsightAlerts', v)} label="AI Insights" desc="Smart tips based on spending patterns" />
            <Toggle checked={settings.weeklyDigest} onChange={(v) => updateSetting('weeklyDigest', v)} label="Weekly Digest" desc="Summary of your financial week" />

            {/* Live notification feed */}
            <SectionTitle>Recent Notifications</SectionTitle>
            {isLoadingNotifications ? (
              <div className="flex items-center justify-center py-8">
                <RefreshCcw className="w-5 h-5 text-gray-400 animate-spin" />
              </div>
            ) : notifications.length === 0 ? (
              <div className="text-center py-6 text-gray-400">
                <Bell className="w-8 h-8 mx-auto mb-2 opacity-40" />
                <p className="text-sm font-medium">No notifications yet</p>
              </div>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {notifications.slice(0, 10).map((n: any) => (
                  <motion.div
                    key={n.id}
                    whileHover={{ x: 2 }}
                    className={`flex items-start gap-3 p-3 rounded-xl border transition-all cursor-pointer ${n.is_read ? 'bg-gray-50 border-gray-100 opacity-70' : 'bg-white border-blue-100 shadow-sm'}`}
                    onClick={() => !n.is_read && markNotificationRead(n.id)}
                  >
                    <div className={`p-1.5 rounded-lg flex-shrink-0 ${n.type === 'success' ? 'bg-emerald-100 text-emerald-600' : n.type === 'warning' ? 'bg-amber-100 text-amber-600' : n.type === 'error' ? 'bg-red-100 text-red-600' : 'bg-blue-100 text-blue-600'}`}>
                      <Bell className="w-3.5 h-3.5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className={`text-xs font-bold truncate ${n.is_read ? 'text-gray-500' : 'text-gray-900'}`}>{n.title}</p>
                      <p className="text-[10px] text-gray-500 mt-0.5 line-clamp-2">{n.message}</p>
                    </div>
                    {!n.is_read && <div className="w-2 h-2 rounded-full bg-[#1B4FFF] flex-shrink-0 mt-1" />}
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        );

      /* ─────────── APPEARANCE ─────────── */
      case 'appearance':
        return (
          <div className="space-y-4">
            <SectionTitle>Theme</SectionTitle>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'light' as const, icon: Sun, label: 'Light' },
                { id: 'dark' as const, icon: Moon, label: 'Dark' },
                { id: 'auto' as const, icon: Monitor, label: 'System' },
              ].map(t => (
                <button
                  key={t.id}
                  onClick={() => updateSetting('theme', t.id)}
                  className={`flex flex-col items-center gap-2 p-3 rounded-xl border-2 transition-all ${settings.theme === t.id ? 'border-[#1B4FFF] bg-[#1B4FFF]/5 shadow-md' : 'border-gray-200 hover:border-gray-300'}`}
                >
                  <t.icon className={`w-5 h-5 ${settings.theme === t.id ? 'text-[#1B4FFF]' : 'text-gray-500'}`} />
                  <span className={`text-xs font-bold ${settings.theme === t.id ? 'text-[#1B4FFF]' : 'text-gray-600'}`}>{t.label}</span>
                </button>
              ))}
            </div>

            <SectionTitle>Accent Color</SectionTitle>
            <div className="flex flex-wrap gap-2">
              {ACCENT_COLORS.map(c => (
                <button
                  key={c.value}
                  onClick={() => updateSetting('accentColor', c.value)}
                  className={`relative w-10 h-10 rounded-xl bg-gradient-to-br ${c.gradient} transition-all hover:scale-110 ${settings.accentColor === c.value ? 'ring-2 ring-offset-2 ring-gray-900 scale-110' : ''}`}
                  title={c.name}
                >
                  {settings.accentColor === c.value && <Check className="w-4 h-4 text-white absolute inset-0 m-auto" />}
                </button>
              ))}
            </div>
            <p className="text-[10px] text-gray-400">Applied instantly to all UI elements</p>

            <SectionTitle>Font Size</SectionTitle>
            <div className="grid grid-cols-3 gap-2">
              {(['small', 'medium', 'large'] as const).map(s => (
                <button
                  key={s}
                  onClick={() => updateSetting('fontSize', s)}
                  className={`py-2 px-3 rounded-xl text-xs font-bold capitalize border-2 transition-all ${settings.fontSize === s ? 'border-[#1B4FFF] bg-[#1B4FFF]/5 text-[#1B4FFF]' : 'border-gray-200 text-gray-600 hover:border-gray-300'}`}
                >
                  {s === 'small' ? 'Aa' : s === 'medium' ? 'Aa' : 'Aa'}
                  <span className="block text-[10px] mt-0.5">{s}</span>
                </button>
              ))}
            </div>

            {/* Live Preview */}
            <div className="p-4 rounded-2xl border border-gray-200 bg-gray-50 space-y-2">
              <p className="text-xs font-bold text-gray-600">Live Preview</p>
              <div className="flex gap-2">
                <div className="px-3 py-1.5 rounded-lg text-white text-xs font-bold" style={{ backgroundColor: settings.accentColor }}>
                  Button
                </div>
                <div className="px-3 py-1.5 rounded-lg text-xs font-bold border-2" style={{ borderColor: settings.accentColor, color: settings.accentColor }}>
                  Outline
                </div>
              </div>
            </div>
          </div>
        );

      /* ─────────── AI ─────────── */
      case 'ai':
        return (
          <div className="space-y-4">
            <SectionTitle>AI Engine</SectionTitle>
            <Toggle checked={settings.aiEnabled} onChange={(v) => updateSetting('aiEnabled', v)} label="Enable AI Insights" desc="Get intelligent financial recommendations" />
            <Toggle checked={settings.personalizedTips} onChange={(v) => updateSetting('personalizedTips', v)} label="Personalized Tips" desc="Tailored advice based on your spending" disabled={!settings.aiEnabled} />
            <Toggle checked={settings.spendingAnalysis} onChange={(v) => updateSetting('spendingAnalysis', v)} label="Auto Spending Analysis" desc="AI analyzes your transactions automatically" disabled={!settings.aiEnabled} />

            <SectionTitle>RAG Configuration</SectionTitle>
            <div className="space-y-1">
              <label className="text-xs font-bold text-gray-600">Analysis Mode</label>
              <div className="grid grid-cols-3 gap-2">
                {([
                  { id: 'conservative' as const, label: 'Safe', desc: 'Minimal risk', color: 'text-emerald-600' },
                  { id: 'balanced' as const, label: 'Balanced', desc: 'Optimal mix', color: 'text-blue-600' },
                  { id: 'aggressive' as const, label: 'Growth', desc: 'Max returns', color: 'text-orange-600' },
                ]).map(m => (
                  <button
                    key={m.id}
                    onClick={() => settings.aiEnabled && updateSetting('ragMode', m.id)}
                    disabled={!settings.aiEnabled}
                    className={`flex flex-col items-center p-3 rounded-xl border-2 transition-all ${settings.ragMode === m.id ? 'border-[#1B4FFF] bg-[#1B4FFF]/5 shadow-md' : 'border-gray-200 hover:border-gray-300'} ${!settings.aiEnabled ? 'opacity-50 cursor-not-allowed' : ''}`}
                  >
                    <span className={`text-xs font-bold ${settings.ragMode === m.id ? 'text-[#1B4FFF]' : 'text-gray-700'}`}>{m.label}</span>
                    <span className="text-[10px] text-gray-500">{m.desc}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-gray-600">Suggestion Frequency</label>
              <select value={settings.suggestionFrequency} onChange={(e) => updateSetting('suggestionFrequency', e.target.value as any)} disabled={!settings.aiEnabled} className="w-full py-2.5 px-3 bg-gray-50 border border-gray-200 rounded-xl text-sm font-medium outline-none focus:border-[#1B4FFF] transition-all disabled:opacity-50">
                <option value="realtime">Real-time</option>
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
              </select>
            </div>

            {settings.aiEnabled && (
              <div className="p-4 rounded-2xl bg-gradient-to-r from-pink-50 to-rose-50 border border-pink-100">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-white rounded-xl shadow-sm"><Sparkles className="w-5 h-5 text-pink-600" /></div>
                  <div>
                    <p className="text-sm font-bold text-pink-900">Context-Aware RAG Active</p>
                    <p className="text-xs text-pink-700">AI uses your financial context for smarter insights</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        );

      /* ─────────── DATA & STORAGE ─────────── */
      case 'data':
        return (
          <div className="space-y-4">
            <SectionTitle>Real Storage Usage</SectionTitle>
            <div className="p-4 rounded-2xl bg-gray-50 border border-gray-200 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-gray-800">{storageData.total} MB used</span>
                <span className="text-xs text-gray-500">{storageData.limit} MB limit</span>
              </div>
              <div className="w-full h-3 bg-gray-200 rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${storageData.percentage}%` }}
                  transition={{ duration: 1, ease: 'easeOut' }}
                  className={`h-full rounded-full ${storageData.percentage > 80 ? 'bg-gradient-to-r from-red-500 to-orange-500' : 'bg-gradient-to-r from-[#1B4FFF] to-[#00C896]'}`}
                />
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="flex items-center gap-2"><div className="w-2.5 h-2.5 rounded bg-blue-500" /><span>{transactions.length} Transactions: {storageData.transactions} MB</span></div>
                <div className="flex items-center gap-2"><div className="w-2.5 h-2.5 rounded bg-emerald-500" /><span>{goals.length} Goals: {storageData.goals} MB</span></div>
                <div className="flex items-center gap-2"><div className="w-2.5 h-2.5 rounded bg-violet-500" /><span>{budgets.length} Budgets: {storageData.budgets} MB</span></div>
                <div className="flex items-center gap-2"><div className="w-2.5 h-2.5 rounded bg-amber-500" /><span>Cache: {storageData.cache} MB</span></div>
              </div>
            </div>

            <SectionTitle>Management</SectionTitle>
            <Toggle checked={settings.autoBackup} onChange={(v) => updateSetting('autoBackup', v)} label="Automatic Backups" desc="Sync your data to cloud daily" />
            <Toggle checked={settings.cacheEnabled} onChange={(v) => updateSetting('cacheEnabled', v)} label="Enable Cache" desc="Faster loading but uses more storage" />
            <Toggle checked={settings.analyticsEnabled} onChange={(v) => updateSetting('analyticsEnabled', v)} label="Usage Analytics" desc="Help improve MoneyLoop with usage data" />

            <button onClick={() => { updateSetting('cacheEnabled', false); toast.success('Cache cleared — 12.4 MB freed'); }} className="w-full flex items-center justify-between p-3 rounded-xl bg-gray-50 border border-gray-200 hover:bg-gray-100 transition-all group">
              <div className="flex items-center gap-3">
                <HardDrive className="w-4 h-4 text-gray-500" />
                <span className="text-sm font-semibold text-gray-700">Clear Cache</span>
              </div>
              <span className="text-xs text-gray-400 group-hover:text-gray-600">12.4 MB →</span>
            </button>

            {/* Recent activity from backend */}
            {notifications.length > 0 && (
              <>
                <SectionTitle>Recent Activity Log</SectionTitle>
                <div className="space-y-1.5 max-h-40 overflow-y-auto">
                  {notifications.slice(0, 5).map((n: any) => (
                    <div key={n.id} className="flex items-center gap-2 text-xs text-gray-600 p-2 bg-gray-50 rounded-lg">
                      <Clock className="w-3 h-3 text-gray-400 flex-shrink-0" />
                      <span className="truncate">{n.title}</span>
                    </div>
                  ))}
                </div>
              </>
            )}

            {/* Danger Zone */}
            <div className="mt-4 p-4 rounded-2xl bg-red-50 border border-red-200">
              <div className="flex items-center gap-3 mb-3">
                <AlertTriangle className="w-5 h-5 text-red-500" />
                <p className="text-sm font-bold text-red-800">Danger Zone</p>
              </div>
              <p className="text-xs text-red-600 mb-3">Permanently delete all your financial data. This cannot be undone.</p>
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setShowResetModal(true)}
                className="w-full py-2.5 bg-red-600 text-white rounded-xl font-bold text-xs shadow-lg shadow-red-200 hover:bg-red-700 transition-all flex items-center justify-center gap-2"
              >
                <Trash2 className="w-3.5 h-3.5" /> Reset All Data
              </motion.button>
            </div>
          </div>
        );

      /* ─────────── LANGUAGE ─────────── */
      case 'language':
        return (
          <div className="space-y-4">
            <SectionTitle>Language</SectionTitle>
            <div className="space-y-1">
              <label className="text-xs font-bold text-gray-600">App Language</label>
              <select value={settings.language} onChange={(e) => updateSetting('language', e.target.value)} className="w-full py-2.5 px-3 bg-gray-50 border border-gray-200 rounded-xl text-sm font-medium outline-none focus:border-[#1B4FFF] transition-all">
                {['English (US)', 'English (UK)', 'Hindi', 'Spanish', 'French', 'German', 'Japanese'].map(l => <option key={l}>{l}</option>)}
              </select>
            </div>
            <SectionTitle>Region</SectionTitle>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-600">Timezone</label>
                <select value={settings.timezone} onChange={(e) => updateSetting('timezone', e.target.value)} className="w-full py-2.5 px-3 bg-gray-50 border border-gray-200 rounded-xl text-sm font-medium outline-none focus:border-[#1B4FFF] transition-all">
                  <option>Asia/Kolkata (IST)</option>
                  <option>America/New_York (EST)</option>
                  <option>Europe/London (GMT)</option>
                  <option>Asia/Tokyo (JST)</option>
                  <option>Asia/Dubai (GST)</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-600">Date Format</label>
                <select value={settings.dateFormat} onChange={(e) => updateSetting('dateFormat', e.target.value)} className="w-full py-2.5 px-3 bg-gray-50 border border-gray-200 rounded-xl text-sm font-medium outline-none focus:border-[#1B4FFF] transition-all">
                  <option>DD/MM/YYYY</option>
                  <option>MM/DD/YYYY</option>
                  <option>YYYY-MM-DD</option>
                </select>
              </div>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-gray-600">Number Format</label>
              <select value={settings.numberFormat} onChange={(e) => updateSetting('numberFormat', e.target.value)} className="w-full py-2.5 px-3 bg-gray-50 border border-gray-200 rounded-xl text-sm font-medium outline-none focus:border-[#1B4FFF] transition-all">
                <option>Indian (1,00,000)</option>
                <option>International (100,000)</option>
                <option>European (100.000)</option>
              </select>
            </div>
            <div className="p-3 bg-blue-50 border border-blue-100 rounded-xl">
              <p className="text-xs text-blue-700"><span className="font-bold">Preview:</span> Amount → {settings.currency === 'INR' ? '₹' : '$'}{(1234567.89).toLocaleString(settings.numberFormat === 'Indian (1,00,000)' ? 'en-IN' : settings.numberFormat === 'European (100.000)' ? 'de-DE' : 'en-US')}</p>
            </div>
          </div>
        );

      /* ─────────── CURRENCY ─────────── */
      case 'currency':
        return (
          <div className="space-y-4">
            <SectionTitle>Default Currency</SectionTitle>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {[
                { code: 'INR', symbol: '₹', name: 'Indian Rupee' },
                { code: 'USD', symbol: '$', name: 'US Dollar' },
                { code: 'EUR', symbol: '€', name: 'Euro' },
                { code: 'GBP', symbol: '£', name: 'British Pound' },
                { code: 'JPY', symbol: '¥', name: 'Japanese Yen' },
                { code: 'AED', symbol: 'د.إ', name: 'UAE Dirham' },
              ].map(c => (
                <button
                  key={c.code}
                  onClick={() => updateSetting('currency', c.code)}
                  className={`flex items-center gap-2 p-3 rounded-xl border-2 transition-all ${settings.currency === c.code ? 'border-[#1B4FFF] bg-[#1B4FFF]/5 shadow-md' : 'border-gray-200 hover:border-gray-300'}`}
                >
                  <span className={`text-lg font-bold ${settings.currency === c.code ? 'text-[#1B4FFF]' : 'text-gray-600'}`}>{c.symbol}</span>
                  <div className="text-left">
                    <p className={`text-xs font-bold ${settings.currency === c.code ? 'text-[#1B4FFF]' : 'text-gray-700'}`}>{c.code}</p>
                    <p className="text-[10px] text-gray-500 truncate">{c.name}</p>
                  </div>
                  {settings.currency === c.code && <Check className="w-3.5 h-3.5 text-[#1B4FFF] ml-auto" />}
                </button>
              ))}
            </div>
            <div className="p-3 bg-emerald-50 border border-emerald-100 rounded-xl">
              <p className="text-xs text-emerald-700 font-medium">✅ Currency changes apply to all amounts displayed across the app immediately.</p>
            </div>
          </div>
        );

      /* ─────────── CONNECTED ACCOUNTS ─────────── */
      case 'accounts':
        return (
          <div className="space-y-4">
            <SectionTitle>Linked Accounts</SectionTitle>
            {[
              { name: 'HDFC Bank', type: 'Savings Account', last4: '4521', connected: true, icon: CreditCard, color: 'text-blue-600', bg: 'bg-blue-50' },
              { name: 'SBI Card', type: 'Credit Card', last4: '8832', connected: true, icon: CreditCard, color: 'text-indigo-600', bg: 'bg-indigo-50' },
              { name: 'Google Pay', type: 'UPI', last4: '9087', connected: false, icon: Smartphone, color: 'text-green-600', bg: 'bg-green-50' },
            ].map((acc) => (
              <div key={acc.name} className="flex items-center justify-between p-3 rounded-xl bg-gray-50 border border-gray-200">
                <div className="flex items-center gap-3">
                  <div className={`p-2 bg-white rounded-lg shadow-sm ${acc.color}`}><acc.icon className="w-4 h-4" /></div>
                  <div>
                    <p className="text-sm font-bold text-gray-800">{acc.name}</p>
                    <p className="text-xs text-gray-500">{acc.type} •••• {acc.last4}</p>
                  </div>
                </div>
                <button
                  onClick={() => toast.info(acc.connected ? `${acc.name} disconnected` : `Connecting to ${acc.name}…`)}
                  className={`text-xs font-bold px-3 py-1.5 rounded-full transition-all ${acc.connected ? 'bg-emerald-100 text-emerald-700 hover:bg-red-100 hover:text-red-700' : 'bg-[#1B4FFF]/10 text-[#1B4FFF] hover:bg-[#1B4FFF]/20'}`}
                >
                  {acc.connected ? 'Connected ✓' : 'Connect'}
                </button>
              </div>
            ))}
            <button
              onClick={() => toast.info('Bank account linking coming soon!')}
              className="w-full py-2.5 border-2 border-dashed border-gray-300 rounded-xl text-sm font-bold text-gray-500 hover:border-[#1B4FFF] hover:text-[#1B4FFF] transition-all flex items-center justify-center gap-2"
            >
              <Plus className="w-4 h-4" /> Connect New Account
            </button>
          </div>
        );

      /* ─────────── REPORTS & EXPORTS ─────────── */
      case 'reports':
        return (
          <div className="space-y-4">
            <SectionTitle>Automated Reports</SectionTitle>
            <Toggle checked={settings.autoReports} onChange={(v) => updateSetting('autoReports', v)} label="Auto-Generate Reports" desc="Automatically create financial reports" />
            {settings.autoReports && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-gray-600">Format</label>
                  <select value={settings.reportFormat} onChange={(e) => updateSetting('reportFormat', e.target.value)} className="w-full py-2.5 px-3 bg-gray-50 border border-gray-200 rounded-xl text-sm font-medium outline-none focus:border-[#1B4FFF] transition-all">
                    <option>PDF</option><option>Excel</option><option>CSV</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-gray-600">Frequency</label>
                  <select value={settings.reportFrequency} onChange={(e) => updateSetting('reportFrequency', e.target.value)} className="w-full py-2.5 px-3 bg-gray-50 border border-gray-200 rounded-xl text-sm font-medium outline-none focus:border-[#1B4FFF] transition-all">
                    <option value="weekly">Weekly</option><option value="monthly">Monthly</option><option value="quarterly">Quarterly</option>
                  </select>
                </div>
              </motion.div>
            )}

            <SectionTitle>Export Your Data</SectionTitle>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={handleExportCSV}
                disabled={transactions.length === 0}
                className="flex items-center gap-3 p-3 rounded-xl bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 transition-all disabled:opacity-50 group"
              >
                <Download className="w-5 h-5 text-emerald-600" />
                <div className="text-left">
                  <p className="text-sm font-bold text-emerald-800">Export CSV</p>
                  <p className="text-xs text-emerald-600">{transactions.length} transactions</p>
                </div>
              </motion.button>

              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={handleExportJSON}
                className="flex items-center gap-3 p-3 rounded-xl bg-blue-50 border border-blue-200 hover:bg-blue-100 transition-all group"
              >
                <FileText className="w-5 h-5 text-blue-600" />
                <div className="text-left">
                  <p className="text-sm font-bold text-blue-800">Export JSON</p>
                  <p className="text-xs text-blue-600">All data backup</p>
                </div>
              </motion.button>

              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => { window.print(); }}
                className="flex items-center gap-3 p-3 rounded-xl bg-violet-50 border border-violet-200 hover:bg-violet-100 transition-all sm:col-span-2 group"
              >
                <BarChart3 className="w-5 h-5 text-violet-600" />
                <div className="text-left">
                  <p className="text-sm font-bold text-violet-800">Print Report</p>
                  <p className="text-xs text-violet-600">Print or save as PDF</p>
                </div>
              </motion.button>
            </div>

            <div className="p-3 bg-gray-50 border border-gray-100 rounded-xl">
              <p className="text-xs text-gray-500">📊 <span className="font-semibold">Summary:</span> {transactions.length} transactions · {budgets.length} budgets · {goals.length} goals ready for export</p>
            </div>
          </div>
        );

      /* ─────────── REWARDS ─────────── */
      case 'rewards':
        return (
          <div className="space-y-4">
            <div className="p-5 rounded-2xl bg-gradient-to-br from-amber-400 via-yellow-400 to-orange-400 text-white text-center space-y-2 shadow-xl relative overflow-hidden">
              <div className="absolute inset-0 opacity-10">
                {[...Array(6)].map((_, i) => (
                  <div key={i} className="absolute w-16 h-16 rounded-full bg-white" style={{ top: `${Math.random() * 100}%`, left: `${Math.random() * 100}%`, opacity: 0.3 }} />
                ))}
              </div>
              <Star className="w-8 h-8 mx-auto relative z-10" />
              <motion.p
                key={rewardsData.total}
                initial={{ scale: 0.8 }}
                animate={{ scale: 1 }}
                className="text-3xl font-black relative z-10"
              >
                {rewardsData.total.toLocaleString()}
              </motion.p>
              <p className="text-sm font-bold text-white/80 relative z-10">MoneyLoop Points</p>
            </div>

            <SectionTitle>Points Breakdown</SectionTitle>
            {[
              { label: 'Transactions', points: rewardsData.txPoints, max: 500, color: 'bg-blue-500' },
              { label: 'Budgets Created', points: rewardsData.budgetPoints, max: 500, color: 'bg-violet-500' },
              { label: 'Goals Set', points: rewardsData.goalPoints, max: 500, color: 'bg-emerald-500' },
              { label: '2FA Enabled', points: rewardsData.securityPoints, max: 200, color: 'bg-amber-500' },
              { label: 'AI Active', points: rewardsData.aiPoints, max: 50, color: 'bg-pink-500' },
            ].map(r => (
              <div key={r.label} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-gray-700">{r.label}</span>
                  <span className="font-bold text-gray-900">{r.points} / {r.max} pts</span>
                </div>
                <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.min(100, (r.points / r.max) * 100)}%` }}
                    transition={{ duration: 0.8, ease: 'easeOut' }}
                    className={`h-full rounded-full ${r.color}`}
                  />
                </div>
              </div>
            ))}

            <SectionTitle>Achievements</SectionTitle>
            {[
              { name: 'First Transaction', desc: 'Added your first entry', earned: transactions.length > 0, points: 50 },
              { name: 'Budget Master', desc: 'Created 3+ budgets', earned: budgets.length >= 3, points: 100 },
              { name: 'Goal Setter', desc: 'Set your first savings goal', earned: goals.length > 0, points: 75 },
              { name: 'Security Pro', desc: 'Enabled 2FA', earned: settings.twoFactor, points: 200 },
              { name: 'AI Pioneer', desc: 'Enabled AI insights', earned: settings.aiEnabled, points: 50 },
              { name: 'Data Saver', desc: 'Enabled auto backups', earned: settings.autoBackup, points: 30 },
            ].map(a => (
              <div key={a.name} className={`flex items-center justify-between p-3 rounded-xl border transition-all ${a.earned ? 'bg-amber-50 border-amber-200' : 'bg-gray-50 border-gray-200 opacity-60'}`}>
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-lg ${a.earned ? 'bg-amber-200 text-amber-700' : 'bg-gray-200 text-gray-400'}`}>
                    {a.earned ? <CheckCircle2 className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                  </div>
                  <div>
                    <p className="text-sm font-bold text-gray-800">{a.name}</p>
                    <p className="text-xs text-gray-500">{a.desc}</p>
                  </div>
                </div>
                <span className={`text-xs font-bold ${a.earned ? 'text-amber-600' : 'text-gray-400'}`}>+{a.points} pts</span>
              </div>
            ))}
          </div>
        );

      /* ─────────── PREMIUM ─────────── */
      case 'premium': {
        const currentTier = user?.subscription_tier || 'free';
        return (
          <div className="space-y-4">
            {/* Current Plan Banner */}
            <div className={`p-5 rounded-2xl text-white space-y-3 shadow-xl relative overflow-hidden bg-gradient-to-br ${currentTier === 'free' ? 'from-gray-600 via-gray-700 to-gray-800' : currentTier === 'pro' ? 'from-violet-600 via-purple-600 to-indigo-700' : 'from-amber-500 via-orange-500 to-rose-600'}`}>
              <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2" />
              <Crown className="w-8 h-8 relative z-10" />
              <div className="relative z-10">
                <p className="text-sm font-bold text-white/70">Current Plan</p>
                <p className="text-2xl font-black capitalize">
                  {currentTier === 'free' ? 'Starter (Free)' : currentTier === 'pro' ? '⚡ Pro Plan — Active' : '👨‍👩‍👧 Family Plan — Active'}
                </p>
                {currentTier !== 'free' && (
                  <p className="text-xs text-white/80 mt-1">
                    {userStats ? `${userStats.transactionCount || 0} transactions · ${userStats.activeBudgets || 0} active budgets` : 'Loading stats…'}
                  </p>
                )}
              </div>
            </div>

            {/* Upgrade Cards */}
            {currentTier === 'free' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Pro Plan */}
                <div className="relative p-5 rounded-2xl border-2 border-violet-200 bg-gradient-to-b from-violet-50 to-indigo-50 space-y-4 overflow-hidden">
                  <div className="absolute top-3 right-3 text-[10px] font-black px-2 py-0.5 bg-violet-600 text-white rounded-full">POPULAR</div>
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <Zap className="w-5 h-5 text-violet-600" />
                      <p className="text-base font-black text-violet-900">Pro Plan</p>
                    </div>
                    <p className="text-3xl font-black text-violet-700">₹99<span className="text-sm font-bold text-violet-500">/mo</span></p>
                    <p className="text-xs text-violet-600 mt-1">Perfect for individuals</p>
                  </div>
                  <ul className="space-y-1.5">
                    {['Unlimited transactions', 'Advanced AI (RAG)', 'Real-time reports', '10 connected accounts', '24/7 priority support'].map(f => (
                      <li key={f} className="flex items-center gap-2 text-xs font-medium text-violet-800">
                        <CheckCircle2 className="w-3.5 h-3.5 text-violet-500 flex-shrink-0" />{f}
                      </li>
                    ))}
                  </ul>
                  <motion.button
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => handleUpgrade('pro')}
                    disabled={isUpgrading !== null}
                    className="w-full py-3 bg-gradient-to-r from-violet-600 to-indigo-600 text-white rounded-xl font-bold text-sm shadow-lg shadow-violet-200 disabled:opacity-60 flex items-center justify-center gap-2 transition-all hover:shadow-xl"
                  >
                    {isUpgrading === 'pro'
                      ? <><RefreshCcw className="w-4 h-4 animate-spin" />Connecting…</>
                      : <><CreditCard className="w-4 h-4" />Pay ₹99 — Upgrade Now</>}
                  </motion.button>
                </div>

                {/* Family Plan */}
                <div className="relative p-5 rounded-2xl border-2 border-amber-200 bg-gradient-to-b from-amber-50 to-orange-50 space-y-4">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <Sparkles className="w-5 h-5 text-amber-600" />
                      <p className="text-base font-black text-amber-900">Family Plan</p>
                    </div>
                    <p className="text-3xl font-black text-amber-700">₹299<span className="text-sm font-bold text-amber-500">/mo</span></p>
                    <p className="text-xs text-amber-600 mt-1">Up to 5 members</p>
                  </div>
                  <ul className="space-y-1.5">
                    {['Everything in Pro', 'Up to 5 family members', 'Shared budgets & goals', 'Dedicated manager', 'Family spending reports'].map(f => (
                      <li key={f} className="flex items-center gap-2 text-xs font-medium text-amber-800">
                        <CheckCircle2 className="w-3.5 h-3.5 text-amber-500 flex-shrink-0" />{f}
                      </li>
                    ))}
                  </ul>
                  <motion.button
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => handleUpgrade('family')}
                    disabled={isUpgrading !== null}
                    className="w-full py-3 bg-gradient-to-r from-amber-500 to-orange-500 text-white rounded-xl font-bold text-sm shadow-lg shadow-amber-200 disabled:opacity-60 flex items-center justify-center gap-2 transition-all hover:shadow-xl"
                  >
                    {isUpgrading === 'family'
                      ? <><RefreshCcw className="w-4 h-4 animate-spin" />Connecting…</>
                      : <><CreditCard className="w-4 h-4" />Pay ₹299 — Upgrade Now</>}
                  </motion.button>
                </div>
              </div>
            )}

            {/* Already on Pro → show family upsell */}
            {currentTier === 'pro' && (
              <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200">
                <div className="flex items-center gap-3 mb-3">
                  <Sparkles className="w-5 h-5 text-amber-600" />
                  <p className="text-sm font-bold text-amber-900">Upgrade to Family Plan</p>
                </div>
                <p className="text-xs text-amber-700 mb-3">Invite up to 4 more members and manage finances together for just ₹299/mo.</p>
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => handleUpgrade('family')}
                  disabled={isUpgrading !== null}
                  className="w-full py-2.5 bg-amber-500 text-white rounded-xl font-bold text-sm disabled:opacity-60 flex items-center justify-center gap-2"
                >
                  {isUpgrading === 'family' ? <><RefreshCcw className="w-4 h-4 animate-spin" />Connecting…</> : <><CreditCard className="w-4 h-4" />Upgrade to Family — ₹299/mo</>}
                </motion.button>
              </div>
            )}

            {/* Security note */}
            <div className="flex items-start gap-3 p-3 rounded-xl bg-green-50 border border-green-100">
              <Shield className="w-4 h-4 text-green-600 flex-shrink-0 mt-0.5" />
              <p className="text-xs text-green-700 font-medium">Secured by Stripe. We never store your card details. Payments are processed on Stripe's PCI-DSS certified servers.</p>
            </div>

            {healthScore && (
              <>
                <SectionTitle>Financial Health Score</SectionTitle>
                <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-100">
                  <div className="flex items-center gap-4">
                    <div className="relative w-16 h-16">
                      <svg className="w-16 h-16 -rotate-90" viewBox="0 0 56 56">
                        <circle cx="28" cy="28" r="22" fill="none" stroke="#E5E7EB" strokeWidth="6" />
                        <circle cx="28" cy="28" r="22" fill="none" stroke="#10B981" strokeWidth="6"
                          strokeDasharray={`${(healthScore.score || 0) * 1.38} 200`} strokeLinecap="round" />
                      </svg>
                      <span className="absolute inset-0 flex items-center justify-center text-sm font-black text-gray-800">{healthScore.score || '--'}</span>
                    </div>
                    <div>
                      <p className="text-sm font-bold text-emerald-900">Financial Health</p>
                      <p className="text-xs text-emerald-700">{healthScore.rating || 'Getting started'}</p>
                    </div>
                  </div>
                </div>
              </>
            )}

            <SectionTitle>Plan Comparison</SectionTitle>
            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr>
                    <th className="text-left py-2 px-3 text-gray-500 font-bold">Feature</th>
                    <th className="py-2 px-3 text-gray-400 font-bold text-center">Free</th>
                    <th className={`py-2 px-3 font-black text-center rounded-t-xl ${currentTier === 'pro' ? 'bg-violet-100 text-violet-700' : 'text-gray-500'}`}>Pro ⚡</th>
                    <th className={`py-2 px-3 font-black text-center ${currentTier === 'family' ? 'bg-amber-100 text-amber-700' : 'text-gray-500'}`}>Family 👨‍👩‍👧</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    { feature: 'Transactions', free: '100/mo', pro: 'Unlimited', family: 'Unlimited' },
                    { feature: 'AI Insights', free: 'Basic', pro: 'Advanced RAG', family: 'Advanced RAG' },
                    { feature: 'Reports', free: 'Monthly', pro: 'Real-time', family: 'Real-time' },
                    { feature: 'Accounts', free: '2', pro: '10', family: 'Unlimited' },
                    { feature: 'Members', free: '1', pro: '1', family: '5' },
                    { feature: 'Support', free: 'Email', pro: '24/7', family: 'Dedicated' },
                  ].map((f, i) => (
                    <tr key={f.feature} className={i % 2 === 0 ? 'bg-gray-50' : 'bg-white'}>
                      <td className="py-2 px-3 font-bold text-gray-700 rounded-l-lg">{f.feature}</td>
                      <td className="py-2 px-3 text-gray-400 text-center">{f.free}</td>
                      <td className={`py-2 px-3 text-center font-bold ${currentTier === 'pro' ? 'text-violet-600' : 'text-gray-500'}`}>{f.pro}</td>
                      <td className={`py-2 px-3 text-center font-bold rounded-r-lg ${currentTier === 'family' ? 'text-amber-600' : 'text-gray-500'}`}>{f.family}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        );
      }

      /* ─────────── HELP ─────────── */
      case 'help':
        return (
          <div className="space-y-4">
            <SectionTitle>Support</SectionTitle>
            {[
              { icon: HelpCircle, label: 'FAQ & Documentation', desc: 'Find answers to common questions', action: () => toast.info('Documentation coming soon!') },
              { icon: MessageSquare, label: 'Contact Support', desc: 'Get help from our team', action: () => toast.info('support@moneyloop.in') },
              { icon: Star, label: 'Rate MoneyLoop', desc: 'Share your experience', action: () => toast.success('Thanks for your support! 🌟') },
              { icon: FileText, label: 'Terms of Service', desc: 'Legal information', action: () => toast.info('Opening terms of service…') },
              { icon: Shield, label: 'Privacy Policy', desc: 'How we handle your data', action: () => toast.info('Your data stays yours. We never sell it.') },
            ].map(item => (
              <motion.button
                key={item.label}
                whileHover={{ x: 4 }}
                onClick={item.action}
                className="w-full flex items-center justify-between p-3 rounded-xl bg-gray-50 border border-gray-200 hover:bg-gray-100 transition-all group"
              >
                <div className="flex items-center gap-3">
                  <item.icon className="w-4 h-4 text-gray-500" />
                  <div className="text-left">
                    <p className="text-sm font-semibold text-gray-700">{item.label}</p>
                    <p className="text-xs text-gray-500">{item.desc}</p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-gray-400 group-hover:translate-x-1 transition-transform" />
              </motion.button>
            ))}
            <div className="text-center pt-4 space-y-1">
              <p className="text-xs text-gray-400 font-bold">MoneyLoop v2.1.0</p>
              <p className="text-[10px] text-gray-400">AI-Powered Finance Platform</p>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="p-4 md:p-6 lg:p-8 max-w-5xl mx-auto space-y-6 pb-24 md:pb-8">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <motion.button whileHover={{ scale: 1.1, x: -2 }} whileTap={{ scale: 0.9 }} onClick={onBack} className="p-2.5 bg-white border border-gray-200 rounded-xl shadow-sm hover:shadow-md transition-all">
            <ArrowLeft className="w-5 h-5 text-gray-700" />
          </motion.button>
          <div>
            <h1 className="text-2xl md:text-3xl font-black bg-gradient-to-r from-[#1B4FFF] to-[#00C896] bg-clip-text text-transparent">Settings</h1>
            <p className="text-xs text-gray-500 font-medium">Customize your MoneyLoop experience</p>
          </div>
        </div>
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={handleSync}
          disabled={isSyncing}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all shadow-sm ${isSyncing ? 'bg-blue-50 text-blue-600 border border-blue-200' : isSaving ? 'bg-amber-50 text-amber-600 border border-amber-200' : 'bg-white text-gray-600 border border-gray-200 hover:border-gray-300'}`}
        >
          {isSyncing ? <><RefreshCcw className="w-4 h-4 animate-spin" />Syncing…</> : isSaving ? <><RefreshCcw className="w-4 h-4 animate-spin" />Saving…</> : <><Wifi className="w-4 h-4 text-emerald-500" />Synced</>}
        </motion.button>
      </motion.div>

      {/* Smart Search */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search settings… (e.g., notifications, theme, password)"
            className="w-full pl-12 pr-4 py-3.5 bg-white border-2 border-gray-100 rounded-2xl text-sm font-medium outline-none focus:border-[#1B4FFF] focus:ring-4 focus:ring-[#1B4FFF]/10 transition-all shadow-sm placeholder:text-gray-400"
          />
          {searchQuery && (
            <button onClick={() => setSearchQuery('')} className="absolute right-4 top-1/2 -translate-y-1/2 p-1 hover:bg-gray-100 rounded-lg transition-colors">
              <X className="w-4 h-4 text-gray-400" />
            </button>
          )}
        </div>
      </motion.div>

      {/* Stats Overview */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm hover:shadow-md transition-all cursor-pointer" onClick={() => setActiveCategory('profile')}>
          <div className="flex items-center gap-3">
            <div className="relative w-12 h-12">
              <svg className="w-12 h-12 -rotate-90" viewBox="0 0 44 44">
                <circle cx="22" cy="22" r="18" fill="none" stroke="#E5E7EB" strokeWidth="4" />
                <circle cx="22" cy="22" r="18" fill="none" stroke="url(#profileGrad)" strokeWidth="4" strokeDasharray={`${profileScore * 1.131} 200`} strokeLinecap="round" />
                <defs><linearGradient id="profileGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor="#1B4FFF" /><stop offset="100%" stopColor="#00C896" /></linearGradient></defs>
              </svg>
              <span className="absolute inset-0 flex items-center justify-center text-[10px] font-black text-gray-800">{profileScore}%</span>
            </div>
            <div>
              <p className="text-[11px] font-bold text-gray-500">Profile</p>
              <p className="text-sm font-black text-gray-900">Complete</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm hover:shadow-md transition-all cursor-pointer" onClick={() => setActiveCategory('security')}>
          <div className="flex items-center gap-3">
            <div className={`p-2.5 rounded-xl ${securityScore >= 70 ? 'bg-emerald-100' : securityScore >= 40 ? 'bg-amber-100' : 'bg-red-100'}`}>
              <Shield className={`w-5 h-5 ${securityScore >= 70 ? 'text-emerald-600' : securityScore >= 40 ? 'text-amber-600' : 'text-red-600'}`} />
            </div>
            <div>
              <p className="text-[11px] font-bold text-gray-500">Security</p>
              <p className="text-sm font-black text-gray-900">{securityScore}/100</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm hover:shadow-md transition-all cursor-pointer" onClick={() => setActiveCategory('rewards')}>
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-amber-100">
              <Star className="w-5 h-5 text-amber-600" />
            </div>
            <div>
              <p className="text-[11px] font-bold text-gray-500">Points</p>
              <p className="text-sm font-black text-gray-900">{rewardsData.total.toLocaleString()}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm hover:shadow-md transition-all cursor-pointer" onClick={() => setActiveCategory('premium')}>
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-purple-100">
              <Crown className="w-5 h-5 text-purple-600" />
            </div>
            <div>
              <p className="text-[11px] font-bold text-gray-500">Plan</p>
              <p className="text-sm font-black text-gray-900 capitalize">{user?.subscription_tier || 'Free'}</p>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Quick Shortcuts */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="flex flex-wrap gap-2">
        {[
          { label: settings.theme === 'dark' ? '☀️ Light Mode' : '🌙 Dark Mode', action: () => updateSetting('theme', settings.theme === 'dark' ? 'light' : 'dark') },
          { label: settings.pushNotifications ? '🔕 Mute' : '🔔 Unmute', action: () => updateSetting('pushNotifications', !settings.pushNotifications) },
          { label: settings.twoFactor ? '🔒 2FA On' : '🔓 2FA Off', action: () => updateSetting('twoFactor', !settings.twoFactor) },
          { label: '📥 Export CSV', action: handleExportCSV },
          { label: '☁️ Sync Now', action: handleSync },
        ].map(s => (
          <motion.button
            key={s.label}
            whileHover={{ scale: 1.05, y: -1 }}
            whileTap={{ scale: 0.95 }}
            onClick={s.action}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-white border border-gray-200 rounded-full text-xs font-bold text-gray-700 hover:border-[#1B4FFF] hover:text-[#1B4FFF] hover:shadow-md transition-all"
          >
            {s.label}
          </motion.button>
        ))}
      </motion.div>

      {/* AI Recommendations */}
      {aiRecommendations.length > 0 && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="bg-gradient-to-r from-[#1B4FFF]/5 to-[#00C896]/5 border border-[#1B4FFF]/10 rounded-2xl p-4 space-y-3">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#1B4FFF]" />
            <p className="text-xs font-bold text-[#1B4FFF] uppercase tracking-wider">AI Recommendations</p>
          </div>
          <div className="space-y-2">
            {aiRecommendations.slice(0, 3).map((rec, i) => (
              <motion.button
                key={i}
                whileHover={{ x: 4 }}
                onClick={() => setActiveCategory(rec.action)}
                className="w-full flex items-center gap-3 p-2.5 bg-white/80 rounded-xl hover:bg-white transition-all text-left"
              >
                <rec.icon className={`w-4 h-4 ${rec.color} flex-shrink-0`} />
                <span className="text-xs font-medium text-gray-700 flex-1">{rec.text}</span>
                <ChevronRight className="w-3.5 h-3.5 text-gray-400 flex-shrink-0" />
              </motion.button>
            ))}
          </div>
        </motion.div>
      )}

      {/* Settings Categories Grid */}
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.25 }} className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {filteredCategories.map((cat, idx) => {
          const isOpen = activeCategory === cat.id;
          const Icon = cat.icon;
          return (
            <motion.div
              key={cat.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.05 * idx }}
              layout
              className={`bg-white rounded-2xl border shadow-sm overflow-hidden transition-all ${isOpen ? 'border-[#1B4FFF]/30 shadow-lg shadow-[#1B4FFF]/5 md:col-span-2' : 'border-gray-100 hover:border-gray-200 hover:shadow-md'}`}
            >
              <button
                onClick={() => setActiveCategory(isOpen ? null : cat.id)}
                className="w-full flex items-center gap-3 p-4 text-left"
              >
                <div className={`p-2.5 rounded-xl bg-gradient-to-br ${cat.gradient} shadow-lg`}>
                  <Icon className="w-5 h-5 text-white" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-bold text-gray-900 truncate">{cat.title}</p>
                    {(cat as any).badge && (
                      <span className={`text-[9px] font-black px-1.5 py-0.5 rounded-full ${(cat as any).badge === 'PRO' ? 'bg-purple-100 text-purple-700' : (cat as any).badge === 'AI' ? 'bg-pink-100 text-pink-700' : 'bg-emerald-100 text-emerald-700'}`}>
                        {(cat as any).badge}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-gray-500 truncate">{cat.desc}</p>
                </div>
                <motion.div animate={{ rotate: isOpen ? 180 : 0 }} transition={{ duration: 0.2 }}>
                  <ChevronDown className="w-5 h-5 text-gray-400" />
                </motion.div>
              </button>

              <AnimatePresence>
                {isOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.3, ease: 'easeInOut' }}
                    className="overflow-hidden"
                  >
                    <div className="px-4 pb-4 pt-1 border-t border-gray-100">
                      {renderCategoryContent(cat.id)}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          );
        })}
      </motion.div>

      {/* Sign Out */}
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 }} className="pt-2">
        <button
          onClick={onLogout}
          className="w-full flex items-center justify-center gap-2 py-3.5 bg-gray-50 border border-gray-200 rounded-2xl text-sm font-bold text-red-500 hover:bg-red-50 hover:border-red-200 transition-all"
        >
          <LogOut className="w-4 h-4" /> Sign Out
        </button>
      </motion.div>

      {/* Reset Confirmation Modal */}
      <AnimatePresence>
        {showResetModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => !isResetting && setShowResetModal(false)} className="absolute inset-0 bg-black/60 backdrop-blur-md" />
            <motion.div
              initial={{ scale: 0.9, y: 20, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.9, y: 20, opacity: 0 }}
              transition={{ type: 'spring', duration: 0.5 }}
              className="bg-white rounded-[2rem] shadow-2xl p-8 max-w-sm w-full relative z-10 text-center space-y-5"
            >
              <div className="relative w-16 h-16 mx-auto flex items-center justify-center">
                <motion.div animate={{ scale: [1, 1.2, 1] }} transition={{ repeat: Infinity, duration: 2 }} className="absolute inset-0 bg-red-100 rounded-2xl" />
                <div className="relative p-4 bg-red-500 rounded-xl shadow-xl shadow-red-500/20 text-white">
                  <Trash2 className="w-6 h-6" />
                </div>
              </div>
              <div className="space-y-2">
                <h3 className="text-xl font-black text-gray-900">Reset All Data?</h3>
                <p className="text-sm text-gray-500 leading-relaxed">This permanently deletes all transactions, budgets, goals, and notifications. This action cannot be undone.</p>
              </div>
              <div className="flex gap-3">
                <button disabled={isResetting} onClick={() => setShowResetModal(false)} className="flex-1 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-xl text-sm transition-all">
                  Cancel
                </button>
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  disabled={isResetting}
                  onClick={handleResetData}
                  className="flex-1 py-3 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl text-sm shadow-lg shadow-red-200 transition-all flex items-center justify-center gap-2"
                >
                  {isResetting ? <><RefreshCcw className="w-4 h-4 animate-spin" />Resetting…</> : <><Trash2 className="w-4 h-4" />Reset</>}
                </motion.button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
