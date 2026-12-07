import React, { useMemo, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  ChevronRight,
  Heart,
  LogOut,
  Settings,
  Star,
  User,
  X,
} from 'lucide-react';
import { ItemImage } from '../components/ItemImage';
import type { CampusReview, RentalItem, RentalRecord, StudentUser } from '../types';

interface MyPageScreenProps {
  user: StudentUser;
  items: RentalItem[];
  rentals: RentalRecord[];
  wishlistIds: string[];
  reviews: CampusReview[];
  onSelectItem: (item: RentalItem) => void;
  onOpenRental: (rentalId: string) => void;
  onOpenHistory: () => void;
  onGoOnboarding: () => void;
  onLogout: () => void;
  onShowToast: (msg: string) => void;
}

type ModalType =
  | null
  | 'registered'
  | 'borrowed'
  | 'lent'
  | 'wishlist'
  | 'verify'
  | 'alerts'
  | 'policy'
  | 'settings';

export const MyPageScreen: React.FC<MyPageScreenProps> = ({
  user,
  items,
  rentals,
  wishlistIds,
  reviews,
  onSelectItem,
  onOpenRental,
  onOpenHistory,
  onGoOnboarding,
  onLogout,
  onShowToast,
}) => {
  const [activeModal, setActiveModal] = useState<ModalType>(null);
  const [returnAlertEnabled, setReturnAlertEnabled] = useState(true);

  const myRegisteredItems = useMemo(
    () => items.filter((item) => item.ownerId === user.id),
    [items, user.id]
  );

  const myBorrowedRentals = useMemo(
    () => rentals.filter((r) => r.borrowerId === user.id),
    [rentals, user.id]
  );

  const myLentRentals = useMemo(
    () => rentals.filter((r) => r.ownerId === user.id),
    [rentals, user.id]
  );

  const wishlistedItems = useMemo(
    () => items.filter((i) => wishlistIds.includes(i.id)),
    [items, wishlistIds]
  );

  const completedCount = useMemo(() => {
    const actualCompleted = rentals.filter(
      (r) =>
        (r.borrowerId === user.id || r.ownerId === user.id) &&
        r.status === '반납 완료'
    ).length;
    return user.isMockUser ? Math.max(6, actualCompleted + 5) : actualCompleted;
  }, [rentals, user.id, user.isMockUser]);

  const upcomingRental = useMemo(
    () =>
      rentals.find(
        (r) =>
          (r.borrowerId === user.id || r.ownerId === user.id) &&
          r.status !== '반납 완료' &&
          r.status !== '거절'
      ),
    [rentals, user.id]
  );

  // Compute dynamic trust metrics from actual records (distinguishing mock vs real)
  const trustStats = useMemo(() => {
    const completed = rentals.filter(
      (r) =>
        (r.borrowerId === user.id || r.ownerId === user.id) &&
        r.status === '반납 완료'
    );
    if (!user.isMockUser && completed.length === 0) {
      return {
        manner: `${user.mannerScore}점`,
        onTime: '100%',
        rule: `우수 (경고 ${user.warningCount}회)`,
      };
    }
    const baseManner = Math.min(100, user.mannerScore + completed.length * 0.1).toFixed(1);
    return {
      manner: `${baseManner}점`,
      onTime: `${user.onTimeRate}%`,
      rule: `우수 (경고 ${user.warningCount}회)`,
    };
  }, [rentals, user]);

  const avgRating = useMemo(() => {
    if (reviews.length === 0) return '5.0';
    const sum = reviews.reduce((acc, r) => acc + r.rating, 0);
    return (sum / reviews.length).toFixed(1);
  }, [reviews]);

  // Display counts matching PNG 6 in initial mock mode (3 / 2 / 4 + newly registered)
  const registeredCountDisplay = user.isMockUser
    ? 3 + myRegisteredItems.length
    : myRegisteredItems.length;
  const borrowedCountDisplay = user.isMockUser
    ? Math.max(2, myBorrowedRentals.length)
    : myBorrowedRentals.length;
  const lentCountDisplay = user.isMockUser
    ? Math.max(4, myLentRentals.length + 3)
    : myLentRentals.length;

  return (
    <div className="bg-[#F6F8FB] min-h-full pb-8">
      {/* Header */}
      <div className="bg-white border-b border-[#ECEFF4] sticky top-0 md:top-16 z-20">
        <div className="w-full max-w-[1200px] mx-auto h-[54px] px-4 md:px-6 lg:px-8 flex items-center justify-between">
          <h1 className="text-[18px] md:text-[20px] font-extrabold text-[#111827]">
            마이페이지
          </h1>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setActiveModal('wishlist')}
              aria-label="관심 물품"
              className="p-2 text-[#111827] hover:bg-[#F3F4F6] rounded-full cursor-pointer"
            >
              <Heart className="w-[20px] h-[20px]" />
            </button>
            <button
              type="button"
              onClick={() => setActiveModal('settings')}
              aria-label="설정 및 로그아웃"
              className="p-2 text-[#111827] hover:bg-[#F3F4F6] rounded-full cursor-pointer"
            >
              <Settings className="w-[20px] h-[20px]" />
            </button>
          </div>
        </div>
      </div>

      <div className="w-full max-w-[1200px] mx-auto px-4 md:px-6 lg:px-8 pt-4 lg:grid lg:grid-cols-12 lg:gap-6 lg:items-start space-y-3 lg:space-y-0">
        {/* Left Column: Profile + Menu */}
        <div className="lg:col-span-5 space-y-3 lg:space-y-4">
        {/* Profile + Trust Score Card */}
        <div className="bg-white rounded-2xl p-4 border border-[#ECEFF4]">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-full bg-[#DCE6F7] flex items-center justify-center shrink-0">
              <User className="w-6 h-6 text-[#7A94BD]" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[17px] font-extrabold text-[#111827]">
                  {user.nickname}
                </span>
                {user.isVerified ? (
                  <span className="inline-flex items-center gap-1 bg-[#C8F7DC] text-[#057A55] text-[11px] font-bold px-2.5 py-0.5 rounded-full">
                    <CheckCircle2 className="w-3 h-3" />
                    인하공전 재학생 인증
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => setActiveModal('verify')}
                    className="inline-flex items-center gap-1 bg-[#EFF4FF] text-[#1D56F0] text-[11px] font-bold px-2.5 py-0.5 rounded-full cursor-pointer"
                  >
                    <CheckCircle2 className="w-3 h-3" />
                    테스트 로그인 · 시연 모드
                  </button>
                )}
              </div>
              <p className="text-[12.5px] text-[#6B7280] mt-0.5">{user.department}</p>
            </div>
          </div>

          <div className="mt-4 bg-[#F6F8FB] rounded-xl py-3 px-2 grid grid-cols-3 divide-x divide-[#E5E8EB] text-center">
            <div>
              <p className="text-[11px] text-[#6B7280] font-medium">캠퍼스 매너 점수</p>
              <p className="text-[16px] font-extrabold text-[#1D56F0] mt-1 tabular-nums">
                {trustStats.manner}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-[#6B7280] font-medium">정시 반납률</p>
              <p className="text-[16px] font-extrabold text-[#059669] mt-1 tabular-nums">
                {trustStats.onTime}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-[#6B7280] font-medium">대여 규칙 준수</p>
              <p className="text-[13px] font-extrabold text-[#111827] mt-1.5 tabular-nums">
                {trustStats.rule}
              </p>
            </div>
          </div>
        </div>

        {/* Desktop-only Menu Card in Left Column */}
        <div className="hidden lg:block bg-white rounded-2xl px-4 border border-[#ECEFF4] divide-y divide-[#F1F3F6]">
          <button
            type="button"
            onClick={() => setActiveModal('verify')}
            className="w-full py-3.5 flex items-center justify-between text-[14px] font-semibold text-[#111827] cursor-pointer"
          >
            <span>재학생 인증 관리</span>
            <ChevronRight className="w-4 h-4 text-[#9CA3AF]" />
          </button>
          <button
            type="button"
            onClick={() => setActiveModal('alerts')}
            className="w-full py-3.5 flex items-center justify-between text-[14px] font-semibold text-[#111827] cursor-pointer"
          >
            <span>반납 알림 설정</span>
            <ChevronRight className="w-4 h-4 text-[#9CA3AF]" />
          </button>
          <button
            type="button"
            onClick={() => setActiveModal('policy')}
            className="w-full py-3.5 flex items-center justify-between text-[14px] font-semibold text-[#111827] cursor-pointer"
          >
            <span>물품 파손·분실 처리 기준</span>
            <ChevronRight className="w-4 h-4 text-[#9CA3AF]" />
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="w-full py-3.5 flex items-center justify-between text-[14px] font-semibold text-[#EF4444] cursor-pointer"
          >
            <span className="inline-flex items-center gap-1.5">
              <LogOut className="w-4 h-4" />
              로그아웃
            </span>
            <ChevronRight className="w-4 h-4 text-[#FCA5A5]" />
          </button>
        </div>
        </div>

        {/* Right Column: Schedule + Counts + Reviews */}
        <div className="lg:col-span-7 space-y-3 lg:space-y-4">
        {/* Upcoming Return Schedule Card */}
        <div className="bg-white rounded-2xl p-4 border border-[#ECEFF4] flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#EFF4FF] flex items-center justify-center shrink-0">
              <Calendar className="w-5 h-5 text-[#1D56F0]" />
            </div>
            <div className="min-w-0">
              <p className="text-[12px] font-extrabold text-[#1D56F0]">
                예정된 반납 일정
              </p>
              <p className="text-[12.5px] font-bold text-[#191F28] truncate mt-0.5">
                {upcomingRental
                  ? `${upcomingRental.itemTitle} · 내일 18:00까지 (${upcomingRental.pickupLocation})`
                  : '현재 예정된 반납 일정이 없습니다.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              if (upcomingRental) {
                onOpenRental(upcomingRental.id);
              } else {
                onOpenHistory();
              }
            }}
            className="text-[12px] font-bold text-[#1D56F0] inline-flex items-center gap-0.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>일정 보기</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Counts + History/Wishlist Card */}
        <div className="bg-white rounded-2xl p-4 border border-[#ECEFF4]">
          <div className="grid grid-cols-3 text-center pb-3.5 border-b border-[#F1F3F6]">
            <button
              type="button"
              onClick={() => setActiveModal('registered')}
              className="cursor-pointer hover:opacity-80"
            >
              <p className="text-[18px] font-extrabold text-[#111827] tabular-nums">
                {registeredCountDisplay}
              </p>
              <p className="text-[11.5px] text-[#6B7280] mt-0.5">내가 등록한 물품</p>
            </button>
            <button
              type="button"
              onClick={() => setActiveModal('borrowed')}
              className="cursor-pointer hover:opacity-80"
            >
              <p className="text-[18px] font-extrabold text-[#111827] tabular-nums">
                {borrowedCountDisplay}
              </p>
              <p className="text-[11.5px] text-[#6B7280] mt-0.5">내가 빌린 물품</p>
            </button>
            <button
              type="button"
              onClick={() => setActiveModal('lent')}
              className="cursor-pointer hover:opacity-80"
            >
              <p className="text-[18px] font-extrabold text-[#111827] tabular-nums">
                {lentCountDisplay}
              </p>
              <p className="text-[11.5px] text-[#6B7280] mt-0.5">내가 빌려준 물품</p>
            </button>
          </div>

          <div className="divide-y divide-[#F1F3F6]">
            <button
              type="button"
              onClick={onOpenHistory}
              className="w-full py-3.5 flex items-center justify-between text-left cursor-pointer hover:bg-[#FAFBFD]"
            >
              <span className="text-[14px] font-bold text-[#111827]">
                대여 및 반납 전체 내역
              </span>
              <span className="inline-flex items-center gap-1 text-[12.5px] text-[#6B7280] tabular-nums">
                총 {completedCount}건 완료
                <ChevronRight className="w-4 h-4 text-[#9CA3AF]" />
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveModal('wishlist')}
              className="w-full pt-3.5 pb-1 flex items-center justify-between text-left cursor-pointer hover:bg-[#FAFBFD]"
            >
              <span className="text-[14px] font-bold text-[#111827]">
                관심 물품 목록
              </span>
              <span className="inline-flex items-center gap-1 text-[12.5px] text-[#6B7280] tabular-nums">
                찜한 물품 {wishlistedItems.length}개
                <ChevronRight className="w-4 h-4 text-[#9CA3AF]" />
              </span>
            </button>
          </div>
        </div>

        {/* Reviews Card */}
        <div className="bg-white rounded-2xl p-4 border border-[#ECEFF4]">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-[15px] font-extrabold text-[#111827]">
              대여 후기 및 별점
            </h2>
            <div className="flex items-center gap-1 text-[12.5px]">
              <Star className="w-4 h-4 fill-[#1D56F0] text-[#1D56F0]" />
              <span className="font-extrabold text-[#111827] tabular-nums">{avgRating}</span>
              <span className="text-[#8B95A1] text-[11.5px]">
                (후기 {user.isMockUser ? 5 : reviews.length}개{user.isMockUser ? ' · 시연용 샘플' : ''})
              </span>
            </div>
          </div>

          <div className="space-y-2.5">
            {reviews.map((rev) => (
              <div
                key={rev.id}
                className="bg-[#F6F8FB] rounded-xl p-3.5 text-[12.5px]"
              >
                <p className="text-[#191F28] font-medium leading-[1.45]">
                  &quot;{rev.comment}&quot;
                </p>
                <p className="text-[11px] text-[#8B95A1] mt-1.5">
                  {rev.authorDepartment} · {rev.contextTag}
                  {rev.isSample && ' · 시연용'}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Mobile Bottom Menu Card */}
        <div className="lg:hidden bg-white rounded-2xl px-4 border border-[#ECEFF4] divide-y divide-[#F1F3F6]">
          <button
            type="button"
            onClick={() => setActiveModal('verify')}
            className="w-full py-3.5 flex items-center justify-between text-[14px] font-semibold text-[#111827] cursor-pointer"
          >
            <span>재학생 인증 관리</span>
            <ChevronRight className="w-4 h-4 text-[#9CA3AF]" />
          </button>
          <button
            type="button"
            onClick={() => setActiveModal('alerts')}
            className="w-full py-3.5 flex items-center justify-between text-[14px] font-semibold text-[#111827] cursor-pointer"
          >
            <span>반납 알림 설정</span>
            <ChevronRight className="w-4 h-4 text-[#9CA3AF]" />
          </button>
          <button
            type="button"
            onClick={() => setActiveModal('policy')}
            className="w-full py-3.5 flex items-center justify-between text-[14px] font-semibold text-[#111827] cursor-pointer"
          >
            <span>물품 파손·분실 처리 기준</span>
            <ChevronRight className="w-4 h-4 text-[#9CA3AF]" />
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="w-full py-3.5 flex items-center justify-between text-[14px] font-semibold text-[#EF4444] cursor-pointer"
          >
            <span className="inline-flex items-center gap-1.5">
              <LogOut className="w-4 h-4" />
              로그아웃
            </span>
            <ChevronRight className="w-4 h-4 text-[#FCA5A5]" />
          </button>
        </div>
        </div>
      </div>

      {/* Sub-Views / Modals */}
      {activeModal && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl p-5 max-h-[80vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-[16px] font-extrabold text-[#111827]">
                {activeModal === 'registered' && '내가 등록한 물품'}
                {activeModal === 'borrowed' && '내가 빌린 물품'}
                {activeModal === 'lent' && '내가 빌려준 물품'}
                {activeModal === 'wishlist' && '관심 물품 목록'}
                {activeModal === 'verify' && '재학생 인증 관리'}
                {activeModal === 'alerts' && '반납 알림 설정'}
                {activeModal === 'policy' && '물품 파손·분실 처리 기준'}
                {activeModal === 'settings' && '계정 및 설정'}
              </h3>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="p-1 text-[#6B7280] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {activeModal === 'registered' && (
              <div className="space-y-2.5">
                {myRegisteredItems.length === 0 ? (
                  <p className="text-[13px] text-[#6B7280] py-4 text-center">
                    새로 등록한 물품이 여기에 즉시 표시됩니다. (하단 + 물품등록 버튼으로 등록해 보세요)
                  </p>
                ) : (
                  myRegisteredItems.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setActiveModal(null);
                        onSelectItem(item);
                      }}
                      className="w-full p-3 rounded-2xl border border-[#ECEFF4] flex items-center gap-3 text-left cursor-pointer"
                    >
                      <div className="w-14 h-14 rounded-xl overflow-hidden shrink-0">
                        <ItemImage
                          src={item.images[0]}
                          alt={item.title}
                          category={item.category}
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-[13.5px] font-bold truncate">{item.title}</p>
                        <p className="text-[12px] text-[#1D56F0] font-bold">
                          {item.isFree
                            ? '무료 대여'
                            : `${item.dailyPrice.toLocaleString()}원 / 일`}
                        </p>
                      </div>
                    </button>
                  ))
                )}
              </div>
            )}

            {(activeModal === 'borrowed' || activeModal === 'lent') && (
              <div className="space-y-2.5">
                {(activeModal === 'borrowed' ? myBorrowedRentals : myLentRentals).map(
                  (r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => {
                        setActiveModal(null);
                        onOpenRental(r.id);
                      }}
                      className="w-full p-3 rounded-2xl border border-[#ECEFF4] flex items-center justify-between text-left cursor-pointer"
                    >
                      <div className="min-w-0">
                        <p className="text-[13.5px] font-bold text-[#111827] truncate">
                          {r.itemTitle}
                        </p>
                        <p className="text-[11.5px] text-[#6B7280]">
                          {r.startDate} ~ {r.endDate} · {r.status}
                        </p>
                      </div>
                      <ChevronRight className="w-4 h-4 text-[#9CA3AF] shrink-0" />
                    </button>
                  )
                )}
              </div>
            )}

            {activeModal === 'wishlist' && (
              <div className="space-y-2.5">
                {wishlistedItems.length === 0 ? (
                  <p className="text-[13px] text-[#6B7280] py-4 text-center">
                    찜한 관심 물품이 없습니다. 물품 상세에서 하트를 눌러 보세요!
                  </p>
                ) : (
                  wishlistedItems.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setActiveModal(null);
                        onSelectItem(item);
                      }}
                      className="w-full p-3 rounded-2xl border border-[#ECEFF4] flex items-center gap-3 text-left cursor-pointer"
                    >
                      <div className="w-12 h-12 rounded-xl overflow-hidden shrink-0">
                        <ItemImage
                          src={item.images[0]}
                          alt={item.title}
                          category={item.category}
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-[13.5px] font-bold truncate">{item.title}</p>
                        <p className="text-[12px] text-[#1D56F0] font-bold">
                          {item.isFree
                            ? '무료 대여'
                            : `${item.dailyPrice.toLocaleString()}원 / 일`}
                        </p>
                      </div>
                    </button>
                  ))
                )}
              </div>
            )}

            {activeModal === 'verify' && (
              <div className="space-y-3">
                <div className="p-3.5 rounded-2xl bg-[#F4F6FA] space-y-1">
                  <p className="text-[12.5px] font-bold text-[#111827]">
                    현재 상태:{' '}
                    {user.isVerified
                      ? '인하공전 웹메일 인증 완료'
                      : '테스트 로그인 (시연 모드 · 실제 재학생 미인증)'}
                  </p>
                  <p className="text-[12px] text-[#6B7280]">이메일: {user.email}</p>
                  <p className="text-[12px] text-[#6B7280]">소속: {user.department}</p>
                </div>
                {!user.isVerified && (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveModal(null);
                      onGoOnboarding();
                    }}
                    className="w-full h-11 rounded-xl bg-[#1D56F0] text-white font-bold text-[13.5px] cursor-pointer"
                  >
                    로그인 화면으로 이동 (로그아웃)
                  </button>
                )}
              </div>
            )}

            {activeModal === 'alerts' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between p-3.5 rounded-2xl bg-[#F6F8FB]">
                  <div>
                    <p className="text-[13.5px] font-bold text-[#111827]">
                      반납 예정일 임박 알림
                    </p>
                    <p className="text-[11.5px] text-[#6B7280]">
                      반납 24시간 전 및 당일 앱 내 알림 표시
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setReturnAlertEnabled((v) => !v);
                      onShowToast('반납 알림 설정이 변경되었습니다.');
                    }}
                    className={`px-3 py-1.5 rounded-full text-[12px] font-bold cursor-pointer ${
                      returnAlertEnabled
                        ? 'bg-[#C8F7DC] text-[#057A55]'
                        : 'bg-[#E5E7EB] text-[#4B5563]'
                    }`}
                  >
                    {returnAlertEnabled ? 'ON' : 'OFF'}
                  </button>
                </div>
              </div>
            )}

            {activeModal === 'policy' && (
              <div className="space-y-2.5 text-[12.5px] text-[#4E5968] leading-[1.6]">
                <p>1. 수령 및 반납 시 상호 물품 상태를 사진으로 확인하는 것을 권장합니다.</p>
                <p>2. 정상적인 사용으로 인한 미세한 생활 스크래치는 면책됩니다.</p>
                <p>3. 고의적인 파손 또는 분실 발생 시 수리비 또는 시가 기준으로 정산합니다.</p>
                <p>4. 무단 연체 시 캠퍼스 매너 점수 하락 및 대여 이용이 제한될 수 있습니다.</p>
              </div>
            )}

            {activeModal === 'settings' && (
              <div className="space-y-2.5">
                <div className="p-3.5 rounded-2xl bg-[#F6F8FB] text-[12.5px] text-[#4E5968]">
                  <p className="font-bold text-[#111827] mb-1">계정 정보</p>
                  <p>학번: {user.studentId}</p>
                  <p>웹메일: {user.email}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setActiveModal(null);
                    onLogout();
                  }}
                  className="w-full h-11 rounded-xl bg-[#FEF2F2] text-[#DC2626] font-bold text-[14px] cursor-pointer"
                >
                  로그아웃
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
