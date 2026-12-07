import React, { useMemo, useState } from 'react';
import {
  BatteryCharging,
  Bell,
  BookOpen,
  Calculator,
  Camera,
  ChevronDown,
  ChevronRight,
  Dumbbell,
  Laptop,
  LayoutGrid,
  MapPin,
  Megaphone,
  Plug,
  Search,
  Umbrella,
  Wrench,
  X,
} from 'lucide-react';
import { ItemImage } from '../components/ItemImage';
import type {
  AppNotification,
  BorrowRequestPost,
  ItemCategory,
  RentalItem,
} from '../types';

interface HomeScreenProps {
  items: RentalItem[];
  borrowRequests: BorrowRequestPost[];
  notifications: AppNotification[];
  onSelectItem: (item: RentalItem) => void;
  onGoRegister: () => void;
  onAddBorrowRequest: (req: Omit<BorrowRequestPost, 'id' | 'authorId' | 'authorNickname' | 'authorDepartment' | 'createdAt'>) => void;
  onOpenNotificationRental: (rentalId?: string) => void;
  onMarkAllRead: () => void;
}

const CATEGORIES: { label: ItemCategory; icon: React.ReactNode }[] = [
  { label: '전체', icon: <LayoutGrid className="w-3.5 h-3.5" /> },
  { label: '충전기', icon: <Plug className="w-3.5 h-3.5" /> },
  { label: '보조배터리', icon: <BatteryCharging className="w-3.5 h-3.5" /> },
  { label: '우산', icon: <Umbrella className="w-3.5 h-3.5" /> },
  { label: '전공서적', icon: <BookOpen className="w-3.5 h-3.5" /> },
  { label: '계산기', icon: <Calculator className="w-3.5 h-3.5" /> },
  { label: '실습 도구', icon: <Wrench className="w-3.5 h-3.5" /> },
  { label: '노트북', icon: <Laptop className="w-3.5 h-3.5" /> },
  { label: '촬영 장비', icon: <Camera className="w-3.5 h-3.5" /> },
  { label: '체육용품', icon: <Dumbbell className="w-3.5 h-3.5" /> },
];

const CAMPUS_FILTERS = [
  '인하공전 캠퍼스',
  '7호관',
  '종합관',
  '도서관 앞',
  '학생회관',
  '정문',
  '후문',
];

export const HomeScreen: React.FC<HomeScreenProps> = ({
  items,
  borrowRequests,
  notifications,
  onSelectItem,
  onGoRegister,
  onAddBorrowRequest,
  onOpenNotificationRental,
  onMarkAllRead,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<ItemCategory>('전체');
  const [feeFilter, setFeeFilter] = useState<'all' | 'free' | 'paid'>('all');
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [campusFilter, setCampusFilter] = useState('인하공전 캠퍼스');
  const [showCampusMenu, setShowCampusMenu] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showRequestModal, setShowRequestModal] = useState(false);

  // Borrow request form state
  const [reqTitle, setReqTitle] = useState('');
  const [reqCategory, setReqCategory] = useState<Exclude<ItemCategory, '전체'>>('계산기');
  const [reqLocation, setReqLocation] = useState('7호관');
  const [reqDateRange, setReqDateRange] = useState('오늘 오후');
  const [reqOffer, setReqOffer] = useState('1,500원 / 일');
  const [reqDesc, setReqDesc] = useState('');

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (selectedCategory !== '전체' && item.category !== selectedCategory) return false;
      if (feeFilter === 'free' && !item.isFree) return false;
      if (feeFilter === 'paid' && item.isFree) return false;
      if (onlyAvailable && item.status !== '대여 가능') return false;
      if (campusFilter !== '인하공전 캠퍼스') {
        const matchesLoc =
          item.locations.some((l) => l.includes(campusFilter)) ||
          item.primaryLocation.includes(campusFilter);
        if (!matchesLoc) return false;
      }
      if (q) {
        const haystack = `${item.title} ${item.category} ${item.description} ${item.primaryLocation}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [items, searchQuery, selectedCategory, feeFilter, onlyAvailable, campusFilter]);

  const popularItems = useMemo(() => {
    const pop = filteredItems.filter((i) => i.isPopular);
    return pop.length > 0 ? pop : filteredItems.slice(0, 3);
  }, [filteredItems]);

  const recentItems = filteredItems;

  const renderStatusPill = (status: RentalItem['status'], compact = false) => {
    if (status === '대여 가능') {
      return (
        <span
          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10.5px] font-bold bg-[#10B981] text-white ${
            compact ? '' : ''
          }`}
        >
          대여 가능
        </span>
      );
    }
    if (status === '예약 중') {
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10.5px] font-bold bg-[#225DF5] text-white">
          예약 중
        </span>
      );
    }
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10.5px] font-bold bg-[#E5E7EB] text-[#4B5563]">
        대여 중
      </span>
    );
  };

  const handleSubmitRequest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reqTitle.trim()) return;
    onAddBorrowRequest({
      title: reqTitle.trim(),
      category: reqCategory,
      neededLocation: reqLocation,
      neededDateRange: reqDateRange.trim() || '오늘 필요',
      offerText: reqOffer.trim() || '협의 가능',
      description: reqDesc.trim() || '캠퍼스 내 직거래로 빠르게 수령 가능합니다.',
    });
    setReqTitle('');
    setReqDesc('');
    setShowRequestModal(false);
  };

  return (
    <div className="bg-[#F6F8FB] min-h-full pb-6 relative">
      {/* Top Location & Search Header */}
      <div className="bg-white border-b border-[#F0F2F6] sticky top-0 md:top-16 z-20">
        <div className="w-full max-w-[1440px] mx-auto px-4 md:px-6 lg:px-8 pt-3.5 pb-3 md:flex md:items-center md:justify-between md:gap-4">
          <div className="flex items-center justify-between mb-3 md:mb-0 relative md:shrink-0">
            <button
              type="button"
              onClick={() => setShowCampusMenu((v) => !v)}
              className="flex items-center gap-1.5 text-[15.5px] font-extrabold text-[#111827] py-1 cursor-pointer"
            >
              <MapPin className="w-[18px] h-[18px] text-[#1D56F0]" strokeWidth={2.4} />
              <span>{campusFilter}</span>
              <ChevronDown className="w-4 h-4 text-[#4E5968]" />
            </button>

            {showCampusMenu && (
              <div className="absolute left-0 top-10 w-48 bg-white rounded-2xl shadow-xl border border-[#E5E8EB] py-1.5 z-40">
                {CAMPUS_FILTERS.map((loc) => (
                  <button
                    key={loc}
                    type="button"
                    onClick={() => {
                      setCampusFilter(loc);
                      setShowCampusMenu(false);
                    }}
                    className={`w-full text-left px-3.5 py-2 text-[13px] font-medium transition-colors cursor-pointer ${
                      campusFilter === loc
                        ? 'bg-[#EFF4FF] text-[#1D56F0] font-bold'
                        : 'text-[#374151] hover:bg-[#F9FAFB]'
                    }`}
                  >
                    {loc}
                  </button>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowNotifications(true)}
              aria-label="알림 보기"
              className="md:hidden w-9 h-9 rounded-full border border-[#E5E8EB] bg-white flex items-center justify-center relative hover:bg-[#F9FAFB] cursor-pointer"
            >
              <Bell className="w-[18px] h-[18px] text-[#374151]" />
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#1D56F0] ring-2 ring-white" />
              )}
            </button>
          </div>

          {/* Search Input */}
          <div className="flex-1 max-w-2xl h-11 px-3.5 rounded-2xl border border-[#E5E8EB] bg-[#FAFBFD] flex items-center gap-2 focus-within:border-[#1D56F0] focus-within:bg-white transition-colors">
            <Search className="w-[17px] h-[17px] text-[#9CA3AF] shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="필요한 물품 검색 (계산기, 우산, 충전기...)"
              className="w-full bg-transparent text-[13px] text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="text-[#9CA3AF] hover:text-[#4B5563] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setShowNotifications(true)}
            aria-label="알림 보기"
            className="hidden md:flex w-10 h-10 rounded-full border border-[#E5E8EB] bg-white items-center justify-center relative hover:bg-[#F9FAFB] cursor-pointer shrink-0"
          >
            <Bell className="w-[18px] h-[18px] text-[#374151]" />
            {unreadCount > 0 && (
              <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-[#1D56F0] ring-2 ring-white" />
            )}
          </button>
        </div>
      </div>

      <div className="w-full max-w-[1440px] mx-auto px-4 md:px-6 lg:px-8 pt-4 space-y-5">
        {/* Urgent "빌려주세요" Banner */}
        <div className="bg-[#EFF4FF] rounded-2xl px-3.5 py-3 flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-full bg-white flex items-center justify-center shrink-0 shadow-2xs">
              <Megaphone className="w-[18px] h-[18px] text-[#1D56F0]" />
            </div>
            <p className="text-[12.5px] font-bold text-[#191F28] leading-[1.35]">
              지금 급하게 필요한 물품이 있나요?
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowRequestModal(true)}
            className="bg-[#1D56F0] hover:bg-[#1748D1] text-white text-[11.5px] font-bold px-3 py-2 rounded-full whitespace-nowrap shrink-0 flex items-center gap-0.5 transition-colors cursor-pointer"
          >
            <span>빌려주세요 요청</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Category Chips */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
          {CATEGORIES.map((cat) => {
            const active = selectedCategory === cat.label;
            return (
              <button
                key={cat.label}
                type="button"
                onClick={() => setSelectedCategory(cat.label)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-bold whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#1D56F0] text-white border-[#1D56F0]'
                    : 'bg-white text-[#374151] border-[#E5E8EB] hover:border-[#CBD5E1]'
                }`}
              >
                <span className={active ? 'text-white' : 'text-[#1D56F0]'}>{cat.icon}</span>
                <span>{cat.label}</span>
              </button>
            );
          })}
        </div>

        {/* Fee Filter & Availability Dropdown */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            {(
              [
                { id: 'all', label: '전체' },
                { id: 'free', label: '무료 대여' },
                { id: 'paid', label: '유료 대여' },
              ] as const
            ).map((opt) => {
              const active = feeFilter === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setFeeFilter(opt.id)}
                  className={`px-3 py-1 rounded-full text-[11.5px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#111827] text-white'
                      : 'bg-white text-[#4E5968] border border-[#E5E8EB]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setOnlyAvailable((v) => !v)}
            className={`inline-flex items-center gap-1 text-[12px] font-bold px-2 py-1 rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
              onlyAvailable ? 'text-[#1D56F0] bg-[#EFF4FF]' : 'text-[#374151]'
            }`}
          >
            <span>{onlyAvailable ? '대여 가능만' : '전체 상태'}</span>
            <ChevronDown className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Popular Items Horizontal Carousel */}
        <section>
          <div className="flex items-center justify-between mb-2.5">
            <h2 className="text-[16px] font-extrabold text-[#111827]">인기 대여 물품</h2>
            <span className="text-[11.5px] text-[#8B95A1] font-medium">캠퍼스 내 주요 대여</span>
          </div>

          {popularItems.length === 0 ? (
            <div className="bg-white rounded-2xl p-6 text-center border border-[#ECEFF4]">
              <p className="text-[13px] text-[#6B7280] mb-2">
                검색 조건에 맞는 물품이 없습니다.
              </p>
              <button
                type="button"
                onClick={() => setShowRequestModal(true)}
                className="text-[12.5px] font-bold text-[#1D56F0] underline cursor-pointer"
              >
                학우들에게 &apos;빌려주세요&apos; 요청 올리기
              </button>
            </div>
          ) : (
            <div className="flex md:grid md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 md:gap-4 overflow-x-auto md:overflow-visible no-scrollbar pb-1">
              {popularItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectItem(item)}
                  className="w-[164px] md:w-full shrink-0 bg-white rounded-2xl border border-[#ECEFF4] overflow-hidden text-left shadow-[0_2px_10px_rgba(15,23,42,0.03)] hover:border-[#CBD5E1] active:scale-[0.98] transition-all cursor-pointer flex flex-col"
                >
                  <div className="relative h-[126px] md:h-[168px] w-full bg-[#F3F5F9]">
                    <ItemImage
                      src={item.images[0]}
                      alt={item.title}
                      category={item.category}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute top-2 left-2">{renderStatusPill(item.status)}</div>
                  </div>
                  <div className="p-2.5 md:p-3.5 flex-1 flex flex-col justify-between">
                    <h3 className="text-[13px] md:text-[14px] font-bold text-[#111827] leading-[1.32] line-clamp-2 min-h-[34px]">
                      {item.title}
                    </h3>
                    <div>
                      <p
                        className={`mt-1.5 text-[13.5px] md:text-[14.5px] font-extrabold tabular-nums ${
                          item.isFree ? 'text-[#059669]' : 'text-[#1D56F0]'
                        }`}
                      >
                        {item.isFree
                          ? '무료 대여'
                          : `${item.dailyPrice.toLocaleString()}원 / 일`}
                      </p>
                      <p className="mt-1 text-[11px] md:text-[11.5px] text-[#8B95A1] truncate">
                        최대 {item.maxDays}일 · {item.primaryLocation}
                      </p>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>

        {/* Recent Items: Mobile Vertical List / PC 3-5 Column Grid */}
        <section>
          <div className="flex items-center justify-between mb-2.5">
            <h2 className="text-[16px] md:text-[18px] font-extrabold text-[#111827]">
              최근 등록 물품
            </h2>
            <button
              type="button"
              onClick={onGoRegister}
              className="text-[12.5px] font-bold text-[#1D56F0] hover:underline cursor-pointer"
            >
              신규 등록
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2.5 md:gap-4">
            {recentItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectItem(item)}
                className="w-full bg-white rounded-2xl p-3 md:p-0 border border-[#ECEFF4] flex md:flex-col items-center md:items-stretch gap-3.5 md:gap-0 text-left shadow-[0_2px_10px_rgba(15,23,42,0.025)] hover:border-[#CBD5E1] active:scale-[0.99] transition-all cursor-pointer overflow-hidden"
              >
                <div className="w-[88px] h-[88px] md:w-full md:h-[168px] rounded-xl md:rounded-none overflow-hidden bg-[#F3F5F9] shrink-0 relative">
                  <ItemImage
                    src={item.images[0]}
                    alt={item.title}
                    category={item.category}
                    className="w-full h-full object-cover"
                  />
                  <div className="hidden md:block absolute top-2.5 left-2.5">
                    {renderStatusPill(item.status)}
                  </div>
                </div>
                <div className="flex-1 min-w-0 md:p-3.5 flex flex-col justify-between">
                  <div>
                    <div className="mb-1 md:hidden">{renderStatusPill(item.status)}</div>
                    <h3 className="text-[14px] font-bold text-[#111827] truncate md:whitespace-normal md:line-clamp-2 md:min-h-[40px]">
                      {item.title}
                    </h3>
                  </div>
                  <div>
                    <div className="mt-1">
                      {item.isFree ? (
                        <span className="inline-block bg-[#C8F7DC] text-[#059669] text-[11px] font-extrabold px-2 py-0.5 rounded-full">
                          무료 대여
                        </span>
                      ) : (
                        <span
                          className={`text-[13.5px] md:text-[14.5px] font-extrabold tabular-nums ${
                            item.status === '대여 중' ? 'text-[#111827]' : 'text-[#1D56F0]'
                          }`}
                        >
                          {item.dailyPrice.toLocaleString()}원 / 일
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-[11.5px] text-[#8B95A1] truncate">
                      최대 {item.maxDays}일 · {item.primaryLocation}
                    </p>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Live "빌려주세요" Requests Section */}
        <section className="pt-1">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-[14.5px] md:text-[16px] font-extrabold text-[#111827]">
              실시간 빌려주세요 요청 ({borrowRequests.length})
            </h2>
            <button
              type="button"
              onClick={() => setShowRequestModal(true)}
              className="text-[12px] font-bold text-[#1D56F0] cursor-pointer"
            >
              + 요청 작성
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5 md:gap-4">
            {borrowRequests.map((req) => (
              <div
                key={req.id}
                className="bg-white rounded-2xl p-3.5 border border-[#ECEFF4] flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[11px] font-bold text-[#1D56F0] bg-[#EFF4FF] px-2 py-0.5 rounded-md">
                      {req.category} · {req.neededLocation}
                    </span>
                    <span className="text-[11px] text-[#8B95A1]">{req.createdAt}</span>
                  </div>
                  <p className="text-[13.5px] font-bold text-[#111827]">{req.title}</p>
                  <p className="text-[12px] text-[#6B7280] mt-0.5 line-clamp-2">
                    {req.description}
                  </p>
                </div>
                <div className="mt-2 pt-2 border-t border-[#F3F5F9] flex items-center justify-between text-[11.5px]">
                  <span className="text-[#4E5968]">
                    {req.authorNickname} ({req.authorDepartment})
                  </span>
                  <span className="font-bold text-[#059669]">{req.offerText}</span>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Notifications Drawer Modal */}
      {showNotifications && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl p-5 max-h-[80vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-[16px] font-extrabold text-[#111827]">캠퍼스 알림</h3>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={onMarkAllRead}
                  className="text-[12px] font-semibold text-[#1D56F0] cursor-pointer"
                >
                  모두 읽음
                </button>
                <button
                  type="button"
                  onClick={() => setShowNotifications(false)}
                  className="p-1 text-[#6B7280] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            <div className="space-y-2.5">
              {notifications.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => {
                    setShowNotifications(false);
                    onOpenNotificationRental(n.rentalId);
                  }}
                  className={`w-full text-left p-3.5 rounded-2xl border transition-colors cursor-pointer ${
                    n.isRead
                      ? 'bg-[#F9FAFB] border-[#ECEFF4]'
                      : 'bg-[#EFF4FF] border-[#BFDBFE]'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[12.5px] font-bold text-[#111827]">{n.title}</span>
                    <span className="text-[11px] text-[#6B7280]">{n.timeText}</span>
                  </div>
                  <p className="text-[12px] text-[#4E5968] leading-[1.45]">{n.message}</p>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* "빌려주세요" Request Modal */}
      {showRequestModal && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <form
            onSubmit={handleSubmitRequest}
            className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl p-5 max-h-[85vh] overflow-y-auto space-y-3.5"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-[16px] font-extrabold text-[#111827]">
                빌려주세요 요청 작성
              </h3>
              <button
                type="button"
                onClick={() => setShowRequestModal(false)}
                className="p-1 text-[#6B7280] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-[12px] text-[#6B7280]">
              원하는 물품이 등록되어 있지 않다면 같은 캠퍼스 학우들에게 대여를 요청해 보세요.
            </p>

            <div>
              <label className="block text-[12px] font-bold text-[#191F28] mb-1">
                필요한 물품 제목
              </label>
              <input
                type="text"
                required
                value={reqTitle}
                onChange={(e) => setReqTitle(e.target.value)}
                placeholder="예) 오늘 5교시까지 공학용 계산기 급구합니다"
                className="w-full h-10 px-3 rounded-xl border border-[#E2E6ED] text-[13px] focus:outline-none focus:border-[#1D56F0]"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[12px] font-bold text-[#191F28] mb-1">
                  카테고리
                </label>
                <select
                  value={reqCategory}
                  onChange={(e) =>
                    setReqCategory(e.target.value as Exclude<ItemCategory, '전체'>)
                  }
                  className="w-full h-10 px-2.5 rounded-xl border border-[#E2E6ED] text-[13px] bg-white"
                >
                  {CATEGORIES.filter((c) => c.label !== '전체').map((c) => (
                    <option key={c.label} value={c.label}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[12px] font-bold text-[#191F28] mb-1">
                  희망 수령 장소
                </label>
                <select
                  value={reqLocation}
                  onChange={(e) => setReqLocation(e.target.value)}
                  className="w-full h-10 px-2.5 rounded-xl border border-[#E2E6ED] text-[13px] bg-white"
                >
                  {['7호관', '종합관', '도서관 앞', '학생회관', '정문', '후문'].map((loc) => (
                    <option key={loc} value={loc}>
                      {loc}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[12px] font-bold text-[#191F28] mb-1">
                  필요 시간/기간
                </label>
                <input
                  type="text"
                  value={reqDateRange}
                  onChange={(e) => setReqDateRange(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-[#E2E6ED] text-[13px]"
                />
              </div>
              <div>
                <label className="block text-[12px] font-bold text-[#191F28] mb-1">
                  희망 대여료/사례
                </label>
                <input
                  type="text"
                  value={reqOffer}
                  onChange={(e) => setReqOffer(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-[#E2E6ED] text-[13px]"
                />
              </div>
            </div>

            <div>
              <label className="block text-[12px] font-bold text-[#191F28] mb-1">
                상세 요청 내용
              </label>
              <textarea
                rows={3}
                value={reqDesc}
                onChange={(e) => setReqDesc(e.target.value)}
                placeholder="수업 건물, 수령 가능 시간 등을 적어주세요"
                className="w-full p-3 rounded-xl border border-[#E2E6ED] text-[13px] focus:outline-none focus:border-[#1D56F0]"
              />
            </div>

            <button
              type="submit"
              className="w-full h-11 rounded-xl bg-[#1D56F0] text-white font-bold text-[14px] hover:bg-[#1748D1] cursor-pointer"
            >
              캠퍼스 학우들에게 요청 올리기
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
