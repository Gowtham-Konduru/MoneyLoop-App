import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence, useScroll, useTransform, useSpring, useInView, useMotionValue } from 'motion/react';
import {
  ArrowRight, Shield, BarChart3, Star, CheckCircle,
  Target, Sparkles, X, Brain, Receipt, MessageSquare,
  ChevronDown, Play, Users, Lock, Globe, Award, LayoutGrid, User, Send
} from 'lucide-react';
import MoneyLoopLogo from './ui/MoneyLoopLogo';
import { apiService } from '../services/api';

// --- Animated Counter
function AnimatedCounter({ to, suffix = '', duration = 2 }: { to: number; suffix?: string; duration?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (!inView) return;
    let start = 0;
    const step = to / (duration * 60);
    const timer = setInterval(() => {
      start += step;
      if (start >= to) { setCount(to); clearInterval(timer); }
      else setCount(Math.floor(start));
    }, 1000 / 60);
    return () => clearInterval(timer);
  }, [inView, to, duration]);
  return <span ref={ref}>{count.toLocaleString()}{suffix}</span>;
}

// --- Floating Particle Canvas
function ParticleCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const isMobile = window.innerWidth < 768;
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const colors = ['#818cf8', '#a78bfa', '#f472b6', '#67e8f9', '#34d399'];
    const particles = Array.from({ length: isMobile ? 25 : 55 }, () => ({
      x: Math.random() * canvas.width, y: Math.random() * canvas.height,
      vx: (Math.random() - 0.5) * (isMobile ? 0.2 : 0.35), vy: (Math.random() - 0.5) * (isMobile ? 0.2 : 0.35),
      r: Math.random() * 2.5 + 0.5, alpha: Math.random() * 0.45 + 0.1,
      color: colors[Math.floor(Math.random() * colors.length)]
    }));
    let rafId: number;
    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      particles.forEach(p => {
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0) p.x = canvas.width; if (p.x > canvas.width) p.x = 0;
        if (p.y < 0) p.y = canvas.height; if (p.y > canvas.height) p.y = 0;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = p.color; ctx.globalAlpha = p.alpha; ctx.fill();
      });
      ctx.globalAlpha = 0.035;
      for (let i = 0; i < particles.length; i++) for (let j = i + 1; j < particles.length; j++) {
        const dx = particles[i].x - particles[j].x, dy = particles[i].y - particles[j].y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 110) {
          ctx.beginPath(); ctx.moveTo(particles[i].x, particles[i].y);
          ctx.lineTo(particles[j].x, particles[j].y);
          ctx.strokeStyle = '#818cf8'; ctx.lineWidth = 1; ctx.stroke();
        }
      }
      rafId = requestAnimationFrame(animate);
    };
    animate();
    const onResize = () => { canvas.width = window.innerWidth; canvas.height = window.innerHeight; };
    window.addEventListener('resize', onResize);
    return () => { cancelAnimationFrame(rafId); window.removeEventListener('resize', onResize); };
  }, []);
  return <canvas ref={canvasRef} className="absolute inset-0 pointer-events-none" style={{ opacity: 0.55 }} />;
}

// --- 3D Tilt Card
function TiltCard({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const isMobile = useRef(typeof window !== 'undefined' && window.innerWidth < 768).current;

  const rotateX = useSpring(useTransform(y, [-0.5, 0.5], [8, -8]), { stiffness: 300, damping: 30 });
  const rotateY = useSpring(useTransform(x, [-0.5, 0.5], [-8, 8]), { stiffness: 300, damping: 30 });

  const onMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (isMobile) return;
    const rect = ref.current!.getBoundingClientRect();
    x.set((e.clientX - rect.left) / rect.width - 0.5);
    y.set((e.clientY - rect.top) / rect.height - 0.5);
  };
  return (
    <motion.div ref={ref} onMouseMove={onMove} onMouseLeave={() => { x.set(0); y.set(0); }}
      style={{ rotateX: isMobile ? 0 : rotateX, rotateY: isMobile ? 0 : rotateY, transformStyle: 'preserve-3d' }} className={className}>
      {children}
    </motion.div>
  );
}

// --- Morphing Blob
function MorphBlob({ className = '', color = '#818cf8', delay = 0 }: { className?: string; color?: string; delay?: number }) {
  const isMobile = useRef(typeof window !== 'undefined' && window.innerWidth < 768).current;

  return (
    <motion.div className={`absolute rounded-full blur-3xl opacity-20 ${className}`} style={{ background: color }}
      animate={isMobile ? { scale: [1, 1.05, 1] } : {
        borderRadius: ['60% 40% 30% 70% / 60% 30% 70% 40%', '30% 60% 70% 40% / 50% 60% 30% 60%', '60% 40% 30% 70% / 60% 30% 70% 40%'],
        scale: [1, 1.1, 1],
      }}
      transition={{ duration: isMobile ? 12 : 8, repeat: Infinity, ease: 'easeInOut', delay }} />
  );
}

// --- Typing Effect
function TypeWriter({ texts, speed = 80 }: { texts: string[]; speed?: number }) {
  const [displayed, setDisplayed] = useState('');
  const [textIndex, setTextIndex] = useState(0);
  const [charIndex, setCharIndex] = useState(0);
  const [deleting, setDeleting] = useState(false);
  useEffect(() => {
    const current = texts[textIndex];
    const delay = deleting ? speed / 2 : speed;
    const timer = setTimeout(() => {
      if (!deleting) {
        if (charIndex < current.length) { setDisplayed(current.slice(0, charIndex + 1)); setCharIndex(c => c + 1); }
        else setTimeout(() => setDeleting(true), 1800);
      } else {
        if (charIndex > 0) { setDisplayed(current.slice(0, charIndex - 1)); setCharIndex(c => c - 1); }
        else { setDeleting(false); setTextIndex(i => (i + 1) % texts.length); }
      }
    }, delay);
    return () => clearTimeout(timer);
  }, [charIndex, deleting, textIndex, texts, speed]);
  return (
    <span className="inline-block relative">
      {displayed}
      <motion.span
        animate={{ opacity: [1, 0] }}
        transition={{ duration: 0.5, repeat: Infinity }}
        className="inline-block w-[3px] h-[0.8em] ml-1 bg-purple-400 align-middle"
      />
    </span>
  );
}

// --- Scroll Progress Bar
function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 100, damping: 30 });
  return <motion.div className="fixed top-0 left-0 right-0 h-[3px] z-[100] origin-left" style={{ scaleX, background: 'linear-gradient(90deg, #6366f1, #a855f7, #ec4899)' }} />;
}



// --- Animated Custom Dashboard Mockup
function AnimatedDashboardMockup() {
  const [balance, setBalance] = useState(48250);
  const [activeItem, setActiveItem] = useState(0);

  useEffect(() => {
    const sidebarInterval = setInterval(() => {
      setActiveItem((prev) => (prev + 1) % 4);
    }, 3000);

    const balanceInterval = setInterval(() => {
      setBalance((prev) => prev + Math.floor(Math.random() * 300) - 100);
    }, 2000);

    return () => {
      clearInterval(sidebarInterval);
      clearInterval(balanceInterval);
    };
  }, []);

  return (
    <div className="w-full bg-[#0d1226]/80 border border-white/10 rounded-3xl p-5 shadow-2xl backdrop-blur-xl relative overflow-hidden text-left h-[420px] flex flex-col">
      <div className="absolute -top-24 -left-24 w-48 h-48 bg-indigo-500/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-24 -right-24 w-48 h-48 bg-pink-500/20 rounded-full blur-3xl pointer-events-none" />

      <div className="flex items-center justify-between pb-4 border-b border-white/5 mb-4 shrink-0">
        <div className="flex gap-2">
          <div className="w-3 h-3 rounded-full bg-rose-500/70" />
          <div className="w-3 h-3 rounded-full bg-amber-500/70" />
          <div className="w-3 h-3 rounded-full bg-emerald-500/70" />
        </div>
        <div className="px-3 py-1 bg-white/5 rounded-full text-[10px] text-white/40 font-mono">moneyloop.in/dashboard</div>
        <div className="w-6 h-6 rounded-full bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center">
          <User className="w-3.5 h-3.5 text-indigo-400" />
        </div>
      </div>

      <div className="flex flex-1 gap-4 overflow-hidden">
        <div className="w-28 border-r border-white/5 pr-3 hidden sm:flex flex-col gap-2.5">
          {[
            { label: 'Overview', icon: LayoutGrid },
            { label: 'Budgets', icon: Target },
            { label: 'Analytics', icon: BarChart3 },
            { label: 'AI Chat', icon: Sparkles }
          ].map((item, idx) => {
            const Icon = item.icon;
            const isActive = activeItem === idx;
            return (
              <motion.div
                key={idx}
                animate={{ backgroundColor: isActive ? 'rgba(99,102,241,0.1)' : 'rgba(255,255,255,0)' }}
                className="flex items-center gap-2 px-2.5 py-2 rounded-xl cursor-pointer"
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-indigo-400' : 'text-white/40'}`} />
                <span className={`text-[10px] font-bold ${isActive ? 'text-indigo-300' : 'text-white/40'}`}>{item.label}</span>
              </motion.div>
            );
          })}
        </div>

        <div className="flex-1 flex flex-col gap-4 overflow-hidden">
          <div className="grid grid-cols-3 gap-2.5 shrink-0">
            {[
              { label: 'Balance', val: `₹${balance.toLocaleString()}`, color: 'text-indigo-400', bg: 'bg-indigo-500/5 border-indigo-500/10' },
              { label: 'Income', val: '₹75,000', color: 'text-emerald-400', bg: 'bg-emerald-500/5 border-emerald-500/10' },
              { label: 'Expenses', val: '₹26,750', color: 'text-rose-400', bg: 'bg-rose-500/5 border-rose-500/10' }
            ].map((card, idx) => (
              <div key={idx} className={`p-3 rounded-2xl border ${card.bg}`}>
                <p className="text-[10px] text-white/40 font-semibold">{card.label}</p>
                <p className={`text-xs sm:text-sm font-black mt-1 ${card.color}`}>{card.val}</p>
              </div>
            ))}
          </div>

          <div className="flex-1 grid grid-cols-1 md:grid-cols-3 gap-3 overflow-hidden">
            <div className="md:col-span-2 bg-white/[0.02] border border-white/5 rounded-2xl p-3 flex flex-col relative overflow-hidden">
              <span className="text-[10px] font-bold text-white/50 mb-2">Monthly Expenditure Trend</span>

              <div className="flex-1 relative min-h-[80px]">
                <svg className="w-full h-full" viewBox="0 0 100 40" preserveAspectRatio="none">
                  <line x1="0" y1="10" x2="100" y2="10" stroke="rgba(255,255,255,0.03)" strokeWidth="0.5" />
                  <line x1="0" y1="20" x2="100" y2="20" stroke="rgba(255,255,255,0.03)" strokeWidth="0.5" />
                  <line x1="0" y1="30" x2="100" y2="30" stroke="rgba(255,255,255,0.03)" strokeWidth="0.5" />

                  <defs>
                    <linearGradient id="mockChartGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#6366f1" stopOpacity="0.25" />
                      <stop offset="100%" stopColor="#6366f1" stopOpacity="0" />
                    </linearGradient>
                  </defs>

                  <motion.path
                    d="M0 35 L 20 20 L 40 28 L 60 12 L 80 18 L 100 5 L 100 40 L 0 40 Z"
                    fill="url(#mockChartGrad)"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 1.5 }}
                  />

                  <motion.path
                    d="M0 35 Q 20 18 40 28 T 80 16 T 100 5"
                    fill="none"
                    stroke="url(#chartLineGrad)"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 2, ease: 'easeInOut', repeat: Infinity, repeatType: 'reverse' }}
                  />

                  <defs>
                    <linearGradient id="chartLineGrad" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor="#6366f1" />
                      <stop offset="50%" stopColor="#a855f7" />
                      <stop offset="100%" stopColor="#ec4899" />
                    </linearGradient>
                  </defs>
                </svg>
              </div>
            </div>

            <div className="bg-white/[0.02] border border-white/5 rounded-2xl p-3 flex flex-col items-center justify-center text-center">
              <span className="text-[10px] font-bold text-white/50 mb-2">Category Limit</span>

              <div className="relative w-16 h-16 flex items-center justify-center">
                <svg className="w-full h-full transform -rotate-90">
                  <circle cx="32" cy="32" r="26" stroke="rgba(255,255,255,0.05)" strokeWidth="4" fill="transparent" />
                  <motion.circle
                    cx="32"
                    cy="32"
                    r="26"
                    stroke="#ec4899"
                    strokeWidth="4"
                    fill="transparent"
                    strokeDasharray="163"
                    initial={{ strokeDashoffset: 163 }}
                    animate={{ strokeDashoffset: 45 }}
                    transition={{ duration: 2.5, repeat: Infinity, repeatType: 'reverse' }}
                  />
                </svg>
                <div className="absolute text-[10px] font-bold text-white">72%</div>
              </div>
              <span className="text-[9px] text-white/60 mt-2 font-mono">Shopping limit near</span>
            </div>
          </div>

          <div className="h-20 overflow-hidden shrink-0 flex flex-col gap-1.5 bg-white/[0.01] rounded-2xl p-2.5 border border-white/5">
            {[
              { title: 'Rent payment', date: 'Today, 10:15 AM', amt: '-₹12,000', color: 'text-rose-400' },
              { title: 'Salary Credited', date: 'Yesterday', amt: '+₹75,000', color: 'text-emerald-400' },
            ].map((tx, idx) => (
              <div key={idx} className="flex justify-between items-center text-[10px]">
                <div className="flex gap-2 items-center">
                  <div className={`w-1.5 h-1.5 rounded-full ${idx === 0 ? 'bg-rose-500' : 'bg-emerald-500'}`} />
                  <div>
                    <p className="text-white/80 font-bold">{tx.title}</p>
                    <p className="text-white/30 text-[8px]">{tx.date}</p>
                  </div>
                </div>
                <span className={`font-mono font-bold ${tx.color}`}>{tx.amt}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// --- AI Financial Simulator Component
function FinancialSimulator() {
  const [income, setIncome] = useState(50000);
  const [savingsRate, setSavingsRate] = useState(30);

  const savings = (income * savingsRate) / 100;
  const necessities = (income * 0.50); // 50% rule
  const wants = income - savings - necessities;

  // Dynamic AI Insight based on input
  const getAIInsight = () => {
    if (savingsRate >= 50) {
      return `Outstanding! Saving ${savingsRate}% (₹${savings.toLocaleString()}) puts you on the fast track to financial freedom. You can build a ₹${(savings * 12).toLocaleString()} annual investment corpus. Focus on high-yield index funds.`;
    }
    if (savingsRate >= 30) {
      return `Great balance. Saving ${savingsRate}% (₹${savings.toLocaleString()}) meets the recommended standard. You will have a solid emergency fund of ₹${(savings * 6).toLocaleString()} in just 6 months.`;
    }
    return `Saving ${savingsRate}% is a start, but increasing it to 30% would unlock ₹${((income * 0.3) - savings).toLocaleString()} more yearly savings. Let AI analyze your subscriptions to find leaks.`;
  };

  return (
    <div className="w-full max-w-4xl mx-auto bg-white/[0.02] border border-white/10 rounded-3xl p-6 md:p-8 backdrop-blur-md relative overflow-hidden">
      {/* Decorative Blur blob */}
      <div className="absolute top-0 right-0 w-72 h-72 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center relative z-10">
        {/* Controls */}
        <div className="space-y-6 text-left">
          <div>
            <span className="text-xs font-bold text-indigo-400 uppercase tracking-widest block mb-2">Interactive Tool</span>
            <h3 className="text-2xl font-black text-white">AI Wealth Simulator</h3>
            <p className="text-white/50 text-sm mt-1">Simulate your budget allocation and get instant AI recommendations.</p>
          </div>

          {/* Income Slider */}
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-white/60">Monthly Income</span>
              <span className="text-white font-bold">₹{income.toLocaleString()}</span>
            </div>
            <input
              type="range"
              min="15000"
              max="300000"
              step="5000"
              value={income}
              onChange={(e) => setIncome(Number(e.target.value))}
              className="w-full h-1.5 bg-white/10 rounded-lg appearance-none cursor-pointer accent-indigo-500"
            />
          </div>

          {/* Savings Target Slider */}
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-white/60">Savings Target</span>
              <span className="text-white font-bold">{savingsRate}%</span>
            </div>
            <input
              type="range"
              min="10"
              max="70"
              step="5"
              value={savingsRate}
              onChange={(e) => setSavingsRate(Number(e.target.value))}
              className="w-full h-1.5 bg-white/10 rounded-lg appearance-none cursor-pointer accent-purple-500"
            />
          </div>

          {/* AI Response Box */}
          <div className="p-4 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex gap-3">
            <Sparkles className="w-5 h-5 text-indigo-400 shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-bold text-indigo-300">MoneyLoop AI Advice</p>
              <p className="text-white/80 text-sm leading-relaxed mt-1">{getAIInsight()}</p>
            </div>
          </div>
        </div>

        {/* Results Visual */}
        <div className="space-y-4 bg-white/5 p-6 rounded-2xl border border-white/5 text-left">
          <h4 className="text-sm font-bold text-white/80 mb-2">Recommended Split</h4>

          {[
            { label: 'Essential Expenses (50%)', amount: necessities, pct: 50, color: 'bg-indigo-500' },
            { label: 'Personal & Lifestyle', amount: wants > 0 ? wants : 0, pct: Math.max(0, 50 - savingsRate), color: 'bg-pink-500' },
            { label: 'Savings & Investments', amount: savings, pct: savingsRate, color: 'bg-emerald-500' }
          ].map((item, idx) => (
            <div key={idx} className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="text-white/60">{item.label}</span>
                <span className="text-white font-bold">₹{item.amount.toLocaleString()} ({item.pct}%)</span>
              </div>
              <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${item.pct}%` }}
                  transition={{ duration: 0.5, ease: 'easeOut' }}
                  className={`h-full rounded-full ${item.color}`}
                />
              </div>
            </div>
          ))}

          <div className="pt-4 mt-2 border-t border-white/10 flex justify-between text-sm">
            <span className="text-white/40">Potential 1-Year Savings:</span>
            <span className="text-emerald-400 font-extrabold">₹{(savings * 12).toLocaleString()}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

// --- Main Landing Page
export default function LandingPage({ onAuth, onDemoLogin }: { onAuth?: (mode: 'login' | 'register') => void; onDemoLogin?: () => void }) {
  const [activeSection, setActiveSection] = useState('hero');
  const [showDemoModal, setShowDemoModal] = useState(false);
  const [activeDemoTab, setActiveDemoTab] = useState<'dashboard' | 'budget' | 'analytics'>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [infoModal, setInfoModal] = useState<{ title: string; content: string } | null>(null);

  const heroRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll();
  const heroY = useTransform(scrollYProgress, [0, 0.4], [0, -120]);
  const heroOpacity = useTransform(scrollYProgress, [0, 0.35], [1, 0]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const scrollTo = (id: string) => {
    setActiveSection(id);
    setMobileMenuOpen(false);
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleFooterLinkClick = (category: string, link: string) => {
    if (category === 'Product') {
      if (link === 'Features') {
        scrollTo('features');
      } else if (link === 'Analytics') {
        setShowDemoModal(true);
        setActiveDemoTab('analytics');
      } else if (link === 'AI Chat') {
        scrollTo('features');
      } else if (link === 'Budget Tools') {
        setShowDemoModal(true);
        setActiveDemoTab('budget');
      } else if (link === 'Bill Scan') {
        scrollTo('features');
      }
    } else if (category === 'Company') {
      if (link === 'About Us') {
        setInfoModal({
          title: 'About MoneyLoop',
          content: 'MoneyLoop was founded with a single mission: to make personal finance stress-free, automated, and actually fun. By combining state-of-the-art AI assistance with premium design aesthetics, we help you master your cash flow, track expenses, and hit your 40% savings targets seamlessly.',
        });
      } else if (link === 'Blog') {
        setInfoModal({
          title: 'MoneyLoop Blog',
          content: 'Welcome to the MoneyLoop Blog! Our team is preparing deep dives on personal finance strategies, wealth creation hacks, and building local-first react applications. Launching in Q3 2026.',
        });
      } else if (link === 'Careers') {
        setInfoModal({
          title: 'Careers at MoneyLoop',
          content: 'We are a fast-growing, remote-first team of product builders, designers, and AI researchers. Although we don’t have active openings right now, we are always looking for exceptional talent. Drop us your resume at careers@moneyloop.in.',
        });
      } else if (link === 'Press Kit') {
        setInfoModal({
          title: 'Press Kit & Brand Assets',
          content: 'Need official MoneyLoop branding resources? Our Press Kit contains high-resolution logo marks, brand guidelines, color palettes, and interface snapshots for editorial use. Contact press@moneyloop.in for access.',
        });
      } else if (link === 'Partners') {
        setInfoModal({
          title: 'Partner with MoneyLoop',
          content: 'We collaborate with neo-banks, brokerage portals, and fintech APIs to offer a unified wealth dashboard. If you are interested in exploring a partnership or integration, reach out to partners@moneyloop.in.',
        });
      }
    } else if (category === 'Legal') {
      if (link === 'Privacy Policy') {
        setInfoModal({
          title: 'Privacy Policy',
          content: 'Your privacy is our core value. MoneyLoop operates on a privacy-first model: we employ bank-grade AES-256 local encryption for offline storage, request only minimum necessary API scopes for Google OAuth, and never sell, trade, or share your financial transactions with third-party networks.',
        });
      } else if (link === 'Terms of Service') {
        setInfoModal({
          title: 'Terms of Service',
          content: 'By accessing or using the MoneyLoop app, simulator, or AI capabilities, you agree to be bound by these terms. MoneyLoop is a budgeting aid and does not constitute official financial advisory services. All automated computations and suggestions should be verified independently.',
        });
      } else if (link === 'Cookie Policy') {
        setInfoModal({
          title: 'Cookie Policy',
          content: 'MoneyLoop uses essential cookies and browser LocalStorage solely to persist your login credentials, theme settings, and UI preferences. We do not utilize tracking pixels or advertising cookies to profile your behavior outside our ecosystem.',
        });
      } else if (link === 'Security') {
        setInfoModal({
          title: 'Security Architecture',
          content: 'Our infrastructure is designed to keep your funds safe. We enforce full SSL encryption in transit, strict OAuth standards for database access, zero-knowledge storage where feasible, and undergo quarterly automated penetration testing to ensure vulnerability shielding.',
        });
      } else if (link === 'GDPR') {
        setInfoModal({
          title: 'GDPR Compliance',
          content: 'Under General Data Protection Regulation (GDPR) standards, you hold full sovereignty over your data. You may download a portable JSON copy of all logged transactions or permanently delete your account and all associated server backups instantly via the Settings dashboard.',
        });
      }
    }
  };

  const handleGetStarted = () => { if (onAuth) onAuth('register'); };
  const handleSignIn = () => { if (onAuth) onAuth('login'); };

  const handlePlanSelect = async (planKey: string) => {
    if (planKey === 'free') {
      if (onAuth) onAuth('register');
      return;
    }

    try {
      const response = await apiService.createCheckoutSession(planKey as any);
      if (response.success && response.data?.url) {
        window.location.href = response.data.url;
      } else {
        alert('Failed to initialize payment checkout.');
      }
    } catch (error: any) {
      console.error('Error starting checkout:', error);
      alert('Failed to start payment checkout: ' + (error.message || error));
    }
  };

  const navLinks = [
    { id: 'hero', label: 'Home' },
    { id: 'features', label: 'Features' },
    { id: 'how-it-works', label: 'How It Works' },
    { id: 'simulator', label: 'Wealth Simulator' },
    { id: 'pricing', label: 'Pricing' },
  ];

  const features = [
    { icon: Brain, title: 'AI-Powered Insights', description: 'Our proprietary ML engine analyzes your spending patterns and delivers hyper-personalized recommendations in real time.', gradient: 'from-violet-600 to-indigo-600', glow: 'rgba(99,102,241,0.3)', badge: 'NEW' },
    { icon: BarChart3, title: 'Advanced Analytics', description: 'Interactive charts, heatmaps, and trend forecasting give you a 360-degree view of your financial health over any time horizon.', gradient: 'from-cyan-500 to-blue-600', glow: 'rgba(6,182,212,0.3)', badge: '' },
    { icon: Target, title: 'Smart Budget Engine', description: 'Dynamically allocate budgets across 20+ categories. Get real-time alerts before you overspend - not after.', gradient: 'from-emerald-500 to-teal-600', glow: 'rgba(16,185,129,0.3)', badge: '' },
    { icon: Receipt, title: 'Bill Scan & Auto-Tag', description: 'Photograph any bill or receipt. Our OCR pipeline extracts, categorizes, and logs it instantly - zero manual entry.', gradient: 'from-orange-500 to-rose-600', glow: 'rgba(249,115,22,0.3)', badge: 'HOT' },
    { icon: MessageSquare, title: 'Finance AI Chat', description: 'Ask anything about your money. "How much did I spend on food last month?" - get instant, contextual answers.', gradient: 'from-pink-500 to-purple-600', glow: 'rgba(236,72,153,0.3)', badge: '' },
    { icon: Shield, title: 'Bank-Grade Security', description: 'AES-256 encryption, zero-knowledge architecture, and biometric auth. Your data stays yours - always.', gradient: 'from-slate-600 to-gray-700', glow: 'rgba(71,85,105,0.3)', badge: '' },
  ];

  const steps = [
    { num: '01', title: 'Create Your Account', desc: 'Sign up in 60 seconds. No credit card required. Pick a plan that fits your life.', icon: Users, color: '#6366f1' },
    { num: '02', title: 'Set Your Budget Goals', desc: 'Choose from 20+ preset categories or create fully custom ones with emoji icons.', icon: Target, color: '#a855f7' },
    { num: '03', title: 'Track & Analyze', desc: 'Snap bills, log transactions, and let AI do the heavy lifting for categorization.', icon: BarChart3, color: '#ec4899' },
    { num: '04', title: 'Achieve Financial Freedom', desc: 'Hit your savings targets with personalized AI guidance and smart nudges.', icon: Award, color: '#f59e0b' },
  ];

  const testimonials = [
    { name: 'Priya Sharma', role: 'Software Engineer, Bangalore', avatar: 'P', text: 'MoneyLoop literally changed how I think about money. The AI chat answered questions I was too embarrassed to Google.', stars: 5 },
    { name: 'Arjun Mehta', role: 'Startup Founder, Mumbai', avatar: 'A', text: 'I track 6 different expense accounts. MoneyLoop unified everything and helped me cut costs by 23% in the first month.', stars: 5 },
    { name: 'Sneha Reddy', role: 'Freelancer, Hyderabad', avatar: 'S', text: 'The bill scanning feature is pure magic. I used to dread entering receipts. Now it takes literally 2 seconds.', stars: 5 },
    { name: 'Rahul Gupta', role: 'Finance Analyst, Delhi', avatar: 'R', text: "As someone who works in finance, I'm picky. MoneyLoop's analytics rival enterprise tools at a fraction of the cost.", stars: 5 },
    { name: 'Kavya Nair', role: 'Medical Professional, Kochi', avatar: 'K', text: 'Finally an app that speaks my language. Simple, powerful, and the AI insights actually make sense for my lifestyle.', stars: 5 },
    { name: 'Vikram Singh', role: 'Product Manager, Pune', avatar: 'V', text: "The UX is chef's kiss. Every feature is exactly where you expect it. Switched from 3 other apps and never looked back.", stars: 5 },
  ];

  const plans = [
    { key: 'free', name: 'Starter', price: 'Free', period: 'forever', desc: 'Perfect for getting started', features: ['5 budget categories', 'Basic analytics', '30-day history', 'Email support', 'Mobile app'], gradient: 'from-slate-700 to-slate-800', border: 'border-slate-600/30', popular: false, cta: 'Get Started Free' },
    { key: 'pro', name: 'Pro', price: '₹99', period: '/month', desc: 'Complete financial control', features: ['Unlimited categories', 'AI-powered insights', 'Bill scanning (OCR)', 'AI Finance Chat', 'Advanced analytics', 'Real-time alerts', 'Priority support', 'Export reports'], gradient: 'from-indigo-600 via-purple-600 to-pink-600', border: 'border-purple-400/50', popular: true, cta: 'Subscribe Now' },
    { key: 'family', name: 'Family', price: '₹299', period: '/month', desc: 'Manage finances together', features: ['Up to 5 members', 'Everything in Pro', 'Shared budgets', 'Family analytics', 'Dedicated advisor', 'API access', 'Custom integrations'], gradient: 'from-amber-600 to-orange-600', border: 'border-orange-400/30', popular: false, cta: 'Try Family Plan' },
  ];

  return (
    <div className="min-h-screen bg-[#080b16] text-white overflow-x-hidden relative">
      {/* Background Glowing Ambient Light Blobs */}
      <div className="absolute top-0 left-0 w-[300px] md:w-[500px] h-[300px] md:h-[500px] bg-indigo-500/10 rounded-full blur-[80px] md:blur-[120px] pointer-events-none z-0" />
      <div className="absolute top-[30%] right-0 w-[400px] md:w-[600px] h-[400px] md:h-[600px] bg-pink-500/10 rounded-full blur-[100px] md:blur-[150px] pointer-events-none z-0" />
      <div className="absolute bottom-0 left-[10%] w-[300px] md:w-[500px] h-[300px] md:h-[500px] bg-cyan-500/10 rounded-full blur-[90px] md:blur-[130px] pointer-events-none z-0" />

      <ScrollProgress />

      <motion.header
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${scrolled ? 'bg-[#080b16]/95 border-b border-white/10 backdrop-blur-md py-3 shadow-lg' : 'bg-transparent py-5'}`}
        initial={{ y: -100 }} animate={{ y: 0 }}
        transition={{ type: 'spring', stiffness: 200, damping: 25 }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-14">
            <motion.div className="flex items-center gap-2 cursor-pointer" onClick={() => scrollTo('hero')} whileHover={{ scale: 1.03 }}>
              <MoneyLoopLogo size="lg" />
              <span className="text-lg font-black bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400 bg-clip-text text-transparent tracking-tight">MoneyLoop</span>
            </motion.div>

            <nav className="hidden md:flex items-center gap-1">
              {navLinks.map(link => (
                <button key={link.id} onClick={() => scrollTo(link.id)}
                  className={`px-4 py-2 rounded-xl text-sm font-medium transition-all duration-300 ${activeSection === link.id ? 'bg-white/10 text-white' : 'text-white/60 hover:text-white hover:bg-white/5'}`}>
                  {link.label}
                </button>
              ))}
            </nav>

            <div className="hidden md:flex items-center gap-3">
              <motion.button onClick={handleSignIn} whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.97 }}
                className="px-5 py-2 rounded-xl text-sm font-semibold text-white/80 border border-white/20 hover:border-white/40 hover:text-white transition-all">
                Sign In
              </motion.button>
              <motion.button onClick={handleGetStarted} whileHover={{ scale: 1.04, boxShadow: '0 0 30px rgba(139,92,246,0.5)' }} whileTap={{ scale: 0.97 }}
                className="px-5 py-2 rounded-xl text-sm font-bold bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 text-white shadow-lg shadow-purple-500/30">
                Get Started →
              </motion.button>
            </div>
          </div>
        </div>
      </motion.header>

      {/* HERO */}
      <section id="hero" className="relative min-h-screen flex items-center justify-center pt-32 pb-20 px-4 md:px-8">
        <ParticleCanvas />
        <div className="relative z-10 max-w-7xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* Left Column */}
          <div className="lg:col-span-7 text-left space-y-6">
            <motion.div initial={{ opacity: 0, scale: 0.8, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ delay: 0.1 }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-gradient-to-r from-indigo-500/20 to-purple-500/20 border border-indigo-500/30 backdrop-blur-sm">
              <motion.div animate={{ rotate: 360 }} transition={{ duration: 3, repeat: Infinity, ease: 'linear' }}>
                <Sparkles className="w-4 h-4 text-indigo-400" />
              </motion.div>
              <span className="text-sm font-semibold text-indigo-300">AI-Powered Financial Intelligence - Now in India</span>
            </motion.div>

            <motion.h1 initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2, type: 'spring', stiffness: 100 }}
              className="text-4xl sm:text-5xl md:text-6xl font-extrabold tracking-tight leading-tight py-2">
              <span className="block text-white">Your Money,</span>
              <span className="block bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
                <TypeWriter texts={['Supercharged.', 'Analyzed.', 'Optimized.', 'Freed.']} />
              </span>
            </motion.h1>

            <motion.p initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}
              className="text-base sm:text-lg text-white/60 leading-relaxed max-w-xl">
              MoneyLoop is the only budgeting app built with <span className="text-white font-semibold">AI at its core</span> - giving you real-time insights, automatic bill scanning, and a personal finance assistant that never sleeps.
            </motion.p>

            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.55 }}
              className="flex flex-col sm:flex-row items-center justify-start gap-4">
              <motion.button onClick={handleGetStarted} whileHover={{ scale: 1.05, boxShadow: '0 0 50px rgba(139,92,246,0.6)' }} whileTap={{ scale: 0.97 }}
                className="group relative px-8 py-4 rounded-2xl font-bold text-white overflow-hidden text-lg shadow-2xl shadow-purple-900/50 w-full sm:w-auto"
                style={{ background: 'linear-gradient(135deg, #6366f1, #a855f7, #ec4899)' }}>
                <span className="relative z-10 flex items-center justify-center gap-2">
                  Start Free — No Card Needed
                  <motion.span animate={{ x: [0, 4, 0] }} transition={{ duration: 1.5, repeat: Infinity }}>
                    <ArrowRight className="w-5 h-5" />
                  </motion.span>
                </span>
                <motion.div className="absolute inset-0 bg-white/20" initial={{ x: '-100%' }} whileHover={{ x: '100%' }} transition={{ duration: 0.5 }} />
              </motion.button>
              <motion.button onClick={() => setShowDemoModal(true)} whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.97 }}
                className="flex items-center justify-center gap-3 px-8 py-4 rounded-2xl font-bold border border-white/20 text-white/80 hover:text-white transition-all text-lg backdrop-blur-sm w-full sm:w-auto">
                <div className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center border border-white/20">
                  <Play className="w-4 h-4 fill-white ml-0.5" />
                </div>
                Show Demo
              </motion.button>
            </motion.div>
          </div>

          {/* Right Column (Product Image) */}
          <motion.div
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.3, type: 'spring', stiffness: 80 }}
            className="lg:col-span-5 relative"
          >
            {/* Background Glow */}
            <div className="absolute inset-0 bg-gradient-to-tr from-indigo-500/20 to-purple-500/20 rounded-3xl blur-2xl transform scale-95" />
            <TiltCard className="relative z-10 border border-white/10 rounded-3xl p-2 bg-white/[0.02] backdrop-blur-sm shadow-2xl">
              <AnimatedDashboardMockup />
            </TiltCard>
          </motion.div>
        </div>
      </section>


      {/* FEATURES */}
      <section id="features" className="relative py-28 px-4 sm:px-6 lg:px-8 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-[#080b16] via-[#0b0f20] to-[#080b16]" />
        <MorphBlob className="w-[700px] h-[700px] top-0 right-0 opacity-10" color="#4f46e5" delay={1} />
        <div className="relative z-10 max-w-7xl mx-auto">
          <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="text-center mb-16">
            <span className="inline-block px-4 py-1.5 mb-4 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-sm font-semibold uppercase tracking-widest">Features</span>
            <h2 className="text-4xl md:text-5xl lg:text-6xl font-black text-white mb-5 leading-tight">
              Built for those who take<br />
              <span className="bg-gradient-to-r from-indigo-400 to-pink-400 bg-clip-text text-transparent">money seriously.</span>
            </h2>
          </motion.div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feature, idx) => (
              <motion.div key={idx} initial={{ opacity: 0, y: 40 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: idx * 0.08 }}>
                <TiltCard className="h-full">
                  <motion.div className="h-full p-7 rounded-2xl border border-white/5 bg-white/[0.03] backdrop-blur-sm relative overflow-hidden group cursor-pointer"
                    whileHover={{ borderColor: 'rgba(255,255,255,0.12)', backgroundColor: 'rgba(255,255,255,0.06)' }} transition={{ duration: 0.3 }}>
                    <motion.div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 rounded-2xl"
                      style={{ background: `radial-gradient(ellipse at 50% 0%, ${feature.glow}, transparent 70%)` }} />
                    {feature.badge && (
                      <span className={`absolute top-4 right-4 px-2.5 py-0.5 rounded-full text-xs font-bold ${feature.badge === 'NEW' ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30' : 'bg-rose-500/20 text-rose-300 border border-rose-500/30'}`}>
                        {feature.badge}
                      </span>
                    )}
                    <div className={`relative z-10 mb-5 inline-flex p-3.5 rounded-xl bg-gradient-to-br ${feature.gradient}`}>
                      <feature.icon className="w-6 h-6 text-white" />
                    </div>
                    <h3 className="relative z-10 text-lg font-bold text-white mb-3">{feature.title}</h3>
                    <p className="relative z-10 text-white/50 text-sm leading-relaxed">{feature.description}</p>
                  </motion.div>
                </TiltCard>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="how-it-works" className="relative py-28 px-4 sm:px-6 lg:px-8 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-[#080b16] to-[#0b0f1e]" />
        <div className="relative z-10 max-w-5xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
            <motion.div initial={{ opacity: 0, x: -40 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }}>
              <h2 className="text-4xl md:text-5xl font-black text-white mb-6">Financial freedom in <span className="text-indigo-400">4 easy steps.</span></h2>
              <div className="space-y-6">
                {steps.map((step, i) => (
                  <div key={i} className="flex gap-4">
                    <div className="w-12 h-12 rounded-xl bg-white/5 flex items-center justify-center text-xl font-black border border-white/10" style={{ color: step.color }}>{step.num}</div>
                    <div>
                      <h3 className="text-white font-bold mb-1">{step.title}</h3>
                      <p className="text-white/50 text-sm">{step.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
            <motion.div initial={{ opacity: 0, scale: 0.9 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true }} className="relative bg-white/[0.03] p-8 rounded-3xl border border-white/10 shadow-2xl">
              <div className="space-y-3">
                <p className="text-white/40 text-xs font-semibold uppercase tracking-widest mb-3">Budget Categories</p>
                {[
                  { name: '🛒 Groceries', pct: 65, color: '#6366f1' },
                  { name: '🏠 Housing', pct: 88, color: '#a855f7' },
                  { name: '🚗 Transport', pct: 42, color: '#ec4899' },
                  { name: '🎬 Entertainment', pct: 30, color: '#14b8a6' },
                ].map((item, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <span className="text-white/60 text-xs w-28 shrink-0">{item.name}</span>
                    <div className="flex-1 h-2 rounded-full bg-white/10 overflow-hidden">
                      <motion.div className="h-full rounded-full" initial={{ width: 0 }} whileInView={{ width: `${item.pct}%` }}
                        viewport={{ once: true }} transition={{ delay: 0.5 + i * 0.1, duration: 1, ease: 'easeOut' }} style={{ backgroundColor: item.color }} />
                    </div>
                    <span className="text-white/50 text-xs w-8 text-right">{item.pct}%</span>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* WEALTH SIMULATOR */}
      <section id="simulator" className="relative py-28 px-4 sm:px-6 lg:px-8 overflow-hidden bg-gradient-to-b from-[#0b0f20] to-[#080b16]">
        <div className="relative z-10 max-w-7xl mx-auto text-center mb-12">
          <span className="inline-block px-4 py-1.5 mb-4 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-sm font-semibold uppercase tracking-widest">Interactive Simulator</span>
          <h2 className="text-4xl md:text-5xl font-black text-white mb-5">
            Test our core intelligence. <span className="bg-gradient-to-r from-indigo-400 to-pink-400 bg-clip-text text-transparent">Simulate wealth.</span>
          </h2>
        </div>
        <FinancialSimulator />
      </section>

      {/* PRICING */}
      <section id="pricing" className="relative py-28 px-4 sm:px-6 lg:px-8 overflow-hidden">
        <div className="absolute inset-0 bg-[#080b16]" />
        <div className="relative z-10 max-w-6xl mx-auto">
          <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="text-center mb-16">
            <span className="inline-block px-4 py-1.5 mb-4 rounded-full bg-pink-500/10 border border-pink-500/20 text-pink-400 text-sm font-semibold uppercase tracking-widest">Pricing</span>
            <h2 className="text-4xl md:text-5xl font-black text-white mb-5">
              Transparent pricing. <span className="bg-gradient-to-r from-pink-400 to-rose-400 bg-clip-text text-transparent">Zero surprises.</span>
            </h2>
          </motion.div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
            {plans.map((plan, idx) => (
              <motion.div key={idx} initial={{ opacity: 0, y: 40 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
                transition={{ delay: idx * 0.12 }} className={plan.popular ? 'md:-mt-4 md:mb-4' : ''}>
                <div className={`relative p-7 rounded-2xl border overflow-hidden ${plan.popular ? `bg-gradient-to-b ${plan.gradient} ${plan.border}` : `bg-white/[0.03] ${plan.border} hover:border-white/15`} border transition-all`}>
                  {plan.popular && (
                    <div className="absolute top-4 right-4 px-3 py-1 bg-white/20 backdrop-blur-sm rounded-full text-xs font-bold text-white border border-white/30">✦ Most Popular</div>
                  )}
                  <div className="mb-6">
                    <h3 className="text-xl font-black text-white mb-1">{plan.name}</h3>
                    <p className="text-white/50 text-sm mb-4">{plan.desc}</p>
                    <div className="flex items-baseline gap-1">
                      <span className="text-4xl font-black text-white">{plan.price}</span>
                      <span className="text-white/50 text-sm">{plan.period}</span>
                    </div>
                  </div>
                  <ul className="space-y-3 mb-8">
                    {plan.features.map((feature, fidx) => (
                      <li key={fidx} className="flex items-center gap-3">
                        <div className={`w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 ${plan.popular ? 'bg-white/20' : 'bg-indigo-500/20'}`}>
                          <CheckCircle className={`w-3 h-3 ${plan.popular ? 'text-white' : 'text-indigo-400'}`} />
                        </div>
                        <span className={`text-sm ${plan.popular ? 'text-white/90' : 'text-white/60'}`}>{feature}</span>
                      </li>
                    ))}
                  </ul>
                  <motion.button onClick={() => handlePlanSelect(plan.key)} whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
                    className={`w-full py-3.5 rounded-xl font-bold text-sm transition-all ${plan.popular ? 'bg-white text-indigo-700 hover:bg-white/90' : 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white'}`}>
                    {plan.cta}
                  </motion.button>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="relative py-28 px-4 sm:px-6 lg:px-8 overflow-hidden">
        <div className="absolute inset-0" style={{ background: 'linear-gradient(135deg, #4f46e5 0%, #7c3aed 50%, #db2777 100%)' }} />
        <MorphBlob className="w-[600px] h-[600px] top-0 left-0 opacity-20" color="white" delay={0} />
        <MorphBlob className="w-[400px] h-[400px] bottom-0 right-0 opacity-20" color="white" delay={2} />
        <div className="relative z-10 max-w-3xl mx-auto text-center">
          <motion.div initial={{ opacity: 0, scale: 0.9 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true }} transition={{ type: 'spring', stiffness: 100 }}>
            <div className="text-6xl mb-6">🚀</div>
            <h2 className="text-4xl md:text-5xl lg:text-6xl font-black text-white mb-6">Start your financial<br />revolution today.</h2>
            <p className="text-white/70 text-lg mb-10 leading-relaxed">Join those who've taken control of their money with MoneyLoop. Setup takes 60 seconds. Results last a lifetime.</p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <motion.button onClick={handleGetStarted} whileHover={{ scale: 1.05, boxShadow: '0 0 60px rgba(255,255,255,0.3)' }} whileTap={{ scale: 0.97 }}
                className="px-10 py-4 bg-white text-indigo-700 font-black rounded-2xl text-lg shadow-2xl">Get Started Free →</motion.button>
              <motion.button onClick={handleSignIn} whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.97 }}
                className="px-10 py-4 border-2 border-white/40 text-white font-bold rounded-2xl text-lg hover:bg-white/10 transition-all">Sign In</motion.button>
            </div>
          </motion.div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="relative py-16 px-4 sm:px-6 lg:px-8 bg-[#050810] border-t border-white/5">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-2 md:grid-cols-5 gap-8 mb-12">
            <div className="col-span-2">
              <div className="flex items-center gap-2 mb-4">
                <MoneyLoopLogo size="lg" />
                <span className="text-lg font-black bg-gradient-to-r from-indigo-400 to-purple-400 bg-clip-text text-transparent">MoneyLoop</span>
              </div>
              <p className="text-white/40 text-sm leading-relaxed max-w-xs">AI-powered personal finance management for the modern Indian. Track, analyze, and optimize your money.</p>
              <div className="flex gap-3 mt-6">
                {[
                  { icon: '🐦', url: 'https://x.com/moneyloop' },
                  { icon: '💼', url: 'https://linkedin.com/company/moneyloop' },
                  { icon: '📘', url: 'https://facebook.com/moneyloop' },
                  { icon: '📸', url: 'https://instagram.com/moneyloop' }
                ].map((item, i) => (
                  <motion.a 
                    key={i} 
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    whileHover={{ scale: 1.15, y: -2 }} 
                    className="w-9 h-9 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-sm cursor-pointer hover:bg-white/10 transition-all text-white/70 hover:text-white"
                  >
                    {item.icon}
                  </motion.a>
                ))}
              </div>
            </div>
            {[
              { title: 'Product', links: ['Features', 'Analytics', 'AI Chat', 'Budget Tools', 'Bill Scan'] },
              { title: 'Company', links: ['About Us', 'Blog', 'Careers', 'Press Kit', 'Partners'] },
              { title: 'Legal', links: ['Privacy Policy', 'Terms of Service', 'Cookie Policy', 'Security', 'GDPR'] },
            ].map((col, i) => (
              <div key={i}>
                <h4 className="text-white font-bold text-sm mb-4 uppercase tracking-widest">{col.title}</h4>
                <ul className="space-y-2.5">
                  {col.links.map((link, j) => (
                    <li key={j}>
                      <button 
                        onClick={() => handleFooterLinkClick(col.title, link)} 
                        className="text-white/40 text-sm hover:text-white transition-colors cursor-pointer text-left focus:outline-none bg-transparent border-none p-0"
                      >
                        {link}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <div className="pt-8 border-t border-white/5 flex flex-col md:flex-row items-center justify-between gap-4">
            <p className="text-white/30 text-sm">© 2026 MoneyLoop Technologies Pvt. Ltd. All rights reserved.</p>
            <div className="flex items-center gap-2 text-white/30 text-sm">
              <span>Made with</span>
              <motion.span animate={{ scale: [1, 1.3, 1] }} transition={{ duration: 1, repeat: Infinity }}>❤️</motion.span>
              <span>in India</span>
            </div>
          </div>
        </div>
      </footer>

      {/* DEMO MODAL */}
      <AnimatePresence>
        {showDemoModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/80 backdrop-blur-xl z-[200] flex items-center justify-center p-4"
            onClick={() => setShowDemoModal(false)}>
            <motion.div initial={{ scale: 0.85, opacity: 0, y: 40 }} animate={{ scale: 1, opacity: 1, y: 0 }} exit={{ scale: 0.85, opacity: 0, y: 40 }}
              transition={{ type: 'spring', stiffness: 200, damping: 25 }}
              className="bg-[#0f1524] border border-white/10 rounded-3xl max-w-4xl w-full shadow-2xl overflow-hidden flex flex-col"
              onClick={e => e.stopPropagation()}>
              <div className="p-6 border-b border-white/5 flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-black text-white">MoneyLoop Interface</h2>
                  <p className="text-white/40 text-sm mt-1">See how the application displays key financial tools</p>
                </div>
                <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.95 }} onClick={() => setShowDemoModal(false)} className="p-2 rounded-xl hover:bg-white/10 transition-all">
                  <X className="w-6 h-6 text-white/60" />
                </motion.button>
              </div>

              {/* Tab selectors */}
              <div className="flex gap-2 p-6 pb-2">
                {[
                  { id: 'dashboard', label: '📊 Dashboard Overview' },
                  { id: 'budget', label: '🎯 Budget Tracker' },
                  { id: 'analytics', label: '📈 Detailed Analytics' }
                ].map(tab => (
                  <button key={tab.id} onClick={() => setActiveDemoTab(tab.id as any)}
                    className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all ${activeDemoTab === tab.id ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/20' : 'text-white/60 hover:text-white hover:bg-white/5'}`}>
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Dynamic Image Display */}
              <div className="px-6 py-4 bg-black/10 flex items-center justify-center min-h-[300px]">
                <motion.img
                  key={activeDemoTab}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.25 }}
                  src={`/${activeDemoTab === 'dashboard' ? 'demo-dashboard.svg' : activeDemoTab === 'budget' ? 'demo-budget.svg' : 'demo-analytics.svg'}`}
                  alt={`${activeDemoTab} preview`}
                  className="w-full max-h-[380px] object-contain rounded-2xl border border-white/5 shadow-2xl"
                />
              </div>

              <div className="p-6 border-t border-white/5">
                <motion.button onClick={() => { setShowDemoModal(false); handleGetStarted(); }}
                  whileHover={{ scale: 1.02, boxShadow: '0 0 40px rgba(139,92,246,0.5)' }} whileTap={{ scale: 0.98 }}
                  className="w-full py-4 rounded-2xl font-black text-white text-lg"
                  style={{ background: 'linear-gradient(135deg, #6366f1, #a855f7, #ec4899)' }}>
                  Start Your Free Trial Now →
                </motion.button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* INFO/LEGAL MODAL */}
      <AnimatePresence>
        {infoModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/80 backdrop-blur-xl z-[200] flex items-center justify-center p-4"
            onClick={() => setInfoModal(null)}>
            <motion.div initial={{ scale: 0.85, opacity: 0, y: 40 }} animate={{ scale: 1, opacity: 1, y: 0 }} exit={{ scale: 0.85, opacity: 0, y: 40 }}
              transition={{ type: 'spring', stiffness: 200, damping: 25 }}
              className="bg-[#0f1524] border border-white/10 rounded-3xl max-w-lg w-full shadow-2xl overflow-hidden flex flex-col"
              onClick={e => e.stopPropagation()}>
              <div className="p-6 border-b border-white/5 flex items-center justify-between">
                <h2 className="text-xl font-black text-white">{infoModal.title}</h2>
                <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.95 }} onClick={() => setInfoModal(null)} className="p-2 rounded-xl hover:bg-white/10 transition-all">
                  <X className="w-5 h-5 text-white/60" />
                </motion.button>
              </div>
              <div className="p-6 text-white/70 text-sm leading-relaxed whitespace-pre-line">
                {infoModal.content}
              </div>
              <div className="p-6 border-t border-white/5 flex justify-end">
                <motion.button onClick={() => setInfoModal(null)}
                  whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
                  className="px-6 py-2.5 rounded-xl font-bold bg-white/5 border border-white/10 hover:bg-white/10 text-white transition-all">
                  Close Window
                </motion.button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>


    </div>
  );
}
