'use client';

import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowUp,
  ChevronDown,
  Wand2,
  Loader2,
  Check,
  Sparkles,
  KeyRound,
  RotateCcw,
} from 'lucide-react';
import {
  getQuotaHaloState,
  MAGPIE_MODELS,
  type AuthSessionState,
  type MagpieModelId,
  type MagpieModelSpec,
} from '@/lib/access-control';
import { cn } from '@/lib/utils';

interface QuotaHaloComposerProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  isSending: boolean;
  selectedModel: MagpieModelSpec;
  onSelectModel: (id: MagpieModelId) => void;
  authSession: AuthSessionState;
  quotaError?: string | null;
  onOpenAuthUpgrade: () => void;
  onResetPreviewQuota: () => void;
  textareaRef?: React.RefObject<HTMLTextAreaElement | null>;
}

export function QuotaHaloComposer({
  value,
  onChange,
  onSubmit,
  isSending,
  selectedModel,
  onSelectModel,
  authSession,
  quotaError,
  onOpenAuthUpgrade,
  onResetPreviewQuota,
  textareaRef,
}: QuotaHaloComposerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [boxSize, setBoxSize] = useState({ width: 720, height: 118 });
  const [focused, setFocused] = useState(false);
  const [modelMenuOpen, setModelMenuOpen] = useState(false);

  const halo = getQuotaHaloState(authSession);

  // Precisely track composer geometry so SVG luminous perimeter halo matches 1:1
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setBoxSize({
          width: Math.round(rect.width),
          height: Math.round(rect.height),
        });
      }
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Close model menu on outside click
  useEffect(() => {
    if (!modelMenuOpen) return;
    const close = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setModelMenuOpen(false);
      }
    };
    window.addEventListener('mousedown', close);
    return () => window.removeEventListener('mousedown', close);
  }, [modelMenuOpen]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      onSubmit();
    }
  };

  const dashOffset = Math.max(0, 100 - halo.percent);
  const canAfford =
    authSession.role === 'admin' ||
    authSession.remainingQuota >= selectedModel.quotaCost;

  return (
    <div className="relative w-full max-w-3xl mx-auto">
      {/* Ambient volumetric halo aura behind the composer */}
      <motion.div
        aria-hidden="true"
        animate={{
          opacity: halo.ratio <= 0 ? 0.12 : focused || isSending ? 0.65 : 0.36,
          scale: focused || isSending ? 1.01 : 0.995,
        }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        className="pointer-events-none absolute -inset-3 rounded-[30px] blur-2xl"
        style={{
          background: `radial-gradient(ellipse at 50% 50%, ${halo.glowColor}, transparent 72%)`,
        }}
      />

      {/* Composer Shell with SVG Perimeter Quota Halo */}
      <div
        ref={containerRef}
        data-testid="quota-halo-composer"
        data-quota-percent={halo.percent}
        className="relative rounded-[22px] bg-[#0D1017]/95 backdrop-blur-2xl shadow-[0_20px_60px_rgba(0,0,0,0.65)]"
      >
        {/* Exact Perimeter Luminous SVG Halo Ring */}
        <svg
          aria-hidden="true"
          width={boxSize.width}
          height={boxSize.height}
          viewBox={`0 0 ${boxSize.width} ${boxSize.height}`}
          className="pointer-events-none absolute inset-0 overflow-visible z-10"
        >
          <defs>
            <linearGradient
              id="magpie-quota-halo-grad"
              x1="0%"
              y1="0%"
              x2="100%"
              y2="100%"
            >
              <stop offset="0%" stopColor={halo.strokeStart} />
              <stop offset="52%" stopColor={halo.strokeMid} />
              <stop offset="100%" stopColor={halo.strokeEnd} />
            </linearGradient>
            <filter id="magpie-halo-blur" x="-15%" y="-25%" width="130%" height="150%">
              <feGaussianBlur stdDeviation={focused || isSending ? 5.5 : 3.5} />
            </filter>
          </defs>

          {/* Dim full perimeter track */}
          <rect
            x={1.25}
            y={1.25}
            width={Math.max(10, boxSize.width - 2.5)}
            height={Math.max(10, boxSize.height - 2.5)}
            rx={21}
            ry={21}
            fill="none"
            stroke="rgba(255,255,255,0.08)"
            strokeWidth={1.25}
          />

          {/* Soft blurred luminous halo arc representing remaining quota */}
          <motion.rect
            x={1.25}
            y={1.25}
            width={Math.max(10, boxSize.width - 2.5)}
            height={Math.max(10, boxSize.height - 2.5)}
            rx={21}
            ry={21}
            fill="none"
            pathLength={100}
            stroke="url(#magpie-quota-halo-grad)"
            strokeWidth={focused || isSending ? 5.5 : 4}
            strokeLinecap="round"
            strokeDasharray="100 100"
            filter="url(#magpie-halo-blur)"
            initial={false}
            animate={{
              strokeDashoffset: dashOffset,
              opacity: halo.ratio > 0 ? (focused || isSending ? 0.92 : 0.68) : 0.18,
            }}
            transition={{ type: 'spring', stiffness: 110, damping: 22 }}
          />

          {/* Crisp luminous perimeter edge */}
          <motion.rect
            x={1.25}
            y={1.25}
            width={Math.max(10, boxSize.width - 2.5)}
            height={Math.max(10, boxSize.height - 2.5)}
            rx={21}
            ry={21}
            fill="none"
            pathLength={100}
            stroke="url(#magpie-quota-halo-grad)"
            strokeWidth={1.85}
            strokeLinecap="round"
            strokeDasharray="100 100"
            initial={false}
            animate={{
              strokeDashoffset: dashOffset,
              opacity: halo.ratio > 0 ? 1 : 0.25,
            }}
            transition={{ type: 'spring', stiffness: 110, damping: 22 }}
          />
        </svg>

        {/* Floating Model Selector Popover */}
        <AnimatePresence>
          {modelMenuOpen && (
            <motion.div
              role="listbox"
              aria-label="选择 Magpie 模型"
              initial={{ opacity: 0, y: 10, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.97 }}
              transition={{ type: 'spring', stiffness: 420, damping: 32 }}
              className="absolute bottom-full left-3 mb-3 z-30 w-[308px] max-w-[calc(100vw-2.5rem)] rounded-2xl bg-[#10141E]/96 border border-white/[0.12] backdrop-blur-2xl p-1.5 shadow-[0_20px_60px_rgba(0,0,0,0.75)]"
            >
              {MAGPIE_MODELS.map((model) => {
                const active = model.id === selectedModel.id;
                return (
                  <button
                    key={model.id}
                    type="button"
                    role="option"
                    aria-selected={active}
                    onClick={() => {
                      onSelectModel(model.id);
                      setModelMenuOpen(false);
                    }}
                    className={cn(
                      'w-full text-left px-3 py-2.5 rounded-xl transition-colors flex items-start justify-between gap-3',
                      active
                        ? 'bg-white/[0.09] text-white'
                        : 'text-slate-300 hover:bg-white/[0.05]'
                    )}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold font-display tracking-tight">
                          {model.name}
                        </span>
                        <span className="text-[11px] text-slate-500">
                          {model.latencyLabel}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5 truncate">
                        {model.tagline}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0 pt-0.5">
                      <span className="text-[11px] font-mono text-slate-400 tabular-nums">
                        -{model.quotaCost}
                      </span>
                      {active && (
                        <Check className="w-3.5 h-3.5 text-sky-400" aria-hidden="true" />
                      )}
                    </div>
                  </button>
                );
              })}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Form Interior */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit();
          }}
          className="relative z-20 p-3 sm:p-3.5"
        >
          <label htmlFor="magpie-composer-input" className="sr-only">
            向 Magpie 发送指令
          </label>
          <textarea
            ref={textareaRef}
            id="magpie-composer-input"
            rows={2}
            value={value}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={
              selectedModel.supportsImageFocus
                ? `用 ${selectedModel.name} 描述你想生成的画面构图与光影…`
                : `向 ${selectedModel.name} 提问、调用工具或描述画面…`
            }
            className="w-full px-2 pt-1 pb-2 bg-transparent text-sm sm:text-[15px] text-slate-100 placeholder:text-slate-500 focus:outline-none resize-none leading-relaxed"
          />

          {/* Quota Exhausted Inline Action */}
          <AnimatePresence>
            {(quotaError || !canAfford) && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden"
              >
                <div className="mx-1 mb-2.5 px-3 py-2 rounded-xl bg-rose-500/10 border border-rose-500/25 flex flex-wrap items-center justify-between gap-2 text-xs text-rose-200">
                  <span>
                    {quotaError ||
                      `当前剩余 ${authSession.remainingQuota} 额度，不足以调用 ${selectedModel.name}（需 ${selectedModel.quotaCost} 额度）。`}
                  </span>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={onOpenAuthUpgrade}
                      className="inline-flex items-center gap-1 text-sky-300 hover:text-sky-200 font-medium whitespace-nowrap"
                    >
                      <KeyRound className="w-3 h-3" aria-hidden="true" />
                      <span>输入通行码扩容</span>
                    </button>
                    <span aria-hidden="true" className="text-white/20">
                      ·
                    </span>
                    <button
                      type="button"
                      onClick={onResetPreviewQuota}
                      className="inline-flex items-center gap-1 text-slate-300 hover:text-white whitespace-nowrap"
                    >
                      <RotateCcw className="w-3 h-3" aria-hidden="true" />
                      <span>重置预览额度</span>
                    </button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Bottom Controls */}
          <div className="flex items-center justify-between gap-2 pt-1 border-t border-white/[0.06]">
            <div className="flex items-center gap-1.5 min-w-0">
              {/* Inline Model Switcher */}
              <button
                type="button"
                aria-haspopup="listbox"
                aria-expanded={modelMenuOpen}
                aria-label={`当前模型：${selectedModel.name}，点击切换模型`}
                onClick={() => setModelMenuOpen((o) => !o)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium text-slate-200 hover:bg-white/[0.07] transition-colors whitespace-nowrap shrink-0"
              >
                <Sparkles className="w-3.5 h-3.5 text-sky-400 shrink-0" aria-hidden="true" />
                <span className="font-display">{selectedModel.name}</span>
                <ChevronDown
                  className={cn(
                    'w-3.5 h-3.5 text-slate-500 transition-transform duration-200',
                    modelMenuOpen && 'rotate-180'
                  )}
                  aria-hidden="true"
                />
              </button>

              {/* Quick Image Focus Toggle */}
              <button
                type="button"
                onClick={() =>
                  onSelectModel(
                    selectedModel.supportsImageFocus
                      ? 'magpie-4-omni'
                      : 'magpie-vision-x'
                  )
                }
                aria-pressed={Boolean(selectedModel.supportsImageFocus)}
                className={cn(
                  'inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium transition-colors whitespace-nowrap shrink-0',
                  selectedModel.supportsImageFocus
                    ? 'bg-sky-400/15 text-sky-300'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-white/[0.06]'
                )}
              >
                <Wand2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>生图</span>
              </button>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              {/* Quiet Tabular Quota Halo Legend */}
              <div
                data-testid="quota-readout"
                title="输入框外圈光晕实时映射剩余额度"
                className="text-[11px] font-mono tabular-nums text-slate-400 whitespace-nowrap"
              >
                {authSession.role === 'admin' ? (
                  <span className="text-sky-300">无限额度</span>
                ) : (
                  <span>
                    额度{' '}
                    <span
                      className={cn(
                        'font-medium',
                        halo.tier === 'low' || halo.tier === 'empty'
                          ? 'text-rose-400'
                          : halo.tier === 'medium'
                            ? 'text-amber-300'
                            : 'text-slate-200'
                      )}
                    >
                      {authSession.remainingQuota}
                    </span>
                    <span className="text-slate-600">/{authSession.maxQuota}</span>
                  </span>
                )}
              </div>

              {/* Magnetic Send Button */}
              <motion.button
                whileHover={{ scale: 1.04 }}
                whileTap={{ scale: 0.94 }}
                type="submit"
                disabled={isSending || !value.trim() || !canAfford}
                aria-label="发送消息"
                className="w-9 h-9 rounded-xl flex items-center justify-center bg-white text-slate-950 hover:bg-sky-50 disabled:bg-white/[0.08] disabled:text-slate-600 transition-colors shrink-0"
              >
                {isSending ? (
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                ) : (
                  <ArrowUp className="w-4 h-4 stroke-[2.25]" aria-hidden="true" />
                )}
              </motion.button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
