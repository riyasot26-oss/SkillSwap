# SkillSwap

**Roll No: [2601030113]**

SkillSwap is a peer skill exchange and time-credit platform where students teach skills and learn skills from each other using time credits instead of money. All business rules run through a single pure engine (`src/engine.ts`), and all state persists automatically in `localStorage`.

## Features

- **Demo Member Switcher (No Login Required):** Switch seamlessly between 5 demo members (*Aarav Sharma*, *Diya Patel*, *Kabir Singh*, *Meera Iyer*, *Rohan Das*) via the **Acting as** selector in the navbar. Selected member and dark mode preference persist across refreshes.
- **Skill Marketplace:** Browse 15 seeded offers across 6 categories (*Programming*, *Design*, *Music*, *Languages*, *Academics*, *Productivity*) with combined search, category filter, level filter, and sorting, plus a **Recommended for you** strip and **Top Mentors Leaderboard**.
- **Strict Booking Engine:** Enforces own-offer prevention, slot availability, past-slot rejection, max 3 active bookings per learner, time-overlap conflict detection (back-to-back allowed), and sufficient credit checks in deterministic order.
- **Credit Wallet & Ledger:** Balance is always derived (`10 + sum(ledger entries)`), paired with a **Reconciled ✓** indicator, chronological running balance, CSV export, and a live system-wide credit conservation check.
- **My Sessions & Agenda:** Filter sessions by status (*Booked*, *Completed*, *Cancelled*), view upcoming bookings in a day-grouped **Upcoming Agenda**, cancel with 2-hour full / `<2h` 50% (`Math.floor`) refund previews, and rate completed sessions (1–5 stars, once only).
- **Mentor Desk:** Publish new offers with strict inline and engine validation (no past, duplicate, or overlapping slots), track open/booked slot counts, and mark sessions **Completed** after their start time to receive credit earnings.
- **Reset Demo:** Restore initial relative-time seed data anytime from the navbar confirmation dialog.

## Known Issues

- **Client-side clock & local-only persistence:** All time checks (`Date.now()`) and state storage (`localStorage`) run locally in the browser. Changing the system clock or clearing browser site data resets or alters session timing.
- **Single-browser demo scope:** Because there is no backend server, updates made by one demo member are only visible within the same browser profile.
- **Late-cancellation reserve accounting:** When a session is cancelled less than 2 hours before start time, 50% (rounded down) is refunded to the learner and the mentor receives 0 credits; the forfeited remainder is tracked as a platform late-cancellation reserve so total system credits remain conserved.
