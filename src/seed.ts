import {
  AppState,
  Booking,
  LedgerEntry,
  Member,
  Offer,
  Rating,
  TimeSlot,
} from './types';

const MIN = 60 * 1000;
const HOUR = 60 * MIN;

/**
 * Builds a future timestamp relative to today + daysOffset at a specific local hour:minute (9:00 - 20:00).
 */
function futureAt(now: number, daysAhead: number, hour: number, minute: number): number {
  const d = new Date(now);
  d.setDate(d.getDate() + daysAhead);
  d.setHours(hour, minute, 0, 0);
  // Guarantee strictly in the future if daysAhead === 1 and clock edge occurs
  if (d.getTime() <= now + HOUR) {
    d.setDate(d.getDate() + 1);
  }
  return d.getTime();
}

export function createSeedState(now = Date.now()): AppState {
  const members: Member[] = [
    { id: 'mem-aarav', name: 'Aarav Sharma', focusArea: 'Systems & TypeScript' },
    { id: 'mem-diya', name: 'Diya Patel', focusArea: 'Product Design & Figma' },
    { id: 'mem-kabir', name: 'Kabir Singh', focusArea: 'Acoustic Guitar & Audio' },
    { id: 'mem-meera', name: 'Meera Iyer', focusArea: 'Languages & Technical Writing' },
    { id: 'mem-rohan', name: 'Rohan Das', focusArea: 'Applied Math & Productivity' },
  ];

  const offers: Offer[] = [
    // Aarav Sharma (3 offers)
    {
      id: 'OFR-01',
      title: 'TypeScript Patterns & Type Safety',
      mentorId: 'mem-aarav',
      mentorName: 'Aarav Sharma',
      category: 'Programming',
      level: 'Intermediate',
      duration: 60,
      creditCost: 3,
      createdAt: now - 8 * 24 * HOUR,
    },
    {
      id: 'OFR-02',
      title: 'React Performance & Hooks Deep Dive',
      mentorId: 'mem-aarav',
      mentorName: 'Aarav Sharma',
      category: 'Programming',
      level: 'Advanced',
      duration: 60,
      creditCost: 4,
      createdAt: now - 7 * 24 * HOUR,
    },
    {
      id: 'OFR-03',
      title: 'Git Workflows & Clean Code Reviews',
      mentorId: 'mem-aarav',
      mentorName: 'Aarav Sharma',
      category: 'Productivity',
      level: 'Beginner',
      duration: 30,
      creditCost: 2,
      createdAt: now - 6 * 24 * HOUR,
    },

    // Diya Patel (3 offers)
    {
      id: 'OFR-04',
      title: 'Figma Auto-Layout & Component Systems',
      mentorId: 'mem-diya',
      mentorName: 'Diya Patel',
      category: 'Design',
      level: 'Intermediate',
      duration: 60,
      creditCost: 3,
      createdAt: now - 8 * 24 * HOUR,
    },
    {
      id: 'OFR-05',
      title: 'Design Systems & Accessible Color Scales',
      mentorId: 'mem-diya',
      mentorName: 'Diya Patel',
      category: 'Design',
      level: 'Advanced',
      duration: 60,
      creditCost: 5,
      createdAt: now - 7 * 24 * HOUR,
    },
    {
      id: 'OFR-06',
      title: 'Wireframing Rapidly for User Interviews',
      mentorId: 'mem-diya',
      mentorName: 'Diya Patel',
      category: 'Design',
      level: 'Beginner',
      duration: 30,
      creditCost: 2,
      createdAt: now - 5 * 24 * HOUR,
    },

    // Kabir Singh (3 offers)
    {
      id: 'OFR-07',
      title: 'Acoustic Fingerpicking Essentials',
      mentorId: 'mem-kabir',
      mentorName: 'Kabir Singh',
      category: 'Music',
      level: 'Beginner',
      duration: 30,
      creditCost: 2,
      createdAt: now - 8 * 24 * HOUR,
    },
    {
      id: 'OFR-08',
      title: 'Music Theory & Chord Progressions',
      mentorId: 'mem-kabir',
      mentorName: 'Kabir Singh',
      category: 'Music',
      level: 'Intermediate',
      duration: 60,
      creditCost: 3,
      createdAt: now - 6 * 24 * HOUR,
    },
    {
      id: 'OFR-09',
      title: 'Ableton Live Beat Production Basics',
      mentorId: 'mem-kabir',
      mentorName: 'Kabir Singh',
      category: 'Music',
      level: 'Beginner',
      duration: 60,
      creditCost: 3,
      createdAt: now - 5 * 24 * HOUR,
    },

    // Meera Iyer (3 offers)
    {
      id: 'OFR-10',
      title: 'Conversational Spanish for Beginners',
      mentorId: 'mem-meera',
      mentorName: 'Meera Iyer',
      category: 'Languages',
      level: 'Beginner',
      duration: 30,
      creditCost: 1,
      createdAt: now - 7 * 24 * HOUR,
    },
    {
      id: 'OFR-11',
      title: 'Technical Writing & Clear Documentation',
      mentorId: 'mem-meera',
      mentorName: 'Meera Iyer',
      category: 'Languages',
      level: 'Intermediate',
      duration: 60,
      creditCost: 3,
      createdAt: now - 6 * 24 * HOUR,
    },
    {
      id: 'OFR-12',
      title: 'Japanese Hiragana & Travel Phrases',
      mentorId: 'mem-meera',
      mentorName: 'Meera Iyer',
      category: 'Languages',
      level: 'Beginner',
      duration: 30,
      creditCost: 2,
      createdAt: now - 5 * 24 * HOUR,
    },

    // Rohan Das (3 offers)
    {
      id: 'OFR-13',
      title: 'Linear Algebra & Eigenvalues Made Visual',
      mentorId: 'mem-rohan',
      mentorName: 'Rohan Das',
      category: 'Academics',
      level: 'Intermediate',
      duration: 60,
      creditCost: 4,
      createdAt: now - 8 * 24 * HOUR,
    },
    {
      id: 'OFR-14',
      title: 'Probability & Combinatorics Problem Solving',
      mentorId: 'mem-rohan',
      mentorName: 'Rohan Das',
      category: 'Academics',
      level: 'Advanced',
      duration: 60,
      creditCost: 4,
      createdAt: now - 6 * 24 * HOUR,
    },
    {
      id: 'OFR-15',
      title: 'Notion & Time-Blocking for Semester Exams',
      mentorId: 'mem-rohan',
      mentorName: 'Rohan Das',
      category: 'Productivity',
      level: 'Beginner',
      duration: 30,
      creditCost: 1,
      createdAt: now - 5 * 24 * HOUR,
    },
  ];

  // Helper to build slot with exact offer duration
  const makeSlot = (
    id: string,
    offerId: string,
    startTime: number,
    durationMin: 30 | 60,
  ): TimeSlot => ({
    id,
    offerId,
    startTime,
    endTime: startTime + durationMin * MIN,
  });

  // Shared overlapping future window across offers (tomorrow at 14:00)
  const overlapTomorrow14 = futureAt(now, 1, 14, 0);
  // Window starting ~1h 35m from now (for <2h 50% refund & overlap test)
  const in95Min = now + 95 * MIN;
  // Window starting ~1h 30m from now (open slot for <2h booking + cancel test)
  const in90Min = now + 90 * MIN;
  // Window starting ~1h 32m from now (open slot for <2h test)
  const in92Min = now + 92 * MIN;

  const slots: TimeSlot[] = [
    // OFR-01 (60m)
    makeSlot('SLT-01A', 'OFR-01', now - 30 * MIN, 60), // Started 30m ago, Booked by Diya -> Aarav can Mark Completed immediately
    makeSlot('SLT-01B', 'OFR-01', futureAt(now, 1, 10, 0), 60),
    makeSlot('SLT-01C', 'OFR-01', futureAt(now, 3, 14, 0), 60),
    makeSlot('SLT-01D', 'OFR-01', futureAt(now, 5, 16, 0), 60),

    // OFR-02 (60m)
    makeSlot('SLT-02A', 'OFR-02', now - 28 * HOUR, 60), // Completed by Kabir
    makeSlot('SLT-02B', 'OFR-02', now - 96 * HOUR, 60), // Completed by Diya
    makeSlot('SLT-02C', 'OFR-02', overlapTomorrow14, 60), // Overlaps OFR-04 SLT-04B
    makeSlot('SLT-02D', 'OFR-02', futureAt(now, 2, 11, 0), 60),
    makeSlot('SLT-02E', 'OFR-02', futureAt(now, 4, 18, 0), 60),

    // OFR-03 (30m)
    makeSlot('SLT-03A', 'OFR-03', now - 50 * HOUR, 30), // Completed by Meera
    makeSlot('SLT-03B', 'OFR-03', futureAt(now, 2, 15, 30), 30),
    makeSlot('SLT-03C', 'OFR-03', futureAt(now, 4, 10, 0), 30),
    makeSlot('SLT-03D', 'OFR-03', futureAt(now, 6, 17, 0), 30),

    // OFR-04 (60m)
    makeSlot('SLT-04A', 'OFR-04', in95Min, 60), // Booked by Aarav (~1h35m from now, cost 3 -> 50% refund = 1)
    makeSlot('SLT-04B', 'OFR-04', overlapTomorrow14, 60), // Overlaps OFR-02 SLT-02C
    makeSlot('SLT-04C', 'OFR-04', futureAt(now, 3, 11, 0), 60),
    makeSlot('SLT-04D', 'OFR-04', futureAt(now, 5, 15, 0), 60),

    // OFR-05 (60m, cost 5)
    makeSlot('SLT-05A', 'OFR-05', now - 25 * HOUR, 60), // Completed by Aarav (UNRATED so Aarav can rate!)
    makeSlot('SLT-05B', 'OFR-05', futureAt(now, 2, 10, 0), 60),
    makeSlot('SLT-05C', 'OFR-05', futureAt(now, 4, 14, 0), 60),
    makeSlot('SLT-05D', 'OFR-05', futureAt(now, 6, 16, 0), 60),

    // OFR-06 (30m, FULLY BOOKED)
    makeSlot('SLT-06A', 'OFR-06', now - 80 * HOUR, 30), // Past completed by Kabir
    makeSlot('SLT-06B', 'OFR-06', futureAt(now, 1, 16, 0), 30), // Booked by Kabir
    makeSlot('SLT-06C', 'OFR-06', futureAt(now, 2, 17, 30), 30), // Booked by Meera
    makeSlot('SLT-06D', 'OFR-06', futureAt(now, 3, 9, 30), 30), // Booked by Rohan

    // OFR-07 (30m)
    makeSlot('SLT-07A', 'OFR-07', in90Min, 30), // Open slot ~1h30m from now
    makeSlot('SLT-07B', 'OFR-07', now - 45 * HOUR, 30), // Completed by Diya
    makeSlot('SLT-07C', 'OFR-07', futureAt(now, 2, 18, 0), 30),
    makeSlot('SLT-07D', 'OFR-07', futureAt(now, 5, 19, 0), 30),

    // OFR-08 (60m)
    makeSlot('SLT-08A', 'OFR-08', futureAt(now, 1, 18, 0), 60),
    makeSlot('SLT-08B', 'OFR-08', futureAt(now, 3, 17, 0), 60),
    makeSlot('SLT-08C', 'OFR-08', futureAt(now, 6, 11, 0), 60),

    // OFR-09 (60m)
    makeSlot('SLT-09A', 'OFR-09', now - 35 * MIN, 60), // Started 35m ago, Booked by Rohan
    makeSlot('SLT-09B', 'OFR-09', in95Min, 60), // Overlaps Aarav's BK-20261215-0004 (and <2h)
    makeSlot('SLT-09C', 'OFR-09', futureAt(now, 4, 19, 0), 60),
    makeSlot('SLT-09D', 'OFR-09', futureAt(now, 6, 15, 0), 60),

    // OFR-10 (30m)
    makeSlot('SLT-10A', 'OFR-10', now - 30 * HOUR, 30), // Completed by Rohan
    makeSlot('SLT-10B', 'OFR-10', futureAt(now, 1, 12, 0), 30),
    makeSlot('SLT-10C', 'OFR-10', futureAt(now, 3, 18, 30), 30),
    makeSlot('SLT-10D', 'OFR-10', futureAt(now, 5, 9, 30), 30),

    // OFR-11 (60m)
    makeSlot('SLT-11A', 'OFR-11', futureAt(now, 2, 9, 30), 60), // Booked by Aarav (>=2h, cost 3 -> full refund)
    makeSlot('SLT-11B', 'OFR-11', futureAt(now, 4, 11, 0), 60),
    makeSlot('SLT-11C', 'OFR-11', futureAt(now, 6, 14, 0), 60),

    // OFR-12 (30m)
    makeSlot('SLT-12A', 'OFR-12', now - 72 * HOUR, 30), // Completed by Aarav
    makeSlot('SLT-12B', 'OFR-12', futureAt(now, 1, 19, 0), 30),
    makeSlot('SLT-12C', 'OFR-12', futureAt(now, 3, 13, 0), 30),
    makeSlot('SLT-12D', 'OFR-12', futureAt(now, 5, 18, 0), 30),

    // OFR-13 (60m)
    makeSlot('SLT-13A', 'OFR-13', now - 60 * HOUR, 60), // Completed by Diya
    makeSlot('SLT-13B', 'OFR-13', futureAt(now, 1, 11, 0), 60),
    makeSlot('SLT-13C', 'OFR-13', futureAt(now, 3, 16, 0), 60),
    makeSlot('SLT-13D', 'OFR-13', futureAt(now, 5, 10, 0), 60),

    // OFR-14 (60m)
    makeSlot('SLT-14A', 'OFR-14', in92Min, 60), // Open slot ~1h32m from now
    makeSlot('SLT-14B', 'OFR-14', futureAt(now, 2, 14, 0), 60),
    makeSlot('SLT-14C', 'OFR-14', futureAt(now, 4, 16, 0), 60),

    // OFR-15 (30m)
    makeSlot('SLT-15A', 'OFR-15', now - 48 * HOUR, 30), // Completed by Kabir
    makeSlot('SLT-15B', 'OFR-15', futureAt(now, 1, 9, 0), 30),
    makeSlot('SLT-15C', 'OFR-15', futureAt(now, 2, 20, 0), 30),
    makeSlot('SLT-15D', 'OFR-15', futureAt(now, 4, 9, 30), 30),
  ];

  const slotMap = new Map(slots.map((s) => [s.id, s]));
  const offerMap = new Map(offers.map((o) => [o.id, o]));
  const memberMap = new Map(members.map((m) => [m.id, m]));

  const dateTag = (() => {
    const d = new Date(now);
    return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  })();

  const bookings: Booking[] = [];
  const ledger: LedgerEntry[] = [];

  const addSeedBooking = (
    seq: string,
    offerId: string,
    slotId: string,
    learnerId: string,
    status: 'Booked' | 'Completed',
    createdOffsetMs: number,
  ) => {
    const offer = offerMap.get(offerId)!;
    const slot = slotMap.get(slotId)!;
    const learner = memberMap.get(learnerId)!;
    const bookingId = `BK-${dateTag}-${seq}`;
    const createdAt = now - createdOffsetMs;
    const completedAt = status === 'Completed' ? slot.endTime + 5 * MIN : undefined;

    bookings.push({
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
      status,
      createdAt,
      completedAt,
    });

    ledger.push({
      id: `TXN-${dateTag}-D${seq}`,
      memberId: learner.id,
      type: 'Booking',
      amount: -offer.creditCost,
      bookingId,
      skillTitle: offer.title,
      timestamp: createdAt,
      note: `Booked session with ${offer.mentorName}`,
    });

    if (status === 'Completed' && completedAt) {
      ledger.push({
        id: `TXN-${dateTag}-E${seq}`,
        memberId: offer.mentorId,
        type: 'Earning',
        amount: offer.creditCost,
        bookingId,
        skillTitle: offer.title,
        timestamp: completedAt,
        note: `Session taught to ${learner.name}`,
      });
    }
  };

  // Active Booked sessions (7 total -> 18 credits in escrow)
  addSeedBooking('S101', 'OFR-01', 'SLT-01A', 'mem-diya', 'Booked', 3 * HOUR); // Past-start Booked (Aarav mentor desk)
  addSeedBooking('S104', 'OFR-04', 'SLT-04A', 'mem-aarav', 'Booked', 2 * HOUR); // <2h Booked (Aarav)
  addSeedBooking('S106', 'OFR-06', 'SLT-06B', 'mem-kabir', 'Booked', 6 * HOUR); // Fully booked offer slot 1
  addSeedBooking('S107', 'OFR-06', 'SLT-06C', 'mem-meera', 'Booked', 5 * HOUR); // Fully booked offer slot 2
  addSeedBooking('S108', 'OFR-06', 'SLT-06D', 'mem-rohan', 'Booked', 4 * HOUR); // Fully booked offer slot 3
  addSeedBooking('S110', 'OFR-09', 'SLT-09A', 'mem-rohan', 'Booked', 3 * HOUR); // Past-start Booked (Kabir mentor desk)
  addSeedBooking('S112', 'OFR-11', 'SLT-11A', 'mem-aarav', 'Booked', 7 * HOUR); // >=2h Booked (Aarav)

  // Historical Completed sessions (8 total, with matching Booking + Earning ledger entries)
  addSeedBooking('S202', 'OFR-02', 'SLT-02A', 'mem-kabir', 'Completed', 34 * HOUR);
  addSeedBooking('S203', 'OFR-03', 'SLT-03A', 'mem-meera', 'Completed', 54 * HOUR);
  addSeedBooking('S205', 'OFR-05', 'SLT-05A', 'mem-aarav', 'Completed', 30 * HOUR); // Unrated so Aarav can test rating!
  addSeedBooking('S209', 'OFR-07', 'SLT-07B', 'mem-diya', 'Completed', 50 * HOUR);
  addSeedBooking('S211', 'OFR-10', 'SLT-10A', 'mem-rohan', 'Completed', 36 * HOUR);
  addSeedBooking('S213', 'OFR-12', 'SLT-12A', 'mem-aarav', 'Completed', 76 * HOUR);
  addSeedBooking('S214', 'OFR-13', 'SLT-13A', 'mem-diya', 'Completed', 65 * HOUR);
  addSeedBooking('S215', 'OFR-15', 'SLT-15A', 'mem-kabir', 'Completed', 52 * HOUR);
  addSeedBooking('S216', 'OFR-02', 'SLT-02B', 'mem-diya', 'Completed', 100 * HOUR);
  addSeedBooking('S217', 'OFR-06', 'SLT-06A', 'mem-kabir', 'Completed', 84 * HOUR);

  const ratings: Rating[] = [
    {
      id: `RAT-${dateTag}-R202`,
      bookingId: `BK-${dateTag}-S202`,
      offerId: 'OFR-02',
      mentorId: 'mem-aarav',
      learnerId: 'mem-kabir',
      score: 5,
      createdAt: now - 26 * HOUR,
    },
    {
      id: `RAT-${dateTag}-R216`,
      bookingId: `BK-${dateTag}-S216`,
      offerId: 'OFR-02',
      mentorId: 'mem-aarav',
      learnerId: 'mem-diya',
      score: 4,
      createdAt: now - 94 * HOUR,
    },
    {
      id: `RAT-${dateTag}-R203`,
      bookingId: `BK-${dateTag}-S203`,
      offerId: 'OFR-03',
      mentorId: 'mem-aarav',
      learnerId: 'mem-meera',
      score: 4,
      createdAt: now - 48 * HOUR,
    },
    {
      id: `RAT-${dateTag}-R209`,
      bookingId: `BK-${dateTag}-S209`,
      offerId: 'OFR-07',
      mentorId: 'mem-kabir',
      learnerId: 'mem-diya',
      score: 5,
      createdAt: now - 43 * HOUR,
    },
    {
      id: `RAT-${dateTag}-R211`,
      bookingId: `BK-${dateTag}-S211`,
      offerId: 'OFR-10',
      mentorId: 'mem-meera',
      learnerId: 'mem-rohan',
      score: 4,
      createdAt: now - 28 * HOUR,
    },
    {
      id: `RAT-${dateTag}-R213`,
      bookingId: `BK-${dateTag}-S213`,
      offerId: 'OFR-12',
      mentorId: 'mem-meera',
      learnerId: 'mem-aarav',
      score: 5,
      createdAt: now - 70 * HOUR,
    },
    {
      id: `RAT-${dateTag}-R214`,
      bookingId: `BK-${dateTag}-S214`,
      offerId: 'OFR-13',
      mentorId: 'mem-rohan',
      learnerId: 'mem-diya',
      score: 5,
      createdAt: now - 58 * HOUR,
    },
    {
      id: `RAT-${dateTag}-R215`,
      bookingId: `BK-${dateTag}-S215`,
      offerId: 'OFR-15',
      mentorId: 'mem-rohan',
      learnerId: 'mem-kabir',
      score: 4,
      createdAt: now - 46 * HOUR,
    },
    {
      id: `RAT-${dateTag}-R217`,
      bookingId: `BK-${dateTag}-S217`,
      offerId: 'OFR-06',
      mentorId: 'mem-diya',
      learnerId: 'mem-kabir',
      score: 5,
      createdAt: now - 78 * HOUR,
    },
  ];

  return {
    members,
    offers,
    slots,
    bookings,
    ledger,
    ratings,
    activeMemberId: 'mem-aarav',
    darkMode: false,
  };
}
