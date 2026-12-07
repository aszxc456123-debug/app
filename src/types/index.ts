export type TabRoute = 'home' | 'history' | 'register' | 'chat' | 'mypage';

export type ItemCategory =
  | '전체'
  | '충전기'
  | '보조배터리'
  | '우산'
  | '전공서적'
  | '계산기'
  | '실습 도구'
  | '노트북'
  | '촬영 장비'
  | '체육용품';

export type ItemStatus = '대여 가능' | '예약 중' | '대여 중';

export type ItemCondition = '거의 새것' | '사용감 적음' | '사용감 있음';

export type RentalStepStatus = '대여 신청' | '승인' | '물품 수령' | '대여 중' | '반납 완료' | '거절';

export type CampusLocation = '7호관' | '종합관' | '도서관 앞' | '학생회관' | '정문' | '후문' | '7호관 앞' | '종합관 앞';

export interface StudentUser {
  id: string;
  nickname: string;
  studentId: string;
  department: string;
  email: string;
  isVerified: boolean;
  isMockUser: boolean;
  mannerScore: number;
  onTimeRate: number;
  warningCount: number;
  completedCount: number;
}

export interface RentalItem {
  id: string;
  ownerId: string;
  ownerNickname: string;
  ownerDepartment: string;
  ownerVerified: boolean;
  ownerMannerScore: number;
  ownerCompletedCount: number;
  title: string;
  tagLabel?: string;
  category: Exclude<ItemCategory, '전체'>;
  condition: ItemCondition;
  description: string;
  rentalConditions: string;
  isFree: boolean;
  dailyPrice: number;
  deposit: number;
  maxDays: number;
  locations: string[];
  primaryLocation: string;
  status: ItemStatus;
  images: string[];
  bookedDates: number[]; // Day numbers in current view month (2026-12) that are unavailable
  isPopular?: boolean;
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  rentalId: string;
  senderId: string;
  senderName: string;
  text: string;
  timestamp: string;
  isSystem?: boolean;
}

export interface RentalRecord {
  id: string;
  itemId: string;
  itemTitle: string;
  itemImage: string;
  dailyPrice: number;
  deposit: number;
  isFree: boolean;
  ownerId: string;
  ownerNickname: string;
  ownerDepartment: string;
  ownerVerified: boolean;
  borrowerId: string;
  borrowerNickname: string;
  borrowerDepartment: string;
  borrowerVerified: boolean;
  startDate: string; // e.g. '2026-12-10'
  endDate: string;   // e.g. '2026-12-12'
  days: number;
  totalRentalFee: number;
  pickupTimeText: string;
  pickupLocation: string;
  status: RentalStepStatus;
  reminderEnabled: boolean;
  extensionRequestedTo?: string;
  extensionStatus?: '대기 중' | '승인됨' | '거절됨';
  paymentNote: string;
  createdAt: string;
  reviewedByBorrower?: boolean;
}

export interface BorrowRequestPost {
  id: string;
  authorId: string;
  authorNickname: string;
  authorDepartment: string;
  title: string;
  category: Exclude<ItemCategory, '전체'>;
  neededLocation: string;
  neededDateRange: string;
  offerText: string;
  description: string;
  createdAt: string;
}

export interface CampusReview {
  id: string;
  authorDepartment: string;
  contextTag: string;
  rating: number;
  comment: string;
  isSample?: boolean;
  createdAt: string;
}

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  timeText: string;
  isRead: boolean;
  rentalId?: string;
  type: 'due_soon' | 'request' | 'extension' | 'system';
}
