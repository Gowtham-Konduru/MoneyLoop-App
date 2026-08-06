import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  TrendingUp, ArrowUpRight, ArrowDownLeft, Download, 
  Calendar, Filter, Sparkles, BarChart3, PieChart as PieIcon, 
  Activity, ArrowRight, HelpCircle, FileText, CheckCircle2 
} from 'lucide-react';
import { 
  BarChart, Bar, PieChart as RePieChart, Pie, Cell, 
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  Legend, Area, AreaChart 
} from 'recharts';
import { useFinance } from '../context/FinanceContext';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

const PERIODS = [
  { id: 'month', label: 'This Month' },
  { id: 'quarter', label: 'This Quarter' },
  { id: 'year', label: 'This Year' }
];

const TABS = [
  { id: 'overview', label: 'Cashflow Overview', icon: Activity },
  { id: 'categories', label: 'Categories Breakdown', icon: Filter }
];

export default function Analytics() {
  const { transactions, balance, totalIncome, totalExpense } = useFinance();
  const [selectedPeriod, setSelectedPeriod] = useState('month');
  const [activeTab, setActiveTab] = useState('overview');
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [exportSuccess, setExportSuccess] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  // Compute categoryData
  const categoryData = useMemo(() => {
    const expenses = transactions.filter(t => t.type === 'expense');
    const categoryTotals = expenses.reduce((acc, curr) => {
      acc[curr.category] = (acc[curr.category] || 0) + Math.abs(curr.amount);
      return acc;
    }, {} as Record<string, number>);

    const colors = [
      '#4f46e5', // Indigo
      '#9333ea', // Purple
      '#db2777', // Pink
      '#d97706', // Amber
      '#059669', // Emerald
      '#0891b2'  // Cyan
    ];
    
    let i = 0;
    return Object.entries(categoryTotals).map(([name, val]) => {
      const value = val as number;
      const percentage = totalExpense > 0 ? ((value / totalExpense) * 100).toFixed(1) : '0';
      return {
        name,
        value,
        color: colors[i++ % colors.length],
        percentage: parseFloat(percentage)
      };
    }).sort((a, b) => b.value - a.value);
  }, [transactions, totalExpense]);

  // Compute monthlyData
  const monthlyData = useMemo(() => {
    const now = new Date();
    let periodTransactions = [...transactions];

    if (selectedPeriod === 'month') {
      periodTransactions = transactions.filter(t => {
        const d = new Date(t.date);
        return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
      });
    } else if (selectedPeriod === 'quarter') {
      periodTransactions = transactions.filter(t => {
        const d = new Date(t.date);
        const diffMonth = now.getMonth() - d.getMonth();
        return diffMonth >= 0 && diffMonth < 3 && d.getFullYear() === now.getFullYear();
      });
    } else if (selectedPeriod === 'year') {
      periodTransactions = transactions.filter(t => {
        const d = new Date(t.date);
        return d.getFullYear() === now.getFullYear();
      });
    }

    if (periodTransactions.length === 0) {
      return [{ month: 'No Data', income: 0, expenses: 0 }];
    }

    // Sort by date ascending
    periodTransactions.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    const groups: Record<string, { income: number; expenses: number }> = {};
    
    if (selectedPeriod === 'month') {
      periodTransactions.forEach(t => {
        const d = new Date(t.date);
        const key = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        if (!groups[key]) {
          groups[key] = { income: 0, expenses: 0 };
        }
        if (t.type === 'income') {
          groups[key].income += Math.abs(t.amount);
        } else {
          groups[key].expenses += Math.abs(t.amount);
        }
      });
    } else {
      periodTransactions.forEach(t => {
        const d = new Date(t.date);
        const key = d.toLocaleDateString('en-US', { month: 'short' });
        if (!groups[key]) {
          groups[key] = { income: 0, expenses: 0 };
        }
        if (t.type === 'income') {
          groups[key].income += Math.abs(t.amount);
        } else {
          groups[key].expenses += Math.abs(t.amount);
        }
      });
    }

    const chartPoints = Object.entries(groups).map(([name, val]) => ({
      month: name,
      income: val.income,
      expenses: val.expenses
    }));

    if (chartPoints.length === 1) {
      return [
        { month: 'Start', income: 0, expenses: 0 },
        ...chartPoints
      ];
    }
    return chartPoints;
  }, [transactions, selectedPeriod]);

  const handleExport = (format: string) => {
    setIsExporting(true);
    setShowExportMenu(false);

    const now = new Date();
    let filteredTransactions = transactions;

    if (selectedPeriod === 'month') {
      filteredTransactions = transactions.filter(t => {
        const d = new Date(t.date);
        return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
      });
    } else if (selectedPeriod === 'quarter') {
      filteredTransactions = transactions.filter(t => {
        const d = new Date(t.date);
        const diffMonth = now.getMonth() - d.getMonth();
        return diffMonth >= 0 && diffMonth < 3 && d.getFullYear() === now.getFullYear();
      });
    } else if (selectedPeriod === 'year') {
      filteredTransactions = transactions.filter(t => {
        const d = new Date(t.date);
        return d.getFullYear() === now.getFullYear();
      });
    }

    const fileName = `MoneyLoop_Analytics_${now.toISOString().split('T')[0]}`;

    setTimeout(() => {
      try {
        if (format === 'CSV') {
          const headers = ['Date', 'Description', 'Category', 'Type', 'Amount (INR)'];
          const csvContent = [
            headers.join(','),
            ...filteredTransactions.map(t =>
              [t.date, `"${t.name}"`, `"${t.category}"`, t.type, t.amount].join(',')
            )
          ].join('\n');

          const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
          const url = URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.setAttribute('href', url);
          link.setAttribute('download', `${fileName}.csv`);
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
        } else if (format === 'PDF') {
          const doc = new jsPDF();
          doc.setFontSize(20);
          doc.text('MoneyLoop Financial Report', 14, 22);
          doc.setFontSize(11);
          doc.setTextColor(100);
          doc.text(`Generated on: ${new Date().toLocaleString()}`, 14, 30);
          doc.text(`Period Scope: ${selectedPeriod === 'month' ? 'This Month' : selectedPeriod === 'quarter' ? 'This Quarter' : 'This Year'}`, 14, 38);

          const tableData = filteredTransactions.map(t => [
            t.date,
            t.name,
            t.category,
            t.type,
            `₹${t.amount}`
          ]);

          autoTable(doc, {
            startY: 45,
            head: [['Date', 'Description', 'Category', 'Type', 'Amount']],
            body: tableData,
            theme: 'striped',
            headStyles: { fillColor: [79, 70, 229] }, // Indigo theme
          });

          doc.save(`${fileName}.pdf`);
        }
        setIsExporting(false);
        setExportSuccess(true);
        setTimeout(() => setExportSuccess(false), 3000);
      } catch (error) {
        console.error('Export failed:', error);
        setIsExporting(false);
        alert('Failed to generate export file.');
      }
    }, 1500);
  };

  // Animation variants
  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.08 }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    show: { 
      opacity: 1, 
      y: 0, 
      transition: { type: 'spring', stiffness: 100 } 
    }
  };

  return (
    <div className="p-4 md:p-6 lg:p-8 space-y-8 max-w-none w-full mx-auto pb-24 md:pb-8 bg-slate-55/50 text-slate-800 min-h-screen">
      
      {/* Header Panel */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-6 p-6 rounded-3xl bg-white border border-slate-200/80 backdrop-blur-xl overflow-hidden shadow-xl shadow-slate-100"
      >
        <div className="absolute top-0 right-1/4 w-72 h-72 bg-indigo-500/5 rounded-full blur-3xl pointer-events-none" />
        
        <div className="relative z-10 flex flex-col gap-1.5">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-indigo-600 animate-pulse" />
            <span className="text-xs uppercase tracking-wider font-extrabold text-indigo-600 font-mono">Intelligence Console</span>
          </div>
          <h1 className="text-3xl md:text-5xl font-black bg-gradient-to-r from-slate-900 via-indigo-955 to-purple-900 bg-clip-text text-transparent tracking-tight">
            Analytics
          </h1>
          <p className="text-slate-500 text-sm font-medium">Real-time analytical graphs mapping your assets and expenses.</p>
        </div>

        {/* Filter controls and custom select bar */}
        <div className="relative z-10 flex flex-wrap items-center gap-4">
          
          {/* Period Selector Tabs with active slide indicator */}
          <div className="flex bg-slate-100 p-1 rounded-2xl border border-slate-200">
            {PERIODS.map((period) => (
              <button
                key={period.id}
                onClick={() => setSelectedPeriod(period.id)}
                className={`relative px-4 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer ${
                  selectedPeriod === period.id ? 'text-slate-900' : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                {selectedPeriod === period.id && (
                  <motion.div
                    layoutId="activePeriod"
                    className="absolute inset-0 bg-white border border-slate-200 shadow-sm rounded-xl"
                    transition={{ type: 'spring', stiffness: 200, damping: 20 }}
                  />
                )}
                <span className="relative z-10">{period.label}</span>
              </button>
            ))}
          </div>

          {/* Export Dropdown Toggle Button */}
          <div className="relative">
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => setShowExportMenu(!showExportMenu)}
              className="flex items-center gap-2 px-5 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-2xl font-bold shadow-lg shadow-indigo-600/25 cursor-pointer text-xs"
            >
              <Download className="w-4 h-4" />
              <span>Export Report</span>
            </motion.button>

            <AnimatePresence>
              {showExportMenu && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setShowExportMenu(false)} />
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95, y: 10 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95, y: 10 }}
                    className="absolute right-0 mt-2.5 w-48 bg-white border border-slate-200 rounded-2xl p-2 shadow-2xl z-50 overflow-hidden"
                  >
                    <button
                      onClick={() => handleExport('PDF')}
                      className="flex items-center gap-2.5 w-full text-left px-4 py-3 text-xs font-bold text-slate-700 hover:text-slate-900 hover:bg-slate-50 rounded-xl transition-colors cursor-pointer"
                    >
                      <FileText className="w-4 h-4 text-rose-500" />
                      <span>PDF Document</span>
                    </button>
                    <button
                      onClick={() => handleExport('CSV')}
                      className="flex items-center gap-2.5 w-full text-left px-4 py-3 text-xs font-bold text-slate-700 hover:text-slate-900 hover:bg-slate-50 rounded-xl transition-colors cursor-pointer"
                    >
                      <BarChart3 className="w-4 h-4 text-emerald-600" />
                      <span>CSV Worksheet</span>
                    </button>
                  </motion.div>
                </>
              )}
            </AnimatePresence>
          </div>
        </div>
      </motion.div>

      {/* Floating alert indicators */}
      <AnimatePresence>
        {isExporting && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="flex items-center justify-center gap-2.5 p-4 bg-indigo-50 border border-indigo-100 rounded-2xl max-w-sm mx-auto"
          >
            <div className="w-4 h-4 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
            <span className="text-xs font-bold text-indigo-600">Generating analytics exports...</span>
          </motion.div>
        )}
        {exportSuccess && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="flex items-center justify-center gap-2.5 p-4 bg-emerald-50 border border-emerald-100 rounded-2xl max-w-sm mx-auto"
          >
            <CheckCircle2 className="w-4 h-4 text-emerald-605" />
            <span className="text-xs font-bold text-emerald-600">Report downloaded successfully!</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Overview/Metrics grid cards */}
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="show"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6"
      >
        <motion.div 
          variants={itemVariants}
          className="relative bg-white rounded-3xl p-5 border border-slate-200/80 overflow-hidden hover:border-indigo-500/35 transition-colors group shadow-sm"
        >
          <div className="flex items-center justify-between mb-3.5">
            <span className="text-slate-500 text-xs uppercase tracking-wider font-extrabold">Liquidation Assets</span>
            <div className="p-2 bg-indigo-50 rounded-xl text-indigo-600">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <p className="text-xs text-slate-500 font-semibold mb-0.5">Total Balance</p>
          <p className="text-2xl font-black text-slate-900 group-hover:text-indigo-600 transition-colors">₹{balance.toLocaleString()}</p>
        </motion.div>

        <motion.div 
          variants={itemVariants}
          className="relative bg-white rounded-3xl p-5 border border-slate-200/80 overflow-hidden hover:border-emerald-500/35 transition-colors group shadow-sm"
        >
          <div className="flex items-center justify-between mb-3.5">
            <span className="text-slate-500 text-xs uppercase tracking-wider font-extrabold">Total Income</span>
            <div className="p-2 bg-emerald-55 bg-emerald-50 rounded-xl text-emerald-600">
              <ArrowDownLeft className="w-4 h-4" />
            </div>
          </div>
          <p className="text-xs text-slate-500 font-semibold mb-0.5">Inflow Flow</p>
          <p className="text-2xl font-black text-emerald-600">₹{totalIncome.toLocaleString()}</p>
        </motion.div>

        <motion.div 
          variants={itemVariants}
          className="relative bg-white rounded-3xl p-5 border border-slate-200/80 overflow-hidden hover:border-red-500/35 transition-colors group shadow-sm"
        >
          <div className="flex items-center justify-between mb-3.5">
            <span className="text-slate-500 text-xs uppercase tracking-wider font-extrabold">Total Expenses</span>
            <div className="p-2 bg-red-50 rounded-xl text-red-500">
              <ArrowUpRight className="w-4 h-4" />
            </div>
          </div>
          <p className="text-xs text-slate-500 font-semibold mb-0.5">Outflow Flow</p>
          <p className="text-2xl font-black text-red-500">₹{totalExpense.toLocaleString()}</p>
        </motion.div>

        <motion.div 
          variants={itemVariants}
          className="relative bg-white rounded-3xl p-5 border border-slate-200/80 overflow-hidden hover:border-cyan-500/35 transition-colors group shadow-sm"
        >
          <div className="flex items-center justify-between mb-3.5">
            <span className="text-slate-500 text-xs uppercase tracking-wider font-extrabold">Net Margins</span>
            <div className="p-2 bg-cyan-50 rounded-xl text-cyan-600">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <p className="text-xs text-slate-500 font-semibold mb-0.5">Cumulative Savings</p>
          <p className="text-2xl font-black text-cyan-600">₹{(totalIncome - totalExpense).toLocaleString()}</p>
        </motion.div>
      </motion.div>

      {/* Main Charts & Breakdown Layout */}
      <div className="flex flex-col gap-6">
        
        {/* Toggleable Tabs header for charts */}
        <div className="flex items-center border-b border-slate-200 pb-px">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`relative flex items-center gap-2.5 px-6 py-4 text-sm font-bold transition-all cursor-pointer ${
                  activeTab === tab.id ? 'text-slate-900' : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
                {activeTab === tab.id && (
                  <motion.div
                    layoutId="activeTabUnderline"
                    className="absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500"
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Dynamic Charts Canvas */}
        <AnimatePresence mode="wait">
          {activeTab === 'overview' ? (
            <motion.div
              key="tab-overview"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xl shadow-slate-100/50 relative"
            >
              <div className="absolute top-0 left-10 w-48 h-48 bg-indigo-500/5 rounded-full blur-3xl pointer-events-none" />
              
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
                <div>
                  <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">Income & Expense Flow Chart</h2>
                  <p className="text-xs text-slate-500 font-semibold mt-0.5">Asset accumulation metrics overview.</p>
                </div>
                
                {/* Custom legends indicator */}
                <div className="flex gap-4">
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full bg-emerald-500 border border-emerald-400/40" />
                    <span className="text-[11px] font-bold text-slate-500">Income Inflow</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full bg-rose-500 border border-rose-400/40" />
                    <span className="text-[11px] font-bold text-slate-500">Expense Outflow</span>
                  </div>
                </div>
              </div>

              <div className="w-full h-[320px] md:h-[380px]">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={monthlyData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="incomeGlow" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.15} />
                        <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
                      </linearGradient>
                      <linearGradient id="expenseGlow" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#ef4444" stopOpacity={0.15} />
                        <stop offset="95%" stopColor="#ef4444" stopOpacity={0.0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.03)" vertical={false} />
                    <XAxis 
                      dataKey="month" 
                      stroke="#64748b" 
                      fontSize={11} 
                      fontWeight="bold" 
                      tickLine={false} 
                      dy={10} 
                    />
                    <YAxis 
                      stroke="#64748b" 
                      fontSize={11} 
                      fontWeight="bold" 
                      tickLine={false} 
                      dx={-5} 
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'rgba(255, 255, 255, 0.95)',
                        border: '1px solid rgba(0, 0, 0, 0.08)',
                        borderRadius: '16px',
                        boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.05)',
                        backdropFilter: 'blur(8px)'
                      }}
                      labelStyle={{ color: '#64748b', fontSize: '11px', fontWeight: 'bold' }}
                      itemStyle={{ color: '#0f172a', fontSize: '13px', fontWeight: 'black' }}
                    />
                    <Area
                      type="monotone"
                      dataKey="income"
                      stroke="#10b981"
                      strokeWidth={3}
                      fill="url(#incomeGlow)"
                      animationDuration={1500}
                    />
                    <Area
                      type="monotone"
                      dataKey="expenses"
                      stroke="#ef4444"
                      strokeWidth={3}
                      fill="url(#expenseGlow)"
                      animationDuration={1500}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="tab-categories"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              className="grid grid-cols-1 lg:grid-cols-5 gap-6"
            >
              {/* Donut chart visually centered */}
              <div className="lg:col-span-2 bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xl shadow-slate-100/50 flex flex-col justify-between">
                <div>
                  <h2 className="text-xl font-extrabold text-slate-900 tracking-tight font-mono">Breakdown</h2>
                  <p className="text-xs text-slate-500 font-semibold mt-0.5">Asset allocations by volume ratios.</p>
                </div>

                <div className="w-full h-[220px] relative flex items-center justify-center my-6">
                  {categoryData.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <RePieChart>
                        <Pie
                          data={categoryData}
                          cx="50%"
                          cy="50%"
                          innerRadius={60}
                          outerRadius={88}
                          paddingAngle={4}
                          dataKey="value"
                        >
                          {categoryData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip
                          contentStyle={{
                            backgroundColor: 'rgba(255, 255, 255, 0.95)',
                            border: '1px solid rgba(0, 0, 0, 0.08)',
                            borderRadius: '16px',
                            backdropFilter: 'blur(8px)'
                          }}
                        />
                      </RePieChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="flex flex-col items-center justify-center gap-2 text-slate-400 text-xs">
                      <HelpCircle className="w-8 h-8 text-slate-350" />
                      <span>Inflow values are currently empty.</span>
                    </div>
                  )}
                  {categoryData.length > 0 && (
                    <div className="absolute flex flex-col items-center justify-center">
                      <span className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Spends</span>
                      <span className="text-xl font-black text-slate-800">Ratio</span>
                    </div>
                  )}
                </div>

                <div className="text-[11px] text-slate-500 font-semibold leading-relaxed border-t border-slate-100 pt-3">
                  This chart aggregates total outflows categorized to map active expenditure ratios.
                </div>
              </div>

              {/* Advanced Detailed list cards */}
              <div className="lg:col-span-3 bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xl shadow-slate-100/50 flex flex-col justify-between">
                <div>
                  <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">Active Accounts Ratio</h2>
                  <p className="text-xs text-slate-500 font-semibold mt-0.5">Top expenditure sources.</p>
                </div>

                <div className="space-y-3.5 my-6 max-h-[300px] overflow-y-auto pr-1">
                  {categoryData.length > 0 ? (
                    categoryData.map((cat, idx) => (
                      <div key={idx} className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-50 border border-slate-100 hover:border-slate-200 transition-colors">
                        <div className="flex items-center gap-3">
                          <span 
                            className="w-3.5 h-3.5 rounded-xl flex-shrink-0"
                            style={{ backgroundColor: cat.color, boxShadow: `0 0 8px ${cat.color}30` }}
                          />
                          <span className="text-xs font-black text-slate-805">{cat.name}</span>
                        </div>
                        <div className="flex items-center gap-4 text-xs">
                          <span className="text-slate-500 font-semibold">₹{cat.value.toLocaleString()}</span>
                          <span className="text-xs font-black px-2.5 py-1 bg-white border border-slate-200 rounded-lg text-slate-700 shadow-sm">
                            {cat.percentage}%
                          </span>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-10 text-slate-400 text-xs">No active category data logs.</div>
                  )}
                </div>

                <div className="flex items-center justify-between text-xs text-indigo-650 font-bold hover:text-indigo-500 transition-all cursor-pointer pt-3 border-t border-slate-100">
                  <span>Manage budget threshold metrics</span>
                  <ArrowRight className="w-4 h-4" />
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
