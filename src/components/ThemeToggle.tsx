import { Monitor, Moon, Sun } from 'lucide-react';
import { UI_STRINGS, type UiLang } from '../i18n/ui';
import type { ThemePreference } from '../hooks/useTheme';

interface ThemeToggleProps {
  preference: ThemePreference;
  uiLang: UiLang;
  onCycle: () => void;
}

const NEXT_MODE: Record<ThemePreference, ThemePreference> = {
  system: 'light',
  light: 'dark',
  dark: 'system',
};

export function ThemeToggle({ preference, uiLang, onCycle }: ThemeToggleProps) {
  const themeCopy = UI_STRINGS[uiLang].theme;
  const currentLabel = themeCopy.labels[preference];
  const nextLabel = themeCopy.labels[NEXT_MODE[preference]];
  const tooltip = themeCopy.aria(currentLabel, nextLabel);

  const Icon =
    preference === 'light' ? Sun : preference === 'dark' ? Moon : Monitor;

  return (
    <button
      type="button"
      onClick={onCycle}
      aria-label={tooltip}
      title={tooltip}
      className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-zinc-200/85 bg-white/90 text-zinc-600 shadow-[0_1px_2px_rgba(0,0,0,0.04)] backdrop-blur-md transition-colors duration-200 hover:border-zinc-300 hover:bg-zinc-50 hover:text-zinc-950 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/40 active:scale-95 dark:border-white/[0.1] dark:bg-white/[0.04] dark:text-zinc-300 dark:shadow-none dark:hover:border-white/[0.2] dark:hover:bg-white/[0.09] dark:hover:text-white dark:focus-visible:ring-emerald-400/50"
    >
      <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
    </button>
  );
}
