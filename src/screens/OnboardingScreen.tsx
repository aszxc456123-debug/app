import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Handshake,
  Loader2,
  ShieldCheck,
} from 'lucide-react';
import {
  isSupabaseConfigured,
  supabase,
  translateSupabaseAuthError,
} from '../lib/supabase';
import { ensureUserProfile } from '../services/supabaseService';
import type { StudentUser } from '../types';

interface OnboardingScreenProps {
  onAuthenticated: (user: StudentUser) => void;
}

export const OnboardingScreen: React.FC<OnboardingScreenProps> = ({
  onAuthenticated,
}) => {
  const [studentId, setStudentId] = useState('');
  const studentIdInputRef = useRef<HTMLInputElement | null>(null);
  const [password, setPassword] = useState('');
  const [submittingMode, setSubmittingMode] = useState<'login' | 'signup' | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  const normalizeStudentCredentials = (): {
    cleanId: string | null;
    email: string | null;
    error: string | null;
  } => {
    const raw = studentId.trim().toLowerCase().replace(/@itc\.ac\.kr$/i, '');
    const cleanId = raw.replace(/[^0-9]/g, '');

    if (!cleanId) {
      return { cleanId: null, email: null, error: '학번 9자리를 입력해 주세요.' };
    }
    if (!/^\d{9}$/.test(cleanId)) {
      return {
        cleanId: null,
        email: null,
        error: '학번은 숫자 9자리로 입력해 주세요.',
      };
    }
    if (password.length < 6) {
      return {
        cleanId: null,
        email: null,
        error: '비밀번호는 6자 이상 입력해 주세요.',
      };
    }
    return {
      cleanId,
      email: `${cleanId}@itc.ac.kr`,
      error: null,
    };
  };

  const handleLogin = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (submittingMode) return;
    setErrorMessage(null);
    setInfoMessage(null);

    if (!isSupabaseConfigured || !supabase) {
      setErrorMessage('Supabase 연결 설정이 완료되지 않았습니다.');
      return;
    }

    const { cleanId, email, error } = normalizeStudentCredentials();
    if (error || !cleanId || !email) {
      setErrorMessage(error ?? '학번과 비밀번호를 확인해 주세요.');
      return;
    }

    setSubmittingMode('login');
    try {
      const { data, error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (signInError) {
        setErrorMessage(translateSupabaseAuthError(signInError));
        return;
      }

      if (!data.user) {
        setErrorMessage('로그인 사용자 정보를 불러오지 못했습니다.');
        return;
      }

      const profileUser = await ensureUserProfile(data.user, {
        studentId: cleanId,
      });
      onAuthenticated(profileUser);
    } catch (err) {
      setErrorMessage(translateSupabaseAuthError(err));
    } finally {
      setSubmittingMode(null);
    }
  };

  const handleSignUp = async () => {
    if (submittingMode) return;
    setErrorMessage(null);
    setInfoMessage(null);

    if (!isSupabaseConfigured || !supabase) {
      setErrorMessage('Supabase 연결 설정이 완료되지 않았습니다.');
      return;
    }

    const { cleanId, email, error } = normalizeStudentCredentials();
    if (error || !cleanId || !email) {
      setErrorMessage(error ?? '학번과 비밀번호를 확인해 주세요.');
      return;
    }

    setSubmittingMode('signup');
    try {
      const { data, error: signUpError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            student_id: cleanId,
          },
        },
      });

      if (signUpError) {
        setErrorMessage(translateSupabaseAuthError(signUpError));
        return;
      }

      if (data.user?.identities && data.user.identities.length === 0) {
        setErrorMessage('이미 가입된 학번입니다. 로그인 버튼을 눌러 주세요.');
        return;
      }

      let activeUser = data.user;
      if (!data.session) {
        const { data: loginData, error: loginError } =
          await supabase.auth.signInWithPassword({
            email,
            password,
          });
        if (loginError) {
          setErrorMessage(translateSupabaseAuthError(loginError));
          return;
        }
        activeUser = loginData.user;
      }

      if (!activeUser) {
        setErrorMessage('회원가입 후 로그인 세션을 생성하지 못했습니다.');
        return;
      }

      const profileUser = await ensureUserProfile(activeUser, {
        studentId: cleanId,
      });
      setInfoMessage('회원가입이 완료되어 즉시 로그인되었습니다.');
      onAuthenticated(profileUser);
    } catch (err) {
      setErrorMessage(translateSupabaseAuthError(err));
    } finally {
      setSubmittingMode(null);
    }
  };

  return (
    <div className="flex flex-col min-h-dvh bg-[#F7F9FC] w-full">
      {/* Top Brand */}
      <header className="w-full max-w-[1200px] mx-auto px-5 md:px-8 pt-4 md:pt-6 pb-2 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[#1D56F0] flex items-center justify-center shadow-[0_4px_12px_rgba(29,86,240,0.28)]">
            <Handshake className="w-5 h-5 text-white" strokeWidth={2.3} />
          </div>
          <span className="text-[17px] font-extrabold tracking-tight text-[#111827]">
            인하공전 빌려줘
          </span>
        </div>
      </header>

      <div className="flex-1 w-full max-w-[1200px] mx-auto px-5 md:px-8 py-4 md:py-10 flex flex-col justify-between lg:grid lg:grid-cols-12 lg:gap-12 lg:items-center">
        {/* Hero Section */}
        <div className="mb-5 lg:mb-0 lg:col-span-6">
          <div className="inline-flex items-center gap-1.5 bg-[#C8F7DC] text-[#057A55] px-3 py-1 rounded-full text-[12px] font-bold mb-3.5">
            <span className="w-2 h-2 rounded-full bg-[#10B981]" />
            <span>인하공전 재학생 전용 안전 대여</span>
          </div>

          <h1 className="text-[28px] md:text-[38px] leading-[1.28] font-extrabold tracking-tight text-[#111827] mb-2.5 md:mb-4">
            사기엔 아깝고,
            <br />
            필요할 땐 빌려줘!
          </h1>

          <p className="text-[14px] md:text-[16px] leading-[1.6] text-[#6B7280]">
            인하공전 캠퍼스 안에서 믿을 수 있는 학우들과
            <br />
            부담 없이 물품을 빌리고 나눠 쓰세요.
          </p>
        </div>

        {/* Auth Card + CTA */}
        <form
          onSubmit={(e) => void handleLogin(e)}
          className="lg:col-span-6 w-full max-w-[460px] lg:max-w-none mx-auto flex flex-col justify-between flex-1"
        >
          <div className="bg-white rounded-[22px] p-4 md:p-6 border border-[#E7ECF3] shadow-[0_4px_20px_rgba(15,23,42,0.04)]">
            <div className="space-y-3.5">
              {/* 학번 */}
              <div>
                <label className="block text-[12.5px] font-bold text-[#191F28] mb-1.5">
                  학번
                </label>
                <div
                  onClick={() => studentIdInputRef.current?.focus()}
                  className="w-full h-11 px-3.5 rounded-xl border border-[#E2E6ED] bg-white flex items-center focus-within:border-[#1D56F0] transition-colors cursor-text"
                >
                  <div
                    className={`relative grid items-center ${
                      studentId ? 'w-auto' : 'flex-1'
                    }`}
                  >
                    {studentId && (
                      <span
                        aria-hidden="true"
                        className="col-start-1 row-start-1 invisible whitespace-pre text-[13.5px] tabular-nums"
                      >
                        {studentId}
                      </span>
                    )}
                    <input
                      ref={studentIdInputRef}
                      type="text"
                      inputMode="numeric"
                      maxLength={9}
                      autoComplete="username"
                      value={studentId}
                      onChange={(e) => {
                        const withoutDomain = e.target.value.replace(/@itc\.ac\.kr$/i, '');
                        const digitsOnly = withoutDomain.replace(/[^0-9]/g, '').slice(0, 9);
                        setStudentId(digitsOnly);
                        setErrorMessage(null);
                      }}
                      placeholder="학번 9자리를 입력하세요"
                      className="col-start-1 row-start-1 w-full min-w-0 bg-transparent text-[13.5px] text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none tabular-nums"
                    />
                  </div>
                  <span
                    aria-hidden="true"
                    className="text-[13.5px] font-medium text-[#9CA3AF] select-none pointer-events-none shrink-0"
                  >
                    @itc.ac.kr
                  </span>
                </div>
              </div>

              {/* 비밀번호 */}
              <div>
                <label className="block text-[12.5px] font-bold text-[#191F28] mb-1.5">
                  비밀번호
                </label>
                <input
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setErrorMessage(null);
                  }}
                  placeholder="비밀번호 6자 이상 입력"
                  className="w-full h-11 px-3.5 rounded-xl border border-[#E2E6ED] bg-white text-[13.5px] text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#1D56F0] transition-colors"
                />
              </div>
            </div>

            {/* Feedback banners */}
            {errorMessage && (
              <div className="mt-3 p-2.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] flex items-start gap-2 text-[12px] text-[#B91C1C]">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMessage}</span>
              </div>
            )}

            {infoMessage && (
              <div className="mt-3 p-2.5 rounded-xl bg-[#EFF4FF] border border-[#BFDBFE] flex items-start gap-2 text-[12px] text-[#1E40AF]">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{infoMessage}</span>
              </div>
            )}

            {/* Reassurance Box (반론 처리) */}
            <div className="mt-4 bg-[#F4F6FA] rounded-xl p-3.5 flex items-start gap-2.5">
              <ShieldCheck className="w-5 h-5 text-[#10B981] shrink-0 mt-0.5" />
              <p className="text-[12px] leading-[1.5] text-[#4E5968]">
                학번과 비밀번호로 간편하게 가입하고, 캠퍼스 내 물품 대여 및 1:1 채팅 서비스를 바로 이용할 수 있습니다.
              </p>
            </div>
          </div>

          {/* Bottom CTA Buttons */}
          <div className="mt-6 space-y-2.5">
            <button
              type="submit"
              disabled={submittingMode !== null}
              className="w-full h-[52px] rounded-2xl bg-[#1D56F0] hover:bg-[#1748D1] active:scale-[0.99] text-white font-bold text-[15.5px] shadow-[0_6px_18px_rgba(29,86,240,0.28)] transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {submittingMode === 'login' ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>로그인 중...</span>
                </>
              ) : (
                <span>로그인</span>
              )}
            </button>

            <button
              type="button"
              disabled={submittingMode !== null}
              onClick={() => void handleSignUp()}
              className="w-full h-[48px] rounded-2xl border border-[#1D56F0] bg-white hover:bg-[#EFF4FF] active:scale-[0.99] text-[#1D56F0] font-bold text-[15px] transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {submittingMode === 'signup' ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>회원가입 중...</span>
                </>
              ) : (
                <span>회원가입</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
