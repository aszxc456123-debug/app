import React, { useState } from 'react';
import {
  Camera,
  ChevronLeft,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { ItemCategory, ItemCondition, RentalItem } from '../types';

interface RegisterScreenProps {
  onBack: () => void;
  onRegisterItem: (
    itemData: Omit<
      RentalItem,
      | 'id'
      | 'ownerId'
      | 'ownerNickname'
      | 'ownerDepartment'
      | 'ownerVerified'
      | 'ownerMannerScore'
      | 'ownerCompletedCount'
      | 'status'
      | 'bookedDates'
      | 'createdAt'
    >
  ) => Promise<{ ok: boolean; error?: string }>;
  onShowToast: (msg: string) => void;
}

const CATEGORIES: Exclude<ItemCategory, '전체'>[] = [
  '충전기',
  '보조배터리',
  '우산',
  '전공서적',
  '계산기',
  '실습 도구',
  '노트북',
  '촬영 장비',
  '체육용품',
];

const CONDITIONS: ItemCondition[] = ['거의 새것', '사용감 적음', '사용감 있음'];
const DURATION_OPTIONS = [1, 3, 5, 7];
const CAMPUS_LOCATIONS = ['정문', '후문', '도서관 앞', '학생회관', '7호관', '종합관'];

export const RegisterScreen: React.FC<RegisterScreenProps> = ({
  onBack,
  onRegisterItem,
  onShowToast,
}) => {
  const [photos, setPhotos] = useState<string[]>([
    '/src/assets/images/item_charger_65w_1796644374581.jpg',
  ]);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<Exclude<ItemCategory, '전체'>>('충전기');
  const [condition, setCondition] = useState<ItemCondition>('사용감 적음');
  const [description, setDescription] = useState('');
  const [isFree, setIsFree] = useState(false);
  const [dailyPrice, setDailyPrice] = useState('1,500');
  const [deposit, setDeposit] = useState('5,000');
  const [maxDaysPreset, setMaxDaysPreset] = useState<number | 'custom'>(3);
  const [customMaxDays, setCustomMaxDays] = useState('10');
  const [locations, setLocations] = useState<string[]>(['도서관 앞', '7호관']);
  const [rentalConditions, setRentalConditions] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const remaining = 5 - photos.length;
    files.slice(0, remaining).forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setPhotos((prev) =>
            prev.length < 5 ? [...prev, reader.result as string] : prev
          );
        }
      };
      reader.readAsDataURL(file);
    });
  };

  const toggleLocation = (loc: string) => {
    setLocations((prev) =>
      prev.includes(loc) ? prev.filter((item) => item !== loc) : [...prev, loc]
    );
  };

  const handleTempSave = () => {
    try {
      localStorage.setItem(
        'inhatc_borrow_draft',
        JSON.stringify({
          title,
          category,
          condition,
          description,
          isFree,
          dailyPrice,
          deposit,
          locations,
          rentalConditions,
        })
      );
      onShowToast('작성 중인 물품 정보가 임시저장되었습니다.');
    } catch {
      onShowToast('임시저장에 실패했습니다.');
    }
  };

  const parseNum = (val: string) => Number(val.replace(/[^0-9]/g, '')) || 0;

  const formatComma = (val: string) => {
    const num = parseNum(val);
    return num === 0 ? '' : num.toLocaleString();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!title.trim()) {
      setErrorMsg('물품명을 입력해 주세요.');
      return;
    }
    if (!description.trim()) {
      setErrorMsg('물품 상세 설명을 입력해 주세요.');
      return;
    }
    if (locations.length === 0) {
      setErrorMsg('교내 수령 · 반납 장소를 1개 이상 선택해 주세요.');
      return;
    }

    const parsedDaily = isFree ? 0 : parseNum(dailyPrice);
    const parsedDeposit = isFree ? 0 : parseNum(deposit);
    if (!isFree && parsedDaily <= 0) {
      setErrorMsg('유료 대여의 경우 일일 대여 금액을 입력해 주세요.');
      return;
    }

    const maxDays =
      maxDaysPreset === 'custom'
        ? Math.max(1, Math.min(30, parseNum(customMaxDays) || 3))
        : maxDaysPreset;

    setSubmitting(true);
    try {
      const res = await onRegisterItem({
        title: title.trim(),
        tagLabel: `${category} · ${condition}`,
        category,
        condition,
        description: description.trim(),
        rentalConditions: rentalConditions.trim() || '정시 반납 및 원상태 반납 필수',
        isFree,
        dailyPrice: parsedDaily,
        deposit: parsedDeposit,
        maxDays,
        locations,
        primaryLocation: locations[0],
        images: photos,
        isPopular: false,
      });

      if (!res.ok) {
        setErrorMsg(res.error || '물품 등록에 실패했습니다.');
        return;
      }

      onShowToast('물품이 성공적으로 등록되었습니다!');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-[#F6F8FB] min-h-full pb-8">
      {/* Top Bar */}
      <div className="bg-white border-b border-[#ECEFF4] sticky top-0 md:top-16 z-20">
        <div className="w-full max-w-[1100px] mx-auto h-[52px] px-4 md:px-6 lg:px-8 flex items-center justify-between">
          <button
            type="button"
            onClick={onBack}
            aria-label="뒤로 가기"
            className="p-1.5 -ml-1.5 text-[#111827] cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <h1 className="text-[16px] font-extrabold text-[#111827]">물품 등록</h1>
          <button
            type="button"
            onClick={handleTempSave}
            className="text-[13px] font-semibold text-[#6B7280] hover:text-[#111827] cursor-pointer"
          >
            임시저장
          </button>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="w-full max-w-[1100px] mx-auto px-4 md:px-6 lg:px-8 pt-4 space-y-4"
      >
        {/* Top Reassurance Banner */}
        <div className="bg-[#EFF4FF] rounded-xl p-3.5 flex items-start gap-2.5">
          <ShieldCheck className="w-5 h-5 text-[#1D56F0] shrink-0 mt-0.5" />
          <p className="text-[12px] md:text-[13px] leading-[1.45] font-medium text-[#1E3A8A]">
            재학생 인증 학우에게만 빌려주며, 보증금과 대여 조건을 직접 설정할 수 있어요.
          </p>
        </div>

        <div className="lg:grid lg:grid-cols-12 lg:gap-6 lg:items-start space-y-3.5 lg:space-y-0">
          {/* Card 1: 사진 및 기본 정보 */}
          <div className="lg:col-span-7 bg-white rounded-2xl p-4 md:p-5 border border-[#ECEFF4] space-y-4">
          <h2 className="text-[15px] font-extrabold text-[#111827]">사진 및 기본 정보</h2>

          {/* Photo Upload Row */}
          <div className="flex items-center gap-2.5 overflow-x-auto no-scrollbar">
            <label className="w-[74px] h-[74px] rounded-xl border border-dashed border-[#CBD5E1] bg-[#FAFBFD] flex flex-col items-center justify-center gap-1 shrink-0 cursor-pointer hover:bg-[#EFF4FF] transition-colors">
              <Camera className="w-5 h-5 text-[#6B7280]" />
              <span className="text-[11px] font-semibold text-[#6B7280] tabular-nums">
                {photos.length} / 5
              </span>
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={handlePhotoUpload}
                className="hidden"
              />
            </label>

            {photos.map((src, idx) => (
              <div
                key={idx}
                className="relative w-[74px] h-[74px] rounded-xl border border-[#E5E8EB] overflow-hidden shrink-0 bg-[#F9FAFB]"
              >
                <img
                  src={src}
                  alt={`등록 사진 ${idx + 1}`}
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  onClick={() =>
                    setPhotos((prev) => prev.filter((_, i) => i !== idx))
                  }
                  aria-label="사진 삭제"
                  className="absolute top-1 right-1 w-5 h-5 rounded-full bg-[#111827]/80 text-white flex items-center justify-center cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>

          {/* 물품명 */}
          <div>
            <label className="block text-[12.5px] font-bold text-[#191F28] mb-1.5">
              물품명
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="예) 아이패드 65W C타입 고속 충전기"
              className="w-full h-11 px-3.5 rounded-xl border border-[#E2E6ED] text-[13px] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#1D56F0]"
            />
          </div>

          {/* 카테고리 선택 */}
          <div>
            <label className="block text-[12.5px] font-bold text-[#191F28] mb-2">
              카테고리 선택
            </label>
            <div className="flex flex-wrap gap-1.5">
              {CATEGORIES.map((cat) => {
                const active = category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`px-3 py-1.5 rounded-full text-[12px] font-bold border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#1D56F0] text-white border-[#1D56F0]'
                        : 'bg-white text-[#374151] border-[#E5E8EB]'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 물품 상태 */}
          <div>
            <label className="block text-[12.5px] font-bold text-[#191F28] mb-2">
              물품 상태
            </label>
            <div className="grid grid-cols-3 gap-2">
              {CONDITIONS.map((cond) => {
                const active = condition === cond;
                return (
                  <button
                    key={cond}
                    type="button"
                    onClick={() => setCondition(cond)}
                    className={`h-10 rounded-xl text-[12.5px] font-bold border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#1D56F0] text-white border-[#1D56F0]'
                        : 'bg-white text-[#374151] border-[#E5E8EB]'
                    }`}
                  >
                    {cond}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 상세 설명 */}
          <div>
            <label className="block text-[12.5px] font-bold text-[#191F28] mb-1.5">
              상세 설명
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="구매 시기, 구성품, 주의사항 등을 적어주세요"
              className="w-full p-3.5 rounded-xl border border-[#E2E6ED] text-[13px] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#1D56F0] resize-none"
            />
          </div>
        </div>

          {/* Right Column: 요금/기간 + 장소/조건 + 등록 완료 */}
          <div className="lg:col-span-5 space-y-3.5 lg:space-y-4">
            {/* Card 2: 대여 요금 및 기간 설정 */}
            <div className="bg-white rounded-2xl p-4 md:p-5 border border-[#ECEFF4] space-y-4">
          <h2 className="text-[15px] font-extrabold text-[#111827]">
            대여 요금 및 기간 설정
          </h2>

          {/* 대여 유형 */}
          <div>
            <label className="block text-[12.5px] font-bold text-[#191F28] mb-2">
              대여 유형
            </label>
            <div className="bg-[#F3F5F9] p-1 rounded-xl grid grid-cols-2">
              <button
                type="button"
                onClick={() => setIsFree(true)}
                className={`py-2.5 rounded-[10px] text-[13px] font-bold transition-all cursor-pointer ${
                  isFree ? 'bg-[#1D56F0] text-white shadow-xs' : 'text-[#6B7280]'
                }`}
              >
                무료 대여
              </button>
              <button
                type="button"
                onClick={() => setIsFree(false)}
                className={`py-2.5 rounded-[10px] text-[13px] font-bold transition-all cursor-pointer ${
                  !isFree ? 'bg-[#1D56F0] text-white shadow-xs' : 'text-[#6B7280]'
                }`}
              >
                유료 대여
              </button>
            </div>
          </div>

          {/* 일일 대여 금액 & 보증금 */}
          {!isFree && (
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[12px] font-bold text-[#191F28] mb-1.5">
                  일일 대여 금액
                </label>
                <div className="h-11 px-3 rounded-xl border border-[#E2E6ED] flex items-center justify-between focus-within:border-[#1D56F0]">
                  <input
                    type="text"
                    inputMode="numeric"
                    value={dailyPrice}
                    onChange={(e) => setDailyPrice(formatComma(e.target.value))}
                    className="w-full text-[14px] font-extrabold text-[#111827] tabular-nums focus:outline-none min-w-0"
                  />
                  <span className="text-[12px] text-[#8B95A1] shrink-0 ml-1">원/일</span>
                </div>
              </div>

              <div>
                <label className="block text-[12px] font-bold text-[#191F28] mb-1.5">
                  보증금 설정
                </label>
                <div className="h-11 px-3 rounded-xl border border-[#E2E6ED] flex items-center justify-between focus-within:border-[#1D56F0]">
                  <input
                    type="text"
                    inputMode="numeric"
                    value={deposit}
                    onChange={(e) => setDeposit(formatComma(e.target.value))}
                    className="w-full text-[14px] font-extrabold text-[#111827] tabular-nums focus:outline-none min-w-0"
                  />
                  <span className="text-[12px] text-[#8B95A1] shrink-0 ml-1">원</span>
                </div>
              </div>
            </div>
          )}

          {/* 최대 대여 가능 기간 */}
          <div>
            <label className="block text-[12.5px] font-bold text-[#191F28] mb-2">
              최대 대여 가능 기간
            </label>
            <div className="flex flex-wrap gap-1.5">
              {DURATION_OPTIONS.map((d) => {
                const active = maxDaysPreset === d;
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setMaxDaysPreset(d)}
                    className={`px-3.5 py-1.5 rounded-full text-[12.5px] font-bold border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#1D56F0] text-white border-[#1D56F0]'
                        : 'bg-white text-[#374151] border-[#E5E8EB]'
                    }`}
                  >
                    {d}일
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => setMaxDaysPreset('custom')}
                className={`px-3.5 py-1.5 rounded-full text-[12.5px] font-bold border transition-colors cursor-pointer ${
                  maxDaysPreset === 'custom'
                    ? 'bg-[#1D56F0] text-white border-[#1D56F0]'
                    : 'bg-white text-[#374151] border-[#E5E8EB]'
                }`}
              >
                직접 설정
              </button>
            </div>

            {maxDaysPreset === 'custom' && (
              <div className="mt-2 flex items-center gap-2">
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={customMaxDays}
                  onChange={(e) => setCustomMaxDays(e.target.value)}
                  className="w-24 h-10 px-3 rounded-xl border border-[#E2E6ED] text-[13px] font-bold tabular-nums"
                />
                <span className="text-[12.5px] text-[#4E5968]">일 이내</span>
              </div>
            )}
          </div>
        </div>

        {/* Card 3: 교내 장소 및 대여 조건 */}
        <div className="bg-white rounded-2xl p-4 border border-[#ECEFF4] space-y-4">
          <h2 className="text-[15px] font-extrabold text-[#111827]">
            교내 장소 및 대여 조건
          </h2>

          <div>
            <label className="block text-[12.5px] font-bold text-[#191F28] mb-2">
              교내 수령 · 반납 장소 (복수 선택 가능)
            </label>
            <div className="flex flex-wrap gap-1.5">
              {CAMPUS_LOCATIONS.map((loc) => {
                const active = locations.includes(loc);
                return (
                  <button
                    key={loc}
                    type="button"
                    onClick={() => toggleLocation(loc)}
                    className={`px-3.5 py-1.5 rounded-full text-[12.5px] font-bold border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#1D56F0] text-white border-[#1D56F0]'
                        : 'bg-white text-[#374151] border-[#E5E8EB]'
                    }`}
                  >
                    {loc}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-[12.5px] font-bold text-[#191F28] mb-1.5">
              대여 조건
            </label>
            <input
              type="text"
              value={rentalConditions}
              onChange={(e) => setRentalConditions(e.target.value)}
              placeholder="예: 정시 반납 필수, 사용 후 케이스에 넣어 반납"
              className="w-full h-11 px-3.5 rounded-xl border border-[#E2E6ED] text-[13px] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#1D56F0]"
            />
          </div>
        </div>

            {errorMsg && (
              <p className="text-[12.5px] font-semibold text-[#DC2626] bg-[#FEF2F2] border border-[#FECACA] rounded-xl px-3.5 py-2.5">
                {errorMsg}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full h-[52px] rounded-2xl bg-[#1D56F0] hover:bg-[#1748D1] active:scale-[0.99] text-white font-bold text-[15.5px] shadow-[0_6px_18px_rgba(29,86,240,0.28)] transition-all cursor-pointer disabled:opacity-60"
            >
              {submitting ? '등록 처리 중...' : '물품 등록 완료'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
