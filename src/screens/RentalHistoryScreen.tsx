import React, { useMemo, useState } from 'react';
import { ChevronRight, Clock, MessageSquare, ShieldAlert } from 'lucide-react';
import { ItemImage } from '../components/ItemImage';
import type { ChatMessage, RentalRecord, StudentUser } from '../types';

interface RentalHistoryScreenProps {
  mode: 'history' | 'chat_list';
  rentals: RentalRecord[];
  messagesByRental: Record<string, ChatMessage[]>;
  currentUser: StudentUser;
  onSelectRental: (rentalId: string) => void;
}

export const RentalHistoryScreen: React.FC<RentalHistoryScreenProps> = ({
  mode,
  rentals,
  messagesByRental,
  currentUser,
  onSelectRental,
}) => {
  const [filterTab, setFilterTab] = useState<'all' | 'active' | 'borrowed' | 'lent' | 'done'>('all');

  // Strict privacy/access rule: only show rentals where current user is borrower or owner
  const myRentals = useMemo(
    () =>
      rentals.filter(
        (r) => r.borrowerId === currentUser.id || r.ownerId === currentUser.id
      ),
    [rentals, currentUser.id]
  );

  const filteredRentals = useMemo(() => {
    return myRentals.filter((r) => {
      if (filterTab === 'active') return r.status !== '반납 완료' && r.status !== '거절';
      if (filterTab === 'borrowed') return r.borrowerId === currentUser.id;
      if (filterTab === 'lent') return r.ownerId === currentUser.id;
      if (filterTab === 'done') return r.status === '반납 완료';
      return true;
    });
  }, [myRentals, filterTab, currentUser.id]);

  const getBadgeStyle = (status: RentalRecord['status']) => {
    switch (status) {
      case '대여 신청':
        return 'bg-[#EFF4FF] text-[#1D56F0]';
      case '승인':
      case '물품 수령':
      case '대여 중':
        return 'bg-[#1D56F0] text-white';
      case '반납 완료':
        return 'bg-[#C8F7DC] text-[#057A55]';
      case '거절':
        return 'bg-[#FEE2E2] text-[#B91C1C]';
    }
  };

  return (
    <div className="bg-[#F6F8FB] min-h-full pb-8">
      <div className="bg-white border-b border-[#ECEFF4] sticky top-0 md:top-16 z-20">
        <div className="w-full max-w-[1440px] mx-auto px-4 md:px-6 lg:px-8 pt-4 pb-3">
          <h1 className="text-[18px] md:text-[20px] font-extrabold text-[#111827]">
            {mode === 'chat_list' ? '1:1 대여 채팅' : '대여 · 반납 관리 내역'}
          </h1>
          <p className="text-[12px] md:text-[13px] text-[#6B7280] mt-0.5">
            {mode === 'chat_list'
              ? '내가 참여한 대여 채팅방만 안전하게 열람할 수 있습니다.'
              : '대여 신청부터 반납 완료까지 진행 상태를 관리합니다.'}
          </p>

          {mode === 'history' && (
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar mt-3">
              {(
                [
                  { id: 'all', label: '전체' },
                  { id: 'active', label: '진행 중' },
                  { id: 'borrowed', label: '빌린 물품' },
                  { id: 'lent', label: '빌려준 물품' },
                  { id: 'done', label: '반납 완료' },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setFilterTab(t.id)}
                  className={`px-3 py-1.5 rounded-full text-[12px] font-bold whitespace-nowrap cursor-pointer transition-colors ${
                    filterTab === t.id
                      ? 'bg-[#1D56F0] text-white'
                      : 'bg-[#F3F5F9] text-[#4E5968]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="w-full max-w-[1440px] mx-auto px-4 md:px-6 lg:px-8 pt-4 space-y-4">
        {mode === 'history' && (
          <div className="bg-[#EFF4FF] rounded-2xl px-3.5 py-2.5 flex items-center gap-2 text-[11.5px] md:text-[12.5px] text-[#1E3A8A]">
            <ShieldAlert className="w-4 h-4 text-[#1D56F0] shrink-0" />
            <span>진행 중인 대여 내역은 반납 완료 전까지 삭제되지 않고 보호됩니다.</span>
          </div>
        )}

        {filteredRentals.length === 0 ? (
          <div className="bg-white rounded-2xl p-8 text-center border border-[#ECEFF4]">
            <MessageSquare className="w-8 h-8 text-[#CBD5E1] mx-auto mb-2" />
            <p className="text-[13.5px] font-bold text-[#4E5968]">
              해당하는 대여 내역이 없습니다.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-4">
          {filteredRentals.map((rental) => {
            const isOwner = rental.ownerId === currentUser.id;
            const partnerName = isOwner ? rental.borrowerNickname : rental.ownerNickname;
            const partnerDept = isOwner ? rental.borrowerDepartment : rental.ownerDepartment;
            const roomMsgs = messagesByRental[rental.id] || [];
            const lastMsg = roomMsgs[roomMsgs.length - 1];

            return (
              <button
                key={rental.id}
                type="button"
                onClick={() => onSelectRental(rental.id)}
                className="w-full bg-white rounded-2xl p-3.5 border border-[#ECEFF4] text-left hover:border-[#CBD5E1] active:scale-[0.99] transition-all cursor-pointer"
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${getBadgeStyle(
                        rental.status
                      )}`}
                    >
                      {rental.status}
                    </span>
                    <span className="text-[11px] font-semibold text-[#6B7280]">
                      {isOwner ? '내가 빌려줌' : '내가 빌림'}
                    </span>
                  </div>
                  <span className="text-[11px] text-[#8B95A1] tabular-nums">
                    {rental.startDate.slice(5)} ~ {rental.endDate.slice(5)}
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <div className="w-14 h-14 rounded-xl overflow-hidden bg-[#F3F5F9] shrink-0">
                    <ItemImage
                      src={rental.itemImage}
                      alt={rental.itemTitle}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-[14px] font-extrabold text-[#111827] truncate">
                      {rental.itemTitle}
                    </h3>
                    <p className="text-[12px] text-[#4E5968] mt-0.5 truncate">
                      {partnerName} ({partnerDept}) · {rental.pickupLocation}
                    </p>
                    {lastMsg && (
                      <p className="text-[11.5px] text-[#8B95A1] mt-1 truncate">
                        {lastMsg.text}
                      </p>
                    )}
                  </div>
                  <ChevronRight className="w-4 h-4 text-[#9CA3AF] shrink-0" />
                </div>

                {rental.status === '대여 중' && (
                  <div className="mt-2.5 pt-2 border-t border-[#F3F5F9] flex items-center justify-between text-[11.5px]">
                    <span className="inline-flex items-center gap-1 text-[#1D56F0] font-bold">
                      <Clock className="w-3.5 h-3.5" />
                      반납 관리 및 1:1 채팅 열기
                    </span>
                    <span className="text-[#059669] font-bold">
                      {rental.reminderEnabled ? '알림 ON' : '알림 OFF'}
                    </span>
                  </div>
                )}
              </button>
            );
          })}
          </div>
        )}
      </div>
    </div>
  );
};
