import React from 'react';
import { Moon, Sun } from 'lucide-react';
import type { ThemeMode } from '../hooks/useTheme';

interface ThemeToggleProps {
  theme: ThemeMode;
  onToggle: () => void;
}

export const ThemeToggle: React.FC<ThemeToggleProps> = ({ theme, onToggle }) => {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
      title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
      className="inline-flex items-center gap-1.5 rounded-xl border border-amber-900/15 bg-[#FFFDF9] px-3 py-2 text-xs font-bold text-[#1E2528] transition hover:border-[#F2B705] hover:bg-[#F2B705]/20 dark:border-white/15 dark:bg-[#242C30] dark:text-[#F8F5EE] dark:hover:border-[#F2B705]"
    >
      {theme === 'dark' ? (
        <>
          <Sun className="h-4 w-4 text-[#F2B705]" />
          <span>Light</span>
        </>
      ) : (
        <>
          <Moon className="h-4 w-4 text-[#A61C28]" />
          <span>Dark</span>
        </>
      )}
    </button>
  );
};
