'use client';

import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  Lock,
  ShieldCheck,
  Check,
  LogOut,
  Wrench,
  Cpu,
  KeyRound,
} from 'lucide-react';
import {
  ADMIN_PASSCODE,
  canEditSystemPrompt,
  createAuthSession,
  validateSixDigitPasscode,
  type AuthSessionState,
} from '@/lib/access-control';
import { TOOL_DEFINITIONS } from '@/lib/agent-tools';
import type { RuntimeMode, ServerStatus, ToolId } from '@/lib/agent-types';
import { cn } from '@/lib/utils';

interface AdminSystemPromptModalProps {
  open: boolean;
  onClose: () => void;
  authSession: AuthSessionState;
  onUpgradeAuth: (nextSession: AuthSessionState) => void;
  onLogoutToGate: () => void;
  systemPrompt: string;
  onSaveSystemPrompt: (nextPrompt: string) => void;
  enabledTools: ToolId[];
  onToggleTool: (id: ToolId) => void;
  runtimeMode: RuntimeMode;
  onChangeRuntimeMode: (mode: RuntimeMode) => void;
  serverStatus: ServerStatus;
}

export function AdminSystemPromptModal({
  open,
  onClose,
  authSession,
  onUpgradeAuth,
  onLogoutToGate,
  systemPrompt,
  onSaveSystemPrompt,
  enabledTools,
  onToggleTool,
  runtimeMode,
  onChangeRuntimeMode,
  serverStatus,
}: AdminSystemPromptModalProps) {
  const [draftPrompt, setDraftPrompt] = useState(systemPrompt);
  const [savedNotice, setSavedNotice] = useState(false);
  const [adminDigits, setAdminDigits] = useState<string[]>(['', '', '', '', '', '']);
  const [codeError, setCodeError] = useState<string | null>(null);
  const [shakeKey, setShakeKey] = useState(0);

  const digitRefs = useRef<Array<HTMLInputElement | null>>([]);
  const isAdmin = canEditSystemPrompt(authSession.role);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const handleOpenSync = () => {
    setDraftPrompt(systemPrompt);
    setCodeError(null);
    setAdminDigits(['', '', '', '', '', '']);
  };

  const verifyPasscode = (code: string) => {
    const res = validateSixDigitPasscode(code);
    if (!res.valid || !res.role) {
      setCodeError('请输入 6 位数字通行码');
      setShakeKey((k) => k + 1);
      return;
    }
    if (res.role === 'admin') {
      setCodeError(null);
      setDraftPrompt(systemPrompt);
      onUpgradeAuth(createAuthSession('admin', code));
    } else {
      // Also allow guests to elevate to regular 6-digit user cleanly
      setCodeError(null);
      onUpgradeAuth(createAuthSession('user', code));
    }
  };

  const handleDigitChange = (index: number, raw: string) => {
    const onlyNums = raw.replace(/\D/g, '');
    if (!onlyNums) {
      const next = [...adminDigits];
      next[index] = '';
      setAdminDigits(next);
      setCodeError(null);
      return;
    }
    if (onlyNums.length > 1) {
      const next = [...adminDigits];
      for (let i = 0; i < 6; i++) next[i] = onlyNums[i] ?? '';
      setAdminDigits(next);
      const joined = next.join('');
      if (joined.length === 6) verifyPasscode(joined);
      return;
    }
    const next = [...adminDigits];
    next[index] = onlyNums[0];
    setAdminDigits(next);
    setCodeError(null);
    if (index < 5) {
      digitRefs.current[index + 1]?.focus();
    } else if (next.join('').length === 6) {
      verifyPasscode(next.join(''));
    }
  };

  const handleDigitKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !adminDigits[index] && index > 0) {
      digitRefs.current[index - 1]?.focus();
    } else if (e.key === 'Enter') {
      verifyPasscode(adminDigits.join(''));
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) return;
    onSaveSystemPrompt(draftPrompt.trim() || systemPrompt);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 1800);
  };

  return (
    <AnimatePresence onExitComplete={handleOpenSync}>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="身份与管理员控制台"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 14, filter: 'blur(6px)' }}
            animate={{ opacity: 1, scale: 1, y: 0, filter: 'blur(0px)' }}
            exit={{ opacity: 0, scale: 0.96, y: 8, filter: 'blur(4px)' }}
            transition={{ type: 'spring', stiffness: 360, damping: 30 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-3xl bg-[#0D1017] border border-white/[0.1] shadow-[0_28px_90px_rgba(0,0,0,0.8)] overflow-hidden"
          >
            {/* Header */}
            <div className="px-6 py-4 border-b border-white/[0.08] flex items-center justify-between gap-4">
              <div className="flex items-center gap-2.5">
                {isAdmin ? (
                  <ShieldCheck className="w-4 h-4 text-sky-400" aria-hidden="true" />
                ) : (
                  <Lock className="w-4 h-4 text-slate-400" aria-hidden="true" />
                )}
                <h2 className="font-display text-sm font-semibold text-white">
                  {isAdmin ? '管理员控制台' : '身份权限与管理员解锁'}
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="关闭控制台"
                className="w-8 h-8 rounded-xl flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/[0.07] transition-colors"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="p-6 space-y-6 max-h-[78vh] overflow-y-auto custom-scrollbar">
              {/* Identity Summary Row */}
              <div className="flex items-center justify-between gap-4 pb-4 border-b border-white/[0.07] text-xs">
                <div className="space-y-0.5">
                  <div className="text-slate-400">当前通行身份</div>
                  <div className="text-sm font-medium text-white">
                    {authSession.label}
                    <span className="text-slate-500 font-mono ml-2 tabular-nums">
                      {authSession.role === 'admin'
                        ? '无限额度'
                        : `${authSession.remainingQuota}/${authSession.maxQuota} 额度`}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onLogoutToGate();
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs text-slate-300 hover:text-white bg-white/[0.05] hover:bg-white/[0.1] transition-colors whitespace-nowrap shrink-0"
                >
                  <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>返回门户</span>
                </button>
              </div>

              {!isAdmin ? (
                /* Locked View — Requires 6-Digit Admin Passcode */
                <div className="space-y-5">
                  <div className="rounded-2xl bg-white/[0.03] border border-white/[0.07] p-4 space-y-2">
                    <div className="flex items-center gap-2 text-xs font-medium text-slate-200">
                      <Lock className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                      <span>系统级提示词已锁定</span>
                    </div>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      当前为「{authSession.label}」权限，无法查看或修改系统级提示词与底层推理开关。请输入 6 位管理员通行码进入管理员模式（或输入任意 6 位用户码扩容至 120 额度）。
                    </p>
                  </div>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      verifyPasscode(adminDigits.join(''));
                    }}
                    className="space-y-4"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-300 font-medium">输入 6 位通行码</span>
                      <button
                        type="button"
                        onClick={() => {
                          setAdminDigits(ADMIN_PASSCODE.split(''));
                          verifyPasscode(ADMIN_PASSCODE);
                        }}
                        className="font-mono text-sky-400 hover:text-sky-300 transition-colors"
                      >
                        快捷填入管理员码 {ADMIN_PASSCODE}
                      </button>
                    </div>

                    <motion.div
                      key={shakeKey}
                      animate={codeError ? { x: [0, -7, 7, -4, 4, 0] } : { x: 0 }}
                      transition={{ duration: 0.34 }}
                      className="grid grid-cols-6 gap-2"
                    >
                      {adminDigits.map((d, idx) => (
                        <input
                          key={idx}
                          ref={(el) => {
                            digitRefs.current[idx] = el;
                          }}
                          type="text"
                          inputMode="numeric"
                          maxLength={6}
                          value={d}
                          aria-label={`管理员通行码第 ${idx + 1} 位`}
                          onChange={(e) => handleDigitChange(idx, e.target.value)}
                          onKeyDown={(e) => handleDigitKeyDown(idx, e)}
                          className="h-12 w-full rounded-xl text-center font-mono text-base font-semibold bg-black/60 border border-white/[0.12] text-white focus:outline-none focus:border-sky-400/70 tabular-nums"
                        />
                      ))}
                    </motion.div>

                    {codeError && (
                      <p role="alert" className="text-xs text-rose-400">
                        {codeError}
                      </p>
                    )}

                    <button
                      type="submit"
                      className="w-full h-10 rounded-xl text-xs font-medium bg-white text-slate-950 hover:bg-slate-100 transition-colors inline-flex items-center justify-center gap-1.5"
                    >
                      <KeyRound className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>验证通行码</span>
                    </button>
                  </form>
                </div>
              ) : (
                /* Unlocked Admin Controls */
                <div className="space-y-6">
                  <form onSubmit={handleSave} className="space-y-3">
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor="admin-system-prompt"
                        className="text-xs font-semibold text-white"
                      >
                        系统级提示词（System Prompt）
                      </label>
                      <span className="text-[11px] text-sky-400">管理员权限已激活</span>
                    </div>
                    <textarea
                      id="admin-system-prompt"
                      rows={4}
                      value={draftPrompt}
                      onChange={(e) => setDraftPrompt(e.target.value)}
                      className="w-full rounded-2xl bg-black/50 border border-white/[0.12] px-3.5 py-3 text-xs sm:text-sm text-slate-100 leading-relaxed focus:outline-none focus:border-sky-400/70 resize-none"
                    />
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-[11px] text-slate-500">
                        保存后将在下一次对话请求中生效
                      </span>
                      <button
                        type="submit"
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium bg-white text-slate-950 hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
                      >
                        {savedNotice ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-teal-600" aria-hidden="true" />
                            <span>已保存</span>
                          </>
                        ) : (
                          <span>保存系统提示词</span>
                        )}
                      </button>
                    </div>
                  </form>

                  {/* Runtime Engine Toggle */}
                  <div className="space-y-2.5 pt-4 border-t border-white/[0.07]">
                    <div className="flex items-center gap-2 text-xs font-semibold text-white">
                      <Cpu className="w-3.5 h-3.5 text-sky-400" aria-hidden="true" />
                      <span>底层推理通道</span>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {(
                        [
                          {
                            id: 'preview' as const,
                            title: '预览演示引擎',
                            desc: '零延迟本地工具与生图演示',
                          },
                          {
                            id: 'live' as const,
                            title: '实时云端推理',
                            desc: serverStatus.magpieConfigured
                              ? `直连 ${serverStatus.magpieModel}`
                              : '服务端实时大模型闭环',
                          },
                        ] as const
                      ).map((opt) => {
                        const active = runtimeMode === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => onChangeRuntimeMode(opt.id)}
                            className={cn(
                              'text-left p-3 rounded-xl border transition-colors',
                              active
                                ? 'bg-sky-400/10 border-sky-400/40 text-white'
                                : 'bg-white/[0.02] border-white/[0.08] text-slate-400 hover:text-slate-200'
                            )}
                          >
                            <div className="text-xs font-medium">{opt.title}</div>
                            <div className="text-[11px] text-slate-500 mt-0.5">
                              {opt.desc}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Tool Switches */}
                  <div className="space-y-2.5 pt-4 border-t border-white/[0.07]">
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2 font-semibold text-white">
                        <Wrench className="w-3.5 h-3.5 text-sky-400" aria-hidden="true" />
                        <span>已挂载工具集</span>
                      </div>
                      <span className="font-mono text-slate-500 tabular-nums">
                        {enabledTools.length}/{TOOL_DEFINITIONS.length}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {TOOL_DEFINITIONS.map((tool) => {
                        const on = enabledTools.includes(tool.id);
                        return (
                          <button
                            key={tool.id}
                            type="button"
                            role="switch"
                            aria-checked={on}
                            onClick={() => onToggleTool(tool.id)}
                            className={cn(
                              'flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-left transition-colors',
                              on
                                ? 'bg-white/[0.05] border-white/[0.14] text-slate-100'
                                : 'bg-transparent border-white/[0.06] text-slate-500'
                            )}
                          >
                            <span className="text-xs truncate">{tool.title}</span>
                            <span
                              className={cn(
                                'w-2 h-2 rounded-full shrink-0 transition-colors',
                                on ? 'bg-sky-400' : 'bg-slate-700'
                              )}
                            />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
