import { useEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import type { LoopingVideoAsset } from '../data/patternContent';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';

/** Quiet, tactile square control shared by every media surface. */
export const mediaControlClasses =
  'absolute bottom-4 left-4 inline-flex size-9 items-center justify-center rounded-xs border border-hairline ' +
  'bg-surface/90 text-ink backdrop-blur-sm transition-[background-color,transform] duration-150 ease-out ' +
  'hover:bg-surface active:scale-95 motion-reduce:transition-none';

interface LoopingVideoProps {
  video: LoopingVideoAsset;
  /** Pause without changing the visitor's own play/pause choice (e.g. when covered). */
  suspended?: boolean;
  className?: string;
}

/**
 * Muted, looping footage that:
 * - never autoplays when the visitor prefers reduced motion (poster frame only),
 * - pauses itself whenever it is off-screen or covered,
 * - always offers an explicit play/pause control.
 */
export function LoopingVideo({ video, suspended = false, className = '' }: LoopingVideoProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const prefersReducedMotion = usePrefersReducedMotion();
  const [userPaused, setUserPaused] = useState<boolean | null>(null);
  const [inView, setInView] = useState(false);

  const paused = userPaused ?? prefersReducedMotion;
  const shouldPlay = !paused && inView && !suspended;

  useEffect(() => {
    const element = videoRef.current;
    if (!element) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) setInView(entry.isIntersecting);
      },
      { threshold: 0.2 },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const element = videoRef.current;
    if (!element) return;

    if (!shouldPlay) {
      element.pause();
      return;
    }

    element.play().catch((error: unknown) => {
      // Autoplay refused by the browser: show the play control instead of a stuck frame.
      if (error instanceof DOMException && error.name === 'NotAllowedError') {
        setUserPaused(true);
      }
    });
  }, [shouldPlay]);

  return (
    <div className={`relative overflow-hidden bg-surface-subtle ${className}`}>
      <video
        ref={videoRef}
        className="h-full w-full object-cover"
        poster={video.poster}
        aria-label={video.label}
        muted
        loop
        playsInline
        preload="metadata"
        disablePictureInPicture
      >
        <source src={video.src} type="video/mp4" />
      </video>

      <button
        type="button"
        className={mediaControlClasses}
        onClick={() => setUserPaused(!paused)}
        aria-label={`${paused ? 'Play' : 'Pause'} ${video.controlNoun}`}
      >
        {paused ? (
          <Play aria-hidden="true" size={14} strokeWidth={1.75} className="translate-x-px" />
        ) : (
          <Pause aria-hidden="true" size={14} strokeWidth={1.75} />
        )}
      </button>
    </div>
  );
}
