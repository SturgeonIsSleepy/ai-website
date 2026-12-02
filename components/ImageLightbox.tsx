'use client';

import { useEffect } from 'react';
import { m, AnimatePresence } from 'motion/react';
import { X, Download, MessageSquarePlus } from 'lucide-react';
import type { GeneratedArtwork } from '@/lib/agent-types';
import {
  exportProceduralPngDataUrl,
  parseProceduralScene,
} from '@/lib/client-art-renderer';
import { ResilientImage } from './ResilientImage';

interface ImageLightboxProps {
  artwork: GeneratedArtwork | null;
  onClose: () => void;
  onRefineInChat?: (artwork: GeneratedArtwork) => void;
}

export function ImageLightbox({
  artwork,
  onClose,
  onRefineInChat,
}: ImageLightboxProps) {
  useEffect(() => {
    if (!artwork) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [artwork, onClose]);

  const handleDownload = () => {
    if (!artwork) return;
    const isProc = Boolean(parseProceduralScene(artwork.imageUrl));
    const url = isProc
      ? exportProceduralPngDataUrl(
          artwork.imageUrl,
          artwork.seed,
          artwork.aspectRatio
        )
      : artwork.imageUrl;
    if (!url) return;
    const a = document.createElement('a');
    a.href = url;
    a.download = `magpie-${artwork.seed}.png`;
    a.click();
  };

  return (
    <AnimatePresence>
      {artwork && (
        <m.div
          role="dialog"
          aria-modal="true"
          aria-label={`图像预览：${artwork.title}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/80 backdrop-blur-md"
        >
          <m.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ type: 'spring', stiffness: 380, damping: 32 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl rounded-3xl bg-[#0D1017] border border-white/[0.1] overflow-hidden shadow-2xl"
          >
            <div className="flex items-center justify-between gap-4 px-5 py-3.5 border-b border-white/[0.08]">
              <div className="min-w-0">
                <h3 className="text-sm font-semibold font-display text-white truncate">
                  {artwork.title}
                </h3>
                <div className="flex items-center gap-2 text-xs text-slate-400 mt-0.5 tabular-nums">
                  <span>{artwork.style}</span>
                  <span aria-hidden="true">·</span>
                  <span>{artwork.aspectRatio}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono">Seed {artwork.seed}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="关闭图像预览"
                className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/[0.07] transition-colors shrink-0"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="bg-[#06070A] flex items-center justify-center p-3 sm:p-5">
              <div
                className="relative w-full max-h-[62vh] rounded-2xl overflow-hidden border border-white/[0.08]"
                style={{
                  aspectRatio: artwork.aspectRatio.replace(':', ' / '),
                  maxWidth:
                    artwork.aspectRatio === '3:4'
                      ? '420px'
                      : artwork.aspectRatio === '1:1'
                        ? '520px'
                        : '100%',
                }}
              >
                <ResilientImage
                  src={artwork.imageUrl}
                  alt={artwork.prompt}
                  title={artwork.title}
                  seed={artwork.seed}
                  className="w-full h-full"
                />
              </div>
            </div>

            <div className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-white/[0.08]">
              <p className="text-xs sm:text-sm text-slate-400 leading-relaxed line-clamp-2">
                {artwork.prompt}
              </p>
              <div className="flex items-center gap-2.5 shrink-0">
                {onRefineInChat && (
                  <button
                    type="button"
                    onClick={() => {
                      onRefineInChat(artwork);
                      onClose();
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium border border-white/[0.12] text-slate-200 hover:bg-white/[0.07] transition-colors whitespace-nowrap shrink-0"
                  >
                    <MessageSquarePlus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>在对话中微调</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleDownload}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium bg-white text-slate-950 hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>客户端导出 PNG</span>
                </button>
              </div>
            </div>
          </m.div>
        </m.div>
      )}
    </AnimatePresence>
  );
}
