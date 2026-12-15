import {
  AppState,
  Booking,
  CreditIntegrityReport,
  CreateOfferInput,
  EngineResult,
  LedgerEntry,
  LedgerRowWithBalance,
  MarketplaceFilter,
  Offer,
  Rating,
  SKILL_CATEGORIES,
  SKILL_LEVELS,
  TimeSlot,
} from './types';

export const STARTING_CREDITS = 10;
export const MAX_ACTIVE_BOOKINGS = 3;
export const TWO_HOURS_MS = 2 * 60 * 60 * 1000;
export const MAX_SLOT_HORIZON_DAYS = 90;

/**
 * Generates a unique ID with a readable prefix and date stamp,
 * checking against existing IDs to guarantee uniqueness.
 */
export function generateUniqueId(
  prefix: string,
  existingIds: Set<string>,
  now = Date.now(),
): string {
  const d = new Date(now);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const datePart = `${yyyy}${mm}${dd}`;
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

  for (let attempt = 0; attempt < 500; attempt++) {
    let suffix = '';
    for (let i = 0; i < 4; i++) {
      suffix += chars[Math.floor(Math.random() * chars.length)];
    }
    const candidate = `${prefix}-${datePart}-${suffix}`;
    if (!existingIds.has(candidate)) {
      return candidate;
    }
  }
  return `${prefix}-${datePart}-${now.toString(36).toUpperCase()}`;
}

/**
 * Derives a member's credit balance directly from STARTING_CREDITS + ledger sum.
 * Never stored separately so wallet and ledger can never disagree.
 */
export function getMemberBalance(state: AppState, memberId: string): number {
  const ledgerSum = getMemberLedgerSum(state, memberId);
  return STARTING_CREDITS + ledgerSum;
}

export function getMemberLedgerSum(state: AppState, memberId: string): number {
  return state.ledger
    .filter((entry) => entry.memberId === memberId)
    .reduce((sum, entry) => sum + entry.amount, 0);
}

/**
 * Returns ledger entries for a member sorted newest first,
 * with accurate chronological running balance computed from STARTING_CREDITS.
 */
export function getMemberLedgerWithBalance(
  state: AppState,
  memberId: string,
): LedgerRowWithBalance[] {
  const chronological = state.ledger
    .filter((entry) => entry.memberId === memberId)
    .slice()
    .sort((a, b) => a.timestamp - b.timestamp || a.id.localeCompare(b.id));

  let running = STARTING_CREDITS;
  const withRunning: LedgerRowWithBalance[] = chronological.map((entry) => {
    running += entry.amount;
    return {
      ...entry,
      runningBalance: running,
    };
  });

  return withRunning.reverse();
}

/**
 * Verifies system-wide credit conservation:
 * sum(member balances) + active escrow + forfeited late-cancel reserve = 10 * members.
 */
export function getCreditIntegrityReport(state: AppState): CreditIntegrityReport {
  const totalMemberBalances = state.members.reduce(
    (sum, m) => sum + getMemberBalance(state, m.id),
    0,
  );

  const activeEscrow = state.bookings
    .filter((b) => b.status === 'Booked')
    .reduce((sum, b) => sum + b.creditsCost, 0);

  const lateCancelReserve = state.bookings
    .filter((b) => b.status === 'Cancelled')
    .reduce((sum, b) => sum + (b.creditsCost - (b.refundAmount ?? b.creditsCost)), 0);

  const expectedTotal = state.members.length * STARTING_CREDITS;
  const actualTotal = totalMemberBalances + activeEscrow + lateCancelReserve;

  return {
    totalMemberBalances,
    activeEscrow,
    lateCancelReserve,
    expectedTotal,
    actualTotal,
    isBalanced: expectedTotal === actualTotal,
  };
}

/**
 * Determines whether a slot currently has an active (Booked) booking.
 */
export function getActiveBookingForSlot(
  state: AppState,
  slotId: string,
): Booking | undefined {
  return state.bookings.find((b) => b.slotId === slotId && b.status === 'Booked');
}

export type SlotAvailabilityStatus = 'Available' | 'Taken' | 'Past';

export function getSlotStatus(
  state: AppState,
  slot: TimeSlot,
  now = Date.now(),
): SlotAvailabilityStatus {
  if (slot.startTime <= now) {
    return 'Past';
  }
  const taken = getActiveBookingForSlot(state, slot.id);
  if (taken) {
    return 'Taken';
  }
  return 'Available';
}

export function getOpenSlotsForOffer(
  state: AppState,
  offerId: string,
  now = Date.now(),
): TimeSlot[] {
  return state.slots
    .filter((slot) => slot.offerId === offerId && getSlotStatus(state, slot, now) === 'Available')
    .sort((a, b) => a.startTime - b.startTime);
}

export function getOfferRatingStats(
  state: AppState,
  offerId: string,
): { average: number; count: number } {
  const offerRatings = state.ratings.filter((r) => r.offerId === offerId);
  if (offerRatings.length === 0) {
    return { average: 0, count: 0 };
  }
  const total = offerRatings.reduce((sum, r) => sum + r.score, 0);
  return {
    average: Number((total / offerRatings.length).toFixed(1)),
    count: offerRatings.length,
  };
}

export function timeRangesOverlap(
  aStart: number,
  aEnd: number,
  bStart: number,
  bEnd: number,
): boolean {
  // Back-to-back sessions (aEnd === bStart) are allowed.
  return aStart < bEnd && bStart < aEnd;
}

/**
 * MODULE C: Booking Rules (enforced strictly in exact order).
 */
export function bookSlot(
  state: AppState,
  learnerId: string,
  offerId: string,
  slotId: string,
  now = Date.now(),
): EngineResult<{ booking: Booking; remainingBalance: number }> {
  const learner = state.members.find((m) => m.id === learnerId);
  if (!learner) {
    return { ok: false, error: 'Selected member was not found.' };
  }

  const offer = state.offers.find((o) => o.id === offerId);
  if (!offer) {
    return { ok: false, error: 'Skill offer was not found.' };
  }

  const slot = state.slots.find((s) => s.id === slotId && s.offerId === offerId);
  if (!slot) {
    return { ok: false, error: 'Selected time slot was not found.' };
  }

  // 1. Own offer
  if (offer.mentorId === learnerId) {
    return { ok: false, error: 'You cannot book your own offer.' };
  }

  // 2. Slot already taken
  if (getActiveBookingForSlot(state, slotId)) {
    return {
      ok: false,
      error: 'This slot is already taken. Please choose another slot.',
    };
  }

  // 3. Slot in the past
  if (slot.startTime <= now) {
    return {
      ok: false,
      error: 'This slot is in the past and cannot be booked.',
    };
  }

  // 4. Learner already has 3 ACTIVE bookings
  const activeLearnerBookings = state.bookings.filter(
    (b) => b.learnerId === learnerId && b.status === 'Booked',
  );
  if (activeLearnerBookings.length >= MAX_ACTIVE_BOOKINGS) {
    return {
      ok: false,
      error: 'Booking limit reached: you can have at most 3 active bookings.',
    };
  }

  // 5. Overlap with another of the learner's Booked sessions
  const hasOverlap = activeLearnerBookings.some((b) =>
    timeRangesOverlap(slot.startTime, slot.endTime, b.startTime, b.endTime),
  );
  if (hasOverlap) {
    return {
      ok: false,
      error: 'Time conflict: you already have a session that overlaps this time.',
    };
  }

  // 6. Not enough credits
  const currentBalance = getMemberBalance(state, learnerId);
  if (currentBalance < offer.creditCost) {
    return {
      ok: false,
      error: `Not enough credits: this session costs ${offer.creditCost} but your balance is ${currentBalance}.`,
    };
  }

  // All checks passed: create booking + ledger debit atomically
  const existingBookingIds = new Set(state.bookings.map((b) => b.id));
  const bookingId = generateUniqueId('BK', existingBookingIds, now);

  const existingLedgerIds = new Set(state.ledger.map((l) => l.id));
  const ledgerId = generateUniqueId('TXN', existingLedgerIds, now);

  const newBooking: Booking = {
    id: bookingId,
    offerId: offer.id,
    slotId: slot.id,
    skillTitle: offer.title,
    mentorId: offer.mentorId,
    mentorName: offer.mentorName,
    learnerId: learner.id,
    learnerName: learner.name,
    startTime: slot.startTime,
    endTime: slot.endTime,
    creditsCost: offer.creditCost,
    status: 'Booked',
    createdAt: now,
  };

  const newLedgerEntry: LedgerEntry = {
    id: ledgerId,
    memberId: learner.id,
    type: 'Booking',
    amount: -offer.creditCost,
    bookingId,
    skillTitle: offer.title,
    timestamp: now,
    note: `Booked session with ${offer.mentorName}`,
  };

  const nextState: AppState = {
    ...state,
    bookings: [...state.bookings, newBooking],
    ledger: [...state.ledger, newLedgerEntry],
  };

  return {
    ok: true,
    state: nextState,
    booking: newBooking,
    remainingBalance: getMemberBalance(nextState, learnerId),
  };
}

/**
 * Calculates the refund preview for cancelling a booking at a given time.
 */
export function previewCancellationRefund(
  booking: Booking,
  now = Date.now(),
): {
  refundAmount: number;
  isFullRefund: boolean;
  alreadyStarted: boolean;
} {
  const timeUntilStart = booking.startTime - now;
  const alreadyStarted = timeUntilStart <= 0;
  const isFullRefund = timeUntilStart >= TWO_HOURS_MS;
  const refundAmount = isFullRefund
    ? booking.creditsCost
    : Math.floor(booking.creditsCost * 0.5);

  return { refundAmount, isFullRefund, alreadyStarted };
}

/**
 * MODULE D: Cancel a Booked session (2h refund rule).
 */
export function cancelBooking(
  state: AppState,
  memberId: string,
  bookingId: string,
  now = Date.now(),
): EngineResult<{ booking: Booking; refundAmount: number }> {
  const booking = state.bookings.find((b) => b.id === bookingId);
  if (!booking) {
    return { ok: false, error: 'Booking was not found.' };
  }

  if (booking.learnerId !== memberId) {
    return { ok: false, error: 'Only the learner can cancel this booking.' };
  }

  if (booking.status !== 'Booked') {
    return {
      ok: false,
      error: 'Only sessions with status Booked can be cancelled.',
    };
  }

  const { refundAmount, isFullRefund, alreadyStarted } = previewCancellationRefund(
    booking,
    now,
  );

  const updatedBooking: Booking = {
    ...booking,
    status: 'Cancelled',
    cancelledAt: now,
    refundAmount,
  };

  const existingLedgerIds = new Set(state.ledger.map((l) => l.id));
  const ledgerId = generateUniqueId('TXN', existingLedgerIds, now);

  const refundNote = isFullRefund
    ? 'Full refund (cancelled >= 2h before start)'
    : alreadyStarted
      ? '50% refund (cancelled after session start time)'
      : '50% refund (cancelled < 2h before start)';

  const refundEntry: LedgerEntry = {
    id: ledgerId,
    memberId: booking.learnerId,
    type: 'Refund',
    amount: refundAmount,
    bookingId: booking.id,
    skillTitle: booking.skillTitle,
    timestamp: now,
    note: refundNote,
  };

  const nextState: AppState = {
    ...state,
    bookings: state.bookings.map((b) => (b.id === bookingId ? updatedBooking : b)),
    ledger: [...state.ledger, refundEntry],
  };

  return {
    ok: true,
    state: nextState,
    booking: updatedBooking,
    refundAmount,
  };
}

/**
 * MODULE E: Mentor marks a Booked session Completed (only after startTime).
 */
export function completeBooking(
  state: AppState,
  mentorId: string,
  bookingId: string,
  now = Date.now(),
): EngineResult<{ booking: Booking }> {
  const booking = state.bookings.find((b) => b.id === bookingId);
  if (!booking) {
    return { ok: false, error: 'Booking was not found.' };
  }

  if (booking.mentorId !== mentorId) {
    return { ok: false, error: 'Only the session mentor can mark it completed.' };
  }

  if (booking.status === 'Cancelled') {
    return {
      ok: false,
      error: 'A cancelled session cannot be marked as completed.',
    };
  }

  if (booking.status === 'Completed') {
    return {
      ok: false,
      error: 'Already completed.',
    };
  }

  if (now < booking.startTime) {
    return {
      ok: false,
      error: 'You can mark a session completed only after its start time.',
    };
  }

  const updatedBooking: Booking = {
    ...booking,
    status: 'Completed',
    completedAt: now,
  };

  const existingLedgerIds = new Set(state.ledger.map((l) => l.id));
  const ledgerId = generateUniqueId('TXN', existingLedgerIds, now);

  const earningEntry: LedgerEntry = {
    id: ledgerId,
    memberId: booking.mentorId,
    type: 'Earning',
    amount: booking.creditsCost,
    bookingId: booking.id,
    skillTitle: booking.skillTitle,
    timestamp: now,
    note: `Session taught to ${booking.learnerName}`,
  };

  const nextState: AppState = {
    ...state,
    bookings: state.bookings.map((b) => (b.id === bookingId ? updatedBooking : b)),
    ledger: [...state.ledger, earningEntry],
  };

  return {
    ok: true,
    state: nextState,
    booking: updatedBooking,
  };
}

/**
 * MODULE D: Learner rates a Completed session (1-5 stars, once only).
 */
export function rateSession(
  state: AppState,
  learnerId: string,
  bookingId: string,
  score: number,
  now = Date.now(),
): EngineResult<{ rating: Rating }> {
  const booking = state.bookings.find((b) => b.id === bookingId);
  if (!booking) {
    return { ok: false, error: 'Booking was not found.' };
  }

  if (booking.learnerId !== learnerId) {
    return { ok: false, error: 'Only the learner can rate this session.' };
  }

  if (booking.status !== 'Completed') {
    return {
      ok: false,
      error: 'Only completed sessions can be rated.',
    };
  }

  const existingRating = state.ratings.find((r) => r.bookingId === bookingId);
  if (existingRating) {
    return {
      ok: false,
      error: 'You have already rated this session.',
    };
  }

  if (!Number.isInteger(score) || score < 1 || score > 5) {
    return {
      ok: false,
      error: 'Rating must be a whole number from 1 to 5 stars.',
    };
  }

  const existingRatingIds = new Set(state.ratings.map((r) => r.id));
  const ratingId = generateUniqueId('RAT', existingRatingIds, now);

  const newRating: Rating = {
    id: ratingId,
    bookingId: booking.id,
    offerId: booking.offerId,
    mentorId: booking.mentorId,
    learnerId: booking.learnerId,
    score,
    createdAt: now,
  };

  return {
    ok: true,
    state: {
      ...state,
      ratings: [...state.ratings, newRating],
    },
    rating: newRating,
  };
}

/**
 * MODULE E: Create a new skill offer with validated time slots.
 */
export function createOffer(
  state: AppState,
  mentorId: string,
  input: CreateOfferInput,
  now = Date.now(),
): EngineResult<{ offer: Offer; slots: TimeSlot[] }> {
  const mentor = state.members.find((m) => m.id === mentorId);
  if (!mentor) {
    return { ok: false, error: 'Selected mentor was not found.' };
  }

  const title = input.title.trim();
  if (title.length < 3) {
    return {
      ok: false,
      error: 'Skill title is required and must be at least 3 characters.',
    };
  }

  if (!SKILL_CATEGORIES.includes(input.category)) {
    return { ok: false, error: 'Please choose a valid category.' };
  }

  if (!SKILL_LEVELS.includes(input.level)) {
    return { ok: false, error: 'Please choose a valid skill level.' };
  }

  if (input.duration !== 30 && input.duration !== 60) {
    return { ok: false, error: 'Duration must be 30 or 60 minutes.' };
  }

  if (
    !Number.isInteger(input.creditCost) ||
    input.creditCost < 1 ||
    input.creditCost > 5
  ) {
    return {
      ok: false,
      error: 'Credit cost must be a whole number between 1 and 5.',
    };
  }

  if (!Array.isArray(input.slotStartTimes) || input.slotStartTimes.length === 0) {
    return { ok: false, error: 'Add at least one time slot.' };
  }

  const maxHorizon = now + MAX_SLOT_HORIZON_DAYS * 24 * 60 * 60 * 1000;
  const durationMs = input.duration * 60 * 1000;
  const sortedStarts = input.slotStartTimes.slice().sort((a, b) => a - b);

  const builtRanges: { start: number; end: number }[] = [];
  for (const start of sortedStarts) {
    if (!Number.isFinite(start) || Number.isNaN(start)) {
      return { ok: false, error: 'All time slots must have a valid date and time.' };
    }
    if (start <= now) {
      return { ok: false, error: 'Time slots cannot be in the past.' };
    }
    if (start > maxHorizon) {
      return {
        ok: false,
        error: `Time slots must be scheduled within the next ${MAX_SLOT_HORIZON_DAYS} days.`,
      };
    }

    const end = start + durationMs;
    for (const prev of builtRanges) {
      if (prev.start === start) {
        return { ok: false, error: 'Duplicate time slots are not allowed.' };
      }
      if (timeRangesOverlap(prev.start, prev.end, start, end)) {
        return {
          ok: false,
          error: 'Time slots within the same offer cannot overlap.',
        };
      }
    }
    builtRanges.push({ start, end });
  }

  const existingOfferIds = new Set(state.offers.map((o) => o.id));
  const offerId = generateUniqueId('OFR', existingOfferIds, now);

  const newOffer: Offer = {
    id: offerId,
    title,
    mentorId: mentor.id,
    mentorName: mentor.name,
    category: input.category,
    level: input.level,
    duration: input.duration,
    creditCost: input.creditCost,
    createdAt: now,
  };

  const existingSlotIds = new Set(state.slots.map((s) => s.id));
  const newSlots: TimeSlot[] = builtRanges.map((range) => {
    const slotId = generateUniqueId('SLT', existingSlotIds, now);
    existingSlotIds.add(slotId);
    return {
      id: slotId,
      offerId,
      startTime: range.start,
      endTime: range.end,
    };
  });

  const nextState: AppState = {
    ...state,
    offers: [newOffer, ...state.offers],
    slots: [...state.slots, ...newSlots],
  };

  return {
    ok: true,
    state: nextState,
    offer: newOffer,
    slots: newSlots,
  };
}

/**
 * Filters and sorts marketplace offers together.
 */
export function filterAndSortOffers(
  state: AppState,
  filter: MarketplaceFilter,
  now = Date.now(),
): Offer[] {
  const query = filter.search.trim().toLowerCase();

  const filtered = state.offers.filter((offer) => {
    if (filter.category !== 'All' && offer.category !== filter.category) {
      return false;
    }
    if (filter.level !== 'All' && offer.level !== filter.level) {
      return false;
    }
    if (query.length > 0) {
      const matchesTitle = offer.title.toLowerCase().includes(query);
      const matchesMentor = offer.mentorName.toLowerCase().includes(query);
      if (!matchesTitle && !matchesMentor) {
        return false;
      }
    }
    return true;
  });

  return filtered.slice().sort((a, b) => {
    if (filter.sort === 'cost-asc') {
      return a.creditCost - b.creditCost || a.title.localeCompare(b.title);
    }
    if (filter.sort === 'cost-desc') {
      return b.creditCost - a.creditCost || a.title.localeCompare(b.title);
    }
    if (filter.sort === 'rating-desc') {
      const ra = getOfferRatingStats(state, a.id);
      const rb = getOfferRatingStats(state, b.id);
      return rb.average - ra.average || rb.count - ra.count || a.creditCost - b.creditCost;
    }
    // Default: open offers first, then highest rated
    const openA = getOpenSlotsForOffer(state, a.id, now).length > 0 ? 1 : 0;
    const openB = getOpenSlotsForOffer(state, b.id, now).length > 0 ? 1 : 0;
    if (openA !== openB) return openB - openA;
    const ra = getOfferRatingStats(state, a.id);
    const rb = getOfferRatingStats(state, b.id);
    return rb.average - ra.average || b.createdAt - a.createdAt;
  });
}

/**
 * Recommends up to 3 offers based on categories the member has booked before,
 * excluding their own offers and fully-booked offers.
 */
export function getRecommendedOffers(
  state: AppState,
  memberId: string,
  now = Date.now(),
): { offers: Offer[]; basedOnCategories: string[] } {
  const memberBookings = state.bookings.filter((b) => b.learnerId === memberId);
  const bookedOfferIds = new Set(memberBookings.map((b) => b.offerId));

  const categoryCounts = new Map<string, number>();
  for (const booking of memberBookings) {
    const offer = state.offers.find((o) => o.id === booking.offerId);
    if (offer) {
      categoryCounts.set(
        offer.category,
        (categoryCounts.get(offer.category) ?? 0) + 1,
      );
    }
  }

  const preferredCategories = Array.from(categoryCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([cat]) => cat);

  const candidates = state.offers.filter(
    (o) =>
      o.mentorId !== memberId &&
      getOpenSlotsForOffer(state, o.id, now).length > 0,
  );

  const matched = candidates
    .filter((o) => preferredCategories.includes(o.category) && !bookedOfferIds.has(o.id))
    .sort((a, b) => {
      const ra = getOfferRatingStats(state, a.id).average;
      const rb = getOfferRatingStats(state, b.id).average;
      return rb - ra;
    });

  if (matched.length >= 3) {
    return {
      offers: matched.slice(0, 3),
      basedOnCategories: preferredCategories,
    };
  }

  const fallback = candidates
    .filter((o) => !matched.some((m) => m.id === o.id))
    .sort((a, b) => {
      const ra = getOfferRatingStats(state, a.id).average;
      const rb = getOfferRatingStats(state, b.id).average;
      return rb - ra;
    });

  return {
    offers: [...matched, ...fallback].slice(0, 3),
    basedOnCategories: preferredCategories,
  };
}

export interface MentorLeaderboardRow {
  memberId: string;
  memberName: string;
  focusArea: string;
  completedSessions: number;
  averageRating: number;
  ratingCount: number;
  creditsEarned: number;
}

/**
 * Ranks mentors by completed sessions descending, then average rating.
 */
export function getMentorLeaderboard(state: AppState): MentorLeaderboardRow[] {
  return state.members
    .map((member) => {
      const completed = state.bookings.filter(
        (b) => b.mentorId === member.id && b.status === 'Completed',
      );
      const creditsEarned = completed.reduce((sum, b) => sum + b.creditsCost, 0);
      const mentorRatings = state.ratings.filter((r) => r.mentorId === member.id);
      const averageRating =
        mentorRatings.length > 0
          ? Number(
              (
                mentorRatings.reduce((sum, r) => sum + r.score, 0) /
                mentorRatings.length
              ).toFixed(1),
            )
          : 0;

      return {
        memberId: member.id,
        memberName: member.name,
        focusArea: member.focusArea,
        completedSessions: completed.length,
        averageRating,
        ratingCount: mentorRatings.length,
        creditsEarned,
      };
    })
    .sort(
      (a, b) =>
        b.completedSessions - a.completedSessions ||
        b.averageRating - a.averageRating ||
        b.creditsEarned - a.creditsEarned,
    );
}

/**
 * Builds CSV content for a member's credit ledger.
 */
export function buildLedgerCsv(state: AppState, memberId: string): string {
  const rows = getMemberLedgerWithBalance(state, memberId);
  const header = ['Date/Time', 'Type', 'Amount', 'Booking ID', 'Skill', 'Note', 'Running Balance'];

  const escape = (val: string | number): string => {
    const str = String(val);
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const lines = [
    header.join(','),
    ...rows.map((r) =>
      [
        formatDateTime(r.timestamp),
        r.type,
        r.amount > 0 ? `+${r.amount}` : `${r.amount}`,
        r.bookingId,
        r.skillTitle,
        r.note,
        r.runningBalance,
      ]
        .map(escape)
        .join(','),
    ),
  ];

  return lines.join('\n');
}

/**
 * Human-readable local timezone formatters.
 */
export function formatTimeRange(startTime: number, endTime: number): string {
  const start = new Date(startTime);
  const end = new Date(endTime);

  const dateStr = start.toLocaleDateString(undefined, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });

  const startStr = start.toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  });

  const endStr = end.toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  });

  return `${dateStr} · ${startStr} – ${endStr}`;
}

export function formatDateTime(timestamp: number): string {
  const d = new Date(timestamp);
  const dateStr = d.toLocaleDateString(undefined, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
  const timeStr = d.toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  });
  return `${dateStr} · ${timeStr}`;
}

export function formatDayHeading(timestamp: number): string {
  const d = new Date(timestamp);
  return d.toLocaleDateString(undefined, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function getDayKey(timestamp: number): string {
  const d = new Date(timestamp);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
