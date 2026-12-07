import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://plvfzqohllunhrjkazbp.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_eKR67dYy8hgKmP7dFmPn_g_0oP7nCqZ';

function isValidSupabaseConfig(url: string, key: string): boolean {
  if (!url || !key) return false;
  if (url === 'YOUR_SUPABASE_URL' || key === 'YOUR_SUPABASE_ANON_KEY') return false;
  if (!/^https?:\/\/.+/i.test(url)) return false;
  // Never allow secret/service_role keys in frontend
  if (key.startsWith('sb_secret_')) return false;
  return key.trim().length > 10;
}

export const isSupabaseConfigured = isValidSupabaseConfig(SUPABASE_URL, SUPABASE_ANON_KEY);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

export function normalizeInhaEmail(rawInput: string): {
  email: string | null;
  error: string | null;
} {
  const trimmed = rawInput.trim().toLowerCase();
  if (!trimmed) {
    return { email: null, error: '학번 또는 인하공전 웹메일 아이디를 입력해 주세요.' };
  }

  if (trimmed.includes('@')) {
    if (!trimmed.endsWith('@itc.ac.kr')) {
      return {
        email: null,
        error: '인하공전 학교 웹메일(@itc.ac.kr) 도메인만 인증할 수 있습니다.',
      };
    }
    const localPart = trimmed.slice(0, -'@itc.ac.kr'.length);
    if (!localPart || !/^[a-z0-9._%+-]+$/i.test(localPart)) {
      return { email: null, error: '올바른 학교 이메일 형식을 입력해 주세요.' };
    }
    return { email: `${localPart}@itc.ac.kr`, error: null };
  }

  if (!/^[a-z0-9._%+-]+$/i.test(trimmed)) {
    return { email: null, error: '올바른 학번 또는 웹메일 아이디를 입력해 주세요.' };
  }

  return { email: `${trimmed}@itc.ac.kr`, error: null };
}

export function translateSupabaseAuthError(error: unknown): string {
  const message =
    typeof error === 'object' && error !== null && 'message' in error
      ? String((error as { message: unknown }).message)
      : String(error ?? '');
  const lower = message.toLowerCase();

  if (lower.includes('invalid login credentials') || lower.includes('invalid_credentials')) {
    return '학번 또는 비밀번호가 올바르지 않습니다.';
  }
  if (lower.includes('user already registered') || lower.includes('already been registered')) {
    return '이미 가입된 학번입니다. 로그인 버튼을 눌러 주세요.';
  }
  if (lower.includes('password') && (lower.includes('6') || lower.includes('short') || lower.includes('weak'))) {
    return '비밀번호는 최소 6자 이상 입력해 주세요.';
  }
  if (lower.includes('email not confirmed')) {
    return '이메일 미인증 상태입니다. Supabase의 Confirm email 설정이 OFF인지 확인해 주세요.';
  }
  if (lower.includes('rate limit') || lower.includes('429') || lower.includes('security purposes')) {
    return '요청 횟수 제한을 초과했습니다. 잠시 후 다시 시도해 주세요.';
  }
  if (lower.includes('expired') || lower.includes('invalid') || lower.includes('token')) {
    return '인증 정보가 유효하지 않거나 만료되었습니다. 다시 확인해 주세요.';
  }
  if (lower.includes('network') || lower.includes('fetch') || lower.includes('failed to fetch')) {
    return '네트워크 연결이 원활하지 않습니다. 인터넷 연결을 확인한 후 다시 시도해 주세요.';
  }
  if (lower.includes('email_address_invalid') || lower.includes('invalid email')) {
    return '유효한 학번 형식을 입력해 주세요. (영문, 숫자만 사용 가능)';
  }
  return `로그인 처리 중 오류가 발생했습니다: ${message || '잠시 후 다시 시도해 주세요.'}`;
}
