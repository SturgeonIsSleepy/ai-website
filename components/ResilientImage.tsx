'use client';

import { useState } from 'react';
import Image from 'next/image';
import { ImageIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ResilientImageProps {
  src: string;
  alt: string;
  title?: string;
  className?: string;
  imageClassName?: string;
  sizes?: string;
  priority?: boolean;
}

export function ResilientImage({
  src,
  alt,
  title,
  className,
  imageClassName,
  sizes = '(max-width: 768px) 100vw, 640px',
  priority = false,
}: ResilientImageProps) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const isDataUri = src.startsWith('data:');

  if (failed || !src) {
    return (
      <div
        className={cn(
          'relative flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-slate-100 to-slate-200 dark:from-slate-800 dark:to-slate-900 text-slate-500 dark:text-slate-400',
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
    <div className={cn('relative overflow-hidden bg-slate-100 dark:bg-slate-800/70', className)}>
      {isDataUri ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
          className={cn(
            'w-full h-full object-cover transition-opacity duration-500',
            loaded ? 'opacity-100' : 'opacity-0',
            imageClassName
          )}
        />
      ) : (
        <Image
          src={src}
          alt={alt}
          fill
          sizes={sizes}
          priority={priority}
          referrerPolicy="no-referrer"
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
          className={cn(
            'object-cover transition-opacity duration-500',
            loaded ? 'opacity-100' : 'opacity-0',
            imageClassName
          )}
        />
      )}
    </div>
  );
}
