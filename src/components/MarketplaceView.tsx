import { useMemo, useState } from 'react';
import {
  Award,
  Calendar,
  CheckCircle2,
  Clock,
  Search,
  Sparkles,
  Star,
  User,
  X,
} from 'lucide-react';
import {
  filterAndSortOffers,
  formatTimeRange,
  getMentorLeaderboard,
  getOfferRatingStats,
  getOpenSlotsForOffer,
  getRecommendedOffers,
  getSlotStatus,
} from '../engine';
import {
  AppState,
  Booking,
  EngineResult,
  MarketplaceFilter,
  Offer,
  SKILL_CATEGORIES,
  SKILL_LEVELS,
  SkillCategory,
  SkillLevel,
} from '../types';
import { Modal } from './Modal';

interface MarketplaceViewProps {
  state: AppState;
  activeMemberId: string;
  activeBalance: number;
  onBookSlot: (
    offerId: string,
    slotId: string,
  ) => EngineResult<{ booking: Booking; remainingBalance: number }>;
  onToast: (type: 'success' | 'error', message: string) => void;
}

const INITIAL_FILTER: MarketplaceFilter = {
  search: '',
  category: 'All',
  level: 'All',
  sort: 'default',
};

export function MarketplaceView({
  state,
  activeMemberId,
  activeBalance,
  onBookSlot,
  onToast,
}: MarketplaceViewProps) {
  const [filter, setFilter] = useState<MarketplaceFilter>(INITIAL_FILTER);
  const [bookingOffer, setBookingOffer] = useState<Offer | null>(null);
  const [selectedSlotId, setSelectedSlotId] = useState<string>('');
  const [modalError, setModalError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<{
    booking: Booking;
    remainingBalance: number;
  } | null>(null);

  const now = Date.now();

  const filteredOffers = useMemo(
    () => filterAndSortOffers(state, filter, now),
    [state, filter, now],
  );

  const recommended = useMemo(
    () => getRecommendedOffers(state, activeMemberId, now),
    [state, activeMemberId, now],
  );

  const leaderboard = useMemo(() => getMentorLeaderboard(state), [state]);

  const activeBookingsCount = state.bookings.filter(
    (b) => b.learnerId === activeMemberId && b.status === 'Booked',
  ).length;

  const totalOpenSlotsCount = state.offers.reduce(
    (sum, o) => sum + getOpenSlotsForOffer(state, o.id, now).length,
    0,
  );

  const hasActiveFilters =
    filter.search.trim().length > 0 ||
    filter.category !== 'All' ||
    filter.level !== 'All' ||
    filter.sort !== 'default';

  const openBookingModal = (offer: Offer) => {
    const openSlots = getOpenSlotsForOffer(state, offer.id, Date.now());
    setBookingOffer(offer);
    setSelectedSlotId(openSlots[0]?.id ?? '');
    setModalError(null);
  };

  const handleConfirmBooking = () => {
    if (!bookingOffer) return;
    if (!selectedSlotId) {
      setModalError('Please select an available time slot.');
      return;
    }

    const res = onBookSlot(bookingOffer.id, selectedSlotId);
    if (!res.ok) {
      setModalError(res.error);
      onToast('error', res.error);
      return;
    }

    setBookingOffer(null);
    setSelectedSlotId('');
    setModalError(null);
    setConfirmation({
      booking: res.booking,
      remainingBalance: res.remainingBalance,
    });
    onToast('success', `Session booked! Confirmation ${res.booking.id}`);
  };

  const renderOfferCard = (offer: Offer) => {
    const openSlots = getOpenSlotsForOffer(state, offer.id, now);
    const rating = getOfferRatingStats(state, offer.id);
    const isOwnOffer = offer.mentorId === activeMemberId;
    const isFullyBooked = openSlots.length === 0;
    const isDisabled = isOwnOffer || isFullyBooked;

    return (
      <article
        key={offer.id}
        className="flex flex-col justify-between rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 transition-colors hover:border-slate-300 dark:hover:border-slate-700"
      >
        <div>
          <div className="flex items-start justify-between gap-3">
            <div className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-1.5">
              <span className="font-medium text-slate-700 dark:text-slate-300">
                {offer.category}
              </span>
              <span aria-hidden="true">·</span>
              <span>{offer.duration} min</span>
            </div>

            <span
              className={`shrink-0 rounded-md px-2 py-0.5 text-xs font-medium border ${
                offer.level === 'Beginner'
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/60'
                  : offer.level === 'Intermediate'
                    ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/60'
                    : 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'
              }`}
            >
              {offer.level}
            </span>
          </div>

          <h3 className="mt-2.5 text-base font-semibold text-slate-900 dark:text-slate-100 leading-snug">
            {offer.title}
          </h3>

          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
            <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span>{offer.mentorName}</span>
          </p>

          <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-1 text-slate-700 dark:text-slate-300 tabular-nums">
              {rating.count > 0 ? (
                <>
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500 shrink-0" />
                  <span className="font-semibold">{rating.average.toFixed(1)}</span>
                  <span className="text-slate-500 dark:text-slate-400">
                    ({rating.count})
                  </span>
                </>
              ) : (
                <span className="text-slate-500 dark:text-slate-400">
                  No ratings yet
                </span>
              )}
            </div>

            <div className="tabular-nums text-slate-600 dark:text-slate-400">
              {openSlots.length}{' '}
              {openSlots.length === 1 ? 'open slot' : 'open slots'}
            </div>
          </div>
        </div>

        <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-3">
          <div className="tabular-nums">
            <span className="text-lg font-bold text-slate-900 dark:text-slate-100">
              {offer.creditCost}
            </span>{' '}
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {offer.creditCost === 1 ? 'credit' : 'credits'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {isOwnOffer && (
              <span className="rounded-md px-2 py-1 text-xs font-medium bg-slate-100 text-slate-700 border border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700 whitespace-nowrap">
                Your offer
              </span>
            )}
            {!isOwnOffer && isFullyBooked && (
              <span className="rounded-md px-2 py-1 text-xs font-medium bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800/70 whitespace-nowrap">
                Fully Booked
              </span>
            )}
            <button
              type="button"
              disabled={isDisabled}
              title={
                isOwnOffer
                  ? 'You cannot book your own offer.'
                  : isFullyBooked
                    ? 'No open slots remaining'
                    : 'Choose a time slot'
              }
              onClick={() => openBookingModal(offer)}
              className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 ${
                isDisabled
                  ? 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed dark:bg-slate-800/60 dark:text-slate-500 dark:border-slate-800'
                  : 'bg-teal-700 text-white hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500'
              }`}
            >
              Book
            </button>
          </div>
        </div>
      </article>
    );
  };

  const modalSlots = useMemo(() => {
    if (!bookingOffer) return [];
    return state.slots
      .filter((s) => s.offerId === bookingOffer.id)
      .slice()
      .sort((a, b) => a.startTime - b.startTime);
  }, [bookingOffer, state.slots]);

  return (
    <div className="space-y-10">
      {/* Hero / Header */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-3 text-xs font-mono text-teal-700 dark:text-teal-400 font-semibold">
              <span>Roll No: [2601030113]</span>
              <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                /
              </span>
              <span className="text-slate-600 dark:text-slate-400 font-sans font-medium">
                Peer Skill Exchange
              </span>
            </div>
            <h1 className="mt-2.5 text-2xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-slate-100 text-balance">
              Trade skills with peers using time credits, never cash.
            </h1>
            <p className="mt-3 text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed max-w-xl">
              Every member begins with 10 credits. Book focused 30 or 60 minute
              peer sessions, and earn credits back when you teach others from
              your Mentor Desk.
            </p>
          </div>

          <dl className="grid grid-cols-3 gap-4 sm:gap-6 pt-4 lg:pt-0 border-t lg:border-t-0 border-slate-200 dark:border-slate-800 shrink-0">
            <div>
              <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Your balance
              </dt>
              <dd className="mt-1 text-xl sm:text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                {activeBalance} cr
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Active slots
              </dt>
              <dd className="mt-1 text-xl sm:text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                {activeBookingsCount}/3
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Open slots
              </dt>
              <dd className="mt-1 text-xl sm:text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                {totalOpenSlotsCount}
              </dd>
            </div>
          </dl>
        </div>
      </section>

      {/* Recommended for you strip */}
      {recommended.offers.length > 0 && (
        <section aria-labelledby="recommended-heading">
          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-teal-700 dark:text-teal-400" />
              <h2
                id="recommended-heading"
                className="text-lg font-semibold text-slate-900 dark:text-slate-100"
              >
                Recommended for you
              </h2>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {recommended.basedOnCategories.length > 0
                ? `Based on your bookings in ${recommended.basedOnCategories.slice(0, 2).join(', ')}`
                : 'Top-rated open sessions from peers'}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {recommended.offers.map((offer) => {
              const openCount = getOpenSlotsForOffer(state, offer.id, now).length;
              const stats = getOfferRatingStats(state, offer.id);
              return (
                <div
                  key={offer.id}
                  className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 flex items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {offer.category} · {offer.duration} min
                    </div>
                    <div className="mt-1 font-semibold text-sm text-slate-900 dark:text-slate-100 truncate">
                      {offer.title}
                    </div>
                    <div className="mt-1 text-xs text-slate-600 dark:text-slate-400 flex items-center gap-2 tabular-nums">
                      <span>{offer.mentorName}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {stats.count > 0 ? `${stats.average.toFixed(1)} ★` : 'New'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{openCount} open</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => openBookingModal(offer)}
                    className="px-3 py-1.5 rounded-lg text-xs font-medium bg-teal-700 text-white hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
                  >
                    {offer.creditCost} cr · Book
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Search, Filter & Sort Toolbar + Marketplace Grid */}
      <section aria-labelledby="marketplace-heading">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <h2
            id="marketplace-heading"
            className="text-lg font-semibold text-slate-900 dark:text-slate-100"
          >
            All Skill Offers ({filteredOffers.length})
          </h2>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => setFilter(INITIAL_FILTER)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-teal-700 dark:text-teal-400 hover:underline self-start sm:self-auto"
            >
              <X className="w-3.5 h-3.5" />
              Clear filters
            </button>
          )}
        </div>

        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 mb-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label
                htmlFor="marketplace-search"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
              >
                Search skill or mentor
              </label>
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="marketplace-search"
                  type="text"
                  value={filter.search}
                  onChange={(e) =>
                    setFilter((prev) => ({ ...prev, search: e.target.value }))
                  }
                  placeholder="e.g. Figma, Aarav..."
                  className="w-full h-10 pl-9 pr-3 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="marketplace-category"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
              >
                Category
              </label>
              <select
                id="marketplace-category"
                value={filter.category}
                onChange={(e) =>
                  setFilter((prev) => ({
                    ...prev,
                    category: e.target.value as SkillCategory | 'All',
                  }))
                }
                className="w-full h-10 px-3 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600"
              >
                <option value="All">All categories</option>
                {SKILL_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="marketplace-level"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
              >
                Level
              </label>
              <select
                id="marketplace-level"
                value={filter.level}
                onChange={(e) =>
                  setFilter((prev) => ({
                    ...prev,
                    level: e.target.value as SkillLevel | 'All',
                  }))
                }
                className="w-full h-10 px-3 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600"
              >
                <option value="All">All levels</option>
                {SKILL_LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="marketplace-sort"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
              >
                Sort by
              </label>
              <select
                id="marketplace-sort"
                value={filter.sort}
                onChange={(e) =>
                  setFilter((prev) => ({
                    ...prev,
                    sort: e.target.value as MarketplaceFilter['sort'],
                  }))
                }
                className="w-full h-10 px-3 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600"
              >
                <option value="default">Available & highest rated</option>
                <option value="cost-asc">Credits: Low to High</option>
                <option value="cost-desc">Credits: High to Low</option>
                <option value="rating-desc">Rating: High to Low</option>
              </select>
            </div>
          </div>
        </div>

        {filteredOffers.length === 0 ? (
          <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-10 text-center">
            <p className="text-base font-medium text-slate-900 dark:text-slate-100">
              No offers match your filters
            </p>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Try broadening your search keyword, category, or skill level.
            </p>
            <button
              type="button"
              onClick={() => setFilter(INITIAL_FILTER)}
              className="mt-4 px-4 py-2 rounded-lg text-sm font-medium bg-teal-700 text-white hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
            >
              Clear filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredOffers.map(renderOfferCard)}
          </div>
        )}
      </section>

      {/* Top Mentors Leaderboard */}
      <section aria-labelledby="leaderboard-heading">
        <div className="flex items-center gap-2 mb-4">
          <Award className="w-4 h-4 text-teal-700 dark:text-teal-400" />
          <h2
            id="leaderboard-heading"
            className="text-lg font-semibold text-slate-900 dark:text-slate-100"
          >
            Top Mentors Leaderboard
          </h2>
        </div>

        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
          <div className="hidden sm:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <th className="py-3 px-5">Rank</th>
                  <th className="py-3 px-5">Mentor</th>
                  <th className="py-3 px-5">Focus Area</th>
                  <th className="py-3 px-5 text-right">Completed Sessions</th>
                  <th className="py-3 px-5 text-right">Avg Rating</th>
                  <th className="py-3 px-5 text-right">Credits Earned</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-sm">
                {leaderboard.map((row, idx) => (
                  <tr
                    key={row.memberId}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-3 px-5 font-mono tabular-nums text-slate-500 dark:text-slate-400">
                      #{idx + 1}
                    </td>
                    <td className="py-3 px-5 font-medium text-slate-900 dark:text-slate-100">
                      {row.memberName}
                      {row.memberId === activeMemberId && (
                        <span className="ml-2 text-xs text-teal-700 dark:text-teal-400">
                          (You)
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-5 text-slate-600 dark:text-slate-400">
                      {row.focusArea}
                    </td>
                    <td className="py-3 px-5 text-right font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100">
                      {row.completedSessions}
                    </td>
                    <td className="py-3 px-5 text-right tabular-nums text-slate-700 dark:text-slate-300">
                      {row.ratingCount > 0
                        ? `${row.averageRating.toFixed(1)} ★ (${row.ratingCount})`
                        : '—'}
                    </td>
                    <td className="py-3 px-5 text-right font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                      +{row.creditsEarned} cr
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="sm:hidden divide-y divide-slate-100 dark:divide-slate-800">
            {leaderboard.map((row, idx) => (
              <div key={row.memberId} className="p-4 flex items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                    <span className="font-mono text-slate-500 mr-2">#{idx + 1}</span>
                    {row.memberName}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {row.focusArea}
                  </div>
                </div>
                <div className="text-right tabular-nums">
                  <div className="text-sm font-mono font-semibold text-slate-900 dark:text-slate-100">
                    {row.completedSessions} done
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    +{row.creditsEarned} cr
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Booking Slot Selection Modal */}
      <Modal
        open={Boolean(bookingOffer)}
        title={bookingOffer ? `Book: ${bookingOffer.title}` : ''}
        subtitle={
          bookingOffer
            ? `Mentor: ${bookingOffer.mentorName} · ${bookingOffer.duration} min · ${bookingOffer.creditCost} ${bookingOffer.creditCost === 1 ? 'credit' : 'credits'}`
            : undefined
        }
        onClose={() => {
          setBookingOffer(null);
          setModalError(null);
        }}
      >
        {bookingOffer && (
          <div className="space-y-4">
            <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/60 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700/70">
              <span>Your current balance</span>
              <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                {activeBalance} credits
              </span>
            </div>

            {modalError && (
              <div
                role="alert"
                className="rounded-lg bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 px-3.5 py-2.5 text-sm text-rose-800 dark:text-rose-200"
              >
                {modalError}
              </div>
            )}

            <div className="space-y-2">
              <p className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Select a time slot (your local timezone)
              </p>

              {modalSlots.length === 0 ? (
                <p className="text-sm text-slate-500 dark:text-slate-400 py-4 text-center">
                  No time slots are listed for this offer.
                </p>
              ) : (
                <div className="space-y-2">
                  {modalSlots.map((slot) => {
                    const status = getSlotStatus(state, slot, Date.now());
                    const isAvailable = status === 'Available';
                    const isSelected = selectedSlotId === slot.id;
                    return (
                      <label
                        key={slot.id}
                        className={`flex items-center justify-between gap-3 rounded-lg border px-3.5 py-3 text-sm transition-colors ${
                          !isAvailable
                            ? 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 text-slate-400 dark:text-slate-500 cursor-not-allowed'
                            : isSelected
                              ? 'border-teal-600 bg-teal-50/70 dark:bg-teal-950/40 dark:border-teal-500 text-slate-900 dark:text-slate-100 cursor-pointer'
                              : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 text-slate-800 dark:text-slate-200 cursor-pointer'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <input
                            type="radio"
                            name="booking-slot"
                            value={slot.id}
                            disabled={!isAvailable}
                            checked={isSelected}
                            onChange={() => {
                              setSelectedSlotId(slot.id);
                              setModalError(null);
                            }}
                            className="accent-teal-700"
                          />
                          <Calendar className="w-4 h-4 shrink-0 opacity-70" />
                          <span className="tabular-nums truncate">
                            {formatTimeRange(slot.startTime, slot.endTime)}
                          </span>
                        </div>

                        <span
                          className={`shrink-0 rounded-md px-2 py-0.5 text-xs font-medium ${
                            status === 'Available'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/70'
                              : status === 'Taken'
                                ? 'bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/70'
                                : 'bg-slate-100 text-slate-500 border border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700'
                          }`}
                        >
                          {status}
                        </span>
                      </label>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => {
                  setBookingOffer(null);
                  setModalError(null);
                }}
                className="px-4 py-2 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmBooking}
                className="px-4 py-2 rounded-lg text-sm font-medium bg-teal-700 text-white hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
              >
                Confirm booking
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Booking Confirmation Modal */}
      <Modal
        open={Boolean(confirmation)}
        title="Booking Confirmed"
        onClose={() => setConfirmation(null)}
      >
        {confirmation && (
          <div className="space-y-4">
            <div className="flex items-center gap-3 text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 className="w-6 h-6 shrink-0" />
              <p className="text-sm font-medium">
                Your session is booked and credits are held in escrow until
                completion.
              </p>
            </div>

            <dl className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/70 divide-y divide-slate-200 dark:divide-slate-700/70 text-sm">
              <div className="flex justify-between gap-4 px-4 py-2.5">
                <dt className="text-slate-500 dark:text-slate-400">Booking ID</dt>
                <dd className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                  {confirmation.booking.id}
                </dd>
              </div>
              <div className="flex justify-between gap-4 px-4 py-2.5">
                <dt className="text-slate-500 dark:text-slate-400">Skill</dt>
                <dd className="font-medium text-slate-900 dark:text-slate-100 text-right">
                  {confirmation.booking.skillTitle}
                </dd>
              </div>
              <div className="flex justify-between gap-4 px-4 py-2.5">
                <dt className="text-slate-500 dark:text-slate-400">Mentor</dt>
                <dd className="text-slate-900 dark:text-slate-100">
                  {confirmation.booking.mentorName}
                </dd>
              </div>
              <div className="flex justify-between gap-4 px-4 py-2.5">
                <dt className="text-slate-500 dark:text-slate-400 flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" /> Time
                </dt>
                <dd className="tabular-nums text-slate-900 dark:text-slate-100 text-right">
                  {formatTimeRange(
                    confirmation.booking.startTime,
                    confirmation.booking.endTime,
                  )}
                </dd>
              </div>
              <div className="flex justify-between gap-4 px-4 py-2.5">
                <dt className="text-slate-500 dark:text-slate-400">
                  Remaining Balance
                </dt>
                <dd className="font-mono font-bold tabular-nums text-teal-700 dark:text-teal-400">
                  {confirmation.remainingBalance} credits
                </dd>
              </div>
            </dl>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setConfirmation(null)}
                className="px-4 py-2 rounded-lg text-sm font-medium bg-teal-700 text-white hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 transition-colors"
              >
                Done
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
