import { useMemo, useState } from 'react';
import { CheckCircle2, Plus, Star, Trash2 } from 'lucide-react';
import {
  formatDateTime,
  formatTimeRange,
  getActiveBookingForSlot,
  getOfferRatingStats,
  getOpenSlotsForOffer,
} from '../engine';
import {
  AppState,
  Booking,
  CreateOfferInput,
  EngineResult,
  Offer,
  SKILL_CATEGORIES,
  SKILL_LEVELS,
  SkillCategory,
  SkillLevel,
  SlotDuration,
  TimeSlot,
} from '../types';

interface MentorDeskViewProps {
  state: AppState;
  activeMemberId: string;
  onCreateOffer: (
    input: CreateOfferInput,
  ) => EngineResult<{ offer: Offer; slots: TimeSlot[] }>;
  onCompleteBooking: (bookingId: string) => EngineResult<{ booking: Booking }>;
  onToast: (type: 'success' | 'error', message: string) => void;
}

function defaultSlotLocalValue(hoursAhead = 24): string {
  const d = new Date(Date.now() + hoursAhead * 60 * 60 * 1000);
  d.setMinutes(0, 0, 0);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}T${hh}:${min}`;
}

export function MentorDeskView({
  state,
  activeMemberId,
  onCreateOffer,
  onCompleteBooking,
  onToast,
}: MentorDeskViewProps) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<SkillCategory>('Programming');
  const [level, setLevel] = useState<SkillLevel>('Beginner');
  const [duration, setDuration] = useState<SlotDuration>(60);
  const [creditCost, setCreditCost] = useState<string>('2');
  const [slotInputs, setSlotInputs] = useState<string[]>([
    defaultSlotLocalValue(24),
  ]);
  const [formError, setFormError] = useState<string | null>(null);

  const now = Date.now();

  const myOffers = useMemo(() => {
    return state.offers.filter((o) => o.mentorId === activeMemberId);
  }, [state.offers, activeMemberId]);

  const bookingsOnMyOffers = useMemo(() => {
    return state.bookings
      .filter((b) => b.mentorId === activeMemberId)
      .slice()
      .sort((a, b) => a.startTime - b.startTime);
  }, [state.bookings, activeMemberId]);

  const handleAddSlot = () => {
    setFormError(null);
    const nextOffsetHours = 24 * (slotInputs.length + 1);
    setSlotInputs((prev) => [...prev, defaultSlotLocalValue(nextOffsetHours)]);
  };

  const handleRemoveSlot = (index: number) => {
    setFormError(null);
    setSlotInputs((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSlotChange = (index: number, value: string) => {
    setFormError(null);
    setSlotInputs((prev) => prev.map((v, idx) => (idx === index ? value : v)));
  };

  const handleSubmitOffer = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (title.trim().length < 3) {
      setFormError('Skill title is required and must be at least 3 characters.');
      return;
    }

    const parsedCost = Number(creditCost);
    if (!Number.isInteger(parsedCost) || parsedCost < 1 || parsedCost > 5) {
      setFormError('Credit cost must be a whole number between 1 and 5.');
      return;
    }

    if (slotInputs.length === 0) {
      setFormError('Add at least one time slot.');
      return;
    }

    const parsedTimes = slotInputs.map((raw) => {
      if (!raw.trim()) return Number.NaN;
      return new Date(raw).getTime();
    });

    const res = onCreateOffer({
      title,
      category,
      level,
      duration,
      creditCost: parsedCost,
      slotStartTimes: parsedTimes,
    });

    if (!res.ok) {
      setFormError(res.error);
      onToast('error', res.error);
      return;
    }

    setTitle('');
    setCreditCost('2');
    setSlotInputs([defaultSlotLocalValue(24)]);
    setFormError(null);
    onToast(
      'success',
      `Offer "${res.offer.title}" published with ${res.slots.length} slot(s).`,
    );
  };

  const handleComplete = (bookingId: string) => {
    const res = onCompleteBooking(bookingId);
    if (!res.ok) {
      onToast('error', res.error);
      return;
    }
    onToast(
      'success',
      `Session completed! +${res.booking.creditsCost} credits added to your wallet.`,
    );
  };

  return (
    <div className="space-y-10">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
          Mentor Desk
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Publish skill offers, manage your schedule, and earn credits when
          sessions complete.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Create Offer Form */}
        <section
          aria-labelledby="create-offer-heading"
          className="lg:col-span-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6"
        >
          <h2
            id="create-offer-heading"
            className="text-lg font-semibold text-slate-900 dark:text-slate-100"
          >
            Create Offer
          </h2>

          <form onSubmit={handleSubmitOffer} noValidate className="mt-5 space-y-4">
            {formError && (
              <div
                role="alert"
                className="rounded-lg bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 px-3.5 py-2.5 text-sm text-rose-800 dark:text-rose-200"
              >
                {formError}
              </div>
            )}

            <div>
              <label
                htmlFor="offer-title"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Skill Title *
              </label>
              <input
                id="offer-title"
                type="text"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  setFormError(null);
                }}
                placeholder="e.g. Intro to Python Data Analysis"
                className="w-full h-10 px-3 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="offer-category"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Category *
                </label>
                <select
                  id="offer-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as SkillCategory)}
                  className="w-full h-10 px-3 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600"
                >
                  {SKILL_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="offer-level"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Level *
                </label>
                <select
                  id="offer-level"
                  value={level}
                  onChange={(e) => setLevel(e.target.value as SkillLevel)}
                  className="w-full h-10 px-3 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600"
                >
                  {SKILL_LEVELS.map((lvl) => (
                    <option key={lvl} value={lvl}>
                      {lvl}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="offer-duration"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Duration *
                </label>
                <select
                  id="offer-duration"
                  value={duration}
                  onChange={(e) =>
                    setDuration(Number(e.target.value) as SlotDuration)
                  }
                  className="w-full h-10 px-3 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600"
                >
                  <option value={30}>30 minutes</option>
                  <option value={60}>60 minutes</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="offer-cost"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Credit Cost (1–5) *
                </label>
                <input
                  id="offer-cost"
                  type="number"
                  min={1}
                  max={5}
                  step={1}
                  value={creditCost}
                  onChange={(e) => {
                    setCreditCost(e.target.value);
                    setFormError(null);
                  }}
                  className="w-full h-10 px-3 text-sm font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>
            </div>

            <div className="space-y-2.5 pt-1">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Time Slots * ({slotInputs.length})
                </span>
                <button
                  type="button"
                  onClick={handleAddSlot}
                  className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 dark:text-teal-400 hover:underline"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add slot
                </button>
              </div>

              {slotInputs.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400 py-2">
                  No slots added yet. Click &ldquo;Add slot&rdquo; to schedule one.
                </p>
              ) : (
                <div className="space-y-2">
                  {slotInputs.map((slotVal, index) => (
                    <div key={index} className="flex items-center gap-2">
                      <input
                        type="datetime-local"
                        aria-label={`Time slot ${index + 1}`}
                        value={slotVal}
                        onChange={(e) => handleSlotChange(index, e.target.value)}
                        className="flex-1 h-10 px-3 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveSlot(index)}
                        aria-label={`Remove slot ${index + 1}`}
                        className="h-10 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-rose-600 hover:border-rose-200 dark:text-slate-400 dark:hover:text-rose-400 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <button
              type="submit"
              className="w-full py-2.5 px-4 rounded-lg text-sm font-medium bg-teal-700 text-white hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
            >
              Publish Offer
            </button>
          </form>
        </section>

        {/* My Offers List */}
        <section
          aria-labelledby="my-offers-heading"
          className="lg:col-span-7 space-y-4"
        >
          <h2
            id="my-offers-heading"
            className="text-lg font-semibold text-slate-900 dark:text-slate-100"
          >
            My Offers ({myOffers.length})
          </h2>

          {myOffers.length === 0 ? (
            <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-8 text-center">
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                You have not created any offers yet
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Use the Create Offer form to publish your first skill session.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {myOffers.map((offer) => {
                const openCount = getOpenSlotsForOffer(state, offer.id, now).length;
                const offerSlots = state.slots.filter((s) => s.offerId === offer.id);
                const bookedCount = offerSlots.filter((s) =>
                  Boolean(getActiveBookingForSlot(state, s.id)),
                ).length;
                const rating = getOfferRatingStats(state, offer.id);

                return (
                  <div
                    key={offer.id}
                    className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {offer.category} · {offer.level} · {offer.duration} min ·{' '}
                        <span className="font-mono font-medium text-slate-800 dark:text-slate-200">
                          {offer.creditCost} cr
                        </span>
                      </div>
                      <h3 className="mt-1 text-base font-semibold text-slate-900 dark:text-slate-100">
                        {offer.title}
                      </h3>
                      <div className="mt-1.5 flex items-center gap-3 text-xs text-slate-600 dark:text-slate-400 tabular-nums">
                        <span>{openCount} open slots</span>
                        <span aria-hidden="true">·</span>
                        <span>{bookedCount} currently booked</span>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1">
                          {rating.count > 0 ? (
                            <>
                              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                              {rating.average.toFixed(1)} ({rating.count})
                            </>
                          ) : (
                            'No ratings yet'
                          )}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Bookings on My Offers */}
      <section aria-labelledby="mentor-bookings-heading">
        <div className="flex items-center justify-between mb-4">
          <h2
            id="mentor-bookings-heading"
            className="text-lg font-semibold text-slate-900 dark:text-slate-100"
          >
            Bookings on My Offers ({bookingsOnMyOffers.length})
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Sorted by start time ascending
          </span>
        </div>

        {bookingsOnMyOffers.length === 0 ? (
          <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-10 text-center">
            <p className="text-base font-medium text-slate-900 dark:text-slate-100">
              No bookings on your offers yet
            </p>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              When learners book one of your time slots, it will appear here.
            </p>
          </div>
        ) : (
          <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
            {/* Desktop table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
                    <th className="py-3.5 px-5">Booking ID</th>
                    <th className="py-3.5 px-5">Learner</th>
                    <th className="py-3.5 px-5">Skill</th>
                    <th className="py-3.5 px-5">Start Time</th>
                    <th className="py-3.5 px-5 text-right">Credits</th>
                    <th className="py-3.5 px-5">Status</th>
                    <th className="py-3.5 px-5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-sm">
                  {bookingsOnMyOffers.map((b) => {
                    const hasStarted = now >= b.startTime;
                    const canComplete = b.status === 'Booked' && hasStarted;

                    return (
                      <tr
                        key={b.id}
                        className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="py-3.5 px-5 font-mono text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap">
                          {b.id}
                        </td>
                        <td className="py-3.5 px-5 font-medium text-slate-900 dark:text-slate-100">
                          {b.learnerName}
                        </td>
                        <td className="py-3.5 px-5 text-slate-700 dark:text-slate-300">
                          {b.skillTitle}
                        </td>
                        <td className="py-3.5 px-5 tabular-nums text-slate-600 dark:text-slate-400 whitespace-nowrap">
                          {formatTimeRange(b.startTime, b.endTime)}
                        </td>
                        <td className="py-3.5 px-5 text-right font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100">
                          {b.creditsCost} cr
                        </td>
                        <td className="py-3.5 px-5 whitespace-nowrap">
                          <span
                            className={`rounded-md px-2 py-0.5 text-xs font-medium border ${
                              b.status === 'Booked'
                                ? 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/70'
                                : b.status === 'Completed'
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/70'
                                  : 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700'
                            }`}
                          >
                            {b.status}
                          </span>
                        </td>
                        <td className="py-3.5 px-5 text-right whitespace-nowrap">
                          {b.status === 'Booked' ? (
                            <div className="inline-flex flex-col items-end gap-1">
                              <button
                                type="button"
                                disabled={!canComplete}
                                title={
                                  canComplete
                                    ? 'Mark session as completed and receive credits'
                                    : 'You can mark a session completed only after its start time.'
                                }
                                onClick={() => handleComplete(b.id)}
                                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 ${
                                  canComplete
                                    ? 'bg-teal-700 text-white hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500'
                                    : 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed dark:bg-slate-800/60 dark:text-slate-500 dark:border-slate-800'
                                }`}
                              >
                                Mark Completed
                              </button>
                              {!hasStarted && (
                                <span className="text-[11px] text-slate-400 dark:text-slate-500">
                                  Unlocks at {formatDateTime(b.startTime)}
                                </span>
                              )}
                            </div>
                          ) : b.status === 'Completed' ? (
                            <span className="inline-flex items-center gap-1 text-xs text-emerald-700 dark:text-emerald-400 font-medium">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Credited
                            </span>
                          ) : (
                            <span className="text-xs text-slate-400">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile card list */}
            <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-800">
              {bookingsOnMyOffers.map((b) => {
                const hasStarted = now >= b.startTime;
                const canComplete = b.status === 'Booked' && hasStarted;
                return (
                  <div key={b.id} className="p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
                          {b.id} · {b.status}
                        </div>
                        <div className="font-semibold text-sm text-slate-900 dark:text-slate-100 mt-0.5">
                          {b.skillTitle}
                        </div>
                        <div className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                          Learner: {b.learnerName} · {b.creditsCost} cr
                        </div>
                      </div>
                    </div>
                    <div className="text-xs tabular-nums text-slate-500 dark:text-slate-400">
                      {formatTimeRange(b.startTime, b.endTime)}
                    </div>
                    {b.status === 'Booked' && (
                      <div className="pt-1 flex items-center justify-between gap-2">
                        <button
                          type="button"
                          disabled={!canComplete}
                          onClick={() => handleComplete(b.id)}
                          className={`px-3.5 py-2 rounded-lg text-xs font-medium ${
                            canComplete
                              ? 'bg-teal-700 text-white hover:bg-teal-800 dark:bg-teal-600'
                              : 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed dark:bg-slate-800 dark:text-slate-500 dark:border-slate-700'
                          }`}
                        >
                          Mark Completed
                        </button>
                        {!hasStarted && (
                          <span className="text-[11px] text-slate-400">
                            Available after start
                          </span>
                        )}
                      </div>
                    )}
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
