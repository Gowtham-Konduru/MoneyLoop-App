import React, { useState, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Plus, TrendingDown, AlertCircle, CheckCircle, Target, 
  Edit, Trash2, X, Sparkles, UploadCloud, ArrowUpRight, 
  TrendingUp, Wallet, ShieldAlert, Sparkle, Loader2 
} from 'lucide-react';
import { useFinance, BudgetCategory } from '../context/FinanceContext';

const PRESET_CATEGORIES = [
  { name: 'Groceries', icon: '🛒', color: 'from-blue-500 to-indigo-600' },
  { name: 'Housing', icon: '🏠', color: 'from-emerald-500 to-teal-600' },
  { name: 'Transportation', icon: '🚗', color: 'from-amber-500 to-orange-600' },
  { name: 'Utilities', icon: '💡', color: 'from-yellow-400 to-amber-500' },
  { name: 'Healthcare', icon: '🏥', color: 'from-rose-500 to-red-600' },
  { name: 'Education', icon: '🎓', color: 'from-violet-500 to-purple-600' },
  { name: 'Entertainment', icon: '🎬', color: 'from-pink-500 to-rose-600' },
  { name: 'Shopping', icon: '🛍️', color: 'from-fuchsia-500 to-pink-600' },
  { name: 'Food & Dining', icon: '🍽️', color: 'from-orange-500 to-red-500' },
  { name: 'Personal Care', icon: '💅', color: 'from-pink-400 to-fuchsia-500' },
  { name: 'Subscriptions', icon: '📱', color: 'from-cyan-500 to-blue-600' },
  { name: 'Travel', icon: '✈️', color: 'from-sky-400 to-blue-500' },
  { name: 'Savings', icon: '💰', color: 'from-green-500 to-emerald-600' },
  { name: 'Investments', icon: '📈', color: 'from-emerald-400 to-green-600' },
  { name: 'Insurance', icon: '🛡️', color: 'from-blue-600 to-cyan-700' },
  { name: 'Gifts & Donations', icon: '🎁', color: 'from-purple-500 to-pink-500' },
  { name: 'Taxes', icon: '📄', color: 'from-slate-600 to-slate-800' },
  { name: 'Debt & EMI', icon: '💳', color: 'from-red-600 to-rose-800' },
  { name: 'Pets', icon: '🐾', color: 'from-amber-600 to-amber-800' },
  { name: 'Custom', icon: '✨', color: 'from-indigo-600 to-pink-600' },
];

export default function Budget() {
  const { budgets, transactions, addBudget, deleteBudget, updateBudget, addTransaction } = useFinance();
  const [selectedPeriod, setSelectedPeriod] = useState('monthly');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingBudget, setEditingBudget] = useState<BudgetCategory | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deletingBudget, setDeletingBudget] = useState<BudgetCategory | null>(null);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [selectedUploadFile, setSelectedUploadFile] = useState<File | null>(null);
  const [selectedUploadCategory, setSelectedUploadCategory] = useState('');
  const [isProcessingBill, setIsProcessingBill] = useState(false);
  
  const [selectedCategory, setSelectedCategory] = useState('');
  const [customName, setCustomName] = useState('');
  const [categoryIcon, setCategoryIcon] = useState(PRESET_CATEGORIES[0].icon);

  // Calculate spent for each budget category
  const budgetData = useMemo(() => {
    return budgets.map(budget => {
      const spent = transactions
        .filter(t => t.type === 'expense' && t.category === budget.name)
        .reduce((sum, t) => sum + Math.abs(t.amount), 0);
      
      const preset = PRESET_CATEGORIES.find(c => c.name === budget.name) || { color: 'from-indigo-600 to-purple-600' };
      return {
        ...budget,
        spent,
        gradientColor: preset.color
      };
    });
  }, [budgets, transactions]);

  const totalBudget = budgetData.reduce((acc, cat) => acc + cat.budget, 0);
  const totalSpent = budgetData.reduce((acc, cat) => acc + cat.spent, 0);
  const overallPercentage = totalBudget > 0 ? (totalSpent / totalBudget) * 100 : 0;
  const remaining = totalBudget - totalSpent;

  const handleAddBudget = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const amount = Number(formData.get('amount'));
    const name = selectedCategory === 'Custom' ? customName : selectedCategory;
    
    if (!name.trim()) {
      alert('Please enter a category name');
      return;
    }

    addBudget({
      name: name.trim(),
      budget: amount,
      icon: categoryIcon || '🎯',
    });
    
    setShowAddModal(false);
    setSelectedCategory('');
    setCustomName('');
    setCategoryIcon(PRESET_CATEGORIES[0].icon);
  };

  const handleEditBudget = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const amount = Number(formData.get('amount'));
    const name = selectedCategory === 'Custom' ? customName : selectedCategory;
    
    if (!name.trim() || !editingBudget) {
      alert('Please enter a category name');
      return;
    }

    updateBudget(editingBudget.id, {
      name: name.trim(),
      budget: amount,
      icon: categoryIcon || '🎯',
    });
    
    setShowEditModal(false);
    setEditingBudget(null);
    setSelectedCategory('');
    setCustomName('');
    setCategoryIcon(PRESET_CATEGORIES[0].icon);
  };

  const openEditModal = (budget: BudgetCategory) => {
    setEditingBudget(budget);
    setSelectedCategory(budget.name);
    setCustomName(budget.name);
    setCategoryIcon(budget.icon);
    setShowEditModal(true);
  };

  const openDeleteModal = (budget: BudgetCategory) => {
    setDeletingBudget(budget);
    setShowDeleteModal(true);
  };

  const handleDeleteConfirm = async () => {
    if (deletingBudget) {
      try {
        await deleteBudget(deletingBudget.id);
        setShowDeleteModal(false);
        setDeletingBudget(null);
      } catch (error) {
        alert('Failed to delete budget. Please try again.');
      }
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedUploadFile(file);
    }
  };

  const handleUploadSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUploadFile) {
      alert('Please select a bill file first');
      return;
    }
    if (!selectedUploadCategory) {
      alert('Please select a category');
      return;
    }

    setIsProcessingBill(true);
    const simulatedAmount = Math.floor(Math.random() * 1200) + 250; // Random amount from ₹250 to ₹1450
    
    setTimeout(() => {
      setIsProcessingBill(false);
      
      // Add the parsed transaction to context so it updates the spent amount
      addTransaction({
        name: `AI Invoice: ${selectedUploadFile.name.split('.')[0]}`,
        amount: simulatedAmount,
        category: selectedUploadCategory,
        date: new Date().toISOString().split('T')[0],
        type: 'expense'
      });

      alert(`Bill "${selectedUploadFile.name}" processed successfully!\n\nAI extracted amount: ₹${simulatedAmount}\nLogged to category: ${selectedUploadCategory}.`);
      setShowUploadModal(false);
      setSelectedUploadFile(null);
      setSelectedUploadCategory('');
    }, 2500);
  };

  // Stagger animation variants for category cards
  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.08
      }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 30, scale: 0.95 },
    show: { 
      opacity: 1, 
      y: 0, 
      scale: 1,
      transition: { type: 'spring', stiffness: 100, damping: 15 } 
    }
  };

  return (
    <div className="p-4 md:p-6 lg:p-8 space-y-8 max-w-none w-full mx-auto pb-24 md:pb-8 bg-slate-50/50 text-slate-800 min-h-screen">
      
      {/* Header section with light premium accents */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative flex flex-col md:flex-row md:items-center justify-between gap-6 p-6 rounded-3xl bg-white border border-slate-200/80 backdrop-blur-xl overflow-hidden shadow-xl shadow-slate-100"
      >
        <div className="absolute top-0 right-1/4 w-72 h-72 bg-indigo-500/5 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col gap-1.5">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-indigo-600 animate-pulse" />
            <span className="text-xs uppercase tracking-wider font-extrabold text-indigo-600">Wealth planner</span>
          </div>
          <h1 className="text-3xl md:text-5xl font-black bg-gradient-to-r from-slate-900 via-indigo-950 to-purple-900 bg-clip-text text-transparent tracking-tight">
            Budgets
          </h1>
          <p className="text-slate-500 text-sm font-medium">Plan, track, and optimize your spending with smart AI guidance.</p>
        </div>

        <div className="relative z-10 flex flex-wrap items-center gap-3">
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileUpload}
            className="hidden"
            accept="image/*,.pdf"
          />
          
          <motion.button
            whileHover={{ scale: 1.03, boxShadow: '0 0 20px rgba(99,102,241,0.1)' }}
            whileTap={{ scale: 0.97 }}
            onClick={() => {
              setSelectedUploadCategory(budgets.length > 0 ? budgets[0].name : '');
              setShowUploadModal(true);
            }}
            className="flex items-center gap-2 px-5 py-3.5 bg-white border border-slate-300 text-indigo-600 rounded-2xl font-bold shadow-sm hover:bg-slate-50 transition-all cursor-pointer text-sm"
          >
            <UploadCloud className="w-4 h-4 text-indigo-500" />
            Upload Bill
          </motion.button>
          
          <motion.button
            whileHover={{ scale: 1.03, boxShadow: '0 0 25px rgba(124,58,237,0.25)' }}
            whileTap={{ scale: 0.97 }}
            onClick={() => {
              setSelectedCategory(PRESET_CATEGORIES[0].name);
              setCustomName('');
              setCategoryIcon(PRESET_CATEGORIES[0].icon);
              setShowAddModal(true);
            }}
            className="flex items-center gap-2 px-5 py-3.5 bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 text-white rounded-2xl font-bold shadow-lg shadow-indigo-500/25 hover:opacity-95 transition-all cursor-pointer text-sm"
          >
            <Plus className="w-4 h-4" />
            Add Category
          </motion.button>
        </div>
      </motion.div>

      {/* Overall Budget Glassmorphic Summary */}
      <motion.div
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        className="relative bg-gradient-to-br from-white via-white to-purple-50/20 rounded-3xl p-6 md:p-8 text-slate-800 shadow-xl border border-slate-200/80 backdrop-blur-2xl overflow-hidden"
      >
        <div className="absolute top-0 right-0 w-96 h-96 bg-purple-500/5 rounded-full blur-3xl pointer-events-none -mr-32 -mt-32" />
        <div className="absolute bottom-0 left-0 w-72 h-72 bg-pink-500/5 rounded-full blur-3xl pointer-events-none -ml-24 -mb-24" />

        <div className="relative z-10 space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-indigo-500/10 border border-indigo-500/20 rounded-2xl text-indigo-600">
                <Wallet className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-xl md:text-2xl font-black tracking-tight text-slate-900">Financial Health Indicator</h2>
                <p className="text-slate-500 text-xs font-semibold">Consolidated view of all allocations</p>
              </div>
            </div>
            <div className="hidden sm:block">
              <span className={`px-4 py-1.5 rounded-full text-xs font-extrabold tracking-wider uppercase ${
                overallPercentage > 100 ? 'bg-red-500/10 text-red-600 border border-red-500/20' :
                overallPercentage > 80 ? 'bg-amber-500/10 text-amber-600 border border-amber-500/20' :
                'bg-emerald-500/10 text-emerald-600 border border-emerald-500/20'
              }`}>
                {overallPercentage > 100 ? 'Over limit' : overallPercentage > 80 ? 'Warning threshold' : 'On Track'}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-slate-50/50 border border-slate-200/80 backdrop-blur-md rounded-2xl p-5 hover:border-slate-300 transition-colors">
              <p className="text-slate-500 text-xs uppercase tracking-wider font-bold mb-1">Total Allocated</p>
              <p className="text-3xl font-black text-slate-900">₹{totalBudget.toLocaleString()}</p>
            </div>
            <div className="bg-slate-50/50 border border-slate-200/80 backdrop-blur-md rounded-2xl p-5 hover:border-slate-300 transition-colors">
              <p className="text-slate-500 text-xs uppercase tracking-wider font-bold mb-1">Total Spent</p>
              <p className="text-3xl font-black text-indigo-600">₹{totalSpent.toLocaleString()}</p>
            </div>
            <div className="bg-slate-50/50 border border-slate-200/80 backdrop-blur-md rounded-2xl p-5 hover:border-slate-300 transition-colors">
              <p className="text-slate-500 text-xs uppercase tracking-wider font-bold mb-1">Remaining Safe Zone</p>
              <p className={`text-3xl font-black ${remaining >= 0 ? 'text-emerald-600' : 'text-red-500'}`}>
                ₹{remaining.toLocaleString()}
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between items-center text-xs">
              <span className="font-extrabold text-slate-500 uppercase tracking-wider">Overall Usage Progress</span>
              <span className={`font-black ${overallPercentage > 100 ? 'text-red-500' : 'text-indigo-600'}`}>
                {overallPercentage.toFixed(1)}% Used
              </span>
            </div>
            <div className="h-4 bg-slate-100 rounded-full overflow-hidden border border-slate-200/80 p-0.5">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${Math.min(overallPercentage, 100)}%` }}
                transition={{ duration: 1.2, ease: 'easeOut' }}
                className={`h-full rounded-full relative ${
                  overallPercentage > 100 ? 'bg-gradient-to-r from-red-500 to-rose-600' :
                  overallPercentage > 80 ? 'bg-gradient-to-r from-amber-500 to-orange-500' :
                  'bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500'
                }`}
              >
                <div className="absolute inset-0 bg-[linear-gradient(90deg,transparent_0%,rgba(255,255,255,0.2)_50%,transparent_100%)] animate-pulse" />
              </motion.div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Budget Categories Grid - Premium Staggered Animations */}
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="show"
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
      >
        {budgetData.length > 0 ? budgetData.map((category, idx) => {
          const percentage = category.budget > 0 ? (category.spent / category.budget) * 100 : 0;
          const remaining = category.budget - category.spent;
          const isOverBudget = percentage > 100;
          const isNearLimit = percentage > 80 && !isOverBudget;

          // Circular gauge calculation variables
          const radius = 38;
          const stroke = 6;
          const normalizedRadius = radius - stroke * 2;
          const circumference = normalizedRadius * 2 * Math.PI;
          const strokeDashoffset = circumference - (Math.min(percentage, 100) / 100) * circumference;

          return (
            <motion.div
              key={category.id}
              variants={itemVariants}
              whileHover={{ y: -6, scale: 1.01, transition: { duration: 0.2 } }}
              className={`relative bg-white rounded-3xl p-6 shadow-xl border transition-all overflow-hidden group ${
                isOverBudget ? 'border-red-300 hover:border-red-400 bg-red-50/20' :
                isNearLimit ? 'border-amber-300 hover:border-amber-400 bg-amber-50/20' :
                'border-slate-200/80 hover:border-indigo-300'
              }`}
            >
              {/* Colored backdrop glow on card hover */}
              <div className={`absolute top-0 right-0 w-32 h-32 rounded-full blur-3xl opacity-0 group-hover:opacity-10 transition-opacity pointer-events-none bg-gradient-to-br ${category.gradientColor}`} />

              <div className="relative space-y-4">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-center text-2xl shadow-inner group-hover:scale-110 transition-transform">
                      {category.icon}
                    </div>
                    <div>
                      <h3 className="font-extrabold text-slate-800 text-base tracking-tight">{category.name}</h3>
                      <p className="text-slate-500 text-xs font-semibold">
                        Limit: ₹{category.budget.toLocaleString()}
                      </p>
                    </div>
                  </div>

                  {/* Circular progress SVG */}
                  <div className="relative w-16 h-16 flex items-center justify-center">
                    <svg className="w-full h-full transform -rotate-90">
                      <circle
                        stroke="rgba(226, 232, 240, 0.8)"
                        fill="transparent"
                        strokeWidth={stroke}
                        r={normalizedRadius}
                        cx={radius}
                        cy={radius}
                      />
                      <motion.circle
                        stroke={isOverBudget ? '#ef4444' : isNearLimit ? '#f59e0b' : '#6366f1'}
                        fill="transparent"
                        strokeWidth={stroke}
                        strokeDasharray={circumference + ' ' + circumference}
                        initial={{ strokeDashoffset: circumference }}
                        animate={{ strokeDashoffset }}
                        transition={{ duration: 1.2, ease: 'easeOut' }}
                        strokeLinecap="round"
                        r={normalizedRadius}
                        cx={radius}
                        cy={radius}
                      />
                    </svg>
                    <span className="absolute text-[10px] font-black text-slate-700">
                      {percentage.toFixed(0)}%
                    </span>
                  </div>
                </div>

                {/* Info and Actions */}
                <div className="flex items-center justify-between text-xs border-t border-slate-100 pt-3.5">
                  <div>
                    <p className="text-slate-500 font-semibold mb-0.5">Spent Amount</p>
                    <p className="text-sm font-black text-slate-800">₹{category.spent.toLocaleString()}</p>
                  </div>
                  <div>
                    <p className="text-slate-500 font-semibold mb-0.5 text-right">Available</p>
                    <p className={`text-sm font-black text-right ${isOverBudget ? 'text-red-500' : 'text-emerald-600'}`}>
                      {isOverBudget ? `₹${Math.abs(remaining).toLocaleString()} over` : `₹${remaining.toLocaleString()} left`}
                    </p>
                  </div>
                </div>

                {/* Status Alerts */}
                {isOverBudget && (
                  <div className="flex items-center gap-2 p-2.5 bg-red-50 border border-red-200 rounded-xl">
                    <ShieldAlert className="w-4 h-4 text-red-500 flex-shrink-0" />
                    <p className="text-[11px] text-red-700 font-bold">Alert: Exceeded allocation limits</p>
                  </div>
                )}
                {isNearLimit && (
                  <div className="flex items-center gap-2 p-2.5 bg-amber-50 border border-amber-200 rounded-xl">
                    <TrendingDown className="w-4 h-4 text-amber-500 flex-shrink-0" />
                    <p className="text-[11px] text-amber-700 font-bold">Caution: Approaching budget ceiling</p>
                  </div>
                )}
                {!isOverBudget && !isNearLimit && (
                  <div className="flex items-center gap-2 p-2.5 bg-emerald-50 border border-emerald-100 rounded-xl">
                    <CheckCircle className="w-4 h-4 text-emerald-500 flex-shrink-0" />
                    <p className="text-[11px] text-emerald-700 font-bold">Optimal: Securely under threshold</p>
                  </div>
                )}

                {/* Quick actions on card overlay */}
                <div className="flex items-center justify-end gap-1.5 pt-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button 
                    onClick={() => document.getElementById(`bill-upload-${category.id}`)?.click()}
                    className="p-2 bg-slate-50 border border-slate-200 hover:border-indigo-400 rounded-xl transition-all cursor-pointer text-indigo-500 hover:text-indigo-600"
                    title="Upload Bill Image"
                  >
                    <UploadCloud className="w-3.5 h-3.5" />
                  </button>
                  <input
                    id={`bill-upload-${category.id}`}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        alert(`Bill image "${file.name}" selected for ${category.name}!`);
                      }
                    }}
                  />
                  <button 
                    onClick={() => openEditModal(category)}
                    className="p-2 bg-slate-50 border border-slate-200 hover:border-indigo-400 rounded-xl transition-all cursor-pointer text-slate-600 hover:text-slate-800"
                    title="Edit Category"
                  >
                    <Edit className="w-3.5 h-3.5" />
                  </button>
                  <button 
                    onClick={() => openDeleteModal(category)}
                    className="p-2 bg-slate-50 border border-slate-200 hover:border-red-400 rounded-xl transition-all cursor-pointer text-red-500 hover:text-red-600"
                    title="Delete Category"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </motion.div>
          );
        }) : (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="col-span-1 md:col-span-2 lg:col-span-3 text-center py-16 bg-white rounded-3xl border border-dashed border-slate-300"
          >
            <div className="w-16 h-16 bg-slate-50 border border-slate-200 rounded-2xl flex items-center justify-center mx-auto mb-4 text-indigo-500">
              <Target className="w-8 h-8" />
            </div>
            <p className="text-slate-700 font-semibold">No budget limits configured</p>
            <p className="text-xs text-slate-500 mt-1 mb-6">Create your first allocation category to start saving smart.</p>
            <button 
              onClick={() => {
                setSelectedCategory(PRESET_CATEGORIES[0].name);
                setCustomName('');
                setCategoryIcon(PRESET_CATEGORIES[0].icon);
                setShowAddModal(true);
              }}
              className="px-6 py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-2xl transition-colors cursor-pointer text-sm shadow-md shadow-indigo-600/10"
            >
              Create First Category
            </button>
          </motion.div>
        )}
      </motion.div>

      {/* AI Budget Copilot Panel */}
      {budgetData.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="relative bg-gradient-to-br from-indigo-50/50 via-purple-50/30 to-white rounded-3xl p-6 md:p-8 border border-indigo-200/60 overflow-hidden shadow-lg shadow-indigo-50/30"
        >
          <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/5 rounded-full blur-3xl pointer-events-none -mr-24 -mt-24" />

          <div className="relative z-10 space-y-6">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-indigo-500/10 border border-indigo-500/20 rounded-xl text-indigo-600 animate-pulse">
                <Sparkle className="w-5 h-5" />
              </div>
              <h3 className="text-lg md:text-xl font-black text-slate-800 tracking-tight">AI Insights & Analytics Copilot</h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-white/80 backdrop-blur-xl rounded-2xl p-5 border border-slate-200 shadow-sm">
                <p className="font-extrabold text-sm text-slate-850 mb-1.5 flex items-center gap-2">
                  <span className="text-emerald-500 text-xs font-black">●</span> Optimal Allocations
                </p>
                <p className="text-xs text-slate-500 leading-relaxed font-semibold">
                  You are efficiently keeping control of {budgetData.filter(c => c.budget > 0 && (c.spent / c.budget) * 100 <= 80).length} categories with optimal headroom. Keep it up!
                </p>
              </div>

              <div className="bg-white/80 backdrop-blur-xl rounded-2xl p-5 border border-slate-200 shadow-sm">
                <p className="font-extrabold text-sm text-slate-850 mb-1.5 flex items-center gap-2">
                  <span className="text-indigo-600 text-xs font-black">●</span> Total Headroom
                </p>
                <p className="text-xs text-slate-500 leading-relaxed font-semibold">
                  A reserves balance of ₹{remaining.toLocaleString()} is currently unspent. Consider moving surplus into investments or liquid capital.
                </p>
              </div>

              <div className="bg-white/80 backdrop-blur-xl rounded-2xl p-5 border border-slate-200 shadow-sm">
                <p className="font-extrabold text-sm text-slate-850 mb-1.5 flex items-center gap-2">
                  <span className="text-pink-500 text-xs font-black">●</span> Smart Action Alert
                </p>
                <p className="text-xs text-slate-500 leading-relaxed font-semibold">
                  Allocate limits close to actual historic spends to maximize efficiency and secure your margins on fixed utilities.
                </p>
              </div>
            </div>
          </div>
        </motion.div>
      )}

      {/* Modals with Premium Transitions */}
      <AnimatePresence>
        {/* Add Modal */}
        {showAddModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowAddModal(false)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            
            <motion.div
              initial={{ scale: 0.95, y: 20, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.95, y: 20, opacity: 0 }}
              transition={{ type: 'spring', duration: 0.4 }}
              className="relative bg-white border border-slate-200 rounded-3xl p-6 md:p-8 max-w-md w-full shadow-2xl overflow-hidden text-slate-800 z-10"
            >
              <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/5 rounded-full blur-2xl pointer-events-none" />
              
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-black text-slate-900">Create Budget Allocation</h3>
                <button
                  onClick={() => setShowAddModal(false)}
                  className="p-2 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5 text-slate-500" />
                </button>
              </div>
              
              <form onSubmit={handleAddBudget} className="space-y-4">
                <div>
                  <label className="block text-xs uppercase tracking-wider font-extrabold text-slate-500 mb-2">Category</label>
                  <div className="space-y-3">
                    <select
                      value={selectedCategory}
                      onChange={(e) => {
                        const val = e.target.value;
                        setSelectedCategory(val);
                        const preset = PRESET_CATEGORIES.find(c => c.name === val);
                        if (preset && val !== 'Custom') {
                          setCategoryIcon(preset.icon);
                        }
                      }}
                      required
                      className="w-full px-4 py-3 bg-slate-50 border-2 border-slate-200 rounded-2xl focus:outline-none focus:border-indigo-500 text-slate-800 text-sm"
                    >
                      <option value="" disabled>Select category...</option>
                      {PRESET_CATEGORIES.map(c => (
                        <option key={c.name} value={c.name} className="bg-white text-slate-800">
                          {c.icon} {c.name}
                        </option>
                      ))}
                    </select>
                    
                    {selectedCategory === 'Custom' && (
                      <input
                        type="text"
                        placeholder="Enter custom category name..."
                        value={customName}
                        onChange={(e) => setCustomName(e.target.value)}
                        required
                        className="w-full px-4 py-3 bg-slate-50 border-2 border-slate-200 rounded-2xl focus:outline-none focus:border-indigo-500 text-slate-850 text-sm"
                      />
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-xs uppercase tracking-wider font-extrabold text-slate-500 mb-2">Amount Limit (INR)</label>
                  <input
                    name="amount"
                    type="number"
                    required
                    min="1"
                    placeholder="e.g. 5000"
                    className="w-full px-4 py-3 bg-slate-50 border-2 border-slate-200 rounded-2xl focus:outline-none focus:border-indigo-500 text-slate-850 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs uppercase tracking-wider font-extrabold text-slate-500 mb-2">Visual Icon (Emoji)</label>
                  <input
                    type="text"
                    value={categoryIcon}
                    onChange={(e) => setCategoryIcon(e.target.value)}
                    placeholder="🎯"
                    maxLength={2}
                    className="w-full px-4 py-3 bg-slate-50 border-2 border-slate-200 rounded-2xl focus:outline-none focus:border-indigo-500 text-slate-850 text-sm"
                  />
                </div>

                <motion.button
                  type="submit"
                  whileHover={{ scale: 1.02, boxShadow: '0 0 20px rgba(99,102,241,0.15)' }}
                  whileTap={{ scale: 0.98 }}
                  className="w-full py-4 bg-gradient-to-r from-indigo-500 to-purple-600 text-white rounded-2xl font-bold text-sm shadow-lg shadow-indigo-500/10 cursor-pointer"
                >
                  Create Category
                </motion.button>
              </form>
            </motion.div>
          </div>
        )}

        {/* Edit Modal */}
        {showEditModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowEditModal(false)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            
            <motion.div
              initial={{ scale: 0.95, y: 20, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.95, y: 20, opacity: 0 }}
              transition={{ type: 'spring', duration: 0.4 }}
              className="relative bg-white border border-slate-200 rounded-3xl p-6 md:p-8 max-w-md w-full shadow-2xl overflow-hidden text-slate-800 z-10"
            >
              <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/5 rounded-full blur-2xl pointer-events-none" />
              
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-black text-slate-900">Modify Budget Category</h3>
                <button
                  onClick={() => setShowEditModal(false)}
                  className="p-2 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5 text-slate-500" />
                </button>
              </div>
              
              <form onSubmit={handleEditBudget} className="space-y-4">
                <div>
                  <label className="block text-xs uppercase tracking-wider font-extrabold text-slate-500 mb-2">Category</label>
                  <div className="space-y-3">
                    <select
                      value={selectedCategory}
                      onChange={(e) => {
                        const val = e.target.value;
                        setSelectedCategory(val);
                        const preset = PRESET_CATEGORIES.find(c => c.name === val);
                        if (preset && val !== 'Custom') {
                          setCategoryIcon(preset.icon);
                        }
                      }}
                      required
                      className="w-full px-4 py-3 bg-slate-50 border-2 border-slate-200 rounded-2xl focus:outline-none focus:border-indigo-500 text-slate-800 text-sm"
                    >
                      <option value="" disabled>Select category...</option>
                      {PRESET_CATEGORIES.map(c => (
                        <option key={c.name} value={c.name} className="bg-white text-slate-800">
                          {c.icon} {c.name}
                        </option>
                      ))}
                    </select>
                    
                    {selectedCategory === 'Custom' && (
                      <input
                        type="text"
                        placeholder="Enter custom category name..."
                        value={customName}
                        onChange={(e) => setCustomName(e.target.value)}
                        required
                        className="w-full px-4 py-3 bg-slate-50 border-2 border-slate-200 rounded-2xl focus:outline-none focus:border-indigo-500 text-slate-850 text-sm"
                      />
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-xs uppercase tracking-wider font-extrabold text-slate-500 mb-2">Amount Limit (INR)</label>
                  <input
                    name="amount"
                    type="number"
                    required
                    min="1"
                    defaultValue={editingBudget?.budget}
                    placeholder="e.g. 5000"
                    className="w-full px-4 py-3 bg-slate-50 border-2 border-slate-200 rounded-2xl focus:outline-none focus:border-indigo-500 text-slate-850 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs uppercase tracking-wider font-extrabold text-slate-500 mb-2">Visual Icon (Emoji)</label>
                  <input
                    type="text"
                    value={categoryIcon}
                    onChange={(e) => setCategoryIcon(e.target.value)}
                    placeholder="🎯"
                    maxLength={2}
                    className="w-full px-4 py-3 bg-slate-50 border-2 border-slate-200 rounded-2xl focus:outline-none focus:border-indigo-500 text-slate-850 text-sm"
                  />
                </div>

                <motion.button
                  type="submit"
                  whileHover={{ scale: 1.02, boxShadow: '0 0 20px rgba(99,102,241,0.15)' }}
                  whileTap={{ scale: 0.98 }}
                  className="w-full py-4 bg-gradient-to-r from-indigo-500 to-purple-600 text-white rounded-2xl font-bold text-sm shadow-lg shadow-indigo-500/10 cursor-pointer"
                >
                  Update Category
                </motion.button>
              </form>
            </motion.div>
          </div>
        )}

        {/* Delete Confirmation Modal */}
        {showDeleteModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowDeleteModal(false)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            
            <motion.div
              initial={{ scale: 0.95, y: 20, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.95, y: 20, opacity: 0 }}
              className="relative bg-white border border-slate-200 rounded-3xl p-6 md:p-8 max-w-md w-full shadow-2xl text-center z-10 text-slate-850"
            >
              <div className="w-16 h-16 bg-red-100 border border-red-200 rounded-full flex items-center justify-center mx-auto mb-4 text-red-500">
                <Trash2 className="w-8 h-8" />
              </div>
              <h3 className="text-xl font-black text-slate-900 mb-2">Delete Category Allocation</h3>
              <p className="text-slate-500 text-sm mb-6 leading-relaxed">
                Confirm deletion of allocation limits for <strong>"{deletingBudget?.name}"</strong>? This configuration cannot be recovered.
              </p>
              <div className="flex gap-3">
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setShowDeleteModal(false)}
                  className="flex-1 py-3 px-4 bg-slate-50 border border-slate-200 hover:bg-slate-100 text-slate-600 rounded-2xl font-bold cursor-pointer transition-colors text-sm"
                >
                  Cancel
                </motion.button>
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={handleDeleteConfirm}
                  className="flex-1 py-3 px-4 bg-red-600 hover:bg-red-500 text-white rounded-2xl font-bold cursor-pointer transition-colors text-sm"
                >
                  Delete
                </motion.button>
              </div>
            </motion.div>
          </div>
        )}

        {/* Upload Bill Modal */}
        {showUploadModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowUploadModal(false)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            
            <motion.div
              initial={{ scale: 0.95, y: 20, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.95, y: 20, opacity: 0 }}
              className="relative bg-white border border-slate-200 rounded-3xl p-6 md:p-8 max-w-md w-full shadow-2xl overflow-hidden text-slate-800 z-10"
            >
              <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/5 rounded-full blur-2xl pointer-events-none" />
              
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 bg-indigo-500/10 border border-indigo-500/20 rounded-xl text-indigo-600">
                    <UploadCloud className="w-5 h-5" />
                  </div>
                  <h3 className="text-lg font-black text-slate-900">Upload & Analyze Bill</h3>
                </div>
                <button
                  onClick={() => setShowUploadModal(false)}
                  className="p-2 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5 text-slate-500" />
                </button>
              </div>

              <form onSubmit={handleUploadSubmit} className="space-y-6">
                <div 
                  onClick={() => fileInputRef.current?.click()}
                  className={`border-2 border-dashed rounded-3xl p-8 text-center cursor-pointer transition-all ${
                    selectedUploadFile 
                      ? 'border-emerald-500/40 bg-emerald-500/5' 
                      : 'border-slate-300 hover:border-indigo-400 bg-slate-50'
                  }`}
                >
                  {selectedUploadFile ? (
                    <div className="space-y-2">
                      <div className="w-12 h-12 bg-emerald-100 border border-emerald-200 rounded-full flex items-center justify-center mx-auto text-emerald-600">
                        <CheckCircle className="w-6 h-6" />
                      </div>
                      <p className="font-bold text-slate-900 text-sm truncate px-4">
                        {selectedUploadFile.name}
                      </p>
                      <button 
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedUploadFile(null);
                        }}
                        className="text-xs text-indigo-600 hover:underline font-bold"
                      >
                        Select another file
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <div className="w-12 h-12 bg-slate-100 border border-slate-200 rounded-full flex items-center justify-center mx-auto text-indigo-500">
                        <Plus className="w-6 h-6" />
                      </div>
                      <p className="font-bold text-slate-800 text-sm">Click to select invoice</p>
                      <p className="text-xs text-slate-500">PNG, JPG, PDF up to 10MB</p>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-xs uppercase tracking-wider font-extrabold text-slate-500 mb-2">Link to Category</label>
                  <select
                    value={selectedUploadCategory}
                    onChange={(e) => setSelectedUploadCategory(e.target.value)}
                    required
                    className="w-full px-4 py-3 bg-slate-50 border-2 border-slate-200 rounded-2xl focus:outline-none focus:border-indigo-500 text-slate-850 text-sm"
                  >
                    <option value="" disabled>Select category...</option>
                    {PRESET_CATEGORIES.map(c => (
                      <option key={c.name} value={c.name} className="bg-white text-slate-805">
                        {c.icon} {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <motion.button
                  type="submit"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  disabled={!selectedUploadFile || !selectedUploadCategory || isProcessingBill}
                  className={`w-full py-4 rounded-2xl font-bold shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer text-sm ${
                    selectedUploadFile && selectedUploadCategory && !isProcessingBill
                      ? 'bg-gradient-to-r from-indigo-500 to-purple-600 text-white shadow-indigo-500/10'
                      : 'bg-slate-100 text-slate-400 cursor-not-allowed shadow-none border border-slate-200'
                  }`}
                >
                  {isProcessingBill ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      <span>AI Extracting details...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-5 h-5 text-indigo-500 animate-pulse" />
                      <span>Process with AI Copilot</span>
                    </>
                  )}
                </motion.button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
