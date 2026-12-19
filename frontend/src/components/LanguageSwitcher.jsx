import React from 'react';
import { Globe } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { authService } from '../services/authService';
import { useAuth } from '../context/AuthContext';

const LANGS = [
  { code: 'en', label: 'EN' },
  { code: 'te', label: 'తెలుగు' },
  { code: 'hi', label: 'हिन्दी' },
];

export default function LanguageSwitcher({ compact = false, dark = false }) {
  const { i18n } = useTranslation();
  const { user, refreshUser } = useAuth();

  const changeLanguage = async (code) => {
    await i18n.changeLanguage(code);
    localStorage.setItem('matloop_lang', code);
    if (user) {
      try {
        const updated = await authService.updateLanguage(code);
        refreshUser(updated);
      } catch {
        // Local persistence still applied
      }
    }
  };

  return (
    <div
      className={`inline-flex items-center gap-1 rounded-lg border px-1.5 py-1 text-xs ${
        dark
          ? 'border-white/20 bg-white/10 text-white'
          : 'border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#1B2520] text-[#171B19] dark:text-[#F2F4EF]'
      }`}
      aria-label="Language selector"
    >
      {!compact && <Globe size={13} className={dark ? 'text-[#A8E63A] ml-1' : 'text-[#234E4B] dark:text-[#B5F36A] ml-1'} />}
      {LANGS.map((l) => {
        const active = (i18n.language || 'en').startsWith(l.code);
        return (
          <button
            key={l.code}
            type="button"
            onClick={() => changeLanguage(l.code)}
            className={`px-2 py-0.5 rounded font-medium transition-colors cursor-pointer ${
              active
                ? 'bg-[#234E4B] text-[#A8E63A] dark:bg-[#4D9185] dark:text-[#101513]'
                : dark
                ? 'text-white/80 hover:text-white'
                : 'text-[#737B76] dark:text-[#A8B2AA] hover:text-[#171B19] dark:hover:text-[#F2F4EF]'
            }`}
          >
            {l.label}
          </button>
        );
      })}
    </div>
  );
}
