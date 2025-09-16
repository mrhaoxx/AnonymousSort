'use client';

import { useEffect, useState } from 'react';

export default function ThemeToggle() {
  type ThemeMode = 'system' | 'light' | 'dark';
  const [mode, setMode] = useState<ThemeMode>('system');
  const [isDarkEffective, setIsDarkEffective] = useState(false);

  useEffect(() => {
    const mql = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
    const stored = localStorage.getItem('theme') as ThemeMode | null;
    const initialMode: ThemeMode = stored ?? 'system';
    setMode(initialMode);

    const apply = (currentMode: ThemeMode) => {
      const prefersDark = mql ? mql.matches : false;
      const effectiveDark = currentMode === 'dark' || (currentMode === 'system' && prefersDark);
      document.documentElement.classList.toggle('dark', effectiveDark);
      setIsDarkEffective(effectiveDark);
    };

    apply(initialMode);

    const handleChange = () => {
      if (mode === 'system') {
        apply('system');
      }
    };

    mql?.addEventListener?.('change', handleChange as EventListener);
    return () => {
      mql?.removeEventListener?.('change', handleChange as EventListener);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const cycleMode = () => {
    const next: ThemeMode = mode === 'system' ? 'dark' : mode === 'dark' ? 'light' : 'system';
    setMode(next);
    localStorage.setItem('theme', next);
    const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    const effectiveDark = next === 'dark' || (next === 'system' && prefersDark);
    document.documentElement.classList.toggle('dark', effectiveDark);
    setIsDarkEffective(effectiveDark);
  };

  return (
    <button
      onClick={cycleMode}
      className="inline-flex items-center px-3 py-2 rounded-md border text-sm font-medium transition-colors bg-white border-gray-200 text-gray-700 hover:bg-gray-50 dark:bg-slate-800 dark:text-gray-200 dark:border-slate-700 dark:hover:bg-slate-700"
      aria-label="Toggle theme mode"
      title={mode === 'system' ? '跟随系统' : mode === 'dark' ? '深色模式' : '浅色模式'}
    >
      <span className="flex items-center">
        {mode === 'system' ? (
          <svg className="w-4 h-4 mr-2" viewBox="0 0 24 24" fill="currentColor"><path d="M12 3a1 1 0 011 1v2a1 1 0 11-2 0V4a1 1 0 011-1zm0 14a1 1 0 011 1v2a1 1 0 11-2 0v-2a1 1 0 011-1zM4 11a1 1 0 011-1h2a1 1 0 110 2H5a1 1 0 01-1-1zm12 0a1 1 0 011-1h2a1 1 0 110 2h-2a1 1 0 01-1-1zM6.34 5.05a1 1 0 011.41 0l1.42 1.41a1 1 0 01-1.42 1.42L6.34 6.46a1 1 0 010-1.41zm8.49 8.49a1 1 0 011.41 0l1.42 1.42a1 1 0 01-1.42 1.41l-1.41-1.41a1 1 0 010-1.42zM5.05 17.66a1 1 0 011.41 0l1.42 1.41a1 1 0 11-1.42 1.42L5.05 19.07a1 1 0 010-1.41zm12.61-12.61a1 1 0 011.41 0l1.41 1.42a1 1 0 01-1.41 1.41l-1.41-1.41a1 1 0 010-1.42z"/></svg>
        ) : isDarkEffective ? (
          <svg className="w-4 h-4 mr-2" viewBox="0 0 24 24" fill="currentColor"><path d="M21.64 13A9 9 0 1111 2.36 7 7 0 0021.64 13z"/></svg>
        ) : (
          <svg className="w-4 h-4 mr-2" viewBox="0 0 24 24" fill="currentColor"><path d="M6.76 4.84l-1.8-1.79L3.17 4.84l1.79 1.79 1.8-1.79zM1 13h3v-2H1v2zm10 10h2v-3h-2v3zm9-10v-2h-3v2h3zm-3.17 7.16l1.8 1.79 1.79-1.79-1.8-1.79-1.79 1.79zM13 1h-2v3h2V1zm-6.24 15.76l-1.8 1.79 1.79 1.79 1.8-1.79-1.79-1.79zM12 6a6 6 0 100 12A6 6 0 0012 6z"/></svg>
        )}
        {mode === 'system' ? '系统' : isDarkEffective ? '深色' : '浅色'}
      </span>
    </button>
  );
}


