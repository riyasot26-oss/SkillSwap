import {
  Briefcase,
  CalendarCheck,
  Compass,
  Moon,
  RotateCcw,
  Sun,
  Wallet,
} from 'lucide-react';
import { Member, NavTab } from '../types';

interface NavbarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  members: Member[];
  activeMemberId: string;
  activeBalance: number;
  onChangeMember: (memberId: string) => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onRequestReset: () => void;
}

const NAV_ITEMS: { id: NavTab; label: string; Icon: typeof Compass }[] = [
  { id: 'marketplace', label: 'Marketplace', Icon: Compass },
  { id: 'wallet', label: 'Wallet', Icon: Wallet },
  { id: 'sessions', label: 'My Sessions', Icon: CalendarCheck },
  { id: 'mentor', label: 'Mentor Desk', Icon: Briefcase },
];

export function Navbar({
  activeTab,
  onSelectTab,
  members,
  activeMemberId,
  activeBalance,
  onChangeMember,
  darkMode,
  onToggleDarkMode,
  onRequestReset,
}: NavbarProps) {
  return (
    <>
      <header className="sticky top-0 z-40 bg-white/95 dark:bg-slate-950/95 backdrop-blur border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 md:gap-8">
          {/* Zone 1: Brand wordmark */}
          <button
            type="button"
            onClick={() => onSelectTab('marketplace')}
            className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 rounded"
          >
            SkillSwap
          </button>

          {/* Zone 2: Desktop primary navigation */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-6"
          >
            {NAV_ITEMS.map(({ id, label }) => {
              const isActive = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onSelectTab(id)}
                  className={`relative py-2 text-sm font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 rounded ${
                    isActive
                      ? 'text-teal-700 dark:text-teal-400'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                  }`}
                >
                  {label}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 -bottom-[17px] h-0.5 bg-teal-700 dark:bg-teal-400"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Member switcher ("Acting as") + compact theme & reset controls */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <div className="flex items-center gap-2">
              <label
                htmlFor="acting-as-select"
                className="hidden sm:inline text-xs font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap"
              >
                Acting as
              </label>
              <select
                id="acting-as-select"
                aria-label="Acting as"
                value={activeMemberId}
                onChange={(e) => onChangeMember(e.target.value)}
                className="h-9 pl-2.5 pr-7 text-xs sm:text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600 max-w-[155px] sm:max-w-[200px] truncate"
              >
                {members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
              <span
                className="hidden lg:inline-flex items-center text-xs font-mono font-medium tabular-nums text-teal-700 dark:text-teal-400 whitespace-nowrap"
                title="Current credit balance"
              >
                {activeBalance} cr
              </span>
            </div>

            <button
              type="button"
              onClick={onToggleDarkMode}
              aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              title={darkMode ? 'Light mode' : 'Dark mode'}
              className="h-9 w-9 inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 shrink-0"
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={onRequestReset}
              aria-label="Reset Demo"
              title="Reset Demo"
              className="h-9 px-2.5 sm:px-3 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Reset Demo</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile bottom tab bar (kept compact <= 15% mobile height) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 dark:bg-slate-950/95 backdrop-blur border-t border-slate-200 dark:border-slate-800"
      >
        <div className="grid grid-cols-4 h-14">
          {NAV_ITEMS.map(({ id, label, Icon }) => {
            const isActive = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelectTab(id)}
                className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-teal-600 ${
                  isActive
                    ? 'text-teal-700 dark:text-teal-400'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
