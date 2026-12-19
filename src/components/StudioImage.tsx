import { useState } from 'react';
import { Camera } from 'lucide-react';

interface StudioImageProps {
  src: string;
  alt: string;
  fallbackTitle: string;
  className?: string;
  objectPosition?: string;
  loading?: 'lazy' | 'eager';
}

export function StudioImage({
  src,
  alt,
  fallbackTitle,
  className = 'w-full h-full object-cover',
  objectPosition,
  loading = 'lazy',
}: StudioImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        role="img"
        aria-label={alt}
        className="w-full h-full bg-gradient-to-br from-zinc-900 via-[#0d1018] to-zinc-950 flex flex-col items-center justify-center p-6 text-center"
      >
        <Camera className="w-7 h-7 text-cyan-400/70 mb-2" aria-hidden="true" />
        <span className="font-display text-xs font-medium tracking-wide text-zinc-300">
          {fallbackTitle}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={loading}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      style={objectPosition ? { objectPosition } : undefined}
      className={className}
    />
  );
}
