import type { User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type {
  CampusReview,
  ChatMessage,
  ItemCategory,
  ItemCondition,
  ItemStatus,
  RentalItem,
  RentalRecord,
  RentalStepStatus,
  StudentUser,
} from '../types';

export type DbCampusZone =
  | '도서관 앞'
  | '학생회관'
  | '정문'
  | '후문'
  | '7호관'
  | '종합관';

const ALLOWED_CAMPUS_ZONES: DbCampusZone[] = [
  '도서관 앞',
  '학생회관',
  '정문',
  '후문',
  '7호관',
  '종합관',
];

const ALLOWED_DB_CATEGORIES = [
  '충전기',
  '보조배터리',
  '우산',
  '전공서적',
  '공학용 계산기',
  '촬영 장비',
  '실습 도구',
  '노트북',
  '체육용품',
  '기타',
] as const;

export type DbWorkflowStage =
  | '신청'
  | '승인'
  | '수령'
  | '대여 중'
  | '반납'
  | '완료';

interface DbProfileRow {
  id: string;
  student_id: string;
  nickname: string;
  department: string;
  school_email: string;
  auth_method: 'webmail' | 'mobile_student_id';
  is_verified: boolean;
  verified_at: string | null;
  manner_score: number | string;
  on_time_return_rate: number | string;
  warning_count: number;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
}

interface DbItemRow {
  id: string;
  title: string;
  description: string;
  category: string;
  condition_status: ItemCondition;
  is_free: boolean;
  price_per_day: number;
  deposit: number;
  lender_id: string | null;
  lender_name: string;
  campus_zone: DbCampusZone;
  available_zones: string[] | null;
  rental_terms: string;
  image_url: string;
  rental_status: '대여 가능' | '예약 중' | '대여 중' | '반납 완료';
  max_rental_days: number;
  is_popular: boolean;
  created_at: string;
  updated_at: string;
}

interface DbRentalRow {
  id: string;
  item_id: string;
  borrower_id: string;
  lender_id: string | null;
  start_date: string;
  due_date: string;
  returned_at: string | null;
  pickup_zone: DbCampusZone;
  pickup_schedule_text: string;
  rental_days: number;
  total_rental_fee: number;
  deposit_amount: number;
  total_amount: number;
  workflow_stage: DbWorkflowStage;
  extension_requested: boolean;
  reminder_enabled: boolean;
  created_at: string;
  updated_at: string;
}

interface DbChatMessageRow {
  id: string;
  rental_id: string;
  item_id: string;
  sender_id: string;
  receiver_id: string;
  message_type: 'text' | 'system' | 'extension_request' | 'location_update';
  content: string;
  is_read: boolean;
  created_at: string;
}

interface DbReviewRow {
  id: string;
  rental_id: string;
  item_id: string;
  reviewer_id: string;
  target_user_id: string;
  reviewer_dept_label: string;
  badge_label: string;
  rating: number | string;
  comment: string;
  created_at: string;
}

function requireClient() {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase 클라이언트가 초기화되지 않았습니다.');
  }
  return supabase;
}

export function formatDbError(error: unknown, fallback: string): string {
  if (typeof error === 'object' && error !== null) {
    const errObj = error as { message?: string; code?: string; details?: string };
    const msg = errObj.message || '';
    const lower = msg.toLowerCase();
    if (lower.includes('row-level security') || errObj.code === '42501') {
      return `${fallback}: 접근 권한(RLS)이 없거나 재학생 인증 세션이 만료되었습니다.`;
    }
    if (errObj.code === '23505') {
      return `${fallback}: 이미 등록된 데이터와 중복됩니다.`;
    }
    if (errObj.code === '23503') {
      return `${fallback}: 참조 대상 프로필 또는 물품 정보를 찾을 수 없습니다.`;
    }
    if (errObj.code === '23514') {
      return `${fallback}: 입력 값이 데이터베이스 제약 조건에 맞지 않습니다. (${msg})`;
    }
    if (msg) {
      return `${fallback}: ${msg}`;
    }
  }
  if (error instanceof Error && error.message) {
    return `${fallback}: ${error.message}`;
  }
  return fallback;
}

export function mapUiCategoryToDb(category: Exclude<ItemCategory, '전체'>): string {
  if (category === '계산기') return '공학용 계산기';
  if ((ALLOWED_DB_CATEGORIES as readonly string[]).includes(category)) {
    return category;
  }
  return '기타';
}

export function mapDbCategoryToUi(category: string): Exclude<ItemCategory, '전체'> {
  if (category === '공학용 계산기') return '계산기';
  if (
    category === '충전기' ||
    category === '보조배터리' ||
    category === '우산' ||
    category === '전공서적' ||
    category === '실습 도구' ||
    category === '노트북' ||
    category === '촬영 장비' ||
    category === '체육용품'
  ) {
    return category;
  }
  return '실습 도구';
}

export function normalizeCampusZone(rawLocation: string): DbCampusZone {
  const val = rawLocation.trim();
  if ((ALLOWED_CAMPUS_ZONES as string[]).includes(val)) {
    return val as DbCampusZone;
  }
  if (val.includes('도서관')) return '도서관 앞';
  if (val.includes('학생회관')) return '학생회관';
  if (val.includes('정문')) return '정문';
  if (val.includes('후문')) return '후문';
  if (val.includes('종합관')) return '종합관';
  return '7호관';
}

export function mapDbWorkflowToUi(stage: DbWorkflowStage): RentalStepStatus {
  switch (stage) {
    case '신청':
      return '대여 신청';
    case '승인':
      return '승인';
    case '수령':
      return '물품 수령';
    case '대여 중':
      return '대여 중';
    case '반납':
    case '완료':
      return '반납 완료';
  }
}

export function mapUiWorkflowToDb(status: RentalStepStatus): DbWorkflowStage {
  switch (status) {
    case '대여 신청':
      return '신청';
    case '승인':
      return '승인';
    case '물품 수령':
      return '수령';
    case '대여 중':
      return '대여 중';
    case '반납 완료':
      return '완료';
    case '거절':
      return '신청';
  }
}

function mapDbItemStatusToUi(status: DbItemRow['rental_status']): ItemStatus {
  if (status === '예약 중') return '예약 중';
  if (status === '대여 중') return '대여 중';
  return '대여 가능';
}

function formatChatTime(iso: string): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return '방금';
  return `${String(dt.getHours()).padStart(2, '0')}:${String(dt.getMinutes()).padStart(2, '0')}`;
}

export async function ensureUserProfile(
  authUser: User,
  overrides?: {
    studentId?: string;
    department?: string;
    nickname?: string;
  }
): Promise<StudentUser> {
  const client = requireClient();
  const email = (authUser.email || '').toLowerCase();
  if (!email.endsWith('@itc.ac.kr')) {
    throw new Error('인하공전 웹메일(@itc.ac.kr) 계정만 이용할 수 있습니다.');
  }

  const { data: existing, error: fetchError } = await client
    .from('profiles')
    .select('*')
    .eq('id', authUser.id)
    .maybeSingle();

  if (fetchError) {
    throw new Error(formatDbError(fetchError, '프로필 조회에 실패했습니다'));
  }

  const emailLocal = email.split('@')[0] || 'student';
  const derivedStudentId = (overrides?.studentId?.trim() || emailLocal).slice(0, 20);
  const yearPrefix = derivedStudentId.slice(2, 4);
  const yearLabel = /^\d{2}$/.test(yearPrefix) ? `${yearPrefix}학번` : '재학생';
  const defaultNickname =
    overrides?.nickname?.trim() ||
    (derivedStudentId.slice(-4) ? `학우_${derivedStudentId.slice(-4)}` : '인하학우');
  const defaultDepartment = overrides?.department?.trim()
    ? `${overrides.department.trim()} ${yearLabel}`
    : `인하공전 재학생 (${yearLabel})`;

  let profileRow = existing as DbProfileRow | null;

  if (!profileRow) {
    const insertPayload = {
      id: authUser.id,
      student_id: derivedStudentId,
      nickname: defaultNickname,
      department: defaultDepartment,
      school_email: email,
      auth_method: 'webmail' as const,
      is_verified: true,
      verified_at: new Date().toISOString(),
    };

    const { data: inserted, error: insertError } = await client
      .from('profiles')
      .insert(insertPayload)
      .select('*')
      .single();

    if (insertError) {
      // Fallback if another row had same student_id text (e.g. prefix collision)
      if ((insertError as { code?: string }).code === '23505') {
        const retryPayload = {
          ...insertPayload,
          student_id: `${derivedStudentId.slice(0, 14)}_${authUser.id.slice(0, 5)}`,
        };
        const { data: retried, error: retryError } = await client
          .from('profiles')
          .upsert(retryPayload, { onConflict: 'id' })
          .select('*')
          .single();
        if (retryError) {
          throw new Error(formatDbError(retryError, '프로필 생성에 실패했습니다'));
        }
        profileRow = retried as DbProfileRow;
      } else {
        throw new Error(formatDbError(insertError, '프로필 생성에 실패했습니다'));
      }
    } else {
      profileRow = inserted as DbProfileRow;
    }
  } else if (!profileRow.is_verified) {
    const { data: updated, error: updateError } = await client
      .from('profiles')
      .update({
        is_verified: true,
        verified_at: new Date().toISOString(),
      })
      .eq('id', authUser.id)
      .select('*')
      .single();
    if (!updateError && updated) {
      profileRow = updated as DbProfileRow;
    }
  }

  return {
    id: profileRow.id,
    nickname: profileRow.nickname,
    studentId: profileRow.student_id,
    department: profileRow.department,
    email: profileRow.school_email,
    isVerified: profileRow.is_verified,
    isMockUser: false,
    mannerScore: Number(profileRow.manner_score ?? 98.5),
    onTimeRate: Number(profileRow.on_time_return_rate ?? 100),
    warningCount: Number(profileRow.warning_count ?? 0),
    completedCount: 0,
  };
}

export async function fetchItems(hasAuthSession: boolean): Promise<RentalItem[]> {
  const client = requireClient();
  const { data: rows, error } = await client
    .from('items')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(formatDbError(error, '물품 목록을 불러오지 못했습니다'));
  }

  const dbItems = (rows || []) as DbItemRow[];
  const lenderIds = Array.from(
    new Set(dbItems.map((it) => it.lender_id).filter((id): id is string => Boolean(id)))
  );

  const profileMap = new Map<string, DbProfileRow>();
  if (hasAuthSession && lenderIds.length > 0) {
    const { data: profilesData } = await client
      .from('profiles')
      .select('*')
      .in('id', lenderIds);
    (profilesData as DbProfileRow[] | null)?.forEach((p) => {
      profileMap.set(p.id, p);
    });
  }

  return dbItems.map((row) => {
    const ownerProfile = row.lender_id ? profileMap.get(row.lender_id) : undefined;
    const uiCategory = mapDbCategoryToUi(row.category);
    const zones =
      Array.isArray(row.available_zones) && row.available_zones.length > 0
        ? row.available_zones
        : [row.campus_zone];

    return {
      id: row.id,
      ownerId: row.lender_id || '',
      ownerNickname: ownerProfile?.nickname || row.lender_name || '인하학우',
      ownerDepartment: ownerProfile?.department || '인하공전 재학생',
      ownerVerified: ownerProfile ? ownerProfile.is_verified : true,
      ownerMannerScore: ownerProfile ? Number(ownerProfile.manner_score) : 98.5,
      ownerCompletedCount: 5,
      title: row.title,
      tagLabel: `${uiCategory} · ${row.condition_status}`,
      category: uiCategory,
      condition: row.condition_status,
      description: row.description,
      rentalConditions: row.rental_terms,
      isFree: row.is_free,
      dailyPrice: row.price_per_day,
      deposit: row.deposit,
      maxDays: row.max_rental_days,
      locations: zones,
      primaryLocation: row.campus_zone,
      status: mapDbItemStatusToUi(row.rental_status),
      images: row.image_url ? [row.image_url] : [],
      bookedDates: [6, 7],
      isPopular: row.is_popular,
      createdAt: row.created_at,
    };
  });
}

export async function createItemInDb(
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
  >,
  user: StudentUser
): Promise<RentalItem> {
  const client = requireClient();
  const primaryZone = normalizeCampusZone(itemData.primaryLocation || itemData.locations[0] || '7호관');
  const availableZones = Array.from(
    new Set(
      (itemData.locations.length > 0 ? itemData.locations : [primaryZone]).map(normalizeCampusZone)
    )
  );
  const imageUrl =
    itemData.images[0] || '/src/assets/images/item_charger_65w_1796644374581.jpg';

  const payload = {
    title: itemData.title.slice(0, 120),
    description: itemData.description,
    category: mapUiCategoryToDb(itemData.category),
    condition_status: itemData.condition,
    is_free: itemData.isFree,
    price_per_day: itemData.isFree ? 0 : Math.max(0, Math.round(itemData.dailyPrice)),
    deposit: itemData.isFree ? 0 : Math.max(0, Math.round(itemData.deposit)),
    lender_id: user.id,
    lender_name: user.nickname.slice(0, 60),
    campus_zone: primaryZone,
    available_zones: availableZones,
    rental_terms: itemData.rentalConditions,
    image_url: imageUrl,
    rental_status: '대여 가능' as const,
    max_rental_days: Math.max(1, itemData.maxDays),
    is_popular: Boolean(itemData.isPopular),
  };

  const { data, error } = await client
    .from('items')
    .insert(payload)
    .select('*')
    .single();

  if (error || !data) {
    throw new Error(formatDbError(error, '물품 등록에 실패했습니다'));
  }

  const row = data as DbItemRow;
  return {
    id: row.id,
    ownerId: row.lender_id || user.id,
    ownerNickname: user.nickname,
    ownerDepartment: user.department,
    ownerVerified: user.isVerified,
    ownerMannerScore: user.mannerScore,
    ownerCompletedCount: user.completedCount,
    title: row.title,
    tagLabel: `${mapDbCategoryToUi(row.category)} · ${row.condition_status}`,
    category: mapDbCategoryToUi(row.category),
    condition: row.condition_status,
    description: row.description,
    rentalConditions: row.rental_terms,
    isFree: row.is_free,
    dailyPrice: row.price_per_day,
    deposit: row.deposit,
    maxDays: row.max_rental_days,
    locations: row.available_zones || [row.campus_zone],
    primaryLocation: row.campus_zone,
    status: mapDbItemStatusToUi(row.rental_status),
    images: row.image_url ? [row.image_url] : [],
    bookedDates: [6, 7],
    isPopular: row.is_popular,
    createdAt: row.created_at,
  };
}

export async function fetchMyRentals(
  userId: string,
  knownItems: RentalItem[]
): Promise<{
  rentals: RentalRecord[];
  messagesByRental: Record<string, ChatMessage[]>;
}> {
  const client = requireClient();

  const { data: rentalRows, error: rentalError } = await client
    .from('rentals')
    .select('*')
    .or(`borrower_id.eq.${userId},lender_id.eq.${userId}`)
    .order('created_at', { ascending: false });

  if (rentalError) {
    throw new Error(formatDbError(rentalError, '대여 내역을 불러오지 못했습니다'));
  }

  const dbRentals = (rentalRows || []) as DbRentalRow[];
  if (dbRentals.length === 0) {
    return { rentals: [], messagesByRental: {} };
  }

  // Fetch referenced items & profiles & reviews
  const itemIds = Array.from(new Set(dbRentals.map((r) => r.item_id)));
  const profileIds = Array.from(
    new Set(
      dbRentals
        .flatMap((r) => [r.borrower_id, r.lender_id])
        .filter((id): id is string => Boolean(id))
    )
  );
  const rentalIds = dbRentals.map((r) => r.id);

  const [itemsRes, profilesRes, messagesRes, reviewsRes] = await Promise.all([
    client.from('items').select('*').in('id', itemIds),
    profileIds.length > 0
      ? client.from('profiles').select('*').in('id', profileIds)
      : Promise.resolve({ data: [], error: null }),
    client
      .from('chat_messages')
      .select('*')
      .in('rental_id', rentalIds)
      .order('created_at', { ascending: true }),
    client
      .from('reviews')
      .select('rental_id, reviewer_id')
      .in('rental_id', rentalIds),
  ]);

  const itemMap = new Map<string, DbItemRow>();
  (itemsRes.data as DbItemRow[] | null)?.forEach((it) => itemMap.set(it.id, it));

  const fallbackItemMap = new Map<string, RentalItem>();
  knownItems.forEach((it) => fallbackItemMap.set(it.id, it));

  const profileMap = new Map<string, DbProfileRow>();
  (profilesRes.data as DbProfileRow[] | null)?.forEach((p) => profileMap.set(p.id, p));

  const reviewedRentalIds = new Set<string>();
  (reviewsRes.data as { rental_id: string; reviewer_id: string }[] | null)?.forEach(
    (rev) => {
      if (rev.reviewer_id === userId) {
        reviewedRentalIds.add(rev.rental_id);
      }
    }
  );

  if (messagesRes.error) {
    throw new Error(formatDbError(messagesRes.error, '채팅 내역을 불러오지 못했습니다'));
  }

  const messagesByRental: Record<string, ChatMessage[]> = {};
  const extensionDateByRental = new Map<string, string>();
  ((messagesRes.data || []) as DbChatMessageRow[]).forEach((m) => {
    if (m.message_type === 'extension_request') {
      const dateMatch = m.content.match(/\d{4}-\d{2}-\d{2}/);
      if (dateMatch) {
        extensionDateByRental.set(m.rental_id, dateMatch[0]);
      }
    }
    const senderProfile = profileMap.get(m.sender_id);
    const uiMsg: ChatMessage = {
      id: m.id,
      rentalId: m.rental_id,
      senderId: m.message_type === 'system' ? 'system' : m.sender_id,
      senderName:
        m.message_type === 'system'
          ? '시스템'
          : senderProfile?.nickname || '학우',
      text: m.content,
      timestamp: formatChatTime(m.created_at),
      isSystem: m.message_type === 'system',
    };
    if (!messagesByRental[m.rental_id]) {
      messagesByRental[m.rental_id] = [];
    }
    messagesByRental[m.rental_id].push(uiMsg);
  });

  const rentals: RentalRecord[] = dbRentals.map((r) => {
    const dbItem = itemMap.get(r.item_id);
    const fbItem = fallbackItemMap.get(r.item_id);
    const borrower = profileMap.get(r.borrower_id);
    const lender = r.lender_id ? profileMap.get(r.lender_id) : undefined;

    const dailyPrice = dbItem?.price_per_day ?? fbItem?.dailyPrice ?? 0;
    const isFree = dbItem?.is_free ?? fbItem?.isFree ?? dailyPrice === 0;

    return {
      id: r.id,
      itemId: r.item_id,
      itemTitle: dbItem?.title || fbItem?.title || '캠퍼스 대여 물품',
      itemImage: dbItem?.image_url || fbItem?.images[0] || '',
      dailyPrice,
      deposit: r.deposit_amount,
      isFree,
      ownerId: r.lender_id || '',
      ownerNickname:
        lender?.nickname || dbItem?.lender_name || fbItem?.ownerNickname || '물품 소유자',
      ownerDepartment:
        lender?.department || fbItem?.ownerDepartment || '인하공전 재학생',
      ownerVerified: lender ? lender.is_verified : true,
      borrowerId: r.borrower_id,
      borrowerNickname: borrower?.nickname || '인하학우',
      borrowerDepartment: borrower?.department || '인하공전 재학생',
      borrowerVerified: borrower ? borrower.is_verified : true,
      startDate: r.start_date,
      endDate: r.due_date,
      days: r.rental_days,
      totalRentalFee: r.total_rental_fee,
      pickupTimeText: r.pickup_schedule_text || '시간 협의 중',
      pickupLocation: r.pickup_zone,
      status: mapDbWorkflowToUi(r.workflow_stage),
      reminderEnabled: r.reminder_enabled,
      extensionRequestedTo: r.extension_requested
        ? extensionDateByRental.get(r.id) || r.due_date
        : undefined,
      extensionStatus: r.extension_requested ? '대기 중' : undefined,
      paymentNote: isFree
        ? '무료 대여'
        : '직거래 현장 확인 (온라인 결제 미연동)',
      createdAt: r.created_at,
      reviewedByBorrower: reviewedRentalIds.has(r.id),
    };
  });

  return { rentals, messagesByRental };
}

export async function createRentalInDb(params: {
  item: RentalItem;
  borrower: StudentUser;
  startDate: string;
  dueDate: string;
  days: number;
  location: string;
  pickupScheduleText: string;
  initialMessageText?: string;
}): Promise<RentalRecord> {
  const client = requireClient();
  const {
    item,
    borrower,
    startDate,
    dueDate,
    days,
    location,
    pickupScheduleText,
    initialMessageText,
  } = params;

  if (item.ownerId && item.ownerId === borrower.id) {
    throw new Error('내가 등록한 물품은 본인이 대여 신청할 수 없습니다.');
  }

  const totalRentalFee = item.isFree ? 0 : item.dailyPrice * days;
  const depositAmount = item.isFree ? 0 : item.deposit;
  const totalAmount = totalRentalFee + depositAmount;
  const pickupZone = normalizeCampusZone(location);

  const insertPayload = {
    item_id: item.id,
    borrower_id: borrower.id,
    lender_id: item.ownerId || null,
    start_date: startDate,
    due_date: dueDate,
    pickup_zone: pickupZone,
    pickup_schedule_text: pickupScheduleText,
    rental_days: Math.max(1, days),
    total_rental_fee: Math.max(0, totalRentalFee),
    deposit_amount: Math.max(0, depositAmount),
    total_amount: Math.max(0, totalAmount),
    workflow_stage: '신청' as const,
    extension_requested: false,
    reminder_enabled: true,
  };

  const { data, error } = await client
    .from('rentals')
    .insert(insertPayload)
    .select('*')
    .single();

  if (error || !data) {
    throw new Error(formatDbError(error, '대여 신청 저장에 실패했습니다'));
  }

  const row = data as DbRentalRow;

  // Insert initial chat message only when receiver profile UUID exists & differs from sender
  if (item.ownerId && item.ownerId !== borrower.id && initialMessageText) {
    const { error: msgError } = await client.from('chat_messages').insert({
      rental_id: row.id,
      item_id: item.id,
      sender_id: borrower.id,
      receiver_id: item.ownerId,
      message_type: 'text',
      content: initialMessageText,
      is_read: false,
    });
    if (msgError) {
      throw new Error(formatDbError(msgError, '초기 채팅 메시지 저장에 실패했습니다'));
    }
  }

  return {
    id: row.id,
    itemId: row.item_id,
    itemTitle: item.title,
    itemImage: item.images[0] || '',
    dailyPrice: item.dailyPrice,
    deposit: row.deposit_amount,
    isFree: item.isFree,
    ownerId: row.lender_id || '',
    ownerNickname: item.ownerNickname,
    ownerDepartment: item.ownerDepartment,
    ownerVerified: item.ownerVerified,
    borrowerId: row.borrower_id,
    borrowerNickname: borrower.nickname,
    borrowerDepartment: borrower.department,
    borrowerVerified: borrower.isVerified,
    startDate: row.start_date,
    endDate: row.due_date,
    days: row.rental_days,
    totalRentalFee: row.total_rental_fee,
    pickupTimeText: row.pickup_schedule_text,
    pickupLocation: row.pickup_zone,
    status: mapDbWorkflowToUi(row.workflow_stage),
    reminderEnabled: row.reminder_enabled,
    paymentNote: item.isFree
      ? '무료 대여'
      : '직거래 현장 확인 (온라인 결제 미연동)',
    createdAt: row.created_at,
  };
}

export async function sendChatMessageInDb(params: {
  rental: RentalRecord;
  senderId: string;
  content: string;
  messageType?: 'text' | 'system' | 'extension_request' | 'location_update';
}): Promise<ChatMessage | null> {
  const client = requireClient();
  const { rental, senderId, content, messageType = 'text' } = params;

  const receiverId =
    senderId === rental.borrowerId ? rental.ownerId : rental.borrowerId;

  if (!receiverId || receiverId === senderId) {
    throw new Error(
      '상대방 계정 정보가 연결되지 않아 DB 채팅을 전송할 수 없습니다. (직접 등록한 학우 물품에서 채팅을 이용해 주세요)'
    );
  }

  const { data, error } = await client
    .from('chat_messages')
    .insert({
      rental_id: rental.id,
      item_id: rental.itemId,
      sender_id: senderId,
      receiver_id: receiverId,
      message_type: messageType,
      content,
      is_read: false,
    })
    .select('*')
    .single();

  if (error || !data) {
    throw new Error(formatDbError(error, '메시지 전송에 실패했습니다'));
  }

  const row = data as DbChatMessageRow;
  return {
    id: row.id,
    rentalId: row.rental_id,
    senderId: row.message_type === 'system' ? 'system' : row.sender_id,
    senderName: row.message_type === 'system' ? '시스템' : '',
    text: row.content,
    timestamp: formatChatTime(row.created_at),
    isSystem: row.message_type === 'system',
  };
}

export async function updateRentalWorkflowInDb(params: {
  rental: RentalRecord;
  actorId: string;
  nextStatus: RentalStepStatus;
}): Promise<void> {
  const client = requireClient();
  const { rental, actorId, nextStatus } = params;

  if (nextStatus === '거절') {
    const { error: delError } = await client
      .from('rentals')
      .delete()
      .eq('id', rental.id);
    if (delError) {
      throw new Error(formatDbError(delError, '대여 신청 거절 처리에 실패했습니다'));
    }
    if (rental.ownerId && rental.ownerId === actorId) {
      await client
        .from('items')
        .update({ rental_status: '대여 가능' })
        .eq('id', rental.itemId);
    }
    return;
  }

  const dbStage = mapUiWorkflowToDb(nextStatus);
  const updateBody: Record<string, unknown> = {
    workflow_stage: dbStage,
  };
  if (dbStage === '반납' || dbStage === '완료') {
    updateBody.returned_at = new Date().toISOString();
  }

  const { error } = await client
    .from('rentals')
    .update(updateBody)
    .eq('id', rental.id);

  if (error) {
    throw new Error(formatDbError(error, '대여 상태 업데이트에 실패했습니다'));
  }

  const receiverId =
    actorId === rental.borrowerId ? rental.ownerId : rental.borrowerId;
  if (receiverId && receiverId !== actorId) {
    const statusTextMap: Record<RentalStepStatus, string> = {
      '대여 신청': '대여 신청이 접수되었습니다.',
      승인: '물품 소유자가 대여 신청을 승인했습니다.',
      '물품 수령': '물품 수령이 확인되었습니다.',
      '대여 중': '대여가 시작되었습니다. 반납 일정을 확인해 주세요.',
      '반납 완료': '반납이 완료되어 물품이 다시 대여 가능 상태로 전환되었습니다.',
      거절: '대여 신청이 거절되었습니다.',
    };
    await client.from('chat_messages').insert({
      rental_id: rental.id,
      item_id: rental.itemId,
      sender_id: actorId,
      receiver_id: receiverId,
      message_type: 'system',
      content: statusTextMap[nextStatus],
      is_read: false,
    });
  }
}

export async function updateRentalPickupInDb(params: {
  rental: RentalRecord;
  actorId: string;
  pickupTimeText: string;
  pickupLocation: string;
}): Promise<{ pickupZone: DbCampusZone; pickupScheduleText: string }> {
  const client = requireClient();
  const { rental, actorId, pickupTimeText, pickupLocation } = params;
  const pickupZone = normalizeCampusZone(pickupLocation);
  const scheduleWithSpot = pickupLocation.includes(pickupZone)
    ? `${pickupTimeText} (${pickupLocation})`
    : pickupTimeText;

  const { error } = await client
    .from('rentals')
    .update({
      pickup_zone: pickupZone,
      pickup_schedule_text: scheduleWithSpot,
    })
    .eq('id', rental.id);

  if (error) {
    throw new Error(formatDbError(error, '수령 장소 및 시간 변경에 실패했습니다'));
  }

  const receiverId =
    actorId === rental.borrowerId ? rental.ownerId : rental.borrowerId;
  if (receiverId && receiverId !== actorId) {
    await client.from('chat_messages').insert({
      rental_id: rental.id,
      item_id: rental.itemId,
      sender_id: actorId,
      receiver_id: receiverId,
      message_type: 'location_update',
      content: `수령 약속이 변경되었습니다: ${scheduleWithSpot} · ${pickupZone}`,
      is_read: false,
    });
  }

  return { pickupZone, pickupScheduleText: scheduleWithSpot };
}

export async function toggleRentalReminderInDb(
  rentalId: string,
  nextEnabled: boolean
): Promise<void> {
  const client = requireClient();
  const { error } = await client
    .from('rentals')
    .update({ reminder_enabled: nextEnabled })
    .eq('id', rentalId);
  if (error) {
    throw new Error(formatDbError(error, '반납 알림 설정 저장에 실패했습니다'));
  }
}

export async function requestRentalExtensionInDb(params: {
  rental: RentalRecord;
  actorId: string;
  newEndDate: string;
}): Promise<void> {
  const client = requireClient();
  const { rental, actorId, newEndDate } = params;

  const { error } = await client
    .from('rentals')
    .update({ extension_requested: true })
    .eq('id', rental.id);

  if (error) {
    throw new Error(formatDbError(error, '대여 기간 연장 요청에 실패했습니다'));
  }

  const receiverId =
    actorId === rental.borrowerId ? rental.ownerId : rental.borrowerId;
  if (receiverId && receiverId !== actorId) {
    await client.from('chat_messages').insert({
      rental_id: rental.id,
      item_id: rental.itemId,
      sender_id: actorId,
      receiver_id: receiverId,
      message_type: 'extension_request',
      content: `${newEndDate}까지 대여 기간 연장을 요청했습니다.`,
      is_read: false,
    });
  }
}

export async function respondRentalExtensionInDb(params: {
  rental: RentalRecord;
  actorId: string;
  approved: boolean;
  newEndDate?: string;
}): Promise<void> {
  const client = requireClient();
  const { rental, actorId, approved, newEndDate } = params;

  const updateBody: Record<string, unknown> = {
    extension_requested: false,
  };
  if (approved && newEndDate && newEndDate >= rental.startDate) {
    updateBody.due_date = newEndDate;
    const diffMs =
      new Date(`${newEndDate}T00:00:00`).getTime() -
      new Date(`${rental.startDate}T00:00:00`).getTime();
    const newDays = Math.max(1, Math.round(diffMs / (1000 * 60 * 60 * 24)) + 1);
    updateBody.rental_days = newDays;
    if (!rental.isFree) {
      const newFee = rental.dailyPrice * newDays;
      updateBody.total_rental_fee = newFee;
      updateBody.total_amount = newFee + rental.deposit;
    }
  }

  const { error } = await client
    .from('rentals')
    .update(updateBody)
    .eq('id', rental.id);

  if (error) {
    throw new Error(formatDbError(error, '연장 요청 응답 저장에 실패했습니다'));
  }

  const receiverId =
    actorId === rental.borrowerId ? rental.ownerId : rental.borrowerId;
  if (receiverId && receiverId !== actorId) {
    await client.from('chat_messages').insert({
      rental_id: rental.id,
      item_id: rental.itemId,
      sender_id: actorId,
      receiver_id: receiverId,
      message_type: 'system',
      content: approved
        ? '대여 기간 연장 요청이 승인되었습니다.'
        : '대여 기간 연장 요청이 거절되었습니다.',
      is_read: false,
    });
  }
}

export async function fetchReviewsForUser(userId: string): Promise<CampusReview[]> {
  const client = requireClient();
  const { data, error } = await client
    .from('reviews')
    .select('*')
    .or(`target_user_id.eq.${userId},reviewer_id.eq.${userId}`)
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(formatDbError(error, '대여 후기를 불러오지 못했습니다'));
  }

  return ((data || []) as DbReviewRow[]).map((rev) => ({
    id: rev.id,
    authorDepartment: rev.reviewer_dept_label,
    contextTag: rev.badge_label,
    rating: Number(rev.rating),
    comment: rev.comment,
    isSample: false,
    createdAt: rev.created_at.slice(0, 10),
  }));
}

export async function createReviewInDb(params: {
  rental: RentalRecord;
  reviewer: StudentUser;
  rating: number;
  comment: string;
}): Promise<CampusReview> {
  const client = requireClient();
  const { rental, reviewer, rating, comment } = params;

  const targetUserId =
    reviewer.id === rental.borrowerId ? rental.ownerId : rental.borrowerId;

  if (!targetUserId || targetUserId === reviewer.id) {
    throw new Error(
      '상대방 프로필이 연결되지 않은 시연 물품은 후기를 데이터베이스에 저장할 수 없습니다.'
    );
  }

  const { data, error } = await client
    .from('reviews')
    .insert({
      rental_id: rental.id,
      item_id: rental.itemId,
      reviewer_id: reviewer.id,
      target_user_id: targetUserId,
      reviewer_dept_label: reviewer.department,
      badge_label: rental.isFree ? '무료 대여' : '정시 반납',
      rating: Math.max(1, Math.min(5, rating)),
      comment,
    })
    .select('*')
    .single();

  if (error || !data) {
    throw new Error(formatDbError(error, '대여 후기 저장에 실패했습니다'));
  }

  const row = data as DbReviewRow;
  return {
    id: row.id,
    authorDepartment: row.reviewer_dept_label,
    contextTag: row.badge_label,
    rating: Number(row.rating),
    comment: row.comment,
    isSample: false,
    createdAt: row.created_at.slice(0, 10),
  };
}
