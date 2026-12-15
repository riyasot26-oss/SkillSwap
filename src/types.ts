export type SkillCategory =
  | 'Programming'
  | 'Design'
  | 'Music'
  | 'Languages'
  | 'Academics'
  | 'Productivity';

export const SKILL_CATEGORIES: SkillCategory[] = [
  'Programming',
  'Design',
  'Music',
  'Languages',
  'Academics',
  'Productivity',
];

export type SkillLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export const SKILL_LEVELS: SkillLevel[] = [
  'Beginner',
  'Intermediate',
  'Advanced',
];

export type SlotDuration = 30 | 60;

export type BookingStatus = 'Booked' | 'Completed' | 'Cancelled';

export type LedgerEntryType = 'Booking' | 'Refund' | 'Earning';

export type NavTab = 'marketplace' | 'wallet' | 'sessions' | 'mentor';

export interface Member {
  id: string;
  name: string;
  focusArea: string;
}

export interface Offer {
  id: string;
  title: string;
  mentorId: string;
  mentorName: string;
  category: SkillCategory;
  level: SkillLevel;
  duration: SlotDuration;
  creditCost: number;
  createdAt: number;
}

export interface TimeSlot {
  id: string;
  offerId: string;
  startTime: number;
  endTime: number;
}

export interface Booking {
  id: string;
  offerId: string;
  slotId: string;
  skillTitle: string;
  mentorId: string;
  mentorName: string;
  learnerId: string;
  learnerName: string;
  startTime: number;
  endTime: number;
  creditsCost: number;
  status: BookingStatus;
  createdAt: number;
  completedAt?: number;
  cancelledAt?: number;
  refundAmount?: number;
}

export interface LedgerEntry {
  id: string;
  memberId: string;
  type: LedgerEntryType;
  amount: number; // Signed: negative for Booking, positive/zero for Refund/Earning
  bookingId: string;
  skillTitle: string;
  timestamp: number;
  note: string;
}

export interface Rating {
  id: string;
  bookingId: string;
  offerId: string;
  mentorId: string;
  learnerId: string;
  score: number; // Integer 1..5
  createdAt: number;
}

export interface AppState {
  members: Member[];
  offers: Offer[];
  slots: TimeSlot[];
  bookings: Booking[];
  ledger: LedgerEntry[];
  ratings: Rating[];
  activeMemberId: string;
  darkMode: boolean;
}

export type EngineResult<T = Record<string, never>> =
  | ({ ok: true; state: AppState } & T)
  | { ok: false; error: string };

export interface LedgerRowWithBalance extends LedgerEntry {
  runningBalance: number;
}

export interface CreditIntegrityReport {
  totalMemberBalances: number;
  activeEscrow: number;
  lateCancelReserve: number;
  expectedTotal: number;
  actualTotal: number;
  isBalanced: boolean;
}

export interface CreateOfferInput {
  title: string;
  category: SkillCategory;
  level: SkillLevel;
  duration: SlotDuration;
  creditCost: number;
  slotStartTimes: number[];
}

export interface MarketplaceFilter {
  search: string;
  category: SkillCategory | 'All';
  level: SkillLevel | 'All';
  sort: 'default' | 'cost-asc' | 'cost-desc' | 'rating-desc';
}
