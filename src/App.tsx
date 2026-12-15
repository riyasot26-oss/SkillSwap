import { useCallback, useState } from 'react';
import { Footer } from './components/Footer';
import { MarketplaceView } from './components/MarketplaceView';
import { MentorDeskView } from './components/MentorDeskView';
import { Modal } from './components/Modal';
import { MySessionsView } from './components/MySessionsView';
import { Navbar } from './components/Navbar';
import { ToastContainer, ToastMessage } from './components/Toast';
import { WalletView } from './components/WalletView';
import { getCreditIntegrityReport } from './engine';
import { useSkillSwapStore } from './store';
import { NavTab } from './types';

export default function App() {
  const {
    state,
    activeMember,
    activeBalance,
    setActiveMemberId,
    toggleDarkMode,
    resetDemo,
    performBookSlot,
    performCancelBooking,
    performCompleteBooking,
    performRateSession,
    performCreateOffer,
  } = useSkillSwapStore();

  const [activeTab, setActiveTab] = useState<NavTab>('marketplace');
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const pushToast = useCallback((type: 'success' | 'error', message: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, type, message }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const handleConfirmReset = () => {
    resetDemo();
    setResetModalOpen(false);
    setActiveTab('marketplace');
    pushToast('success', 'Demo data restored to initial seed state.');
  };

  const integrity = getCreditIntegrityReport(state);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <Navbar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        members={state.members}
        activeMemberId={activeMember.id}
        activeBalance={activeBalance}
        onChangeMember={(memberId) => {
          setActiveMemberId(memberId);
          const next = state.members.find((m) => m.id === memberId);
          if (next) {
            pushToast('success', `Now acting as ${next.name}.`);
          }
        }}
        darkMode={state.darkMode}
        onToggleDarkMode={toggleDarkMode}
        onRequestReset={() => setResetModalOpen(true)}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-8">
        {activeTab === 'marketplace' && (
          <MarketplaceView
            state={state}
            activeMemberId={activeMember.id}
            activeBalance={activeBalance}
            onBookSlot={performBookSlot}
            onToast={pushToast}
          />
        )}

        {activeTab === 'wallet' && (
          <WalletView
            state={state}
            activeMemberId={activeMember.id}
            activeMemberName={activeMember.name}
            onToast={pushToast}
          />
        )}

        {activeTab === 'sessions' && (
          <MySessionsView
            state={state}
            activeMemberId={activeMember.id}
            onCancelBooking={performCancelBooking}
            onRateSession={performRateSession}
            onToast={pushToast}
          />
        )}

        {activeTab === 'mentor' && (
          <MentorDeskView
            state={state}
            activeMemberId={activeMember.id}
            onCreateOffer={performCreateOffer}
            onCompleteBooking={performCompleteBooking}
            onToast={pushToast}
          />
        )}
      </main>

      <Footer integrity={integrity} />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />

      <Modal
        open={resetModalOpen}
        title="Reset Demo Data?"
        onClose={() => setResetModalOpen(false)}
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-600 dark:text-slate-400">
            This will clear all saved changes in localStorage and restore the
            original 5 demo members, 15 skill offers, seeded bookings, and
            10-credit starting balances.
          </p>
          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setResetModalOpen(false)}
              className="px-4 py-2 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirmReset}
              className="px-4 py-2 rounded-lg text-sm font-medium bg-rose-600 text-white hover:bg-rose-700 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-600"
            >
              Reset Demo Data
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
