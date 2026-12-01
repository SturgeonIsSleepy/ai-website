'use client';

import { useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Download, MessageSquarePlus } from 'lucide-react';
import type { GeneratedArtwork } from '@/lib/agent-types';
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

  return (
    <AnimatePresence>
      {artwork && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={`图像预览：${artwork.title}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-slate-950/75 backdrop-blur-md"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ type: 'spring', stiffness: 380, damping: 32 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl rounded-2xl bg-white dark:bg-[#121620] border border-slate-200/90 dark:border-slate-800 overflow-hidden shadow-2xl"
          >
            <div className="flex items-center justify-between gap-4 px-5 py-3.5 border-b border-slate-200/80 dark:border-slate-800">
              <div className="min-w-0">
                <h3 className="text-sm font-semibold font-display text-slate-900 dark:text-slate-100 truncate">
                  {artwork.title}
                </h3>
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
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
                className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="bg-slate-100 dark:bg-[#0B0E14] flex items-center justify-center p-3 sm:p-5">
              <div
                className="relative w-full max-h-[62vh] rounded-xl overflow-hidden"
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
                  className="w-full h-full"
                  sizes="(max-width: 1024px) 92vw, 860px"
                  priority
                />
              </div>
            </div>

            <div className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-slate-200/80 dark:border-slate-800">
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-2">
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
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
                  >
                    <MessageSquarePlus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>在对话中微调</span>
                  </button>
                )}
                <a
                  href={artwork.imageUrl}
                  download={`magpie-${artwork.seed}.jpg`}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium bg-blue-600 hover:bg-blue-700 text-white transition-colors whitespace-nowrap shrink-0"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>下载原图</span>
                </a>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
