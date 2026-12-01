'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Check,
  ChevronDown,
  AlertCircle,
  Loader2,
  CloudSun,
  Calculator,
  Clock,
  BookOpen,
  Image as ImageIcon,
  Copy,
} from 'lucide-react';
import type { ToolCallRecord, ToolId } from '@/lib/agent-types';
import { cn } from '@/lib/utils';

const TOOL_ICON_MAP: Record<ToolId, typeof CloudSun> = {
  get_weather: CloudSun,
  calculate_expression: Calculator,
  get_world_time: Clock,
  search_knowledge: BookOpen,
  generate_image: ImageIcon,
};

interface ToolCallCardProps {
  call: ToolCallRecord;
  index: number;
}

export function ToolCallCard({ call, index }: ToolCallCardProps) {
  const [expanded, setExpanded] = useState(false);
  const [copied, setCopied] = useState(false);

  const Icon = TOOL_ICON_MAP[call.toolId] ?? BookOpen;

  const summaryText = (() => {
    if (call.status === 'running') return '正在执行…';
    if (call.status === 'error') return call.errorMessage || '执行失败';
    if (call.toolId === 'get_weather' && call.result) {
      return `${call.result.city ?? ''} ${call.result.temperatureC ?? ''}°C · ${call.result.condition ?? ''}`;
    }
    if (call.toolId === 'calculate_expression' && call.result) {
      return `${call.result.expression ?? ''} = ${call.result.formatted ?? ''}`;
    }
    if (call.toolId === 'get_world_time' && call.result) {
      return `${call.result.location ?? ''} · ${call.result.localTime ?? ''}`;
    }
    if (call.toolId === 'generate_image' && call.result) {
      return `${call.result.style ?? ''} · ${call.result.aspectRatio ?? ''}`;
    }
    if (call.toolId === 'search_knowledge' && call.result) {
      const hits = Array.isArray(call.result.hits) ? call.result.hits.length : 0;
      return `检索命中 ${hits} 条`;
    }
    return '已完成';
  })();

  const handleCopyJson = async () => {
    try {
      await navigator.clipboard.writeText(
        JSON.stringify({ tool: call.toolId, arguments: call.args, result: call.result }, null, 2)
      );
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8, filter: 'blur(4px)' }}
      animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
      transition={{ duration: 0.28, delay: index * 0.05, ease: [0.16, 1, 0.3, 1] }}
      className="relative rounded-2xl border border-white/[0.08] bg-white/[0.025] backdrop-blur-md overflow-hidden"
    >
      {/* Kinetic top scanline while running */}
      {call.status === 'running' && (
        <motion.div
          aria-hidden="true"
          initial={{ x: '-100%' }}
          animate={{ x: '200%' }}
          transition={{ duration: 1.2, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute top-0 left-0 h-[1.5px] w-1/2 bg-gradient-to-r from-transparent via-sky-400 to-transparent"
        />
      )}

      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        aria-expanded={expanded}
        aria-label={`展开或收起工具调用详情：${call.toolTitle}`}
        className="w-full flex items-center justify-between gap-3 px-3.5 py-2.5 text-left hover:bg-white/[0.03] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/40"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className={cn(
              'w-6 h-6 rounded-lg flex items-center justify-center shrink-0',
              call.status === 'running' && 'bg-sky-400/15 text-sky-300',
              call.status === 'completed' && 'bg-teal-400/12 text-teal-300',
              call.status === 'error' && 'bg-rose-500/15 text-rose-400'
            )}
          >
            {call.status === 'running' ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
            ) : call.status === 'error' ? (
              <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <Icon className="w-3.5 h-3.5" aria-hidden="true" />
            )}
          </span>

          <div className="min-w-0 flex items-center gap-2 text-xs">
            <span className="font-medium text-slate-200 whitespace-nowrap shrink-0">
              {call.toolTitle}
            </span>
            <span aria-hidden="true" className="text-slate-600">
              ·
            </span>
            <span className="text-slate-400 truncate tabular-nums">
              {summaryText}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 text-[11px] font-mono text-slate-500 tabular-nums">
          <span className="hidden sm:inline-flex items-center gap-1">
            {call.status === 'completed' && (
              <Check className="w-3 h-3 text-teal-400" aria-hidden="true" />
            )}
            <span>{call.status === 'running' ? '运行中' : `${call.durationMs}ms`}</span>
          </span>
          <ChevronDown
            className={cn(
              'w-3.5 h-3.5 text-slate-500 transition-transform duration-200',
              expanded && 'rotate-180'
            )}
            aria-hidden="true"
          />
        </div>
      </button>

      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden border-t border-white/[0.06]"
          >
            <div className="px-3.5 py-3 space-y-2.5 bg-black/40">
              <div className="flex items-center justify-between text-[11px] text-slate-500">
                <span className="font-mono">{call.toolId}()</span>
                <button
                  type="button"
                  onClick={handleCopyJson}
                  className="inline-flex items-center gap-1 text-slate-400 hover:text-white transition-colors"
                >
                  {copied ? (
                    <>
                      <Check className="w-3 h-3 text-teal-400" aria-hidden="true" />
                      <span>已复制</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" aria-hidden="true" />
                      <span>复制 JSON</span>
                    </>
                  )}
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <pre className="p-2.5 rounded-xl bg-black/60 border border-white/[0.06] text-slate-300 text-[11px] font-mono overflow-x-auto leading-relaxed">
                  {JSON.stringify(call.args, null, 2)}
                </pre>
                <pre className="p-2.5 rounded-xl bg-black/60 border border-white/[0.06] text-sky-200 text-[11px] font-mono overflow-x-auto leading-relaxed">
                  {JSON.stringify(call.result ?? { error: call.errorMessage }, null, 2)}
                </pre>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
