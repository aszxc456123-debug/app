import React, { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Heart,
  Info,
  Share2,
  User,
} from 'lucide-react';
import { ItemImage } from '../components/ItemImage';
import type { RentalItem, RentalRecord } from '../types';

interface ItemDetailScreenProps {
  item: RentalItem;
  existingRentals: RentalRecord[];
  isWishlisted: boolean;
  onToggleWishlist: (itemId: string) => void;
  onBack: () => void;
  onStartChat: (item: RentalItem) => void;
  onSubmitRental: (payload: {
    item: RentalItem;
    startDay: number;
    endDay: number;
    monthYear: string;
    location: string;
  }) => void;
  onShowToast: (msg: string) => void;
}

const ALL_CAMPUS_SPOTS = ['7호관', '종합관', '도서관 앞', '학생회관', '정문', '후문'];

export const ItemDetailScreen: React.FC<ItemDetailScreenProps> = ({
  item,
  existingRentals,
  isWishlisted,
  onToggleWishlist,
  onBack,
  onStartChat,
  onSubmitRental,
  onShowToast,
}) => {
  const [imageIdx, setImageIdx] = useState(0);
  const [monthOffset, setMonthOffset] = useState(0); // 0 = 2026년 12월
  const [selectedStart, setSelectedStart] = useState<number | null>(10);
  const [selectedEnd, setSelectedEnd] = useState<number | null>(12);
  const [selectedLocation, setSelectedLocation] = useState<string>(
    item.locations[0] || '7호관'
  );
  const [calendarWarning, setCalendarWarning] = useState<string | null>(null);

  const totalImages = Math.max(item.images.length, 1);
  const currentImage = item.images[imageIdx] || item.images[0];

  // Combine static bookedDates with active/approved rentals for this item in 2026-12
  const blockedDays = useMemo(() => {
    const blocked = new Set<number>(item.bookedDates);
    if (monthOffset === 0) {
      existingRentals.forEach((r) => {
        if (
          r.itemId === item.id &&
          r.status !== '반납 완료' &&
          r.status !== '거절'
        ) {
          const sMatch = r.startDate.match(/2026-12-(\d{2})/);
          const eMatch = r.endDate.match(/2026-12-(\d{2})/);
          if (sMatch && eMatch) {
            const s = Number(sMatch[1]);
            const e = Number(eMatch[1]);
            for (let d = s; d <= e; d++) blocked.add(d);
          }
        }
      });
    }
    return blocked;
  }, [item.bookedDates, item.id, existingRentals, monthOffset]);

  // If initial 10~12 overlaps with blockedDays, clear selection
  const effectiveStart =
    selectedStart !== null && blockedDays.has(selectedStart) ? null : selectedStart;
  const effectiveEnd =
    selectedEnd !== null && blockedDays.has(selectedEnd) ? null : selectedEnd;

  const calendarWeeks = useMemo(() => {
    // 2026년 12월 starts on Tuesday; matches PNG 3 showing 6..19 (Sun..Sat) + rest of Dec
    if (monthOffset === 0) {
      return [
        [6, 7, 8, 9, 10, 11, 12],
        [13, 14, 15, 16, 17, 18, 19],
        [20, 21, 22, 23, 24, 25, 26],
      ];
    }
    return [
      [3, 4, 5, 6, 7, 8, 9],
      [10, 11, 12, 13, 14, 15, 16],
      [17, 18, 19, 20, 21, 22, 23],
    ];
  }, [monthOffset]);

  const monthLabel = monthOffset === 0 ? '2026년 12월' : '2027년 1월';
  const monthPrefix = monthOffset === 0 ? '2026-12' : '2027-01';

  const handleDayClick = (day: number) => {
    setCalendarWarning(null);
    if (blockedDays.has(day)) {
      setCalendarWarning('이미 예약 또는 대여 중인 날짜는 선택할 수 없습니다.');
      return;
    }

    if (effectiveStart === null || (effectiveStart !== null && effectiveEnd !== null)) {
      setSelectedStart(day);
      setSelectedEnd(null);
      return;
    }

    const s = Math.min(effectiveStart, day);
    const e = Math.max(effectiveStart, day);
    const span = e - s + 1;

    // Check overlap inside range
    for (let d = s; d <= e; d++) {
      if (blockedDays.has(d)) {
        setCalendarWarning('선택한 기간 내에 이미 예약된 날짜가 포함되어 있습니다.');
        return;
      }
    }

    if (span > item.maxDays) {
      setCalendarWarning(`이 물품은 최대 ${item.maxDays}일까지 대여할 수 있습니다.`);
      return;
    }

    setSelectedStart(s);
    setSelectedEnd(e);
  };

  const selectedDaysCount =
    effectiveStart !== null
      ? effectiveEnd !== null
        ? effectiveEnd - effectiveStart + 1
        : 1
      : 0;

  const rentalFee = item.isFree ? 0 : selectedDaysCount * item.dailyPrice;
  const totalAmount = rentalFee + (item.isFree ? 0 : item.deposit);

  const handleRentSubmit = () => {
    if (effectiveStart === null) {
      setCalendarWarning('대여 시작일을 선택해 주세요.');
      return;
    }
    const startDay = effectiveStart;
    const endDay = effectiveEnd ?? effectiveStart;

    for (let d = startDay; d <= endDay; d++) {
      if (blockedDays.has(d)) {
        setCalendarWarning('선택한 날짜가 기존 대여 일정과 겹칩니다.');
        return;
      }
    }

    if (endDay - startDay + 1 > item.maxDays) {
      setCalendarWarning(`최대 ${item.maxDays}일까지 대여 가능합니다.`);
      return;
    }

    onSubmitRental({
      item,
      startDay,
      endDay,
      monthYear: monthPrefix,
      location: selectedLocation,
    });
  };

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
    } catch {
      // Clipboard fallback
    }
    onShowToast('물품 공유 링크가 복사되었습니다.');
  };

  return (
    <div className="flex-1 bg-[#F4F6FA] relative pb-24 lg:pb-12">
      <div className="w-full max-w-[1200px] mx-auto lg:px-8 lg:pt-6">
        {/* Desktop Breadcrumb Back Bar */}
        <div className="hidden lg:flex items-center justify-between mb-4">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-[13.5px] font-bold text-[#4E5968] hover:text-[#111827] cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>물품 목록으로 돌아가기</span>
          </button>
        </div>

        <div className="lg:grid lg:grid-cols-12 lg:gap-7 lg:items-start">
          {/* Left Column (Photo + Main Info + Owner + Description) */}
          <div className="lg:col-span-7 space-y-3 lg:space-y-4">
            {/* Hero Photo Carousel */}
            <div className="relative h-[238px] sm:h-[320px] lg:h-[400px] w-full bg-[#E5E7EB] lg:rounded-2xl overflow-hidden">
              <ItemImage
                src={currentImage}
                alt={item.title}
                category={item.category}
                className="w-full h-full object-cover"
              />

          {/* Floating Top Buttons */}
          <div className="absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between">
            <button
              type="button"
              onClick={onBack}
              aria-label="뒤로 가기"
              className="w-9 h-9 rounded-full bg-black/45 text-white flex items-center justify-center backdrop-blur-xs hover:bg-black/60 cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onToggleWishlist(item.id)}
                aria-label="관심 물품 찜하기"
                className="w-9 h-9 rounded-full bg-black/45 text-white flex items-center justify-center backdrop-blur-xs hover:bg-black/60 cursor-pointer"
              >
                <Heart
                  className={`w-[18px] h-[18px] ${
                    isWishlisted ? 'fill-[#EF4444] text-[#EF4444]' : 'text-white'
                  }`}
                />
              </button>
              <button
                type="button"
                onClick={() => void handleShare()}
                aria-label="공유하기"
                className="w-9 h-9 rounded-full bg-black/45 text-white flex items-center justify-center backdrop-blur-xs hover:bg-black/60 cursor-pointer"
              >
                <Share2 className="w-[17px] h-[17px]" />
              </button>
            </div>
          </div>

          {/* Bottom-Left Status & Bottom-Right Image Counter */}
          <div className="absolute bottom-3 left-3.5 right-3.5 flex items-center justify-between">
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11.5px] font-bold ${
                item.status === '대여 가능'
                  ? 'bg-[#C8F7DC] text-[#057A55]'
                  : item.status === '예약 중'
                  ? 'bg-[#DBEAFE] text-[#1D4ED8]'
                  : 'bg-[#E5E7EB] text-[#374151]'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  item.status === '대여 가능'
                    ? 'bg-[#10B981]'
                    : item.status === '예약 중'
                    ? 'bg-[#2563EB]'
                    : 'bg-[#6B7280]'
                }`}
              />
              {item.status}
            </span>

            <button
              type="button"
              onClick={() => setImageIdx((idx) => (idx + 1) % totalImages)}
              className="px-2.5 py-1 rounded-full bg-black/55 text-white text-[11px] font-bold tabular-nums cursor-pointer"
            >
              {imageIdx + 1} / {Math.max(3, totalImages)}
            </button>
          </div>
            </div>

            {/* Content Cards Left */}
            <div className="px-4 lg:px-0 pt-3.5 lg:pt-0 space-y-3 lg:space-y-4">
          {/* Card 1: Title & Price */}
          <div className="bg-white rounded-2xl p-4 border border-[#ECEFF4]">
            <span className="inline-block px-2.5 py-1 rounded-md bg-[#EFF4FF] text-[#1D56F0] text-[11px] font-bold mb-2">
              {item.tagLabel || `${item.category} · ${item.condition}`}
            </span>
            <h1 className="text-[18px] font-extrabold text-[#111827] leading-[1.35]">
              {item.title}
            </h1>
            <p
              className={`mt-2 text-[19px] font-extrabold tabular-nums ${
                item.isFree ? 'text-[#059669]' : 'text-[#111827]'
              }`}
            >
              {item.isFree
                ? '무료 대여'
                : `${item.dailyPrice.toLocaleString()}원 / 일`}
            </p>
            <p className="mt-1 text-[12px] text-[#6B7280]">
              {item.isFree
                ? `보증금 없음 · 최대 ${item.maxDays}일 대여 가능`
                : `보증금 ${item.deposit.toLocaleString()}원 (반납 시 전액 반환) · 최대 ${item.maxDays}일 대여 가능`}
            </p>
          </div>

          {/* Card 2: Owner Profile (사회적 증거) */}
          <div className="bg-white rounded-2xl p-4 border border-[#ECEFF4] flex items-center justify-between gap-2">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-full bg-[#DCE6F7] flex items-center justify-center shrink-0">
                <User className="w-5 h-5 text-[#7A94BD]" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-[14px] font-extrabold text-[#111827]">
                    {item.ownerNickname}
                  </span>
                  {item.ownerVerified && (
                    <span className="inline-flex items-center gap-0.5 bg-[#C8F7DC] text-[#057A55] text-[10.5px] font-bold px-2 py-0.5 rounded-full">
                      <CheckCircle2 className="w-3 h-3" />
                      재학생 인증
                    </span>
                  )}
                </div>
                <p className="text-[12px] text-[#6B7280]">{item.ownerDepartment}</p>
              </div>
            </div>
            <div className="text-right shrink-0">
              <p className="text-[12px] font-extrabold text-[#111827] tabular-nums">
                캠퍼스 신뢰도 {item.ownerMannerScore}점
              </p>
              <p className="text-[11px] text-[#6B7280] tabular-nums">
                대여 완료 {item.ownerCompletedCount}회
              </p>
            </div>
            </div>

            {/* Desktop Description moved here on lg: */}
            <div className="hidden lg:block bg-white rounded-2xl p-5 border border-[#ECEFF4]">
              <h2 className="text-[15px] font-extrabold text-[#111827] mb-2">
                물품 설명 및 대여 조건
              </h2>
              <p className="text-[13.5px] leading-[1.6] text-[#374151]">
                {item.description}
              </p>
              {item.rentalConditions && (
                <p className="text-[12.5px] text-[#4E5968] mt-1.5 font-medium">
                  • 조건: {item.rentalConditions}
                </p>
              )}

              <div className="mt-4 bg-[#F4F6FA] rounded-xl p-3.5 flex items-start gap-2.5">
                <Info className="w-4 h-4 text-[#6B7280] shrink-0 mt-0.5" />
                <div>
                  <p className="text-[12px] font-bold text-[#191F28] mb-1">
                    보증금 및 파손 · 분실 안내
                  </p>
                  <p className="text-[11.5px] leading-[1.5] text-[#6B7280]">
                    수령 시 상호 물품 상태를 사진으로 확인하는 것을 권장합니다. 정상적인 생활
                    스크래치는 면책되며, 고의 파손 또는 분실 시 수리비 · 시가 기준으로 정산됩니다.
                  </p>
                </div>
              </div>
            </div>
            </div>
          </div>

          {/* Right Column (Booking Calendar + Pickup Location + Desktop CTAs) */}
          <div className="lg:col-span-5 px-4 lg:px-0 pt-3 lg:pt-0 space-y-3 lg:space-y-4 lg:sticky lg:top-24">
            {/* Card 3: Rental Date Calendar */}
            <div className="bg-white rounded-2xl p-4 border border-[#ECEFF4]">
            <h2 className="text-[14.5px] font-extrabold text-[#111827]">
              대여 기간 선택
            </h2>
            <p className="text-[12px] text-[#8B95A1] mt-0.5">
              시작일과 반납 예정일을 선택하세요
            </p>

            {/* Month Bar */}
            <div className="flex items-center justify-between mt-3 mb-2">
              <span className="text-[14px] font-extrabold text-[#111827]">
                {monthLabel}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setMonthOffset(0);
                    setSelectedStart(10);
                    setSelectedEnd(12);
                    setCalendarWarning(null);
                  }}
                  aria-label="이전 달"
                  className="w-7 h-7 rounded-full border border-[#E5E8EB] flex items-center justify-center text-[#6B7280] hover:bg-[#F3F4F6] cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMonthOffset(1);
                    setSelectedStart(null);
                    setSelectedEnd(null);
                    setCalendarWarning(null);
                  }}
                  aria-label="다음 달"
                  className="w-7 h-7 rounded-full border border-[#E5E8EB] flex items-center justify-center text-[#6B7280] hover:bg-[#F3F4F6] cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Day Headers */}
            <div className="grid grid-cols-7 text-center text-[11.5px] text-[#8B95A1] font-medium mb-1.5">
              {['일', '월', '화', '수', '목', '금', '토'].map((d) => (
                <div key={d} className="py-1">
                  {d}
                </div>
              ))}
            </div>

            {/* Weeks */}
            <div className="space-y-1.5">
              {calendarWeeks.map((week, wIdx) => (
                <div key={wIdx} className="grid grid-cols-7 text-center items-center">
                  {week.map((day) => {
                    const isBlocked = blockedDays.has(day);
                    const isStart = effectiveStart === day;
                    const isEnd = effectiveEnd === day;
                    const inRange =
                      effectiveStart !== null &&
                      effectiveEnd !== null &&
                      day >= effectiveStart &&
                      day <= effectiveEnd;
                    const isSelectedSingle = isStart && effectiveEnd === null;

                    return (
                      <button
                        key={day}
                        type="button"
                        onClick={() => handleDayClick(day)}
                        className={`h-8 text-[12.5px] font-semibold tabular-nums transition-colors cursor-pointer flex items-center justify-center ${
                          isBlocked
                            ? 'bg-[#F3F4F6] text-[#9CA3AF] line-through rounded-md mx-0.5 cursor-not-allowed'
                            : inRange || isSelectedSingle
                            ? `bg-[#1D56F0] text-white ${
                                isStart && isEnd
                                  ? 'rounded-lg'
                                  : isStart || isSelectedSingle
                                  ? 'rounded-l-lg'
                                  : isEnd
                                  ? 'rounded-r-lg'
                                  : ''
                              }`
                            : 'text-[#111827] hover:bg-[#EFF4FF] rounded-lg'
                        }`}
                      >
                        {day}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>

            {calendarWarning && (
              <p className="mt-2.5 text-[11.5px] font-semibold text-[#DC2626] bg-[#FEF2F2] px-3 py-2 rounded-xl">
                {calendarWarning}
              </p>
            )}

            {/* Price Calculation Box */}
            <div className="mt-3.5 bg-[#F4F6FA] rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-2">
              <span className="text-[12px] font-bold text-[#191F28] whitespace-nowrap">
                선택 기간: {selectedDaysCount}일
              </span>
              <span className="text-[12px] font-extrabold text-[#1D56F0] text-right tabular-nums">
                {item.isFree
                  ? '무료 대여 · 보증금 없음'
                  : `예상 대여료 ${rentalFee.toLocaleString()}원 + 보증금 ${item.deposit.toLocaleString()}원 = 총 ${totalAmount.toLocaleString()}원`}
              </span>
            </div>
          </div>

          {/* Card 4: Pickup Location */}
          <div className="bg-white rounded-2xl p-4 border border-[#ECEFF4]">
            <h2 className="text-[14.5px] font-extrabold text-[#111827] mb-3">
              수령 · 반납 장소 선택 (인하공전 캠퍼스)
            </h2>
            <div className="flex flex-wrap gap-2">
              {ALL_CAMPUS_SPOTS.map((spot) => {
                const active = selectedLocation === spot;
                return (
                  <button
                    key={spot}
                    type="button"
                    onClick={() => setSelectedLocation(spot)}
                    className={`px-3.5 py-1.5 rounded-full text-[12.5px] font-bold border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#1D56F0] text-white border-[#1D56F0]'
                        : 'bg-white text-[#374151] border-[#E5E8EB] hover:border-[#CBD5E1]'
                    }`}
                  >
                    {spot}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Card 5: Mobile Description & Deposit Guidance (반론 처리) */}
          <div className="lg:hidden bg-white rounded-2xl p-4 border border-[#ECEFF4]">
            <h2 className="text-[14.5px] font-extrabold text-[#111827] mb-2">
              물품 설명 및 대여 조건
            </h2>
            <p className="text-[13px] leading-[1.6] text-[#374151]">
              {item.description}
            </p>
            {item.rentalConditions && (
              <p className="text-[12px] text-[#4E5968] mt-1.5 font-medium">
                • 조건: {item.rentalConditions}
              </p>
            )}

            <div className="mt-3.5 bg-[#F4F6FA] rounded-xl p-3.5 flex items-start gap-2.5">
              <Info className="w-4 h-4 text-[#6B7280] shrink-0 mt-0.5" />
              <div>
                <p className="text-[12px] font-bold text-[#191F28] mb-1">
                  보증금 및 파손 · 분실 안내
                </p>
                <p className="text-[11.5px] leading-[1.5] text-[#6B7280]">
                  수령 시 상호 물품 상태를 사진으로 확인하는 것을 권장합니다. 정상적인 생활
                  스크래치는 면책되며, 고의 파손 또는 분실 시 수리비 · 시가 기준으로 정산됩니다.
                </p>
              </div>
            </div>
          </div>

          {/* Desktop Action Bar */}
          <div className="hidden lg:flex items-center gap-2.5 bg-white rounded-2xl p-4 border border-[#ECEFF4]">
            <button
              type="button"
              onClick={() => onStartChat(item)}
              className="flex-1 h-12 rounded-xl border border-[#1D56F0] text-[#1D56F0] font-bold text-[14px] hover:bg-[#EFF4FF] active:scale-[0.98] transition-all cursor-pointer"
            >
              채팅하기
            </button>
            <button
              type="button"
              onClick={handleRentSubmit}
              className="flex-[1.8] h-12 rounded-xl bg-[#1D56F0] text-white font-bold text-[14.5px] hover:bg-[#1748D1] active:scale-[0.98] transition-all cursor-pointer shadow-[0_4px_12px_rgba(29,86,240,0.25)]"
            >
              대여 신청하기
            </button>
          </div>
        </div>
        </div>
      </div>

      {/* Mobile Fixed Bottom Action Bar */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white border-t border-[#ECEFF4] px-4 py-3 flex items-center gap-2.5">
        <button
          type="button"
          onClick={() => onStartChat(item)}
          className="flex-1 h-12 rounded-xl border border-[#1D56F0] text-[#1D56F0] font-bold text-[14px] hover:bg-[#EFF4FF] active:scale-[0.98] transition-all cursor-pointer"
        >
          채팅하기
        </button>
        <button
          type="button"
          onClick={handleRentSubmit}
          className="flex-[1.8] h-12 rounded-xl bg-[#1D56F0] text-white font-bold text-[14.5px] hover:bg-[#1748D1] active:scale-[0.98] transition-all cursor-pointer shadow-[0_4px_12px_rgba(29,86,240,0.25)]"
        >
          대여 신청하기
        </button>
      </div>
    </div>
  );
};
