import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { apiService } from '../services/api';

export interface AppSettings {
  // Appearance
  theme: 'light' | 'dark' | 'auto';
  accentColor: string;
  fontSize: 'small' | 'medium' | 'large';
  compactMode: boolean;
  animations: boolean;
  // Notifications
  pushNotifications: boolean;
  emailReports: boolean;
  budgetAlerts: boolean;
  aiInsightAlerts: boolean;
  weeklyDigest: boolean;
  smsAlerts: boolean;
  goalReminders: boolean;
  billReminders: boolean;
  // Security
  twoFactor: boolean;
  biometric: boolean;
  sessionTimeout: string;
  loginAlerts: boolean;
  dataSharing: boolean;
  screenLock: boolean;
  // AI
  aiEnabled: boolean;
  ragMode: 'conservative' | 'balanced' | 'aggressive';
  suggestionFrequency: 'realtime' | 'daily' | 'weekly';
  personalizedTips: boolean;
  spendingAnalysis: boolean;
  // Regional
  currency: string;
  language: string;
  timezone: string;
  dateFormat: string;
  numberFormat: string;
  // Data
  autoBackup: boolean;
  cacheEnabled: boolean;
  analyticsEnabled: boolean;
  autoReports: boolean;
  reportFormat: string;
  reportFrequency: string;
}

const DEFAULT_SETTINGS: AppSettings = {
  theme: 'light',
  accentColor: '#1B4FFF',
  fontSize: 'medium',
  compactMode: false,
  animations: true,
  pushNotifications: true,
  emailReports: false,
  budgetAlerts: true,
  aiInsightAlerts: true,
  weeklyDigest: false,
  smsAlerts: false,
  goalReminders: true,
  billReminders: true,
  twoFactor: false,
  biometric: false,
  sessionTimeout: '30',
  loginAlerts: true,
  dataSharing: false,
  screenLock: false,
  aiEnabled: true,
  ragMode: 'balanced',
  suggestionFrequency: 'daily',
  personalizedTips: true,
  spendingAnalysis: true,
  currency: 'INR',
  language: 'English (US)',
  timezone: 'Asia/Kolkata (IST)',
  dateFormat: 'DD/MM/YYYY',
  numberFormat: 'Indian (1,00,000)',
  autoBackup: true,
  cacheEnabled: true,
  analyticsEnabled: true,
  autoReports: false,
  reportFormat: 'PDF',
  reportFrequency: 'monthly',
};

const CURRENCY_SYMBOLS: Record<string, string> = {
  INR: '₹',
  USD: '$',
  EUR: '€',
  GBP: '£',
  JPY: '¥',
  AED: 'د.إ',
};

interface SettingsContextType {
  settings: AppSettings;
  updateSetting: <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => void;
  updateSettings: (partial: Partial<AppSettings>) => void;
  currencySymbol: string;
  formatAmount: (amount: number) => string;
  isSaving: boolean;
}

const SettingsContext = createContext<SettingsContextType | undefined>(undefined);

const STORAGE_KEY = 'moneyloop_settings';

function applyThemeToDOM(settings: AppSettings) {
  const root = document.documentElement;

  // Dark / Light mode
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  const isDark = settings.theme === 'dark' || (settings.theme === 'auto' && prefersDark);
  root.classList.toggle('dark', isDark);

  // Accent color CSS variable (for future extensibility)
  root.style.setProperty('--ml-accent', settings.accentColor);

  // Font size
  const fontSizeMap = { small: '13px', medium: '15px', large: '17px' };
  root.style.setProperty('--font-size', fontSizeMap[settings.fontSize]);

  // Compact mode
  root.dataset.compact = settings.compactMode ? 'true' : 'false';
}

function loadFromStorage(): AppSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    // ignore
  }
  return { ...DEFAULT_SETTINGS };
}

function saveToStorage(settings: AppSettings) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // ignore
  }
}

export const SettingsProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [settings, setSettings] = useState<AppSettings>(loadFromStorage);
  const [isSaving, setIsSaving] = useState(false);

  // Apply theme on mount and whenever settings change
  useEffect(() => {
    applyThemeToDOM(settings);
  }, [settings.theme, settings.accentColor, settings.fontSize, settings.compactMode]);

  // Listen for system color scheme changes when on 'auto'
  useEffect(() => {
    if (settings.theme !== 'auto') return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = () => applyThemeToDOM(settings);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, [settings.theme]);

  // Persist to backend (debounced, non-blocking)
  const persistToBackend = useCallback(async (s: AppSettings) => {
    try {
      setIsSaving(true);
      await apiService.updateUserPreferences({
        currency: s.currency,
        language: s.language,
        timezone: s.timezone,
        theme: s.theme,
        notifications: {
          email: s.emailReports,
          push: s.pushNotifications,
          budgetAlerts: s.budgetAlerts,
          weeklyReports: s.weeklyDigest,
          smsAlerts: s.smsAlerts,
          goalReminders: s.goalReminders,
          billReminders: s.billReminders,
          aiInsightAlerts: s.aiInsightAlerts,
          loginAlerts: s.loginAlerts,
        },
        ai: {
          enabled: s.aiEnabled,
          ragMode: s.ragMode,
          frequency: s.suggestionFrequency,
          personalizedTips: s.personalizedTips,
          spendingAnalysis: s.spendingAnalysis,
        },
        appearance: {
          accentColor: s.accentColor,
          fontSize: s.fontSize,
          compactMode: s.compactMode,
          animations: s.animations,
        },
      });
    } catch {
      // Fail silently — settings are already saved in localStorage
    } finally {
      setIsSaving(false);
    }
  }, []);

  const updateSetting = useCallback(<K extends keyof AppSettings>(key: K, value: AppSettings[K]) => {
    setSettings(prev => {
      const next = { ...prev, [key]: value };
      saveToStorage(next);
      persistToBackend(next);
      return next;
    });
  }, [persistToBackend]);

  const updateSettings = useCallback((partial: Partial<AppSettings>) => {
    setSettings(prev => {
      const next = { ...prev, ...partial };
      saveToStorage(next);
      persistToBackend(next);
      return next;
    });
  }, [persistToBackend]);

  const currencySymbol = CURRENCY_SYMBOLS[settings.currency] || settings.currency;

  const formatAmount = useCallback((amount: number): string => {
    const symbol = CURRENCY_SYMBOLS[settings.currency] || settings.currency;
    const abs = Math.abs(amount);
    let formatted: string;

    if (settings.numberFormat === 'Indian (1,00,000)') {
      // Indian number format
      formatted = abs.toLocaleString('en-IN', { maximumFractionDigits: 2 });
    } else if (settings.numberFormat === 'European (100.000)') {
      formatted = abs.toLocaleString('de-DE', { maximumFractionDigits: 2 });
    } else {
      formatted = abs.toLocaleString('en-US', { maximumFractionDigits: 2 });
    }

    return `${symbol}${formatted}`;
  }, [settings.currency, settings.numberFormat]);

  return (
    <SettingsContext.Provider value={{ settings, updateSetting, updateSettings, currencySymbol, formatAmount, isSaving }}>
      {children}
    </SettingsContext.Provider>
  );
};

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings must be used within a SettingsProvider');
  return ctx;
}
