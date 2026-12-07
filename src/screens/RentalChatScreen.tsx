import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  Check,
  CheckCircle2,
  ChevronLeft,
  Clock,
  MoreVertical,
  Plus,
  Send,
  Star,
  User,
  X,
} from 'lucide-react';
import { ItemImage } from '../components/ItemImage';
import type { ChatMessage, RentalRecord, RentalStepStatus, StudentUser } from '../types';

interface RentalChatScreenProps {
  rental: RentalRecord;
  currentUser: StudentUser;
  messages: ChatMessage[];
  onBack: () => void;
  onSendMessage: (rentalId: string, text: string) => void | Promise<boolean>;
  onUpdateStatus: (rentalId: string, nextStatus: RentalStepStatus) => void | Promise<boolean>;
  onUpdatePickup: (rentalId: string, pickupTimeText: string, pickupLocation: string) => void | Promise<boolean>;
  onToggleReminder: (rentalId: string) => void | Promise<void>;
  onRequestExtension: (rentalId: string, newEndDate: string) => void | Promise<boolean>;
  onRespondExtension: (rentalId: string, approved: boolean) => void | Promise<void>;
  onSubmitReview: (rentalId: string, rating: number, comment: string) => void | Promise<boolean>;
  onShowToast: (msg: string) => void;
}

const CAMPUS_MEET_LOCATIONS = [
  '인하공전 7호관 1층 로비',
  '인하공전 도서관 앞',
  '인하공전 학생회관',
  '인하공전 종합관 로비',
  '인하공전 정문 앞',
  '인하공전 후문 앞',
];

export const RentalChatScreen: React.FC<RentalChatScreenProps> = ({
  rental,
  currentUser,
  messages,
  onBack,
  onSendMessage,
  onUpdateStatus,
  onUpdatePickup,
  onToggleReminder,
  onRequestExtension,
  onRespondExtension,
  onSubmitReview,
  onShowToast,
}) => {
  const [messageInput, setMessageInput] = useState('');
  const [showLocationModal, setShowLocationModal] = useState(false);
  const [showExtensionModal, setShowExtensionModal] = useState(false);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);

  const [editLocation, setEditLocation] = useState(rental.pickupLocation);
  const [editTime, setEditTime] = useState(rental.pickupTimeText);
  const [extensionDate, setExtensionDate] = useState('2026-12-13');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');

  const isOwner = currentUser.id === rental.ownerId;
  const partnerName = isOwner ? rental.borrowerNickname : rental.ownerNickname;
  const partnerDept = isOwner ? rental.borrowerDepartment : rental.ownerDepartment;
  const partnerVerified = isOwner ? rental.borrowerVerified : rental.ownerVerified;

  // Map 5 workflow statuses onto the 6-circle visual stepper from PNG 5
  const stepIndex = useMemo(() => {
    switch (rental.status) {
      case '대여 신청':
        return 1;
      case '승인':
        return 2;
      case '물품 수령':
        return 3;
      case '대여 중':
        return 4;
      case '반납 완료':
        return 6;
      case '거절':
        return 0;
    }
  }, [rental.status]);

  const stepperItems = [
    { num: 1, label: '신청' },
    { num: 2, label: '승인' },
    { num: 3, label: '수령' },
    { num: 4, label: '대여 중' },
    { num: 5, label: '반납' },
    { num: 6, label: '완료' },
  ];

  // Calculate countdown text
  const countdownInfo = useMemo(() => {
    if (rental.status === '반납 완료') {
      return { text: '반납이 정상적으로 완료되었습니다', isDueSoon: false };
    }
    if (rental.status === '거절') {
      return { text: '대여 신청이 거절되었습니다', isDueSoon: false };
    }
    if (rental.id === 'rental-calc-active' && rental.status === '대여 중') {
      return { text: '반납 예정일까지 18시간 30분 남음', isDueSoon: true };
    }

    const endMs = new Date(`${rental.endDate}T18:00:00`).getTime();
    const nowMs = new Date('2026-12-07T03:52:00').getTime();
    const diffMs = endMs - nowMs;
    if (diffMs <= 0) {
      return { text: '반납 기한 임박 · 오늘 18:00까지 반납', isDueSoon: true };
    }
    const totalHours = Math.floor(diffMs / (1000 * 60 * 60));
    const days = Math.floor(totalHours / 24);
    const hours = totalHours % 24;
    if (days >= 1) {
      return {
        text: `반납 예정일까지 D-${days} (${hours}시간 남음)`,
        isDueSoon: days <= 1,
      };
    }
    return { text: `반납 예정일까지 ${totalHours}시간 30분 남음`, isDueSoon: true };
  }, [rental.endDate, rental.id, rental.status]);

  const formatShortRange = (start: string, end: string) => {
    const s = start.slice(5).replace('-', '/');
    const e = end.slice(5).replace('-', '/');
    return `${s} ~ ${e}`;
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!messageInput.trim()) return;
    const ok = await onSendMessage(rental.id, messageInput.trim());
    if (ok !== false) {
      setMessageInput('');
    }
  };

  const handleSaveLocation = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await onUpdatePickup(
      rental.id,
      editTime.trim() || rental.pickupTimeText,
      editLocation
    );
    if (ok !== false) {
      setShowLocationModal(false);
    }
  };

  const handleSendExtension = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await onRequestExtension(rental.id, extensionDate);
    if (ok !== false) {
      setShowExtensionModal(false);
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await onSubmitReview(
      rental.id,
      reviewRating,
      reviewComment.trim() || '시간 약속을 잘 지키고 친절하게 거래했습니다!'
    );
    if (ok !== false) {
      setShowReviewModal(false);
    }
  };

  const getStatusBannerInfo = () => {
    const range = formatShortRange(rental.startDate, rental.endDate);
    switch (rental.status) {
      case '대여 신청':
        return {
          text: `대여 신청이 접수되었습니다 (${range})`,
          badge: '승인 대기',
          badgeColor: 'bg-[#EFF4FF] text-[#1D56F0]',
        };
      case '승인':
        return {
          text: `대여 신청이 수락되었습니다 (${range})`,
          badge: '승인 완료',
          badgeColor: 'bg-[#C8F7DC] text-[#057A55]',
        };
      case '물품 수령':
      case '대여 중':
        return {
          text: `대여 신청이 수락되었습니다 (${range})`,
          badge: '승인 완료',
          badgeColor: 'bg-[#C8F7DC] text-[#057A55]',
        };
      case '반납 완료':
        return {
          text: `반납 및 상태 확인이 완료되었습니다 (${range})`,
          badge: '반납 완료',
          badgeColor: 'bg-[#C8F7DC] text-[#057A55]',
        };
      case '거절':
        return {
          text: `대여 신청이 거절되었습니다 (${range})`,
          badge: '신청 거절',
          badgeColor: 'bg-[#FEE2E2] text-[#B91C1C]',
        };
    }
  };

  const bannerInfo = getStatusBannerInfo();

  return (
    <div className="flex flex-col h-[calc(100dvh-76px)] md:h-[calc(100dvh-64px)] lg:py-5 lg:px-8 w-full max-w-[1280px] mx-auto bg-[#F4F6FA] relative">
      <div className="flex flex-col lg:grid lg:grid-cols-12 flex-1 min-h-0 bg-[#F4F6FA] lg:bg-white lg:rounded-2xl lg:border lg:border-[#ECEFF4] lg:overflow-hidden lg:shadow-xs">
        {/* Left / Top Column: Header + Stepper + Countdown + Status & Pickup Cards on lg: */}
        <div className="lg:col-span-5 lg:border-r lg:border-[#ECEFF4] lg:bg-white lg:flex lg:flex-col lg:overflow-y-auto shrink-0">
          {/* Top Partner Header */}
          <header className="bg-white h-[52px] px-3 md:px-4 flex items-center justify-between border-b border-[#ECEFF4] shrink-0 relative">
            <div className="flex items-center gap-1.5 min-w-0">
              <button
                type="button"
                onClick={onBack}
                aria-label="목록으로"
                className="p-1.5 text-[#111827] cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <span className="text-[14.5px] font-extrabold text-[#111827] truncate">
                {partnerName} · {partnerDept}
              </span>
              {partnerVerified && (
                <span className="inline-flex items-center gap-0.5 bg-[#C8F7DC] text-[#057A55] text-[10.5px] font-bold px-2 py-0.5 rounded-full shrink-0">
                  <CheckCircle2 className="w-3 h-3" />
                  재학생 인증
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowMoreMenu((v) => !v)}
              aria-label="더보기"
              className="p-1.5 text-[#4E5968] cursor-pointer"
            >
              <MoreVertical className="w-5 h-5" />
            </button>

            {showMoreMenu && (
              <div className="absolute right-3 top-12 w-52 bg-white rounded-2xl shadow-xl border border-[#E5E8EB] py-1.5 z-40">
                <div className="px-3.5 py-2 border-b border-[#F3F5F9]">
                  <p className="text-[11px] text-[#6B7280]">{rental.paymentNote}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShowMoreMenu(false);
                    if (rental.status !== '반납 완료') {
                      onShowToast('반납이 완료되기 전까지 대여 내역은 삭제할 수 없습니다.');
                    } else {
                      onShowToast('반납 완료된 기록은 마이페이지 내역에 안전하게 보관됩니다.');
                    }
                  }}
                  className="w-full text-left px-3.5 py-2.5 text-[12.5px] text-[#374151] hover:bg-[#F9FAFB] cursor-pointer"
                >
                  대여 내역 삭제 안내
                </button>
              </div>
            )}
          </header>

          {/* Item Summary + Stepper + Countdown */}
          <div className="bg-white px-4 pt-3 pb-3.5 border-b border-[#ECEFF4] shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl overflow-hidden bg-[#F3F5F9] border border-[#ECEFF4] shrink-0">
            <ItemImage
              src={rental.itemImage}
              alt={rental.itemTitle}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="text-[14.5px] font-extrabold text-[#111827] truncate">
              {rental.itemTitle}
            </h2>
            <p className="text-[12px] text-[#6B7280] tabular-nums">
              {rental.isFree
                ? '무료 대여 · 보증금 없음'
                : `${rental.dailyPrice.toLocaleString()}원/일 · 보증금 ${rental.deposit.toLocaleString()}원`}
            </p>
          </div>
        </div>

        {/* 6-Circle Stepper */}
        <div className="mt-3.5 grid grid-cols-6 items-start text-center relative">
          {stepperItems.map((step) => {
            const isDone =
              rental.status === '반납 완료'
                ? true
                : step.num < stepIndex;
            const isActive =
              rental.status !== '반납 완료' && step.num === stepIndex;

            return (
              <div key={step.num} className="flex flex-col items-center gap-1 z-10">
                <div
                  className={`w-7 h-7 rounded-full flex items-center justify-center text-[11.5px] font-bold transition-colors ${
                    isDone
                      ? 'bg-[#10B981] text-white'
                      : isActive
                      ? 'bg-[#1D56F0] text-white ring-4 ring-[#DBEAFE]'
                      : 'bg-[#F3F4F6] text-[#9CA3AF] border border-[#E5E7EB]'
                  }`}
                >
                  {isDone ? (
                    <Check className="w-4 h-4" strokeWidth={3} />
                  ) : isActive ? (
                    <span className="w-2.5 h-2.5 rounded-full bg-white" />
                  ) : (
                    step.num
                  )}
                </div>
                <span
                  className={`text-[10.5px] font-bold whitespace-nowrap ${
                    isActive
                      ? 'text-[#1D56F0]'
                      : isDone
                      ? 'text-[#111827]'
                      : 'text-[#8B95A1]'
                  }`}
                >
                  {step.label}
                </span>
              </div>
            );
          })}
        </div>

        {/* Countdown + Alert Pill */}
        <div className="mt-3 bg-[#EFF4FF] rounded-xl px-3 py-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <Clock className="w-4 h-4 text-[#1D56F0] shrink-0" />
            <span className="text-[12px] font-extrabold text-[#1E3A8A] truncate tabular-nums">
              {countdownInfo.text}
            </span>
          </div>
          <button
            type="button"
            onClick={() => onToggleReminder(rental.id)}
            className={`px-2.5 py-1 rounded-full text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              rental.reminderEnabled
                ? 'bg-[#C8F7DC] text-[#057A55]'
                : 'bg-[#E5E7EB] text-[#4B5563]'
            }`}
          >
            {rental.reminderEnabled ? '반납 알림 ON' : '반납 알림 OFF'}
          </button>
        </div>

        {/* In-App Due Soon Notification Banner */}
        {rental.reminderEnabled && countdownInfo.isDueSoon && rental.status === '대여 중' && (
          <div className="mt-2 bg-[#FFFBEB] border border-[#FDE68A] rounded-xl px-3 py-2 flex items-center gap-2 text-[11.5px] text-[#92400E]">
            <Bell className="w-3.5 h-3.5 text-[#D97706] shrink-0" />
            <span>반납 예정일이 가까워졌습니다. 정시 반납 시 캠퍼스 신뢰도가 상승합니다!</span>
          </div>
        )}
          </div>

          {/* Desktop-only left-panel management summary cards */}
          <div className="hidden lg:block p-4 space-y-3 bg-[#FAFBFD] flex-1">
            <div className="bg-white rounded-2xl p-3.5 border border-[#ECEFF4] space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <div
                    className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
                      rental.status === '거절' ? 'bg-[#EF4444]' : 'bg-[#10B981]'
                    }`}
                  >
                    {rental.status === '거절' ? (
                      <X className="w-3 h-3 text-white" />
                    ) : (
                      <Check className="w-3 h-3 text-white" strokeWidth={3} />
                    )}
                  </div>
                  <span className="text-[12.5px] font-bold text-[#111827] truncate">
                    {bannerInfo.text}
                  </span>
                </div>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold whitespace-nowrap shrink-0 ${bannerInfo.badgeColor}`}
                >
                  {bannerInfo.badge}
                </span>
              </div>

              {rental.status === '대여 신청' && isOwner && (
                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => onUpdateStatus(rental.id, '승인')}
                    className="flex-1 h-9 rounded-xl bg-[#1D56F0] text-white text-[12.5px] font-bold cursor-pointer"
                  >
                    대여 신청 승인
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdateStatus(rental.id, '거절')}
                    className="flex-1 h-9 rounded-xl bg-[#F3F4F6] text-[#4B5563] text-[12.5px] font-bold cursor-pointer"
                  >
                    거절하기
                  </button>
                </div>
              )}
            </div>

            <div className="bg-white rounded-2xl p-3.5 border border-[#ECEFF4] flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[12.5px] font-extrabold text-[#1D56F0]">
                  수령 시간 및 장소 약속
                </p>
                <p className="text-[12.5px] text-[#191F28] font-medium mt-0.5 leading-[1.4]">
                  {rental.pickupTimeText} · {rental.pickupLocation}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowLocationModal(true)}
                className="px-3 py-1.5 rounded-full border border-[#D1D5DB] text-[11.5px] font-bold text-[#374151] hover:bg-[#F9FAFB] whitespace-nowrap shrink-0 cursor-pointer"
              >
                장소 변경
              </button>
            </div>

            {rental.status !== '반납 완료' && rental.status !== '거절' && (
              <div className="bg-white rounded-2xl p-3.5 border border-[#ECEFF4] space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[12px] text-[#4E5968] font-medium">
                    {rental.extensionRequestedTo
                      ? `연장 요청: ${rental.extensionRequestedTo}까지 (${rental.extensionStatus})`
                      : '대여 기간 연장 요청이 필요하신가요?'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowExtensionModal(true)}
                    className="px-3 py-1.5 rounded-full border border-[#1D56F0] text-[#1D56F0] text-[11.5px] font-bold whitespace-nowrap shrink-0 hover:bg-[#EFF4FF] cursor-pointer"
                  >
                    연장 요청
                  </button>
                </div>

                {rental.extensionStatus === '대기 중' && isOwner && (
                  <div className="flex gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => onRespondExtension(rental.id, true)}
                      className="flex-1 h-8 rounded-lg bg-[#1D56F0] text-white text-[12px] font-bold cursor-pointer"
                    >
                      연장 승인
                    </button>
                    <button
                      type="button"
                      onClick={() => onRespondExtension(rental.id, false)}
                      className="flex-1 h-8 rounded-lg bg-[#F3F4F6] text-[#4B5563] text-[12px] font-bold cursor-pointer"
                    >
                      연장 거절
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right / Main Chat Column */}
        <div className="lg:col-span-7 flex flex-col flex-1 min-h-0 bg-[#F4F6FA]">
          {/* Chat & Action Cards Scroll Area */}
          <div className="flex-1 overflow-y-auto no-scrollbar px-4 py-3.5 space-y-3">
            {/* Mobile Approval Status Card */}
            <div className="lg:hidden bg-white rounded-2xl p-3.5 border border-[#ECEFF4] space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div
                className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
                  rental.status === '거절' ? 'bg-[#EF4444]' : 'bg-[#10B981]'
                }`}
              >
                {rental.status === '거절' ? (
                  <X className="w-3 h-3 text-white" />
                ) : (
                  <Check className="w-3 h-3 text-white" strokeWidth={3} />
                )}
              </div>
              <span className="text-[12.5px] font-bold text-[#111827] truncate">
                {bannerInfo.text}
              </span>
            </div>
            <span
              className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold whitespace-nowrap shrink-0 ${bannerInfo.badgeColor}`}
            >
              {bannerInfo.badge}
            </span>
          </div>

          {rental.status === '대여 신청' && isOwner && (
            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => onUpdateStatus(rental.id, '승인')}
                className="flex-1 h-9 rounded-xl bg-[#1D56F0] text-white text-[12.5px] font-bold cursor-pointer"
              >
                대여 신청 승인
              </button>
              <button
                type="button"
                onClick={() => onUpdateStatus(rental.id, '거절')}
                className="flex-1 h-9 rounded-xl bg-[#F3F4F6] text-[#4B5563] text-[12.5px] font-bold cursor-pointer"
              >
                거절하기
              </button>
            </div>
          )}
        </div>

        {/* Mobile Pickup Time & Location Card */}
        <div className="lg:hidden bg-white rounded-2xl p-3.5 border border-[#ECEFF4] flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[12.5px] font-extrabold text-[#1D56F0]">
              수령 시간 및 장소 약속
            </p>
            <p className="text-[12.5px] text-[#191F28] font-medium mt-0.5 leading-[1.4]">
              {rental.pickupTimeText} · {rental.pickupLocation}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowLocationModal(true)}
            className="px-3 py-1.5 rounded-full border border-[#D1D5DB] text-[11.5px] font-bold text-[#374151] hover:bg-[#F9FAFB] whitespace-nowrap shrink-0 cursor-pointer"
          >
            장소 변경
          </button>
        </div>

        {/* Chat Bubbles */}
        <div className="space-y-3 py-1">
          {messages.map((msg) => {
            if (msg.isSystem) {
              return (
                <div key={msg.id} className="flex justify-center">
                  <span className="px-3 py-1 rounded-full bg-[#E5E7EB]/70 text-[11px] font-medium text-[#4B5563]">
                    {msg.text}
                  </span>
                </div>
              );
            }

            const isMine = msg.senderId === currentUser.id;
            if (isMine) {
              return (
                <div key={msg.id} className="flex items-end justify-end gap-1.5">
                  <span className="text-[10.5px] text-[#8B95A1] tabular-nums">
                    {msg.timestamp}
                  </span>
                  <div className="max-w-[75%] bg-[#1D56F0] text-white rounded-2xl rounded-br-sm px-3.5 py-2.5 text-[13px] leading-[1.45] shadow-2xs">
                    {msg.text}
                  </div>
                </div>
              );
            }

            return (
              <div key={msg.id} className="flex items-end gap-2">
                <div className="w-8 h-8 rounded-full bg-[#DCE6F7] flex items-center justify-center shrink-0 mb-1">
                  <User className="w-4 h-4 text-[#7A94BD]" />
                </div>
                <div className="max-w-[72%] bg-white text-[#111827] rounded-2xl rounded-bl-sm px-3.5 py-2.5 text-[13px] leading-[1.45] border border-[#ECEFF4]">
                  {msg.text}
                </div>
                <span className="text-[10.5px] text-[#8B95A1] tabular-nums">
                  {msg.timestamp}
                </span>
              </div>
            );
          })}
        </div>

        {/* Mobile Extension Request Card */}
        {rental.status !== '반납 완료' && rental.status !== '거절' && (
          <div className="lg:hidden bg-white rounded-2xl p-3.5 border border-[#ECEFF4] space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12px] text-[#4E5968] font-medium">
                {rental.extensionRequestedTo
                  ? `연장 요청: ${rental.extensionRequestedTo}까지 (${rental.extensionStatus})`
                  : '대여 기간 연장 요청이 필요하신가요?'}
              </span>
              <button
                type="button"
                onClick={() => setShowExtensionModal(true)}
                className="px-3 py-1.5 rounded-full border border-[#1D56F0] text-[#1D56F0] text-[11.5px] font-bold whitespace-nowrap shrink-0 hover:bg-[#EFF4FF] cursor-pointer"
              >
                대여 기간 연장 요청
              </button>
            </div>

            {rental.extensionStatus === '대기 중' && isOwner && (
              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => onRespondExtension(rental.id, true)}
                  className="flex-1 h-8 rounded-lg bg-[#1D56F0] text-white text-[12px] font-bold cursor-pointer"
                >
                  연장 승인
                </button>
                <button
                  type="button"
                  onClick={() => onRespondExtension(rental.id, false)}
                  className="flex-1 h-8 rounded-lg bg-[#F3F4F6] text-[#4B5563] text-[12px] font-bold cursor-pointer"
                >
                  연장 거절
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Bottom Action Pills & Chat Input */}
      <div className="bg-white border-t border-[#ECEFF4] px-3 pt-2.5 pb-2.5 space-y-2 shrink-0">
        {/* Status Action Pills matching PNG 5 */}
        <div className="flex items-center gap-1.5">
          {rental.status === '대여 신청' && (
            <>
              <span className="px-3 py-1.5 rounded-full bg-[#F3F4F6] text-[#6B7280] text-[11.5px] font-bold">
                {isOwner ? '승인 필요' : '승인 대기 중'}
              </span>
              {isOwner && (
                <button
                  type="button"
                  onClick={() => onUpdateStatus(rental.id, '승인')}
                  className="flex-1 py-1.5 rounded-full bg-[#1D56F0] text-white text-[11.5px] font-bold cursor-pointer"
                >
                  대여 승인하기
                </button>
              )}
            </>
          )}

          {rental.status === '승인' && (
            <>
              <button
                type="button"
                onClick={() => onUpdateStatus(rental.id, '물품 수령')}
                className="flex-1 py-1.5 rounded-full bg-[#1D56F0] text-white text-[11.5px] font-bold cursor-pointer"
              >
                물품 수령 확인
              </button>
              <button
                type="button"
                onClick={() => setShowExtensionModal(true)}
                className="flex-1 py-1.5 rounded-full border border-[#1D56F0] text-[#1D56F0] text-[11.5px] font-bold cursor-pointer"
              >
                대여 기간 연장 요청
              </button>
            </>
          )}

          {(rental.status === '물품 수령' || rental.status === '대여 중') && (
            <>
              <button
                type="button"
                onClick={() => {
                  if (rental.status === '물품 수령') {
                    onUpdateStatus(rental.id, '대여 중');
                  } else {
                    onShowToast('이미 물품 수령이 확인되어 대여 중 상태입니다.');
                  }
                }}
                className="px-2.5 py-1.5 rounded-full bg-[#F3F4F6] text-[#6B7280] text-[11.5px] font-bold whitespace-nowrap cursor-pointer"
              >
                수령 확인 완료
              </button>
              <button
                type="button"
                onClick={() => setShowExtensionModal(true)}
                className="flex-1 py-1.5 rounded-full border border-[#1D56F0] text-[#1D56F0] text-[11.5px] font-bold whitespace-nowrap cursor-pointer"
              >
                대여 기간 연장 요청
              </button>
              <button
                type="button"
                onClick={() => onUpdateStatus(rental.id, '반납 완료')}
                className="px-3.5 py-1.5 rounded-full bg-[#1D56F0] text-white text-[11.5px] font-bold whitespace-nowrap cursor-pointer"
              >
                반납 완료
              </button>
            </>
          )}

          {rental.status === '반납 완료' && (
            <div className="w-full flex items-center justify-between gap-2">
              <span className="text-[12px] font-bold text-[#059669]">
                ✓ 반납 완료 (물품이 다시 대여 가능 상태가 되었습니다)
              </span>
              {!rental.reviewedByBorrower && (
                <button
                  type="button"
                  onClick={() => setShowReviewModal(true)}
                  className="px-3 py-1.5 rounded-full bg-[#1D56F0] text-white text-[11.5px] font-bold shrink-0 cursor-pointer"
                >
                  후기 남기기
                </button>
              )}
            </div>
          )}
        </div>

        {/* Message Input Bar */}
        <form onSubmit={handleSend} className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMessageInput('7호관 1층 로비 도착했습니다!')}
            aria-label="빠른 메시지 입력"
            className="w-9 h-9 rounded-full bg-[#F3F4F6] text-[#6B7280] flex items-center justify-center shrink-0 hover:bg-[#E5E7EB] cursor-pointer"
          >
            <Plus className="w-5 h-5" />
          </button>
          <input
            type="text"
            value={messageInput}
            onChange={(e) => setMessageInput(e.target.value)}
            placeholder="메시지를 입력하세요..."
            className="flex-1 h-10 px-4 rounded-full bg-[#F3F5F9] text-[13px] text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:ring-1 focus:ring-[#1D56F0]"
          />
          <button
            type="submit"
            aria-label="메시지 전송"
            className="w-10 h-10 rounded-full bg-[#1D56F0] text-white flex items-center justify-center shrink-0 hover:bg-[#1748D1] cursor-pointer"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
        </div>
      </div>

      {/* Location Change Modal */}
      {showLocationModal && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <form
            onSubmit={handleSaveLocation}
            className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl p-5 space-y-3.5"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-[15.5px] font-extrabold text-[#111827]">
                수령 시간 및 장소 변경
              </h3>
              <button
                type="button"
                onClick={() => setShowLocationModal(false)}
                className="p-1 text-[#6B7280] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div>
              <label className="block text-[12px] font-bold mb-1.5">수령 시간</label>
              <input
                type="text"
                value={editTime}
                onChange={(e) => setEditTime(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-[#E2E6ED] text-[13px]"
              />
            </div>
            <div>
              <label className="block text-[12px] font-bold mb-1.5">캠퍼스 장소</label>
              <div className="flex flex-wrap gap-1.5">
                {CAMPUS_MEET_LOCATIONS.map((loc) => (
                  <button
                    key={loc}
                    type="button"
                    onClick={() => setEditLocation(loc)}
                    className={`px-3 py-1.5 rounded-full text-[12px] font-bold border cursor-pointer ${
                      editLocation === loc
                        ? 'bg-[#1D56F0] text-white border-[#1D56F0]'
                        : 'bg-white text-[#374151] border-[#E5E8EB]'
                    }`}
                  >
                    {loc}
                  </button>
                ))}
              </div>
            </div>
            <button
              type="submit"
              className="w-full h-11 rounded-xl bg-[#1D56F0] text-white font-bold text-[14px] cursor-pointer"
            >
              약속 변경 저장
            </button>
          </form>
        </div>
      )}

      {/* Extension Modal */}
      {showExtensionModal && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <form
            onSubmit={handleSendExtension}
            className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl p-5 space-y-3.5"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-[15.5px] font-extrabold text-[#111827]">
                대여 기간 연장 요청
              </h3>
              <button
                type="button"
                onClick={() => setShowExtensionModal(false)}
                className="p-1 text-[#6B7280] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="bg-[#EFF4FF] rounded-xl p-3 flex items-start gap-2 text-[12px] text-[#1E3A8A]">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#1D56F0]" />
              <span>현재 반납 예정일: {rental.endDate}. 연장 희망 날짜를 선택해 주세요.</span>
            </div>
            <div>
              <label className="block text-[12px] font-bold mb-1.5">
                연장 희망 반납일
              </label>
              <input
                type="date"
                value={extensionDate}
                min={rental.endDate}
                onChange={(e) => setExtensionDate(e.target.value)}
                className="w-full h-11 px-3 rounded-xl border border-[#E2E6ED] text-[13px]"
              />
            </div>
            <button
              type="submit"
              className="w-full h-11 rounded-xl bg-[#1D56F0] text-white font-bold text-[14px] cursor-pointer"
            >
              상대방에게 연장 요청 보내기
            </button>
          </form>
        </div>
      )}

      {/* Review Modal */}
      {showReviewModal && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <form
            onSubmit={handleReviewSubmit}
            className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl p-5 space-y-3.5"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-[15.5px] font-extrabold text-[#111827]">
                캠퍼스 대여 후기 작성
              </h3>
              <button
                type="button"
                onClick={() => setShowReviewModal(false)}
                className="p-1 text-[#6B7280] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex items-center justify-center gap-2 py-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setReviewRating(star)}
                  className="p-1 cursor-pointer"
                >
                  <Star
                    className={`w-8 h-8 ${
                      star <= reviewRating
                        ? 'fill-[#F59E0B] text-[#F59E0B]'
                        : 'text-[#D1D5DB]'
                    }`}
                  />
                </button>
              ))}
            </div>
            <textarea
              rows={3}
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              placeholder="학우와의 대여 거래 경험을 남겨주세요"
              className="w-full p-3 rounded-xl border border-[#E2E6ED] text-[13px]"
            />
            <button
              type="submit"
              className="w-full h-11 rounded-xl bg-[#1D56F0] text-white font-bold text-[14px] cursor-pointer"
            >
              후기 등록 완료
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
