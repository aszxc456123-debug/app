import React from 'react';
import {
  Handshake,
  Home,
  MessageSquare,
  Plus,
  ReceiptText,
  User,
} from 'lucide-react';
import type { TabRoute } from '../types';

interface TopNavProps {
  activeTab: TabRoute;
  onSelectTab: (tab: TabRoute) => void;
  unreadChatCount?: number;
}

export const TopNav: React.FC<TopNavProps> = ({
  activeTab,
  onSelectTab,
  unreadChatCount = 0,
}) => {
  const navItems: {
    id: TabRoute;
    label: string;
    icon: React.ReactNode;
    badge?: number;
    isPrimary?: boolean;
  }[] = [
    {
      id: 'home',
      label: '홈',
      icon: <Home className="w-[18px] h-[18px]" />,
    },
    {
      id: 'history',
      label: '대여내역',
      icon: <ReceiptText className="w-[18px] h-[18px]" />,
    },
    {
      id: 'chat',
      label: '채팅',
      icon: <MessageSquare className="w-[18px] h-[18px]" />,
      badge: unreadChatCount,
    },
    {
      id: 'mypage',
      label: '마이페이지',
      icon: <User className="w-[18px] h-[18px]" />,
    },
    {
      id: 'register',
      label: '물품등록',
      icon: <Plus className="w-[18px] h-[18px]" strokeWidth={2.6} />,
      isPrimary: true,
    },
  ];

  return (
    <header className="hidden md:block sticky top-0 z-40 w-full bg-white border-b border-[#ECEFF4]">
      <div className="w-full max-w-[1440px] mx-auto px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
        <button
          type="button"
          onClick={() => onSelectTab('home')}
          className="flex items-center gap-2.5 cursor-pointer shrink-0"
        >
          <div className="w-9 h-9 rounded-xl bg-[#1D56F0] flex items-center justify-center shadow-[0_4px_12px_rgba(29,86,240,0.24)]">
            <Handshake className="w-5 h-5 text-white" strokeWidth={2.3} />
          </div>
          <span className="text-[17px] font-extrabold tracking-tight text-[#111827] whitespace-nowrap">
            인하공전 빌려줘
          </span>
        </button>

        <nav aria-label="상단 내비게이션" className="flex items-center gap-2 lg:gap-3">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            if (item.isPrimary) {
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  className={`ml-2 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-[13.5px] font-bold whitespace-nowrap transition-all cursor-pointer ${
                    isActive
                      ? 'bg-[#1748D1] text-white shadow-sm'
                      : 'bg-[#1D56F0] hover:bg-[#1748D1] text-white shadow-[0_4px_12px_rgba(29,86,240,0.24)]'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              );
            }

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`relative inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[14px] font-bold whitespace-nowrap transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[#EFF4FF] text-[#1D56F0]'
                    : 'text-[#4E5968] hover:text-[#111827] hover:bg-[#F3F5F9]'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
                {item.badge && item.badge > 0 ? (
                  <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#EF4444] text-white text-[10.5px] font-bold inline-flex items-center justify-center">
                    {item.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
};
