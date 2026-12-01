'use client';

import { useState, useRef, useEffect } from 'react';
import {
  motion,
  AnimatePresence,
  useMotionValue,
  useMotionTemplate,
  useSpring,
} from 'motion/react';
import {
  Feather,
  ArrowRight,
  Check,
  ShieldCheck,
  KeyRound,
  UserCheck,
  Sparkles,
} from 'lucide-react';
import {
  ADMIN_PASSCODE,
  createAuthSession,
  SAMPLE_USER_PASSCODE,
  validateSixDigitPasscode,
  type AuthSessionState,
} from '@/lib/access-control';
import { cn } from '@/lib/utils';

type GateMode = 'guest' | 'passcode';

interface AccessGateProps {
  onAuthenticated: (session: AuthSessionState) => void;
}

export function AccessGate({ onAuthenticated }: AccessGateProps) {
  const [mode, setMode] = useState<GateMode>('guest');
  const [digits, setDigits] = useState<string[]>(['', '', '', '', '', '']);
  const [passcodeError, setPasscodeError] = useState<string | null>(null);
  const [shakeKey, setShakeKey] = useState(0);

  // Human verification magnetic slider state
  const trackRef = useRef<HTMLDivElement>(null);
  const dragStartXRef = useRef<number | null>(null);
  const didDragMoveRef = useRef(false);
  const [isDragging, setIsDragging] = useState(false);
  const [verifyProgress, setVerifyProgress] = useState(0); // 0 to 1
  const [humanVerified, setHumanVerified] = useState(false);
  const [enteringRole, setEnteringRole] = useState<string | null>(null);

  const digitRefs = useRef<Array<HTMLInputElement | null>>([]);

  // Cursor-tracking ambient spotlight
  const mouseX = useMotionValue(720);
  const mouseY = useMotionValue(360);
  const smoothX = useSpring(mouseX, { stiffness: 120, damping: 24 });
  const smoothY = useSpring(mouseY, { stiffness: 120, damping: 24 });
  const spotlightBg = useMotionTemplate`radial-gradient(640px circle at ${smoothX}px ${smoothY}px, rgba(56, 189, 248, 0.11), rgba(37, 99, 235, 0.04) 42%, transparent 72%)`;

  useEffect(() => {
    if (mode === 'passcode') {
      const t = setTimeout(() => digitRefs.current[0]?.focus(), 140);
      return () => clearTimeout(t);
    }
  }, [mode]);

  const handlePointerMovePage = (e: React.PointerEvent<HTMLDivElement>) => {
    mouseX.set(e.clientX);
    mouseY.set(e.clientY);
  };

  // Magnetic Slider drag handlers
  const completeGuestVerification = () => {
    if (humanVerified) return;
    setVerifyProgress(1);
    setHumanVerified(true);
    setEnteringRole('guest');
    setTimeout(() => {
      onAuthenticated(createAuthSession('guest'));
    }, 520);
  };

  const updateSliderFromClientX = (clientX: number) => {
    const track = trackRef.current;
    if (!track || humanVerified) return;
    const rect = track.getBoundingClientRect();
    const knobWidth = 48;
    const maxTravel = Math.max(1, rect.width - knobWidth - 8);
    const offset = Math.min(maxTravel, Math.max(0, clientX - rect.left - knobWidth / 2 - 4));
    const ratio = offset / maxTravel;
    setVerifyProgress(ratio);
    if (ratio >= 0.88) {
      setIsDragging(false);
      completeGuestVerification();
    }
  };

  const handleSliderPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (humanVerified) return;
    dragStartXRef.current = e.clientX;
    didDragMoveRef.current = false;
    setIsDragging(true);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic pointer events
    }
  };

  const handleSliderPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || humanVerified) return;
    if (dragStartXRef.current !== null && Math.abs(e.clientX - dragStartXRef.current) > 6) {
      didDragMoveRef.current = true;
      updateSliderFromClientX(e.clientX);
    }
  };

  const handleSliderPointerUp = () => {
    if (!isDragging || humanVerified) return;
    setIsDragging(false);
    if (!didDragMoveRef.current) {
      // Single click / tap smoothly glides the magnetic puck to verified
      completeGuestVerification();
    } else if (verifyProgress < 0.88) {
      setVerifyProgress(0);
    }
    dragStartXRef.current = null;
    didDragMoveRef.current = false;
  };

  // 6-digit passcode handlers
  const submitPasscode = (code: string) => {
    const res = validateSixDigitPasscode(code);
    if (!res.valid || !res.role) {
      setPasscodeError(res.error || '请输入 6 位数字通行码');
      setShakeKey((k) => k + 1);
      return;
    }
    setPasscodeError(null);
    setEnteringRole(res.role);
    setTimeout(() => {
      onAuthenticated(createAuthSession(res.role!, code));
    }, 460);
  };

  const handleDigitChange = (index: number, raw: string) => {
    const onlyNums = raw.replace(/\D/g, '');
    if (!onlyNums) {
      const next = [...digits];
      next[index] = '';
      setDigits(next);
      setPasscodeError(null);
      return;
    }

    // Handle multi-digit paste or autofill
    if (onlyNums.length > 1) {
      const next = [...digits];
      for (let i = 0; i < 6; i++) {
        next[i] = onlyNums[i] ?? '';
      }
      setDigits(next);
      setPasscodeError(null);
      const joined = next.join('');
      if (joined.length === 6) {
        submitPasscode(joined);
      } else {
        digitRefs.current[Math.min(5, onlyNums.length)]?.focus();
      }
      return;
    }

    const next = [...digits];
    next[index] = onlyNums[0];
    setDigits(next);
    setPasscodeError(null);

    if (index < 5) {
      digitRefs.current[index + 1]?.focus();
    } else {
      const joined = next.join('');
      if (joined.length === 6) {
        submitPasscode(joined);
      }
    }
  };

  const handleDigitKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      digitRefs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowLeft' && index > 0) {
      digitRefs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowRight' && index < 5) {
      digitRefs.current[index + 1]?.focus();
    } else if (e.key === 'Enter') {
      submitPasscode(digits.join(''));
    }
  };

  const currentCode = digits.join('');
  const isAdminPreviewMatch = currentCode === ADMIN_PASSCODE;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.03, filter: 'blur(12px)' }}
      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      onPointerMove={handlePointerMovePage}
      className="relative min-h-dvh w-full bg-[#06070A] text-slate-100 flex flex-col items-center justify-center px-4 py-10 overflow-hidden"
    >
      {/* Interactive cursor-reactive obsidian spotlight */}
      <motion.div
        aria-hidden="true"
        style={{ background: spotlightBg }}
        className="pointer-events-none fixed inset-0 z-0"
      />

      {/* Subtle architectural orbital ring backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 flex items-center justify-center overflow-hidden"
      >
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 48, repeat: Infinity, ease: 'linear' }}
          className="w-[620px] h-[620px] rounded-full border border-white/[0.04]"
          style={{
            background:
              'conic-gradient(from 0deg, transparent 0%, rgba(56,189,248,0.06) 15%, transparent 32%, transparent 100%)',
          }}
        />
      </div>

      {/* Main Portal Card */}
      <motion.div
        initial={{ opacity: 0, y: 22, filter: 'blur(10px)' }}
        animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
        transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 w-full max-w-[420px] space-y-8"
      >
        {/* Brand Emblem + Kinetic Title */}
        <div className="text-center space-y-4">
          <motion.div
            initial={{ scale: 0.85, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 280, damping: 22, delay: 0.08 }}
            className="mx-auto w-13 h-13 rounded-2xl bg-gradient-to-b from-white/[0.12] to-white/[0.03] border border-white/[0.12] flex items-center justify-center shadow-[0_0_40px_rgba(56,189,248,0.18)]"
          >
            <Feather className="w-6 h-6 text-sky-300" aria-hidden="true" />
          </motion.div>

          <div className="space-y-1.5">
            <h1 className="font-display text-3xl sm:text-[34px] font-semibold tracking-tight text-white [text-wrap:balance]">
              Magpie
            </h1>
            <p className="text-sm text-slate-400">
              选择通行方式，进入下一代多模态智能画布
            </p>
          </div>
        </div>

        {/* Minimal Glass Surface */}
        <div className="rounded-3xl bg-white/[0.03] border border-white/[0.09] backdrop-blur-2xl p-5 sm:p-6 shadow-[0_24px_80px_rgba(0,0,0,0.65)] space-y-6">
          {/* Binary Role Switcher */}
          <div
            role="tablist"
            aria-label="选择登录身份"
            className="grid grid-cols-2 gap-1 p-1 rounded-2xl bg-black/50 border border-white/[0.06]"
          >
            {[
              { id: 'guest' as const, label: '访客体验', icon: UserCheck },
              { id: 'passcode' as const, label: '用户 / 管理员', icon: KeyRound },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = mode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setMode(tab.id);
                    setPasscodeError(null);
                  }}
                  className={cn(
                    'relative flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-medium transition-colors whitespace-nowrap',
                    active ? 'text-white' : 'text-slate-400 hover:text-slate-200'
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="gateRoleTab"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-xl bg-white/[0.1] border border-white/[0.09]"
                    />
                  )}
                  <Icon className="w-3.5 h-3.5 relative z-10" aria-hidden="true" />
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </div>

          <AnimatePresence mode="wait">
            {mode === 'guest' ? (
              <motion.div
                key="guest-panel"
                initial={{ opacity: 0, y: 10, filter: 'blur(4px)' }}
                animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                exit={{ opacity: 0, y: -10, filter: 'blur(4px)' }}
                transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                className="space-y-5"
              >
                <div className="space-y-1 text-center">
                  <div className="text-sm font-medium text-slate-200">
                    完成人机验证以领取 30 免费额度
                  </div>
                  <p className="text-xs text-slate-500">
                    向右拖动光环至终点，或按回车快捷校验
                  </p>
                </div>

                {/* Magnetic Luminous Slider Human Verification */}
                <div
                  ref={trackRef}
                  onPointerDown={handleSliderPointerDown}
                  onPointerMove={handleSliderPointerMove}
                  onPointerUp={handleSliderPointerUp}
                  onPointerCancel={handleSliderPointerUp}
                  className={cn(
                    'relative h-14 rounded-2xl border select-none touch-none overflow-hidden transition-colors cursor-pointer',
                    humanVerified
                      ? 'border-teal-400/50 bg-teal-500/10'
                      : 'border-white/[0.1] bg-black/60 hover:border-sky-400/30'
                  )}
                >
                  {/* Luminous fill trail */}
                  <motion.div
                    aria-hidden="true"
                    animate={{
                      width: `${Math.max(0, verifyProgress * 100)}%`,
                    }}
                    transition={
                      isDragging
                        ? { duration: 0 }
                        : { type: 'spring', stiffness: 320, damping: 28 }
                    }
                    className={cn(
                      'absolute inset-y-0 left-0 pointer-events-none',
                      humanVerified
                        ? 'bg-gradient-to-r from-teal-500/20 via-teal-400/35 to-sky-400/30'
                        : 'bg-gradient-to-r from-blue-600/20 via-sky-500/30 to-cyan-400/35'
                    )}
                  />

                  {/* Center label */}
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <span
                      className={cn(
                        'text-xs font-medium tracking-wide transition-colors',
                        humanVerified ? 'text-teal-300' : 'text-slate-400'
                      )}
                    >
                      {humanVerified ? '人机验证已通过 · 正在进入' : '向右滑动光环完成验证'}
                    </span>
                  </div>

                  {/* Draggable / Accessible Button Puck */}
                  <motion.button
                    type="button"
                    aria-label="拖动或点击完成人机验证进入访客体验"
                    onClick={() => {
                      if (!isDragging && verifyProgress < 0.15) {
                        completeGuestVerification();
                      }
                    }}
                    animate={{
                      left: humanVerified
                        ? 'calc(100% - 52px)'
                        : `calc(${verifyProgress} * (100% - 56px) + 4px)`,
                    }}
                    transition={
                      isDragging
                        ? { duration: 0 }
                        : { type: 'spring', stiffness: 360, damping: 28 }
                    }
                    className={cn(
                      'absolute top-1 bottom-1 w-12 rounded-xl flex items-center justify-center transition-shadow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400',
                      humanVerified
                        ? 'bg-teal-400 text-slate-950 shadow-[0_0_24px_rgba(45,212,191,0.6)]'
                        : 'bg-white text-slate-950 shadow-[0_0_20px_rgba(56,189,248,0.45)]'
                    )}
                  >
                    {humanVerified ? (
                      <Check className="w-5 h-5 stroke-[2.5]" aria-hidden="true" />
                    ) : (
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    )}
                  </motion.button>
                </div>

                <div className="flex items-center justify-center gap-2 text-[11px] text-slate-500 tabular-nums">
                  <ShieldCheck className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                  <span>访客获赠 30 额度 · 支持全部模型与文生图预览</span>
                </div>
              </motion.div>
            ) : (
              <motion.form
                key="passcode-panel"
                initial={{ opacity: 0, y: 10, filter: 'blur(4px)' }}
                animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                exit={{ opacity: 0, y: -10, filter: 'blur(4px)' }}
                transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                onSubmit={(e) => {
                  e.preventDefault();
                  submitPasscode(digits.join(''));
                }}
                className="space-y-5"
              >
                <div className="space-y-1 text-center">
                  <div className="text-sm font-medium text-slate-200">
                    输入 6 位数字通行码
                  </div>
                  <p className="text-xs text-slate-500">
                    用户码获 120 额度 · 管理员码解锁系统提示词权限
                  </p>
                </div>

                {/* 6-Digit Luminous Slots */}
                <motion.div
                  key={shakeKey}
                  animate={
                    passcodeError ? { x: [0, -8, 8, -5, 5, 0] } : { x: 0 }
                  }
                  transition={{ duration: 0.36 }}
                  className="grid grid-cols-6 gap-2"
                >
                  {digits.map((digit, idx) => (
                    <input
                      key={idx}
                      ref={(el) => {
                        digitRefs.current[idx] = el;
                      }}
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={digit}
                      aria-label={`通行码第 ${idx + 1} 位`}
                      onChange={(e) => handleDigitChange(idx, e.target.value)}
                      onKeyDown={(e) => handleDigitKeyDown(idx, e)}
                      className={cn(
                        'h-13 w-full rounded-xl text-center font-mono text-lg font-semibold bg-black/60 border transition-all focus:outline-none tabular-nums',
                        digit
                          ? isAdminPreviewMatch
                            ? 'border-sky-400 text-sky-200 shadow-[0_0_16px_rgba(56,189,248,0.28)]'
                            : 'border-white/30 text-white'
                          : 'border-white/[0.1] text-white focus:border-sky-400/70 focus:shadow-[0_0_18px_rgba(56,189,248,0.2)]'
                      )}
                    />
                  ))}
                </motion.div>

                {passcodeError && (
                  <p role="alert" className="text-xs text-rose-400 text-center">
                    {passcodeError}
                  </p>
                )}

                <motion.button
                  whileTap={{ scale: 0.98 }}
                  type="submit"
                  disabled={Boolean(enteringRole)}
                  className="w-full h-11 rounded-xl font-medium text-sm bg-white text-slate-950 hover:bg-slate-100 disabled:opacity-60 transition-colors flex items-center justify-center gap-2"
                >
                  {enteringRole === 'admin' ? (
                    <>
                      <Sparkles className="w-4 h-4 text-blue-600" aria-hidden="true" />
                      <span>管理员模式已解锁…</span>
                    </>
                  ) : enteringRole === 'user' ? (
                    <>
                      <Check className="w-4 h-4 text-teal-600" aria-hidden="true" />
                      <span>验证通过，正在进入…</span>
                    </>
                  ) : (
                    <>
                      <span>验证并进入</span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </>
                  )}
                </motion.button>

                {/* Quiet Preview Quick-Fill Helpers */}
                <div className="flex items-center justify-center gap-3 text-[11px] text-slate-500 pt-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      const arr = SAMPLE_USER_PASSCODE.split('');
                      setDigits(arr);
                      submitPasscode(SAMPLE_USER_PASSCODE);
                    }}
                    className="hover:text-slate-200 transition-colors font-mono"
                  >
                    示例用户 {SAMPLE_USER_PASSCODE}
                  </button>
                  <span aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={() => {
                      const arr = ADMIN_PASSCODE.split('');
                      setDigits(arr);
                      submitPasscode(ADMIN_PASSCODE);
                    }}
                    className="hover:text-sky-300 transition-colors font-mono"
                  >
                    管理员码 {ADMIN_PASSCODE}
                  </button>
                </div>
              </motion.form>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </motion.div>
  );
}
