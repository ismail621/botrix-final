import React, { createContext, useContext, useEffect, useState } from 'react';
import type { Lang, Theme } from '../types';

export interface ToastItem {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info';
}

interface AppContextValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
  toggleLang: () => void;
  theme: Theme;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
  toasts: ToastItem[];
  notify: (message: string, type?: ToastItem['type']) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<Lang>(() => {
    const saved = localStorage.getItem('botrix_lang');
    return saved === 'en' ? 'en' : 'ar';
  });

  const [theme, setThemeState] = useState<Theme>(() => {
    const saved = localStorage.getItem('botrix_theme');
    return saved === 'light' ? 'light' : 'dark';
  });

  const [toasts, setToasts] = useState<ToastItem[]>([]);

  useEffect(() => {
    localStorage.setItem('botrix_lang', lang);
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [lang]);

  useEffect(() => {
    localStorage.setItem('botrix_theme', theme);
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  const notify = (message: string, type: ToastItem['type'] = 'success') => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  };

  return (
    <AppContext.Provider
      value={{
        lang,
        setLang: setLangState,
        toggleLang: () => setLangState((p) => (p === 'ar' ? 'en' : 'ar')),
        theme,
        setTheme: setThemeState,
        toggleTheme: () => setThemeState((p) => (p === 'dark' ? 'light' : 'dark')),
        toasts,
        notify,
      }}
    >
      {children}
      {/* Toast Stack */}
      <div className="fixed bottom-5 start-5 z-[120] flex flex-col gap-2 pointer-events-none max-w-sm">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto px-4 py-3 rounded-xl text-sm font-semibold shadow-xl border backdrop-blur-xl transition-all ${
              t.type === 'success'
                ? 'bg-emerald-500/90 text-white border-emerald-300/40'
                : t.type === 'error'
                  ? 'bg-rose-500/90 text-white border-rose-300/40'
                  : 'bg-slate-900/90 text-white border-botrix-cyan/40'
            }`}
          >
            {t.message}
          </div>
        ))}
      </div>
    </AppContext.Provider>
  );
};

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
