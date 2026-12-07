import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BottomNav } from './components/BottomNav';
import { TopNav } from './components/TopNav';
import {
  INITIAL_BORROW_REQUESTS,
  INITIAL_ITEMS,
  INITIAL_MESSAGES,
  INITIAL_NOTIFICATIONS,
  INITIAL_RENTALS,
  INITIAL_REVIEWS,
  MOCK_CURRENT_USER,
} from './data/mockData';
import { isSupabaseConfigured, supabase } from './lib/supabase';
import { HomeScreen } from './screens/HomeScreen';
import { ItemDetailScreen } from './screens/ItemDetailScreen';
import { MyPageScreen } from './screens/MyPageScreen';
import { OnboardingScreen } from './screens/OnboardingScreen';
import { RegisterScreen } from './screens/RegisterScreen';
import { RentalChatScreen } from './screens/RentalChatScreen';
import { RentalHistoryScreen } from './screens/RentalHistoryScreen';
import {
  createItemInDb,
  createRentalInDb,
  createReviewInDb,
  ensureUserProfile,
  fetchItems,
  fetchMyRentals,
  fetchReviewsForUser,
  requestRentalExtensionInDb,
  respondRentalExtensionInDb,
  sendChatMessageInDb,
  toggleRentalReminderInDb,
  updateRentalPickupInDb,
  updateRentalWorkflowInDb,
} from './services/supabaseService';
import type {
  AppNotification,
  BorrowRequestPost,
  CampusReview,
  ChatMessage,
  RentalItem,
  RentalRecord,
  RentalStepStatus,
  StudentUser,
  TabRoute,
} from './types';

const DEFAULT_MOCK_WISHLIST = [
  'item-calc-570ex',
  'item-powerbank-20k',
  'item-umbrella-navy',
  'item-charger-65w',
  'item-laptop-m2',
];

const DEMO_USER_STORAGE_KEY = 'inhatc_demo_session_user';
const DEMO_DATA_STORAGE_KEY = 'inhatc_demo_session_data';

interface PersistedDemoData {
  items: RentalItem[];
  rentals: RentalRecord[];
  messagesByRental: Record<string, ChatMessage[]>;
  borrowRequests: BorrowRequestPost[];
  reviews: CampusReview[];
  notifications: AppNotification[];
  wishlistIds: string[];
}

function loadDemoSessionUser(): StudentUser | null {
  try {
    const raw = localStorage.getItem(DEMO_USER_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StudentUser;
    if (parsed && parsed.isMockUser && !parsed.isVerified && parsed.id) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

function loadDemoSessionData(): PersistedDemoData | null {
  try {
    const raw = localStorage.getItem(DEMO_DATA_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as PersistedDemoData;
  } catch {
    return null;
  }
}

function getWishlistStorageKey(userId: string) {
  return `inhatc_borrow_wishlist_${userId}`;
}

export default function App() {
  const initialDemoUser = useMemo(() => loadDemoSessionUser(), []);
  const initialDemoData = useMemo(
    () => (initialDemoUser ? loadDemoSessionData() : null),
    [initialDemoUser]
  );

  const [currentUser, setCurrentUser] = useState<StudentUser | null>(initialDemoUser);
  const [activeTab, setActiveTab] = useState<TabRoute>('home');
  const [selectedItem, setSelectedItem] = useState<RentalItem | null>(null);
  const [activeRentalId, setActiveRentalId] = useState<string | null>(null);

  const [items, setItems] = useState<RentalItem[]>(
    initialDemoData?.items || INITIAL_ITEMS
  );
  const [rentals, setRentals] = useState<RentalRecord[]>(
    initialDemoData?.rentals || INITIAL_RENTALS
  );
  const [messagesByRental, setMessagesByRental] = useState<
    Record<string, ChatMessage[]>
  >(initialDemoData?.messagesByRental || INITIAL_MESSAGES);
  const [borrowRequests, setBorrowRequests] = useState<BorrowRequestPost[]>(
    initialDemoData?.borrowRequests || INITIAL_BORROW_REQUESTS
  );
  const [reviews, setReviews] = useState<CampusReview[]>(
    initialDemoData?.reviews || INITIAL_REVIEWS
  );
  const [mockNotifications, setMockNotifications] = useState<AppNotification[]>(
    initialDemoData?.notifications || INITIAL_NOTIFICATIONS
  );
  const [readNotifIds, setReadNotifIds] = useState<string[]>([]);
  const [wishlistIds, setWishlistIds] = useState<string[]>(
    initialDemoData?.wishlistIds || DEFAULT_MOCK_WISHLIST
  );
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const itemsRef = useRef<RentalItem[]>(items);
  itemsRef.current = items;

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 3200);
  }, []);

  const loadLiveItems = useCallback(
    async (hasAuthSession: boolean): Promise<RentalItem[] | null> => {
      if (!isSupabaseConfigured || !supabase) return null;
      try {
        const liveItems = await fetchItems(hasAuthSession);
        setItems(liveItems);
        setSelectedItem((prev) =>
          prev ? liveItems.find((it) => it.id === prev.id) || prev : null
        );
        return liveItems;
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : '물품 데이터를 불러오는 중 오류가 발생했습니다.';
        showToast(msg);
        return null;
      }
    },
    [showToast]
  );

  const loadAuthenticatedUserData = useCallback(
    async (user: StudentUser, knownItems?: RentalItem[]) => {
      if (!isSupabaseConfigured || !supabase || user.isMockUser) return;
      try {
        const currentItems = knownItems ?? (await loadLiveItems(true)) ?? itemsRef.current;
        const [{ rentals: dbRentals, messagesByRental: dbMsgs }, dbReviews] =
          await Promise.all([
            fetchMyRentals(user.id, currentItems),
            fetchReviewsForUser(user.id),
          ]);
        setRentals(dbRentals);
        setMessagesByRental(dbMsgs);
        setReviews(dbReviews);
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : '사용자 대여 및 채팅 데이터를 불러오지 못했습니다.';
        showToast(msg);
      }
    },
    [loadLiveItems, showToast]
  );

  // Persist demo user & isolated demo data in localStorage so demo login state survives refresh
  useEffect(() => {
    if (!currentUser || !currentUser.isMockUser) return;
    try {
      localStorage.setItem(DEMO_USER_STORAGE_KEY, JSON.stringify(currentUser));
      const demoPayload: PersistedDemoData = {
        items,
        rentals,
        messagesByRental,
        borrowRequests,
        reviews,
        notifications: mockNotifications,
        wishlistIds,
      };
      localStorage.setItem(DEMO_DATA_STORAGE_KEY, JSON.stringify(demoPayload));
    } catch {
      // Ignore storage quota errors (e.g. large uploaded images)
    }
  }, [
    currentUser,
    items,
    rentals,
    messagesByRental,
    borrowRequests,
    reviews,
    mockNotifications,
    wishlistIds,
  ]);

  // Restore wishlist for real authenticated user
  useEffect(() => {
    if (!currentUser || currentUser.isMockUser) return;
    try {
      const saved = localStorage.getItem(getWishlistStorageKey(currentUser.id));
      setWishlistIds(saved ? (JSON.parse(saved) as string[]) : []);
    } catch {
      setWishlistIds([]);
    }
  }, [currentUser]);

  // Restore and listen to Supabase Auth session ONLY when not in isolated demo mode
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    if (loadDemoSessionUser()) return;

    const mapSessionUser = async (sessionUser: { id: string; email?: string }) => {
      const email = sessionUser.email;
      if (!email || !email.toLowerCase().endsWith('@itc.ac.kr')) {
        await supabase?.auth.signOut();
        setCurrentUser(null);
        return;
      }
      try {
        const { data: userRes } = await supabase!.auth.getUser();
        if (!userRes.user) return;
        const profileUser = await ensureUserProfile(userRes.user);
        setCurrentUser(profileUser);
        await loadAuthenticatedUserData(profileUser);
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : '재학생 프로필 연동 중 오류가 발생했습니다.';
        showToast(msg);
      }
    };

    void supabase.auth.getSession().then(({ data }) => {
      if (data.session?.user && !loadDemoSessionUser()) {
        void mapSessionUser(data.session.user);
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (loadDemoSessionUser()) return;
      if (session?.user) {
        void mapSessionUser(session.user);
      } else {
        setCurrentUser((prev) => (prev && !prev.isMockUser ? null : prev));
      }
    });

    return () => {
      listener.subscription.unsubscribe();
    };
  }, [loadAuthenticatedUserData, showToast]);

  // Realtime updates for real authenticated users only
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase || !currentUser || currentUser.isMockUser) {
      return;
    }

    const channel = supabase
      .channel(`inhatc_user_${currentUser.id}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'chat_messages' },
        () => {
          void loadAuthenticatedUserData(currentUser, itemsRef.current);
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'rentals' },
        () => {
          void loadAuthenticatedUserData(currentUser);
        }
      )
      .subscribe();

    return () => {
      void supabase?.removeChannel(channel);
    };
  }, [currentUser, loadAuthenticatedUserData]);

  const resetDemoDataset = () => {
    setItems(INITIAL_ITEMS);
    setRentals(INITIAL_RENTALS);
    setMessagesByRental(INITIAL_MESSAGES);
    setBorrowRequests(INITIAL_BORROW_REQUESTS);
    setReviews(INITIAL_REVIEWS);
    setMockNotifications(INITIAL_NOTIFICATIONS);
    setWishlistIds(DEFAULT_MOCK_WISHLIST);
  };

  const handleSkipMock = () => {
    resetDemoDataset();
    setCurrentUser(MOCK_CURRENT_USER);
    setActiveTab('home');
    setSelectedItem(null);
    setActiveRentalId(null);
    showToast('시연용 테스트 사용자로 입장했습니다.');
  };

  const handleAuthenticated = async (user: StudentUser) => {
    setCurrentUser(user);
    setActiveTab('home');
    setSelectedItem(null);
    setActiveRentalId(null);
    if (user.isMockUser) {
      resetDemoDataset();
      showToast('시연용 테스트 로그인으로 입장했습니다.');
    } else {
      setRentals([]);
      setMessagesByRental({});
      setReviews([]);
      await loadAuthenticatedUserData(user);
      showToast('인하공전 재학생 웹메일 인증이 완료되었습니다!');
    }
  };

  const handleLogout = async () => {
    try {
      localStorage.removeItem(DEMO_USER_STORAGE_KEY);
      localStorage.removeItem(DEMO_DATA_STORAGE_KEY);
    } catch {
      // Ignore storage error
    }
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
    }
    setCurrentUser(null);
    setSelectedItem(null);
    setActiveRentalId(null);
    setActiveTab('home');
    resetDemoDataset();
    showToast('로그아웃되었습니다.');
  };

  const handleToggleWishlist = (itemId: string) => {
    setWishlistIds((prev) => {
      const exists = prev.includes(itemId);
      const next = exists ? prev.filter((id) => id !== itemId) : [...prev, itemId];
      if (currentUser && !currentUser.isMockUser) {
        try {
          localStorage.setItem(
            getWishlistStorageKey(currentUser.id),
            JSON.stringify(next)
          );
        } catch {
          // Ignore storage quota error
        }
      }
      showToast(exists ? '관심 물품에서 해제했습니다.' : '관심 물품에 추가했습니다.');
      return next;
    });
  };

  const handleRegisterItem = async (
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
  ): Promise<{ ok: boolean; error?: string }> => {
    if (!currentUser) {
      return { ok: false, error: '로그인이 필요합니다.' };
    }

    // Isolated demo mode: register into separate test dataset without touching real DB
    if (currentUser.isMockUser) {
      const newDemoItem: RentalItem = {
        ...itemData,
        id: `demo-item-${Date.now()}`,
        ownerId: currentUser.id,
        ownerNickname: currentUser.nickname,
        ownerDepartment: currentUser.department,
        ownerVerified: false,
        ownerMannerScore: currentUser.mannerScore,
        ownerCompletedCount: currentUser.completedCount,
        status: '대여 가능',
        bookedDates: [6, 7],
        createdAt: new Date().toISOString(),
      };
      setItems((prev) => [newDemoItem, ...prev]);
      setActiveTab('home');
      return { ok: true };
    }

    if (!isSupabaseConfigured || !supabase) {
      return { ok: false, error: 'Supabase 연결이 설정되어 있지 않습니다.' };
    }

    try {
      const created = await createItemInDb(itemData, currentUser);
      setItems((prev) => [created, ...prev]);
      setActiveTab('home');
      return { ok: true };
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : '물품 등록 저장 중 오류가 발생했습니다.';
      return { ok: false, error: msg };
    }
  };

  const handleAddBorrowRequest = (
    req: Omit<
      BorrowRequestPost,
      'id' | 'authorId' | 'authorNickname' | 'authorDepartment' | 'createdAt'
    >
  ) => {
    if (!currentUser) return;
    const newReq: BorrowRequestPost = {
      ...req,
      id: `req-${Date.now()}`,
      authorId: currentUser.id,
      authorNickname: currentUser.nickname,
      authorDepartment: currentUser.department,
      createdAt: '방금 전',
    };
    setBorrowRequests((prev) => [newReq, ...prev]);
    showToast('빌려주세요 요청이 캠퍼스 피드에 등록되었습니다.');
  };

  const handleStartChat = async (item: RentalItem) => {
    if (!currentUser) return;

    const existing = rentals.find(
      (r) =>
        r.itemId === item.id &&
        (r.borrowerId === currentUser.id || r.ownerId === currentUser.id)
    );
    if (existing) {
      setSelectedItem(null);
      setActiveTab('chat');
      setActiveRentalId(existing.id);
      return;
    }

    if (item.ownerId && item.ownerId === currentUser.id) {
      showToast('내가 등록한 물품에는 대여 문의 채팅을 시작할 수 없습니다.');
      return;
    }

    if (currentUser.isMockUser) {
      const newRentalId = `demo-rental-${Date.now()}`;
      const newRental: RentalRecord = {
        id: newRentalId,
        itemId: item.id,
        itemTitle: item.title,
        itemImage: item.images[0] || '',
        dailyPrice: item.dailyPrice,
        deposit: item.deposit,
        isFree: item.isFree,
        ownerId: item.ownerId,
        ownerNickname: item.ownerNickname,
        ownerDepartment: item.ownerDepartment,
        ownerVerified: item.ownerVerified,
        borrowerId: currentUser.id,
        borrowerNickname: currentUser.nickname,
        borrowerDepartment: currentUser.department,
        borrowerVerified: currentUser.isVerified,
        startDate: '2026-12-10',
        endDate: '2026-12-12',
        days: 3,
        totalRentalFee: item.isFree ? 0 : item.dailyPrice * 3,
        pickupTimeText: '시간 협의 중',
        pickupLocation: `인하공전 ${item.primaryLocation}`,
        status: '대여 신청',
        reminderEnabled: true,
        paymentNote: item.isFree
          ? '무료 대여'
          : '직거래 현장 정산 (시연 모드)',
        createdAt: new Date().toISOString(),
      };
      setRentals((prev) => [newRental, ...prev]);
      setMessagesByRental((prev) => ({
        ...prev,
        [newRentalId]: [
          {
            id: `msg-init-${Date.now()}`,
            rentalId: newRentalId,
            senderId: currentUser.id,
            senderName: currentUser.nickname,
            text: `안녕하세요! '${item.title}' 대여 문의드립니다.`,
            timestamp: '방금',
          },
        ],
      }));
      setSelectedItem(null);
      setActiveTab('chat');
      setActiveRentalId(newRentalId);
      return;
    }

    try {
      const createdRental = await createRentalInDb({
        item,
        borrower: currentUser,
        startDate: '2026-12-10',
        dueDate: '2026-12-12',
        days: 3,
        location: item.primaryLocation || '7호관',
        pickupScheduleText: '시간 협의 중',
        initialMessageText: item.ownerId
          ? `안녕하세요! '${item.title}' 대여 문의드립니다.`
          : undefined,
      });

      await loadAuthenticatedUserData(currentUser);
      setSelectedItem(null);
      setActiveTab('chat');
      setActiveRentalId(createdRental.id);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : '채팅방 생성 중 오류가 발생했습니다.'
      );
    }
  };

  const handleSubmitRental = async ({
    item,
    startDay,
    endDay,
    monthYear,
    location,
  }: {
    item: RentalItem;
    startDay: number;
    endDay: number;
    monthYear: string;
    location: string;
  }) => {
    if (!currentUser) return;

    if (item.ownerId && item.ownerId === currentUser.id) {
      showToast('내가 등록한 물품은 본인이 대여 신청할 수 없습니다.');
      return;
    }

    const pad = (n: number) => String(n).padStart(2, '0');
    const startDate = `${monthYear}-${pad(startDay)}`;
    const endDate = `${monthYear}-${pad(endDay)}`;
    const days = endDay - startDay + 1;
    const pickupScheduleText = `${Number(monthYear.slice(5))}월 ${startDay}일 오후 1:30`;

    if (currentUser.isMockUser) {
      const totalRentalFee = item.isFree ? 0 : item.dailyPrice * days;
      const newRentalId = `demo-rental-${Date.now()}`;
      const newRental: RentalRecord = {
        id: newRentalId,
        itemId: item.id,
        itemTitle: item.title,
        itemImage: item.images[0] || '',
        dailyPrice: item.dailyPrice,
        deposit: item.deposit,
        isFree: item.isFree,
        ownerId: item.ownerId,
        ownerNickname: item.ownerNickname,
        ownerDepartment: item.ownerDepartment,
        ownerVerified: item.ownerVerified,
        borrowerId: currentUser.id,
        borrowerNickname: currentUser.nickname,
        borrowerDepartment: currentUser.department,
        borrowerVerified: currentUser.isVerified,
        startDate,
        endDate,
        days,
        totalRentalFee,
        pickupTimeText: pickupScheduleText,
        pickupLocation: `인하공전 ${location}`,
        status: '대여 신청',
        reminderEnabled: true,
        paymentNote: item.isFree
          ? '무료 대여'
          : '직거래 현장 확인 (시연 모드)',
        createdAt: new Date().toISOString(),
      };

      setRentals((prev) => [newRental, ...prev]);

      if (monthYear === '2026-12') {
        const addedDays: number[] = [];
        for (let d = startDay; d <= endDay; d++) addedDays.push(d);
        setItems((prev) =>
          prev.map((it) =>
            it.id === item.id
              ? {
                  ...it,
                  status: '예약 중',
                  bookedDates: Array.from(new Set([...it.bookedDates, ...addedDays])),
                }
              : it
          )
        );
      }

      setMessagesByRental((prev) => ({
        ...prev,
        [newRentalId]: [
          {
            id: `msg-sys-${Date.now()}`,
            rentalId: newRentalId,
            senderId: 'system',
            senderName: '시스템',
            text: `${startDate} ~ ${endDate} (${days}일) 대여 신청이 접수되었습니다. (${location})`,
            timestamp: '방금',
            isSystem: true,
          },
          {
            id: `msg-borrow-${Date.now() + 1}`,
            rentalId: newRentalId,
            senderId: currentUser.id,
            senderName: currentUser.nickname,
            text: `안녕하세요! ${startDate.slice(5)}부터 ${days}일간 대여 신청했습니다. ${location}에서 뵐 수 있을까요?`,
            timestamp: '방금',
          },
        ],
      }));

      setMockNotifications((prev) => [
        {
          id: `notif-${Date.now()}`,
          title: '대여 신청 완료',
          message: `${item.title} 대여 신청이 완료되어 1:1 채팅이 열렸습니다.`,
          timeText: '방금 전',
          isRead: false,
          rentalId: newRentalId,
          type: 'request',
        },
        ...prev,
      ]);

      setSelectedItem(null);
      setActiveTab('chat');
      setActiveRentalId(newRentalId);
      showToast('대여 신청이 접수되었습니다. 채팅에서 수령 약속을 잡아보세요!');
      return;
    }

    try {
      const createdRental = await createRentalInDb({
        item,
        borrower: currentUser,
        startDate,
        dueDate: endDate,
        days,
        location,
        pickupScheduleText,
        initialMessageText: item.ownerId
          ? `안녕하세요! ${startDate.slice(5)}부터 ${days}일간 대여 신청했습니다. ${location}에서 뵐 수 있을까요?`
          : undefined,
      });

      await loadAuthenticatedUserData(currentUser);
      setSelectedItem(null);
      setActiveTab('chat');
      setActiveRentalId(createdRental.id);
      showToast('대여 신청이 데이터베이스에 저장되었습니다!');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : '대여 신청 저장 중 오류가 발생했습니다.'
      );
    }
  };

  const handleSendMessage = async (
    rentalId: string,
    text: string
  ): Promise<boolean> => {
    if (!currentUser) return false;

    if (currentUser.isMockUser) {
      const now = new Date();
      const timestamp = `${String(now.getHours()).padStart(2, '0')}:${String(
        now.getMinutes()
      ).padStart(2, '0')}`;
      const newMsg: ChatMessage = {
        id: `msg-${Date.now()}`,
        rentalId,
        senderId: currentUser.id,
        senderName: currentUser.nickname,
        text,
        timestamp,
      };
      setMessagesByRental((prev) => ({
        ...prev,
        [rentalId]: [...(prev[rentalId] || []), newMsg],
      }));
      return true;
    }

    const targetRental = rentals.find((r) => r.id === rentalId);
    if (!targetRental) {
      showToast('대여 정보를 찾을 수 없습니다.');
      return false;
    }

    try {
      const insertedMsg = await sendChatMessageInDb({
        rental: targetRental,
        senderId: currentUser.id,
        content: text,
      });

      if (insertedMsg) {
        const enriched: ChatMessage = {
          ...insertedMsg,
          senderName: currentUser.nickname,
        };
        setMessagesByRental((prev) => ({
          ...prev,
          [rentalId]: [...(prev[rentalId] || []), enriched],
        }));
      }
      return true;
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : '메시지 전송 중 오류가 발생했습니다.'
      );
      return false;
    }
  };

  const handleUpdateRentalStatus = async (
    rentalId: string,
    nextStatus: RentalStepStatus
  ): Promise<boolean> => {
    if (!currentUser) return false;

    const target = rentals.find((r) => r.id === rentalId);
    if (!target) return false;

    const statusMsgMap: Record<RentalStepStatus, string> = {
      '대여 신청': '대여 신청이 접수되었습니다.',
      승인: '물품 소유자가 대여 신청을 승인했습니다.',
      '물품 수령': '물품 수령이 확인되었습니다.',
      '대여 중': '대여가 시작되었습니다. 반납 일정을 확인해 주세요.',
      '반납 완료': '반납이 완료되어 물품이 다시 대여 가능 상태로 전환되었습니다.',
      거절: '대여 신청이 거절되었습니다.',
    };

    if (currentUser.isMockUser) {
      setRentals((prev) =>
        prev.map((r) => (r.id === rentalId ? { ...r, status: nextStatus } : r))
      );

      setItems((prev) =>
        prev.map((it) => {
          if (it.id !== target.itemId) return it;
          if (nextStatus === '승인') return { ...it, status: '예약 중' };
          if (nextStatus === '물품 수령' || nextStatus === '대여 중') {
            return { ...it, status: '대여 중' };
          }
          if (nextStatus === '반납 완료' || nextStatus === '거절') {
            return { ...it, status: '대여 가능' };
          }
          return it;
        })
      );

      setMessagesByRental((prev) => ({
        ...prev,
        [rentalId]: [
          ...(prev[rentalId] || []),
          {
            id: `msg-st-${Date.now()}`,
            rentalId,
            senderId: 'system',
            senderName: '시스템',
            text: statusMsgMap[nextStatus],
            timestamp: '방금',
            isSystem: true,
          },
        ],
      }));

      showToast(statusMsgMap[nextStatus]);
      return true;
    }

    try {
      await updateRentalWorkflowInDb({
        rental: target,
        actorId: currentUser.id,
        nextStatus,
      });

      await loadAuthenticatedUserData(currentUser);
      if (nextStatus === '거절') {
        setActiveRentalId(null);
        showToast('대여 신청이 거절되어 물품이 대여 가능 상태로 복구되었습니다.');
      } else {
        showToast(statusMsgMap[nextStatus]);
      }
      return true;
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : '상태 변경 저장 중 오류가 발생했습니다.'
      );
      return false;
    }
  };

  const handleUpdatePickup = async (
    rentalId: string,
    pickupTimeText: string,
    pickupLocation: string
  ): Promise<boolean> => {
    if (!currentUser) return false;

    if (currentUser.isMockUser) {
      setRentals((prev) =>
        prev.map((r) =>
          r.id === rentalId ? { ...r, pickupTimeText, pickupLocation } : r
        )
      );
      setMessagesByRental((prev) => ({
        ...prev,
        [rentalId]: [
          ...(prev[rentalId] || []),
          {
            id: `msg-loc-${Date.now()}`,
            rentalId,
            senderId: 'system',
            senderName: '시스템',
            text: `수령 약속이 변경되었습니다: ${pickupTimeText} · ${pickupLocation}`,
            timestamp: '방금',
            isSystem: true,
          },
        ],
      }));
      showToast('수령 시간 및 장소가 변경되었습니다.');
      return true;
    }

    const target = rentals.find((r) => r.id === rentalId);
    if (!target) return false;

    try {
      await updateRentalPickupInDb({
        rental: target,
        actorId: currentUser.id,
        pickupTimeText,
        pickupLocation,
      });
      await loadAuthenticatedUserData(currentUser, itemsRef.current);
      showToast('수령 시간 및 장소가 데이터베이스에 저장되었습니다.');
      return true;
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : '약속 변경 저장 중 오류가 발생했습니다.'
      );
      return false;
    }
  };

  const handleToggleReminder = async (rentalId: string) => {
    if (!currentUser) return;
    const target = rentals.find((r) => r.id === rentalId);
    if (!target) return;

    if (currentUser.isMockUser) {
      setRentals((prev) =>
        prev.map((r) =>
          r.id === rentalId ? { ...r, reminderEnabled: !r.reminderEnabled } : r
        )
      );
      showToast('반납 알림 설정이 업데이트되었습니다.');
      return;
    }

    try {
      const nextEnabled = !target.reminderEnabled;
      await toggleRentalReminderInDb(rentalId, nextEnabled);
      setRentals((prev) =>
        prev.map((r) =>
          r.id === rentalId ? { ...r, reminderEnabled: nextEnabled } : r
        )
      );
      showToast('반납 알림 설정이 저장되었습니다.');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : '알림 설정 저장 중 오류가 발생했습니다.'
      );
    }
  };

  const handleRequestExtension = async (
    rentalId: string,
    newEndDate: string
  ): Promise<boolean> => {
    if (!currentUser) return false;

    if (currentUser.isMockUser) {
      setRentals((prev) =>
        prev.map((r) =>
          r.id === rentalId
            ? {
                ...r,
                extensionRequestedTo: newEndDate,
                extensionStatus: '대기 중',
              }
            : r
        )
      );
      setMessagesByRental((prev) => ({
        ...prev,
        [rentalId]: [
          ...(prev[rentalId] || []),
          {
            id: `msg-ext-${Date.now()}`,
            rentalId,
            senderId: 'system',
            senderName: '시스템',
            text: `${newEndDate}까지 대여 기간 연장을 요청했습니다.`,
            timestamp: '방금',
            isSystem: true,
          },
        ],
      }));
      showToast('대여 기간 연장 요청을 전송했습니다.');
      return true;
    }

    const target = rentals.find((r) => r.id === rentalId);
    if (!target) return false;

    try {
      await requestRentalExtensionInDb({
        rental: target,
        actorId: currentUser.id,
        newEndDate,
      });
      await loadAuthenticatedUserData(currentUser, itemsRef.current);
      showToast('대여 기간 연장 요청이 저장되었습니다.');
      return true;
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : '연장 요청 저장 중 오류가 발생했습니다.'
      );
      return false;
    }
  };

  const handleRespondExtension = async (rentalId: string, approved: boolean) => {
    if (!currentUser) return;

    if (currentUser.isMockUser) {
      setRentals((prev) =>
        prev.map((r) => {
          if (r.id !== rentalId) return r;
          if (!approved) {
            return { ...r, extensionStatus: '거절됨' };
          }
          return {
            ...r,
            endDate: r.extensionRequestedTo || r.endDate,
            extensionStatus: '승인됨',
          };
        })
      );
      setMessagesByRental((prev) => ({
        ...prev,
        [rentalId]: [
          ...(prev[rentalId] || []),
          {
            id: `msg-ext-res-${Date.now()}`,
            rentalId,
            senderId: 'system',
            senderName: '시스템',
            text: approved
              ? '대여 기간 연장 요청이 승인되었습니다.'
              : '대여 기간 연장 요청이 거절되었습니다.',
            timestamp: '방금',
            isSystem: true,
          },
        ],
      }));
      showToast(approved ? '연장을 승인했습니다.' : '연장을 거절했습니다.');
      return;
    }

    const target = rentals.find((r) => r.id === rentalId);
    if (!target) return;

    try {
      await respondRentalExtensionInDb({
        rental: target,
        actorId: currentUser.id,
        approved,
        newEndDate: target.extensionRequestedTo,
      });
      await loadAuthenticatedUserData(currentUser, itemsRef.current);
      showToast(approved ? '연장을 승인했습니다.' : '연장을 거절했습니다.');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : '연장 응답 저장 중 오류가 발생했습니다.'
      );
    }
  };

  const handleSubmitReview = async (
    rentalId: string,
    rating: number,
    comment: string
  ): Promise<boolean> => {
    if (!currentUser) return false;

    if (currentUser.isMockUser) {
      setRentals((prev) =>
        prev.map((r) =>
          r.id === rentalId ? { ...r, reviewedByBorrower: true } : r
        )
      );
      setReviews((prev) => [
        {
          id: `rev-${Date.now()}`,
          authorDepartment: currentUser.department,
          contextTag: '시연 대여 후기',
          rating,
          comment,
          isSample: false,
          createdAt: new Date().toISOString().slice(0, 10),
        },
        ...prev,
      ]);
      showToast('소중한 대여 후기가 등록되었습니다!');
      return true;
    }

    const target = rentals.find((r) => r.id === rentalId);
    if (!target) return false;

    try {
      await createReviewInDb({
        rental: target,
        reviewer: currentUser,
        rating,
        comment,
      });
      if (supabase) {
        const { data: userRes } = await supabase.auth.getUser();
        if (userRes.user) {
          const updatedUser = await ensureUserProfile(userRes.user);
          setCurrentUser(updatedUser);
          await loadAuthenticatedUserData(updatedUser, itemsRef.current);
        }
      }
      showToast('소중한 대여 후기가 데이터베이스에 등록되었습니다!');
      return true;
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : '후기 저장 중 오류가 발생했습니다.'
      );
      return false;
    }
  };

  const handleSelectTab = (tab: TabRoute) => {
    setSelectedItem(null);
    setActiveTab(tab);
    if (tab === 'chat') {
      const myActive = rentals.find(
        (r) =>
          (r.borrowerId === currentUser?.id || r.ownerId === currentUser?.id) &&
          r.status !== '반납 완료'
      );
      const myAny = rentals.find(
        (r) => r.borrowerId === currentUser?.id || r.ownerId === currentUser?.id
      );
      setActiveRentalId(myActive?.id || myAny?.id || null);
    } else {
      setActiveRentalId(null);
    }
  };

  const notifications = useMemo<AppNotification[]>(() => {
    if (!currentUser || currentUser.isMockUser) {
      return mockNotifications;
    }
    const derived: AppNotification[] = [];
    rentals.forEach((r) => {
      if (r.ownerId === currentUser.id && r.status === '대여 신청') {
        const id = `notif-req-${r.id}`;
        derived.push({
          id,
          title: '새 대여 신청 도착',
          message: `${r.borrowerNickname}님이 ${r.itemTitle} 대여를 신청했습니다.`,
          timeText: r.startDate,
          isRead: readNotifIds.includes(id),
          rentalId: r.id,
          type: 'request',
        });
      }
      if (
        r.borrowerId === currentUser.id &&
        (r.status === '대여 중' || r.status === '물품 수령') &&
        r.reminderEnabled
      ) {
        const id = `notif-due-${r.id}`;
        derived.push({
          id,
          title: '대여 중 · 반납 예정일 확인',
          message: `${r.itemTitle} 반납 예정일은 ${r.endDate}입니다.`,
          timeText: r.pickupLocation,
          isRead: readNotifIds.includes(id),
          rentalId: r.id,
          type: 'due_soon',
        });
      }
    });
    return derived;
  }, [currentUser, mockNotifications, rentals, readNotifIds]);

  const activeRental =
    activeRentalId && currentUser
      ? rentals.find(
          (r) =>
            r.id === activeRentalId &&
            (r.borrowerId === currentUser.id || r.ownerId === currentUser.id)
        ) || null
      : null;

  const unreadRequestCount = currentUser
    ? rentals.filter(
        (r) =>
          (r.borrowerId === currentUser.id || r.ownerId === currentUser.id) &&
          r.status === '대여 신청'
      ).length
    : 0;

  return (
    <div className="min-h-dvh w-full bg-[#F6F8FB] flex flex-col relative">
      {/* Global Toast */}
      {toastMsg && (
        <div className="fixed top-4 md:top-20 left-4 right-4 z-[60] pointer-events-none flex justify-center">
          <div className="bg-[#111827]/90 text-white text-[12.5px] font-semibold px-4 py-2.5 rounded-2xl shadow-lg text-center backdrop-blur-xs">
            {toastMsg}
          </div>
        </div>
      )}

      {!currentUser ? (
        <div className="flex-1 flex flex-col">
          <OnboardingScreen
            onSkipMock={handleSkipMock}
            onAuthenticated={(u) => void handleAuthenticated(u)}
          />
        </div>
      ) : (
        <>
          {/* PC/Tablet Top Navigation */}
          <TopNav
            activeTab={activeTab}
            onSelectTab={handleSelectTab}
            unreadChatCount={unreadRequestCount}
          />

          {selectedItem ? (
            <div className="flex-1 flex flex-col">
              <ItemDetailScreen
                item={selectedItem}
                existingRentals={rentals}
                isWishlisted={wishlistIds.includes(selectedItem.id)}
                onToggleWishlist={handleToggleWishlist}
                onBack={() => setSelectedItem(null)}
                onStartChat={(it) => void handleStartChat(it)}
                onSubmitRental={(payload) => void handleSubmitRental(payload)}
                onShowToast={showToast}
              />
            </div>
          ) : (
            <>
              <main className="flex-1 pb-[76px] md:pb-8">
                {activeTab === 'home' && (
                  <HomeScreen
                    items={items}
                    borrowRequests={borrowRequests}
                    notifications={notifications}
                    onSelectItem={(item) => setSelectedItem(item)}
                    onGoRegister={() => handleSelectTab('register')}
                    onAddBorrowRequest={handleAddBorrowRequest}
                    onOpenNotificationRental={(rentalId) => {
                      if (rentalId) {
                        setActiveTab('chat');
                        setActiveRentalId(rentalId);
                      }
                    }}
                    onMarkAllRead={() => {
                      if (currentUser.isMockUser) {
                        setMockNotifications((prev) =>
                          prev.map((n) => ({ ...n, isRead: true }))
                        );
                      } else {
                        setReadNotifIds(notifications.map((n) => n.id));
                      }
                    }}
                  />
                )}

                {activeTab === 'history' && !activeRental && (
                  <RentalHistoryScreen
                    mode="history"
                    rentals={rentals}
                    messagesByRental={messagesByRental}
                    currentUser={currentUser}
                    onSelectRental={(id) => setActiveRentalId(id)}
                  />
                )}

                {activeTab === 'history' && activeRental && (
                  <RentalChatScreen
                    key={activeRental.id}
                    rental={activeRental}
                    currentUser={currentUser}
                    messages={messagesByRental[activeRental.id] || []}
                    onBack={() => setActiveRentalId(null)}
                    onSendMessage={handleSendMessage}
                    onUpdateStatus={handleUpdateRentalStatus}
                    onUpdatePickup={handleUpdatePickup}
                    onToggleReminder={handleToggleReminder}
                    onRequestExtension={handleRequestExtension}
                    onRespondExtension={handleRespondExtension}
                    onSubmitReview={handleSubmitReview}
                    onShowToast={showToast}
                  />
                )}

                {activeTab === 'register' && (
                  <RegisterScreen
                    onBack={() => handleSelectTab('home')}
                    onRegisterItem={handleRegisterItem}
                    onShowToast={showToast}
                  />
                )}

                {activeTab === 'chat' && !activeRental && (
                  <RentalHistoryScreen
                    mode="chat_list"
                    rentals={rentals}
                    messagesByRental={messagesByRental}
                    currentUser={currentUser}
                    onSelectRental={(id) => setActiveRentalId(id)}
                  />
                )}

                {activeTab === 'chat' && activeRental && (
                  <RentalChatScreen
                    key={activeRental.id}
                    rental={activeRental}
                    currentUser={currentUser}
                    messages={messagesByRental[activeRental.id] || []}
                    onBack={() => setActiveRentalId(null)}
                    onSendMessage={handleSendMessage}
                    onUpdateStatus={handleUpdateRentalStatus}
                    onUpdatePickup={handleUpdatePickup}
                    onToggleReminder={handleToggleReminder}
                    onRequestExtension={handleRequestExtension}
                    onRespondExtension={handleRespondExtension}
                    onSubmitReview={handleSubmitReview}
                    onShowToast={showToast}
                  />
                )}

                {activeTab === 'mypage' && (
                  <MyPageScreen
                    user={currentUser}
                    items={items}
                    rentals={rentals}
                    wishlistIds={wishlistIds}
                    reviews={reviews}
                    onSelectItem={(item) => setSelectedItem(item)}
                    onOpenRental={(rentalId) => {
                      setActiveTab('chat');
                      setActiveRentalId(rentalId);
                    }}
                    onOpenHistory={() => handleSelectTab('history')}
                    onGoOnboarding={() => void handleLogout()}
                    onLogout={() => void handleLogout()}
                    onShowToast={showToast}
                  />
                )}
              </main>

              {/* Mobile Bottom Navigation */}
              <BottomNav
                activeTab={activeTab}
                onSelectTab={handleSelectTab}
                unreadChatCount={unreadRequestCount}
              />
            </>
          )}
        </>
      )}
    </div>
  );
}
