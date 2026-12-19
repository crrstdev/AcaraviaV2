import { useState } from 'react';
import { Film } from 'lucide-react';

interface MediaImageProps {
  src?: string | null;
  alt: string;
  fallbackTitle?: string;
  className?: string;
}

export function MediaImage({ src, alt, fallbackTitle, className = '' }: MediaImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-zinc-900 border border-zinc-800 text-zinc-400 p-4 text-center ${className}`}
        aria-label={alt}
      >
        <Film className="w-6 h-6 text-zinc-500 mb-2" strokeWidth={1.5} />
        <span className="text-xs font-medium text-zinc-300 line-clamp-2 max-w-[14rem]">
          {fallbackTitle || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
