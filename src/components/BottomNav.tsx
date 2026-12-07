import React from 'react';
import { Home, MessageSquare, Plus, ReceiptText, User } from 'lucide-react';
import type { TabRoute } from '../types';

interface BottomNavProps {
  activeTab: TabRoute;
  onSelectTab: (tab: TabRoute) => void;
  unreadChatCount?: number;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  onSelectTab,
  unreadChatCount = 0,
}) => {
  const getTabColor = (tab: TabRoute) =>
    activeTab === tab ? 'text-[#1D56F0]' : 'text-[#8B95A1] hover:text-[#4E5968]';

  return (
    <nav
      aria-label="하단 내비게이션"
      className="md:hidden fixed bottom-0 left-0 right-0 w-full bg-white border-t border-[#ECEFF4] px-2 pt-1.5 pb-2 grid grid-cols-5 items-end z-30"
    >
      <button
        type="button"
        onClick={() => onSelectTab('home')}
        className={`flex flex-col items-center justify-center gap-0.5 py-1 min-h-[46px] transition-colors cursor-pointer ${getTabColor(
          'home'
        )}`}
      >
        <Home
          className="w-[21px] h-[21px]"
          strokeWidth={activeTab === 'home' ? 2.4 : 1.9}
          fill={activeTab === 'home' ? 'currentColor' : 'none'}
        />
        <span className="text-[10.5px] font-semibold whitespace-nowrap">홈</span>
      </button>

      <button
        type="button"
        onClick={() => onSelectTab('history')}
        className={`flex flex-col items-center justify-center gap-0.5 py-1 min-h-[46px] transition-colors cursor-pointer ${getTabColor(
          'history'
        )}`}
      >
        <ReceiptText
          className="w-[21px] h-[21px]"
          strokeWidth={activeTab === 'history' ? 2.4 : 1.9}
        />
        <span className="text-[10.5px] font-semibold whitespace-nowrap">대여내역</span>
      </button>

      <button
        type="button"
        onClick={() => onSelectTab('register')}
        className="flex flex-col items-center justify-center gap-1 pb-1 relative cursor-pointer group"
      >
        <span className="w-[50px] h-[50px] -mt-7 rounded-full bg-[#1D56F0] text-white flex items-center justify-center shadow-[0_6px_16px_rgba(29,86,240,0.38)] border-[3.5px] border-white group-active:scale-95 transition-transform">
          <Plus className="w-6 h-6" strokeWidth={2.7} />
        </span>
        <span
          className={`text-[10.5px] font-semibold whitespace-nowrap ${
            activeTab === 'register' ? 'text-[#1D56F0]' : 'text-[#4E5968]'
          }`}
        >
          물품등록
        </span>
      </button>

      <button
        type="button"
        onClick={() => onSelectTab('chat')}
        className={`flex flex-col items-center justify-center gap-0.5 py-1 min-h-[46px] relative transition-colors cursor-pointer ${getTabColor(
          'chat'
        )}`}
      >
        <div className="relative">
          <MessageSquare
            className="w-[21px] h-[21px]"
            strokeWidth={activeTab === 'chat' ? 2.4 : 1.9}
            fill={activeTab === 'chat' ? 'currentColor' : 'none'}
          />
          {unreadChatCount > 0 && (
            <span className="absolute -top-1 -right-1.5 min-w-[14px] h-[14px] px-1 rounded-full bg-[#EF4444] text-white text-[9px] font-bold flex items-center justify-center">
              {unreadChatCount}
            </span>
          )}
        </div>
        <span className="text-[10.5px] font-semibold whitespace-nowrap">채팅</span>
      </button>

      <button
        type="button"
        onClick={() => onSelectTab('mypage')}
        className={`flex flex-col items-center justify-center gap-0.5 py-1 min-h-[46px] transition-colors cursor-pointer ${getTabColor(
          'mypage'
        )}`}
      >
        <User
          className="w-[21px] h-[21px]"
          strokeWidth={activeTab === 'mypage' ? 2.4 : 1.9}
          fill={activeTab === 'mypage' ? 'currentColor' : 'none'}
        />
        <span className="text-[10.5px] font-semibold whitespace-nowrap">마이페이지</span>
      </button>
    </nav>
  );
};
