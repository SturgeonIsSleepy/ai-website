'use client';

import { useState } from 'react';
import { m } from 'motion/react';
import {
  Copy,
  Check,
  RotateCcw,
  Maximize2,
  Download,
  AlertTriangle,
  Feather,
} from 'lucide-react';
import type { ChatMessage, GeneratedArtwork } from '@/lib/agent-types';
import {
  exportProceduralPngDataUrl,
  parseProceduralScene,
} from '@/lib/client-art-renderer';
import { LiteMarkdown } from './LiteMarkdown';
import { ToolCallCard } from './ToolCallCard';
import { ResilientImage } from './ResilientImage';
import { cn } from '@/lib/utils';

interface MessageBubbleProps {
  message: ChatMessage;
  onSelectImage: (artwork: GeneratedArtwork) => void;
  onRegenerate?: () => void;
}

export function MessageBubble({
  message,
  onSelectImage,
  onRegenerate,
}: MessageBubbleProps) {
  const [copied, setCopied] = useState(false);

  const isUser = message.role === 'user';

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleDownloadArtwork = (art: GeneratedArtwork) => {
    const isProc = Boolean(parseProceduralScene(art.imageUrl));
    const url = isProc
      ? exportProceduralPngDataUrl(art.imageUrl, art.seed, art.aspectRatio)
      : art.imageUrl;
    if (!url) return;
    const a = document.createElement('a');
    a.href = url;
    a.download = `magpie-${art.seed}.png`;
    a.click();
  };

  if (isUser) {
    return (
      <m.div
        initial={{ opacity: 0, y: 12, filter: 'blur(4px)' }}
        animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
        transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
        className="flex justify-end"
      >
        <div className="max-w-[85%] sm:max-w-[74%] rounded-2xl rounded-tr-sm px-4 py-2.5 bg-white/[0.08] border border-white/[0.1] text-slate-100 text-[15px] leading-relaxed">
          <p className="whitespace-pre-wrap break-words">{message.content}</p>
        </div>
      </m.div>
    );
  }

  return (
    <m.div
      initial={{ opacity: 0, y: 12, filter: 'blur(4px)' }}
      animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
      transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
      className="flex items-start gap-3.5 group"
    >
      <div
        aria-hidden="true"
        className="w-7 h-7 rounded-xl bg-white/[0.06] border border-white/[0.1] text-sky-300 flex items-center justify-center shrink-0 mt-0.5"
      >
        <Feather className="w-3.5 h-3.5" />
      </div>

      <div className="flex-1 min-w-0 space-y-3">
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <span className="font-semibold text-slate-200 font-display tracking-tight">
            {message.modelLabel || 'Magpie-4 Omni'}
          </span>
        </div>

        {message.toolCalls && message.toolCalls.length > 0 && (
          <div className="space-y-2 max-w-2xl">
            {message.toolCalls.map((call, idx) => (
              <ToolCallCard key={call.id} call={call} index={idx} />
            ))}
          </div>
        )}

        {message.error && (
          <div className="rounded-2xl border border-rose-500/25 bg-rose-500/10 px-4 py-3 flex items-start gap-2.5 text-sm text-rose-200 max-w-2xl">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" aria-hidden="true" />
            <p className="leading-relaxed">{message.error}</p>
          </div>
        )}

        {(message.content || message.isStreaming) && (
          <div className="text-slate-200 max-w-3xl">
            <LiteMarkdown content={message.content} />
            {message.isStreaming && (
              <m.span
                aria-label="正在生成回复"
                animate={{ opacity: [0.3, 1, 0.3] }}
                transition={{ duration: 0.9, repeat: Infinity }}
                className="inline-block w-1.5 h-4 align-middle ml-1 rounded-xs bg-sky-400"
              />
            )}
          </div>
        )}

        {message.images && message.images.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-2xl pt-1">
            {message.images.map((art) => (
              <m.div
                key={art.id}
                initial={{ opacity: 0, scale: 0.96, filter: 'blur(10px)' }}
                animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
                transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
                className="rounded-2xl overflow-hidden border border-white/[0.1] bg-white/[0.03]"
              >
                <button
                  type="button"
                  onClick={() => onSelectImage(art)}
                  aria-label={`全屏查看生成图像：${art.title}`}
                  className="block w-full relative group/img focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
                  style={{
                    aspectRatio: art.aspectRatio.replace(':', ' / '),
                  }}
                >
                  <ResilientImage
                    src={art.imageUrl}
                    alt={art.prompt}
                    title={art.title}
                    seed={art.seed}
                    className="w-full h-full"
                    imageClassName="group-hover/img:scale-[1.03] transition-transform duration-700"
                  />
                  <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-black/80 via-black/35 to-transparent flex items-end justify-between opacity-0 group-hover/img:opacity-100 transition-opacity duration-200">
                    <span className="text-xs font-medium text-white truncate pr-2">
                      {art.title}
                    </span>
                    <span className="w-7 h-7 rounded-lg bg-white/15 backdrop-blur-md text-white flex items-center justify-center shrink-0">
                      <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </span>
                  </div>
                </button>
                <div className="px-3.5 py-2 flex items-center justify-between gap-2 text-[11px] text-slate-400">
                  <span className="truncate tabular-nums">
                    {art.style} · {art.aspectRatio}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleDownloadArtwork(art)}
                    aria-label={`导出图像：${art.title}`}
                    className="inline-flex items-center gap-1 text-slate-300 hover:text-sky-300 transition-colors whitespace-nowrap shrink-0"
                  >
                    <Download className="w-3 h-3" aria-hidden="true" />
                    <span>下载</span>
                  </button>
                </div>
              </m.div>
            ))}
          </div>
        )}

        {!message.isStreaming && message.content && (
          <div
            className={cn(
              'flex items-center gap-3.5 pt-0.5 text-xs text-slate-500',
              'opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-within:opacity-100 transition-opacity duration-200'
            )}
          >
            <button
              type="button"
              onClick={handleCopy}
              aria-label="复制回复内容"
              className="inline-flex items-center gap-1 hover:text-slate-200 transition-colors py-0.5"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-teal-400" aria-hidden="true" />
                  <span>已复制</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>复制</span>
                </>
              )}
            </button>
            {onRegenerate && (
              <button
                type="button"
                onClick={onRegenerate}
                aria-label="重新生成此条回复"
                className="inline-flex items-center gap-1 hover:text-slate-200 transition-colors py-0.5"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>重新生成</span>
              </button>
            )}
          </div>
        )}
      </div>
    </m.div>
  );
}
