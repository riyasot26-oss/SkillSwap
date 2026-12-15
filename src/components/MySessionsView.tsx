import { useMemo, useState } from 'react';
import { CalendarDays, List, Star } from 'lucide-react';
import {
  formatDayHeading,
  formatTimeRange,
  getDayKey,
  previewCancellationRefund,
} from '../engine';
import { AppState, Booking, BookingStatus, EngineResult, Rating } from '../types';
import { Modal } from './Modal';

interface MySessionsViewProps {
  state: AppState;
  activeMemberId: string;
  onCancelBooking: (
    bookingId: string,
  ) => EngineResult<{ booking: Booking; refundAmount: number }>;
  onRateSession: (
    bookingId: string,
    score: number,
  ) => EngineResult<{ rating: Rating }>;
  onToast: (type: 'success' | 'error', message: string) => void;
}

type StatusFilter = 'All' | BookingStatus;
type ViewMode = 'list' | 'agenda';

export function MySessionsView({
  state,
  activeMemberId,
  onCancelBooking,
  onRateSession,
  onToast,
}: MySessionsViewProps) {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('All');
  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [cancelTarget, setCancelTarget] = useState<Booking | null>(null);
  const [hoverScores, setHoverScores] = useState<Record<string, number>>({});

  const myBookings = useMemo(() => {
    return state.bookings
      .filter((b) => b.learnerId === activeMemberId)
      .slice()
      .sort((a, b) => b.startTime - a.startTime);
  }, [state.bookings, activeMemberId]);

  const filteredBookings = useMemo(() => {
    if (statusFilter === 'All') return myBookings;
    return myBookings.filter((b) => b.status === statusFilter);
  }, [myBookings, statusFilter]);

  const upcomingAgendaGroups = useMemo(() => {
    const now = Date.now();
    const upcoming = myBookings
      .filter((b) => b.status === 'Booked' && b.endTime >= now)
      .slice()
      .sort((a, b) => a.startTime - b.startTime);

    const groups: { key: string; label: string; items: Booking[] }[] = [];
    for (const item of upcoming) {
      const key = getDayKey(item.startTime);
      let group = groups.find((g) => g.key === key);
      if (!group) {
        group = {
          key,
          label: formatDayHeading(item.startTime),
          items: [],
        };
        groups.push(group);
      }
      group.items.push(item);
    }
    return groups;
  }, [myBookings]);

  const ratingByBookingId = useMemo(() => {
    const map = new Map<string, Rating>();
    for (const r of state.ratings) {
      map.set(r.bookingId, r);
    }
    return map;
  }, [state.ratings]);

  const handleConfirmCancel = () => {
    if (!cancelTarget) return;
    const res = onCancelBooking(cancelTarget.id);
    if (!res.ok) {
      onToast('error', res.error);
      setCancelTarget(null);
      return;
    }
    onToast(
      'success',
      `Session cancelled. Refunded ${res.refundAmount} ${res.refundAmount === 1 ? 'credit' : 'credits'}.`,
    );
    setCancelTarget(null);
  };

  const handleRate = (bookingId: string, score: number) => {
    const res = onRateSession(bookingId, score);
    if (!res.ok) {
      onToast('error', res.error);
      return;
    }
    onToast('success', `Rated ${score}/5 stars. Offer rating updated.`);
  };

  const cancelPreview = cancelTarget
    ? previewCancellationRefund(cancelTarget, Date.now())
    : null;

  const statusCounts = {
    All: myBookings.length,
    Booked: myBookings.filter((b) => b.status === 'Booked').length,
    Completed: myBookings.filter((b) => b.status === 'Completed').length,
    Cancelled: myBookings.filter((b) => b.status === 'Cancelled').length,
  };

  const statusBadgeClass = (status: BookingStatus) => {
    if (status === 'Booked') {
      return 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/70';
    }
    if (status === 'Completed') {
      return 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/70';
    }
    return 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
            My Sessions
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Manage your booked learning sessions, cancellations, and ratings.
          </p>
        </div>

        {/* View switcher: List vs Agenda */}
        <div className="inline-flex items-center p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setViewMode('list')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
              viewMode === 'list'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <List className="w-3.5 h-3.5" />
            All Sessions
          </button>
          <button
            type="button"
            onClick={() => setViewMode('agenda')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
              viewMode === 'agenda'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <CalendarDays className="w-3.5 h-3.5" />
            Upcoming Agenda
          </button>
        </div>
      </div>

      {viewMode === 'agenda' ? (
        <section aria-label="Upcoming sessions agenda" className="space-y-4">
          {upcomingAgendaGroups.length === 0 ? (
            <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-10 text-center">
              <p className="text-base font-medium text-slate-900 dark:text-slate-100">
                No upcoming booked sessions
              </p>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Browse the Marketplace to schedule your next peer session.
              </p>
            </div>
          ) : (
            upcomingAgendaGroups.map((group) => (
              <div
                key={group.key}
                className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden"
              >
                <div className="px-5 py-3 bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {group.label}
                </div>
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {group.items.map((booking) => (
                    <div
                      key={booking.id}
                      className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div>
                        <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
                          {booking.id} · {formatTimeRange(booking.startTime, booking.endTime)}
                        </div>
                        <div className="mt-1 text-base font-semibold text-slate-900 dark:text-slate-100">
                          {booking.skillTitle}
                        </div>
                        <div className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">
                          Mentor: {booking.mentorName} · {booking.creditsCost}{' '}
                          {booking.creditsCost === 1 ? 'credit' : 'credits'}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setCancelTarget(booking)}
                        className="px-3.5 py-2 rounded-lg text-xs font-medium border border-rose-200 text-rose-700 hover:bg-rose-50 dark:border-rose-800/70 dark:text-rose-300 dark:hover:bg-rose-950/50 transition-colors self-start sm:self-auto"
                      >
                        Cancel Session
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </section>
      ) : (
        <>
          {/* Status filter tabs */}
          <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-slate-200/60 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 w-fit">
            {(['All', 'Booked', 'Completed', 'Cancelled'] as StatusFilter[]).map(
              (tab) => {
                const active = statusFilter === tab;
                return (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setStatusFilter(tab)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap tabular-nums transition-colors ${
                      active
                        ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    {tab} ({statusCounts[tab]})
                  </button>
                );
              },
            )}
          </div>

          {filteredBookings.length === 0 ? (
            <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-10 text-center">
              <p className="text-base font-medium text-slate-900 dark:text-slate-100">
                No sessions found
              </p>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                {statusFilter === 'All'
                  ? 'You have not booked any sessions yet.'
                  : `You have no sessions with status "${statusFilter}".`}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredBookings.map((booking) => {
                const existingRating = ratingByBookingId.get(booking.id);
                const hoverScore = hoverScores[booking.id] ?? 0;

                return (
                  <article
                    key={booking.id}
                    className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                  >
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-mono font-medium text-slate-500 dark:text-slate-400">
                          {booking.id}
                        </span>
                        <span
                          className={`rounded-md px-2 py-0.5 font-medium border ${statusBadgeClass(booking.status)}`}
                        >
                          {booking.status}
                        </span>
                        {booking.status === 'Cancelled' &&
                          typeof booking.refundAmount === 'number' && (
                            <span className="text-slate-500 dark:text-slate-400 tabular-nums">
                              Refunded: {booking.refundAmount} cr
                            </span>
                          )}
                      </div>

                      <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                        {booking.skillTitle}
                      </h3>

                      <div className="text-sm text-slate-600 dark:text-slate-400 flex flex-wrap items-center gap-x-3 gap-y-1 tabular-nums">
                        <span>Mentor: {booking.mentorName}</span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {formatTimeRange(booking.startTime, booking.endTime)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono font-medium text-slate-800 dark:text-slate-200">
                          {booking.creditsCost}{' '}
                          {booking.creditsCost === 1 ? 'credit' : 'credits'}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0 pt-2 lg:pt-0 border-t lg:border-t-0 border-slate-100 dark:border-slate-800">
                      {booking.status === 'Booked' && (
                        <button
                          type="button"
                          onClick={() => setCancelTarget(booking)}
                          className="px-4 py-2 rounded-lg text-sm font-medium border border-rose-200 text-rose-700 hover:bg-rose-50 dark:border-rose-800/70 dark:text-rose-300 dark:hover:bg-rose-950/50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-600"
                        >
                          Cancel
                        </button>
                      )}

                      {booking.status === 'Completed' && (
                        <div className="flex flex-col sm:items-end gap-1">
                          {existingRating ? (
                            <div className="flex items-center gap-2">
                              <div
                                className="flex items-center gap-0.5"
                                aria-label={`Rated ${existingRating.score} out of 5 stars`}
                              >
                                {[1, 2, 3, 4, 5].map((n) => (
                                  <Star
                                    key={n}
                                    className={`w-4 h-4 ${
                                      n <= existingRating.score
                                        ? 'fill-amber-400 text-amber-500'
                                        : 'text-slate-300 dark:text-slate-700'
                                    }`}
                                  />
                                ))}
                              </div>
                              <span className="text-xs font-medium text-slate-600 dark:text-slate-400 tabular-nums">
                                Rated {existingRating.score}/5
                              </span>
                            </div>
                          ) : (
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                                Rate session:
                              </span>
                              <div className="flex items-center gap-1">
                                {[1, 2, 3, 4, 5].map((starValue) => (
                                  <button
                                    key={starValue}
                                    type="button"
                                    aria-label={`Rate ${starValue} out of 5 stars`}
                                    onMouseEnter={() =>
                                      setHoverScores((prev) => ({
                                        ...prev,
                                        [booking.id]: starValue,
                                      }))
                                    }
                                    onMouseLeave={() =>
                                      setHoverScores((prev) => ({
                                        ...prev,
                                        [booking.id]: 0,
                                      }))
                                    }
                                    onClick={() => handleRate(booking.id, starValue)}
                                    className="p-1 rounded hover:scale-110 transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
                                  >
                                    <Star
                                      className={`w-5 h-5 ${
                                        starValue <= hoverScore
                                          ? 'fill-amber-400 text-amber-500'
                                          : 'text-slate-300 dark:text-slate-600 hover:text-amber-400'
                                      }`}
                                    />
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* Cancellation Confirmation Modal */}
      <Modal
        open={Boolean(cancelTarget)}
        title="Confirm Session Cancellation"
        onClose={() => setCancelTarget(null)}
      >
        {cancelTarget && cancelPreview && (
          <div className="space-y-4">
            <div className="text-sm text-slate-700 dark:text-slate-300 space-y-2">
              <p>
                Are you sure you want to cancel{' '}
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  {cancelTarget.skillTitle}
                </span>{' '}
                with {cancelTarget.mentorName}?
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                Scheduled:{' '}
                {formatTimeRange(cancelTarget.startTime, cancelTarget.endTime)}
              </p>
            </div>

            <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/70 p-4 space-y-1.5 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-slate-600 dark:text-slate-400">
                  Session cost
                </span>
                <span className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                  {cancelTarget.creditsCost} credits
                </span>
              </div>
              <div className="flex items-center justify-between font-semibold">
                <span className="text-slate-800 dark:text-slate-200">
                  Refund preview
                </span>
                <span className="font-mono tabular-nums text-teal-700 dark:text-teal-400">
                  +{cancelPreview.refundAmount}{' '}
                  {cancelPreview.refundAmount === 1 ? 'credit' : 'credits'}
                </span>
              </div>
              <p className="pt-1.5 text-xs text-slate-600 dark:text-slate-400">
                {cancelPreview.isFullRefund
                  ? 'More than 2 hours before start time: 100% full credit refund.'
                  : cancelPreview.alreadyStarted
                    ? 'This session has already started: 50% late-cancellation refund (rounded down) applies.'
                    : 'Less than 2 hours before start time: 50% refund (rounded down) applies.'}
              </p>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setCancelTarget(null)}
                className="px-4 py-2 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                Keep Session
              </button>
              <button
                type="button"
                onClick={handleConfirmCancel}
                className="px-4 py-2 rounded-lg text-sm font-medium bg-rose-600 text-white hover:bg-rose-700 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-600"
              >
                Cancel & Refund {cancelPreview.refundAmount} cr
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
