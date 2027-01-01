import React from 'react';
import { Play, Pause, Disc3, Loader2, ExternalLink } from 'lucide-react';
import { formatSeconds, getExternalMusicUrl } from '../utils/format';

export default function SongBadge({
  song,
  isActive = false,
  isPlaying = false,
  isLoading = false,
  currentTime = 0,
  duration = 0,
  error = null,
  onTogglePlay,
  onSeek,
  compact = false,
}) {
  if (!song || !song.title) return null;

  const showActive = isActive;
  const safeDuration = showActive && duration > 0 ? duration : 30;
  const progress = showActive && duration > 0
    ? Math.min(100, Math.max(0, (currentTime / safeDuration) * 100))
    : 0;
  const externalUrl = getExternalMusicUrl(song);

  return (
    <div
      className={`group/song rounded-lg border transition-colors ${
        showActive
          ? 'border-[#DB2777]/45 bg-gradient-to-r from-[#FCE7F3] to-[#FBCFE8]/70'
          : 'border-[#F3CBD9] bg-[#FFF4F8]/90 hover:border-[#E59BB8]'
      } ${compact ? 'px-2.5 py-2' : 'px-3.5 py-3'}`}
      onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => e.stopPropagation()}
    >
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onTogglePlay}
          aria-label={isPlaying ? `Jeda ${song.title}` : `Putar ${song.title}`}
          className={`relative flex shrink-0 items-center justify-center rounded-full border transition-all ${
            compact ? 'h-9 w-9' : 'h-10 w-10'
          } ${
            showActive && (isPlaying || isLoading)
              ? 'btn-pink-gradient'
              : 'border-[#E59BB8] bg-white text-[#3B1628] hover:border-[#DB2777] hover:text-[#DB2777]'
          }`}
        >
          {showActive && isLoading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : showActive && isPlaying ? (
            <Pause className="h-3.5 w-3.5" />
          ) : (
            <Play className="h-3.5 w-3.5 translate-x-[1px]" />
          )}
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <p className="truncate font-sans text-xs font-medium text-[#3B1628]">
              {song.title}
            </p>
            <span className="shrink-0 font-mono text-[10px] text-[#7F4E66]">
              {showActive && duration > 0
                ? `${formatSeconds(currentTime)} / ${formatSeconds(duration)}`
                : song.duration || 'Pratinjau'}
            </span>
          </div>

          <p className="truncate font-sans text-[11px] text-[#7F4E66]">
            {song.artist || 'Artis tidak disebutkan'}
          </p>

          {/* Bar progres interaktif */}
          <div className="relative mt-2 h-[3px] w-full rounded-full bg-[#F3CBD9]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#F472B6] via-[#EC4899] to-[#BE185D] transition-[width] duration-150 ease-linear"
              style={{ width: `${progress}%` }}
            />
            {showActive && onSeek && duration > 0 && !error && (
              <input
                type="range"
                min={0}
                max={safeDuration}
                step={0.1}
                value={Math.min(currentTime, safeDuration)}
                onChange={(e) => onSeek(Number(e.target.value))}
                aria-label={`Geser posisi ${song.title}`}
                className="audio-range absolute inset-x-0 -top-[5.5px]"
              />
            )}
          </div>
        </div>

        {/* Sampul album atau ikon disc */}
        <div
          className={`relative shrink-0 overflow-hidden rounded-lg border border-[#F3CBD9] bg-white ${
            compact ? 'h-8 w-8' : 'h-9 w-9'
          }`}
        >
          {song.artworkUrl ? (
            <img
              src={song.artworkUrl}
              alt=""
              loading="lazy"
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-[#FFF1F6]">
              <Disc3
                className={`h-4 w-4 text-[#7F4E66]/70 transition-colors ${
                  showActive && isPlaying ? 'animate-spin text-[#DB2777]' : ''
                }`}
                style={{ animationDuration: '4s' }}
              />
            </div>
          )}
        </div>
      </div>

      {/* Status error / info pratinjau */}
      {showActive && error && (
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-[#F3CBD9]/80 pt-2">
          <p className="font-sans text-[11px] text-[#BE185D]">{error}</p>
          {externalUrl && (
            <a
              href={externalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-sans text-[11px] font-medium text-[#3B1628] underline decoration-[#DB2777] underline-offset-2 hover:text-[#DB2777]"
            >
              Buka lagu
              <ExternalLink className="h-3 w-3" />
            </a>
          )}
        </div>
      )}

      {showActive && !error && isLoading && (
        <p className="mt-1.5 font-mono text-[10px] text-[#7F4E66]">
          Menyiapkan pratinjau audio…
        </p>
      )}
    </div>
  );
}
