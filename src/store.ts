import { useCallback, useEffect, useState } from 'react';
import {
  bookSlot,
  cancelBooking,
  completeBooking,
  createOffer,
  getMemberBalance,
  rateSession,
} from './engine';
import { createSeedState } from './seed';
import {
  AppState,
  Booking,
  CreateOfferInput,
  EngineResult,
  Offer,
  Rating,
  TimeSlot,
} from './types';

export const STORAGE_KEY = 'skillswap_state_v1';

function isValidAppState(raw: unknown): raw is AppState {
  if (!raw || typeof raw !== 'object') return false;
  const candidate = raw as Partial<AppState>;
  return (
    Array.isArray(candidate.members) &&
    candidate.members.length > 0 &&
    Array.isArray(candidate.offers) &&
    Array.isArray(candidate.slots) &&
    Array.isArray(candidate.bookings) &&
    Array.isArray(candidate.ledger) &&
    Array.isArray(candidate.ratings) &&
    typeof candidate.activeMemberId === 'string' &&
    candidate.members.some((m) => m.id === candidate.activeMemberId)
  );
}

export function loadInitialState(): AppState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (isValidAppState(parsed)) {
        return {
          ...parsed,
          darkMode: Boolean(parsed.darkMode),
        };
      }
    }
  } catch {
    // Fall back to fresh seed if localStorage is unavailable or corrupted
  }
  const seeded = createSeedState(Date.now());
  saveState(seeded);
  return seeded;
}

export function saveState(state: AppState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function useSkillSwapStore() {
  const [state, setState] = useState<AppState>(() => loadInitialState());

  // Persist every state transition to localStorage immediately
  useEffect(() => {
    saveState(state);
  }, [state]);

  // Sync dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (state.darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [state.darkMode]);

  const activeMember =
    state.members.find((m) => m.id === state.activeMemberId) ?? state.members[0];

  const activeBalance = getMemberBalance(state, activeMember.id);

  const setActiveMemberId = useCallback((memberId: string) => {
    setState((prev) => {
      if (!prev.members.some((m) => m.id === memberId)) return prev;
      const next = { ...prev, activeMemberId: memberId };
      saveState(next);
      return next;
    });
  }, []);

  const toggleDarkMode = useCallback(() => {
    setState((prev) => {
      const next = { ...prev, darkMode: !prev.darkMode };
      saveState(next);
      return next;
    });
  }, []);

  const resetDemo = useCallback((): AppState => {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    const fresh = createSeedState(Date.now());
    fresh.darkMode = state.darkMode;
    saveState(fresh);
    setState(fresh);
    return fresh;
  }, [state.darkMode]);

  const performBookSlot = useCallback(
    (
      offerId: string,
      slotId: string,
    ): EngineResult<{ booking: Booking; remainingBalance: number }> => {
      const result = bookSlot(state, state.activeMemberId, offerId, slotId, Date.now());
      if (result.ok) {
        saveState(result.state);
        setState(result.state);
      }
      return result;
    },
    [state],
  );

  const performCancelBooking = useCallback(
    (bookingId: string): EngineResult<{ booking: Booking; refundAmount: number }> => {
      const result = cancelBooking(state, state.activeMemberId, bookingId, Date.now());
      if (result.ok) {
        saveState(result.state);
        setState(result.state);
      }
      return result;
    },
    [state],
  );

  const performCompleteBooking = useCallback(
    (bookingId: string): EngineResult<{ booking: Booking }> => {
      const result = completeBooking(state, state.activeMemberId, bookingId, Date.now());
      if (result.ok) {
        saveState(result.state);
        setState(result.state);
      }
      return result;
    },
    [state],
  );

  const performRateSession = useCallback(
    (bookingId: string, score: number): EngineResult<{ rating: Rating }> => {
      const result = rateSession(state, state.activeMemberId, bookingId, score, Date.now());
      if (result.ok) {
        saveState(result.state);
        setState(result.state);
      }
      return result;
    },
    [state],
  );

  const performCreateOffer = useCallback(
    (input: CreateOfferInput): EngineResult<{ offer: Offer; slots: TimeSlot[] }> => {
      const result = createOffer(state, state.activeMemberId, input, Date.now());
      if (result.ok) {
        saveState(result.state);
        setState(result.state);
      }
      return result;
    },
    [state],
  );

  return {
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
  };
}
