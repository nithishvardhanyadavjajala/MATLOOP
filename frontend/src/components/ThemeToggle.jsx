import React from 'react';
import { Monitor, Moon, Sun } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

export default function ThemeToggle({ variant = 'compact', transparent = false }) {
  const { theme, setTheme, cycleTheme } = useTheme();

  if (variant === 'segmented') {
    const options = [
      { id: 'light', label: 'Light', Icon: Sun },
      { id: 'dark', label: 'Dark', Icon: Moon },
      { id: 'system', label: 'System', Icon: Monitor },
    ];
    return (
      <div
        className="inline-flex items-center rounded-xl border border-[#E2E3DC] dark:border-[#2D3932] bg-[#ECEAE3] dark:bg-[#151D1A] p-1 gap-1"
        role="group"
        aria-label="Theme preference"
      >
        {options.map(({ id, label, Icon }) => {
          const active = theme === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setTheme(id)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                active
                  ? 'bg-[#234E4B] text-[#A8E63A] shadow-xs dark:bg-[#4D9185] dark:text-[#101513]'
                  : 'text-[#737B76] dark:text-[#A8B2AA] hover:text-[#171B19] dark:hover:text-[#F2F4EF]'
              }`}
            >
              <Icon size={13} />
              <span>{label}</span>
            </button>
          );
        })}
      </div>
    );
  }

  const Icon = theme === 'dark' ? Moon : theme === 'light' ? Sun : Monitor;
  const label = theme === 'dark' ? 'Dark mode' : theme === 'light' ? 'Light mode' : 'System theme';

  return (
    <button
      type="button"
      onClick={cycleTheme}
      title={`${label} (click to switch)`}
      aria-label={`Switch theme (current: ${label})`}
      className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-medium border transition-colors cursor-pointer ${
        transparent
          ? 'border-white/20 bg-white/10 text-white hover:bg-white/20'
          : 'border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#1B2520] text-[#171B19] dark:text-[#F2F4EF] hover:border-[#234E4B] dark:hover:border-[#4D9185]'
      }`}
    >
      <Icon size={15} />
      <span className="hidden xl:inline capitalize">{theme}</span>
    </button>
  );
}
