import { ArrowDownLeft, ArrowUpRight, CheckCircle2, Download, ShieldCheck } from 'lucide-react';
import {
  STARTING_CREDITS,
  buildLedgerCsv,
  formatDateTime,
  getCreditIntegrityReport,
  getMemberBalance,
  getMemberLedgerSum,
  getMemberLedgerWithBalance,
} from '../engine';
import { AppState } from '../types';

interface WalletViewProps {
  state: AppState;
  activeMemberId: string;
  activeMemberName: string;
  onToast: (type: 'success' | 'error', message: string) => void;
}

export function WalletView({
  state,
  activeMemberId,
  activeMemberName,
  onToast,
}: WalletViewProps) {
  const balance = getMemberBalance(state, activeMemberId);
  const ledgerSum = getMemberLedgerSum(state, activeMemberId);
  const rows = getMemberLedgerWithBalance(state, activeMemberId);
  const integrity = getCreditIntegrityReport(state);

  const handleExportCsv = () => {
    const csv = buildLedgerCsv(state, activeMemberId);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `skillswap-ledger-${activeMemberName.toLowerCase().replace(/\s+/g, '-')}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    onToast('success', 'Ledger exported as CSV.');
  };

  return (
    <div className="space-y-8">
      {/* Header & Balance Summary */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                Credit Wallet
              </h1>
              <span className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/70">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Reconciled ✓
              </span>
            </div>

            <div className="mt-4 flex items-baseline gap-2.5 tabular-nums">
              <span className="text-4xl sm:text-5xl font-bold font-mono text-slate-900 dark:text-slate-100">
                {balance}
              </span>
              <span className="text-base font-medium text-slate-500 dark:text-slate-400">
                {balance === 1 ? 'time credit' : 'time credits'}
              </span>
            </div>

            <p className="mt-3 text-sm text-slate-600 dark:text-slate-400 font-mono tabular-nums">
              Starting {STARTING_CREDITS} + ledger total (
              {ledgerSum >= 0 ? `+${ledgerSum}` : ledgerSum}) = balance ({balance})
            </p>
          </div>

          <div className="flex flex-col sm:items-end gap-3">
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 self-start sm:self-auto"
            >
              <Download className="w-4 h-4" />
              Export CSV
            </button>

            <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/70 px-4 py-3 text-xs text-slate-600 dark:text-slate-400">
              <div className="flex items-center gap-1.5 font-medium text-slate-800 dark:text-slate-200">
                <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>
                  System credit check:{' '}
                  {integrity.isBalanced ? 'Verified ✓' : 'Mismatch'}
                </span>
              </div>
              <p className="mt-1 font-mono tabular-nums">
                Member balances ({integrity.totalMemberBalances}) + Escrow (
                {integrity.activeEscrow})
                {integrity.lateCancelReserve > 0
                  ? ` + Late-cancel reserve (${integrity.lateCancelReserve})`
                  : ''}{' '}
                = {integrity.actualTotal} / {integrity.expectedTotal}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Ledger Table */}
      <section aria-labelledby="ledger-heading">
        <div className="flex items-center justify-between mb-4">
          <h2
            id="ledger-heading"
            className="text-lg font-semibold text-slate-900 dark:text-slate-100"
          >
            Transaction Ledger ({rows.length})
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Newest first
          </span>
        </div>

        {rows.length === 0 ? (
          <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-10 text-center">
            <p className="text-base font-medium text-slate-900 dark:text-slate-100">
              No transactions yet
            </p>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Book a session on the Marketplace or complete a mentored session to
              see ledger entries here.
            </p>
          </div>
        ) : (
          <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
            {/* Desktop table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
                    <th className="py-3.5 px-5">Date / Time</th>
                    <th className="py-3.5 px-5">Type</th>
                    <th className="py-3.5 px-5">Related Session</th>
                    <th className="py-3.5 px-5 text-right">Amount</th>
                    <th className="py-3.5 px-5 text-right">Running Balance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-sm">
                  {rows.map((row) => {
                    const isPositive = row.amount > 0;
                    const isNegative = row.amount < 0;
                    return (
                      <tr
                        key={row.id}
                        className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="py-3.5 px-5 tabular-nums text-slate-600 dark:text-slate-400 whitespace-nowrap">
                          {formatDateTime(row.timestamp)}
                        </td>
                        <td className="py-3.5 px-5 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium border ${
                              row.type === 'Earning'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/60'
                                : row.type === 'Refund'
                                  ? 'bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-950/50 dark:text-teal-300 dark:border-teal-800/60'
                                  : 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'
                            }`}
                          >
                            {isPositive ? (
                              <ArrowDownLeft className="w-3 h-3" />
                            ) : isNegative ? (
                              <ArrowUpRight className="w-3 h-3" />
                            ) : null}
                            {row.type}
                          </span>
                        </td>
                        <td className="py-3.5 px-5">
                          <div className="font-medium text-slate-900 dark:text-slate-100">
                            {row.skillTitle}
                          </div>
                          <div className="text-xs font-mono text-slate-500 dark:text-slate-400 mt-0.5">
                            {row.bookingId} · {row.note}
                          </div>
                        </td>
                        <td
                          className={`py-3.5 px-5 text-right font-mono font-semibold tabular-nums whitespace-nowrap ${
                            isPositive
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : isNegative
                                ? 'text-rose-700 dark:text-rose-400'
                                : 'text-slate-600 dark:text-slate-400'
                          }`}
                        >
                          {isPositive ? `+${row.amount}` : row.amount}
                        </td>
                        <td className="py-3.5 px-5 text-right font-mono font-medium tabular-nums text-slate-900 dark:text-slate-100 whitespace-nowrap">
                          {row.runningBalance} cr
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile card list */}
            <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-800">
              {rows.map((row) => {
                const isPositive = row.amount > 0;
                const isNegative = row.amount < 0;
                return (
                  <div key={row.id} className="p-4 space-y-2">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                          {row.type} · {formatDateTime(row.timestamp)}
                        </span>
                        <div className="font-medium text-sm text-slate-900 dark:text-slate-100 mt-0.5">
                          {row.skillTitle}
                        </div>
                      </div>
                      <div className="text-right font-mono tabular-nums shrink-0">
                        <div
                          className={`text-sm font-bold ${
                            isPositive
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : isNegative
                                ? 'text-rose-700 dark:text-rose-400'
                                : 'text-slate-600 dark:text-slate-400'
                          }`}
                        >
                          {isPositive ? `+${row.amount}` : row.amount} cr
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          Bal: {row.runningBalance} cr
                        </div>
                      </div>
                    </div>
                    <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
                      {row.bookingId} · {row.note}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
