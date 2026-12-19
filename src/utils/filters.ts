export interface ParsedVideoSource {
  type: 'youtube' | 'mp4' | 'none';
  embedUrl: string;
}

/**
 * Resolves a configured videoUrl string into either a YouTube privacy-enhanced
 * embed URL, a direct MP4/WebM video URL, or 'none' when no real media is set.
 */
export function resolveVideoSource(rawUrl: string): ParsedVideoSource {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { type: 'none', embedUrl: '' };
  }

  try {
    const url = new URL(trimmed);
    const host = url.hostname.toLowerCase();

    if (host.includes('youtube.com')) {
      if (url.pathname.startsWith('/embed/')) {
        return { type: 'youtube', embedUrl: trimmed };
      }
      const id = url.searchParams.get('v');
      if (id) {
        return {
          type: 'youtube',
          embedUrl: `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1&rel=0`,
        };
      }
    }

    if (host === 'youtu.be') {
      const id = url.pathname.replace('/', '').trim();
      if (id) {
        return {
          type: 'youtube',
          embedUrl: `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1&rel=0`,
        };
      }
    }

    if (/\.(mp4|webm|ogg)(\?.*)?$/i.test(url.pathname + url.search)) {
      return { type: 'mp4', embedUrl: trimmed };
    }
  } catch {
    // Allow relative MP4 paths such as /videos/bromo.mp4
    if (/\.(mp4|webm|ogg)(\?.*)?$/i.test(trimmed)) {
      return { type: 'mp4', embedUrl: trimmed };
    }
  }

  return { type: 'none', embedUrl: '' };
}
