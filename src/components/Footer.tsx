import { CheckCircle2 } from 'lucide-react';
import { CreditIntegrityReport } from '../types';

interface FooterProps {
  integrity: CreditIntegrityReport;
}

export function Footer({ integrity }: FooterProps) {
  return (
    <footer className="mt-16 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 pb-20 md:pb-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-600 dark:text-slate-400">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="font-semibold text-slate-900 dark:text-slate-100">
            SkillSwap
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
            Roll No: [2601030113]
          </span>
          <span aria-hidden="true">·</span>
          <span>Peer Skill Exchange & Time-Credit Ledger</span>
        </div>

        <div className="flex items-center gap-2 font-mono tabular-nums">
          <CheckCircle2
            className={`w-3.5 h-3.5 shrink-0 ${
              integrity.isBalanced
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          />
          <span>
            System credit check: {integrity.actualTotal} / {integrity.expectedTotal}{' '}
            {integrity.isBalanced ? '✓' : 'Mismatch'}
          </span>
        </div>
      </div>
    </footer>
  );
}
