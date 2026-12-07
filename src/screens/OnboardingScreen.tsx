import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Handshake,
  IdCard,
  Loader2,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type { StudentUser } from '../types';

interface OnboardingScreenProps {
  onSkipMock: () => void;
  onAuthenticated: (user: StudentUser) => void;
}

export const OnboardingScreen: React.FC<OnboardingScreenProps> = ({
  onSkipMock,
  onAuthenticated,
}) => {
  const [authTab, setAuthTab] = useState<'webmail' | 'student_id'>('webmail');
  const [studentId, setStudentId] = useState('');
  const [webmailInput, setWebmailInput] = useState('');
  const [webmailTouched, setWebmailTouched] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(178); // 02:58 initial look matching PNG 1
  const [otpSent, setOtpSent] = useState(false);
  const [sentEmail, setSentEmail] = useState<string | null>(null);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  // Mobile Student ID Tab state
  const [studentCardFileName, setStudentCardFileName] = useState<string | null>(null);
  const [departmentInput, setDepartmentInput] = useState('컴퓨터정보공학과');

  const verifyingRef = useRef(false);

  // Countdown timer when OTP is sent
  useEffect(() => {
    if (!otpSent || secondsLeft <= 0) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [otpSent, secondsLeft]);

  const formatTimer = (sec: number) => {
    const mins = Math.floor(sec / 60)
      .toString()
      .padStart(2, '0');
    const rem = (sec % 60).toString().padStart(2, '0');
    return `${mins}:${rem}`;
  };

  const normalizeDemoEmail = (rawInput: string): { email: string | null; error: string | null } => {
    const trimmed = rawInput.trim();
    if (!trimmed) {
      return { email: null, error: '학번 또는 이메일을 입력해 주세요.' };
    }
    if (trimmed.includes('@')) {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
        return { email: null, error: '올바른 이메일 형식을 입력해 주세요.' };
      }
      return { email: trimmed.toLowerCase(), error: null };
    }
    return { email: `${trimmed.toLowerCase()}@itc.ac.kr`, error: null };
  };

  const handleStudentIdChange = (val: string) => {
    const cleaned = val.slice(0, 20);
    setStudentId(cleaned);
    if (!webmailTouched) {
      setWebmailInput(cleaned.trim());
    }
    setErrorMessage(null);
  };

  const handleSendOtp = async () => {
    setErrorMessage(null);
    setInfoMessage(null);

    const rawCandidate = webmailInput.trim() || studentId.trim();
    const { email, error } = normalizeDemoEmail(rawCandidate);
    if (error || !email) {
      setErrorMessage(error ?? '임의의 학번 또는 이메일을 입력해 주세요.');
      return;
    }

    setSendingOtp(true);
    try {
      setOtpSent(true);
      setSentEmail(email);
      setSecondsLeft(178);
      setInfoMessage(
        `[과제 시연용 테스트 안내] ${email} 테스트 인증이 준비되었습니다. 아무 6자리 숫자(예: 123456)를 입력해 주세요.`
      );
    } finally {
      setSendingOtp(false);
    }
  };

  const verifyOtpAndEnter = async (codeToVerify: string) => {
    if (verifyingRef.current) return;
    setErrorMessage(null);

    if (authTab === 'student_id') {
      if (!studentId || studentId.trim().length < 2) {
        setErrorMessage('학번을 입력해 주세요.');
        return;
      }
      if (!studentCardFileName) {
        setErrorMessage('모바일 학생증 이미지를 선택해 주세요.');
        return;
      }
      setInfoMessage('모바일 학생증 인증은 관리자 확인이 필요하므로 웹메일 인증 탭의 테스트 로그인을 이용해 주세요.');
      return;
    }

    const rawCandidate = webmailInput.trim() || sentEmail || studentId.trim();
    const { email, error } = normalizeDemoEmail(rawCandidate);
    if (error || !email) {
      setErrorMessage(error ?? '학번 또는 이메일을 먼저 입력해 주세요.');
      return;
    }

    const cleanToken = codeToVerify.replace(/\D/g, '');
    if (cleanToken.length !== 6) {
      setErrorMessage('6자리 숫자를 입력해 주세요. (테스트 모드: 아무 6자리 숫자 가능)');
      return;
    }

    if (otpSent && secondsLeft <= 0) {
      setErrorMessage('인증 시간이 만료되었습니다. 인증번호 발송 버튼을 다시 눌러 주세요.');
      return;
    }

    verifyingRef.current = true;
    setVerifyingOtp(true);
    try {
      // Ensure demo mode never uses an active real Supabase Auth session
      if (isSupabaseConfigured && supabase) {
        const { data } = await supabase.auth.getSession();
        if (data.session) {
          await supabase.auth.signOut();
        }
      }

      const sid = studentId.trim() || email.split('@')[0] || '202344012';
      const digitsOnly = sid.replace(/\D/g, '');
      const yearPrefix = digitsOnly.slice(2, 4);
      const yearLabel = /^\d{2}$/.test(yearPrefix) ? `${yearPrefix}학번` : '시연용';

      onAuthenticated({
        id: 'mock-student-23',
        nickname: sid.slice(-4) ? `학우_${sid.slice(-4)}` : '시연학우',
        studentId: sid,
        department: `${departmentInput} ${yearLabel}`,
        email,
        isVerified: false, // Test login is strictly separated from real student auth
        isMockUser: true,
        mannerScore: 98.5,
        onTimeRate: 100,
        warningCount: 0,
        completedCount: 6,
      });
    } finally {
      verifyingRef.current = false;
      setVerifyingOtp(false);
    }
  };

  const handleOtpChange = (val: string) => {
    const digits = val.replace(/\D/g, '').slice(0, 6);
    setOtpCode(digits);
    setErrorMessage(null);
    if (digits.length === 6) {
      void verifyOtpAndEnter(digits);
    }
  };

  return (
    <div className="flex flex-col min-h-dvh bg-[#F7F9FC] w-full">
      {/* Top Brand + Skip */}
      <header className="w-full max-w-[1200px] mx-auto px-5 md:px-8 pt-4 md:pt-6 pb-2 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[#1D56F0] flex items-center justify-center shadow-[0_4px_12px_rgba(29,86,240,0.28)]">
            <Handshake className="w-5 h-5 text-white" strokeWidth={2.3} />
          </div>
          <span className="text-[17px] font-extrabold tracking-tight text-[#111827]">
            인하공전 빌려줘
          </span>
        </div>
        <button
          type="button"
          onClick={onSkipMock}
          className="text-[13.5px] font-medium text-[#6B7280] hover:text-[#111827] px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer"
        >
          건너뛰기
        </button>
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
        <div className="lg:col-span-6 w-full max-w-[460px] lg:max-w-none mx-auto flex flex-col justify-between flex-1">
          <div className="bg-white rounded-[22px] p-4 md:p-6 border border-[#E7ECF3] shadow-[0_4px_20px_rgba(15,23,42,0.04)]">
          {/* Segmented Toggle */}
          <div className="bg-[#F3F5F9] p-1 rounded-xl grid grid-cols-2 mb-4">
            <button
              type="button"
              onClick={() => {
                setAuthTab('webmail');
                setErrorMessage(null);
              }}
              className={`py-2.5 text-[12.5px] font-bold rounded-[10px] transition-all cursor-pointer ${
                authTab === 'webmail'
                  ? 'bg-[#1D56F0] text-white shadow-xs'
                  : 'text-[#6B7280] hover:text-[#111827]'
              }`}
            >
              웹메일 인증(@itc.ac.kr)
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthTab('student_id');
                setErrorMessage(null);
              }}
              className={`py-2.5 text-[12.5px] font-bold rounded-[10px] transition-all cursor-pointer ${
                authTab === 'student_id'
                  ? 'bg-[#1D56F0] text-white shadow-xs'
                  : 'text-[#6B7280] hover:text-[#111827]'
              }`}
            >
              모바일 학생증 인증
            </button>
          </div>

          {authTab === 'webmail' ? (
            <div className="space-y-3.5">
              {/* 학번 */}
              <div>
                <label className="block text-[12.5px] font-bold text-[#191F28] mb-1.5">
                  학번
                </label>
                <input
                  type="text"
                  inputMode="text"
                  value={studentId}
                  onChange={(e) => handleStudentIdChange(e.target.value)}
                  placeholder="학번 9자리를 입력하세요"
                  className="w-full h-11 px-3.5 rounded-xl border border-[#E2E6ED] bg-white text-[13.5px] text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#1D56F0] transition-colors"
                />
              </div>

              {/* 인하공전 웹메일 */}
              <div>
                <label className="block text-[12.5px] font-bold text-[#191F28] mb-1.5">
                  인하공전 웹메일
                </label>
                <div className="flex items-center gap-2">
                  <div className="flex-1 h-11 px-3.5 rounded-xl border border-[#E2E6ED] bg-white flex items-center justify-between focus-within:border-[#1D56F0] transition-colors">
                    <input
                      type="text"
                      value={webmailInput}
                      onChange={(e) => {
                        setWebmailTouched(true);
                        setWebmailInput(e.target.value);
                        setErrorMessage(null);
                      }}
                      placeholder="아이디 입력"
                      className="w-full bg-transparent text-[13.5px] text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none min-w-0"
                    />
                    {!webmailInput.includes('@') && (
                      <span className="text-[13px] font-medium text-[#4E5968] shrink-0 ml-1">
                        @itc.ac.kr
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    disabled={sendingOtp}
                    onClick={handleSendOtp}
                    className="h-11 px-3.5 rounded-xl border border-[#1D56F0] text-[#1D56F0] text-[12.5px] font-bold whitespace-nowrap shrink-0 hover:bg-[#EFF4FF] active:scale-[0.98] disabled:opacity-50 transition-all cursor-pointer flex items-center gap-1"
                  >
                    {sendingOtp ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : otpSent ? (
                      '재발송'
                    ) : (
                      '인증번호 발송'
                    )}
                  </button>
                </div>
              </div>

              {/* 인증번호 */}
              <div>
                <label className="block text-[12.5px] font-bold text-[#191F28] mb-1.5">
                  인증번호
                </label>
                <div className="h-11 px-3.5 rounded-xl border border-[#E2E6ED] bg-white flex items-center justify-between focus-within:border-[#1D56F0] transition-colors">
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={otpCode}
                    onChange={(e) => handleOtpChange(e.target.value)}
                    placeholder="6자리 숫자 입력"
                    className="w-full bg-transparent text-[13.5px] text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none tracking-wider tabular-nums"
                  />
                  <span className="text-[13px] font-bold text-[#1D56F0] tabular-nums shrink-0 ml-2">
                    {formatTimer(secondsLeft)}
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-3.5">
              <div>
                <label className="block text-[12.5px] font-bold text-[#191F28] mb-1.5">
                  학번 및 소속 학과
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    inputMode="numeric"
                    value={studentId}
                    onChange={(e) => handleStudentIdChange(e.target.value)}
                    placeholder="학번 9자리"
                    className="h-11 px-3 rounded-xl border border-[#E2E6ED] text-[13px] focus:outline-none focus:border-[#1D56F0]"
                  />
                  <input
                    type="text"
                    value={departmentInput}
                    onChange={(e) => setDepartmentInput(e.target.value)}
                    placeholder="소속 학과"
                    className="h-11 px-3 rounded-xl border border-[#E2E6ED] text-[13px] focus:outline-none focus:border-[#1D56F0]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[12.5px] font-bold text-[#191F28] mb-1.5">
                  모바일 학생증 캡처 업로드
                </label>
                <label className="flex flex-col items-center justify-center gap-1.5 h-28 rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] hover:bg-[#EFF4FF] transition-colors cursor-pointer px-3 text-center">
                  {studentCardFileName ? (
                    <>
                      <IdCard className="w-6 h-6 text-[#1D56F0]" />
                      <span className="text-[12.5px] font-semibold text-[#111827] truncate max-w-full">
                        {studentCardFileName}
                      </span>
                      <span className="text-[11px] text-[#059669]">파일 선택 완료</span>
                    </>
                  ) : (
                    <>
                      <Upload className="w-5 h-5 text-[#6B7280]" />
                      <span className="text-[12.5px] font-medium text-[#4E5968]">
                        인하공전 앱 모바일 학생증 이미지 선택
                      </span>
                      <span className="text-[11px] text-[#9CA3AF]">
                        즉시 이용을 원하시면 웹메일(@itc.ac.kr) 인증을 권장합니다
                      </span>
                    </>
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        setStudentCardFileName(file.name);
                        setErrorMessage(null);
                      }
                    }}
                  />
                </label>
              </div>
            </div>
          )}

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
              외부인은 이용할 수 없어요. 재학생 인증을 통해 캠퍼스 내 안전한 대여 환경을 유지합니다.
            </p>
          </div>
          </div>

          {/* Bottom CTA Button */}
          <button
            type="button"
            disabled={verifyingOtp}
            onClick={() => void verifyOtpAndEnter(otpCode)}
            className="mt-6 w-full h-[52px] rounded-2xl bg-[#1D56F0] hover:bg-[#1748D1] active:scale-[0.99] text-white font-bold text-[15.5px] shadow-[0_6px_18px_rgba(29,86,240,0.28)] transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {verifyingOtp ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>인증 확인 중...</span>
              </>
            ) : (
              <span>인증 완료하고 시작하기</span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
