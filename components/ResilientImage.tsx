'use client';

import { useEffect, useRef, useState } from 'react';
import { ImageIcon } from 'lucide-react';
import {
  parseProceduralScene,
  renderProceduralScene,
} from '@/lib/client-art-renderer';
import { cn } from '@/lib/utils';

interface ResilientImageProps {
  src: string;
  alt: string;
  title?: string;
  seed?: number;
  className?: string;
  imageClassName?: string;
  sizes?: string;
  priority?: boolean;
}

export function ResilientImage({
  src,
  alt,
  title,
  seed = 482910,
  className,
  imageClassName,
}: ResilientImageProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [failed, setFailed] = useState(false);

  const proceduralScene = parseProceduralScene(src);

  useEffect(() => {
    if (!proceduralScene) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const draw = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(160, Math.round(rect.width || 480));
      const h = Math.max(100, Math.round(rect.height || 300));
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      renderProceduralScene(ctx, proceduralScene, w, h, seed);
    };

    draw();
    const ro = new ResizeObserver(draw);
    ro.observe(canvas);
    return () => ro.disconnect();
  }, [proceduralScene, seed]);

  if (proceduralScene) {
    return (
      <div className={cn('relative overflow-hidden bg-[#0B0E14]', className)}>
        <canvas
          ref={canvasRef}
          role="img"
          aria-label={alt}
          data-scene={proceduralScene}
          className={cn('block w-full h-full', imageClassName)}
        />
      </div>
    );
  }

  if (failed || !src) {
    return (
      <div
        className={cn(
          'relative flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-slate-800 to-slate-950 text-slate-400',
          className
        )}
      >
        <ImageIcon className="w-7 h-7 opacity-60" aria-hidden="true" />
        <span className="text-xs font-medium px-3 text-center truncate max-w-full">
          {title || alt}
        </span>
      </div>
    );
  }

  return (
    <div className={cn('relative overflow-hidden bg-[#0B0E14]', className)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={alt}
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={cn('w-full h-full object-cover', imageClassName)}
      />
    </div>
  );
}
