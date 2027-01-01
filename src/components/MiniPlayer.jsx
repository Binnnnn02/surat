import React from 'react';
import { Play, Pause, Loader2, Disc3, Volume2, VolumeX, ExternalLink, X } from 'lucide-react';
import { formatSeconds, getExternalMusicUrl } from '../utils/format';

export default function MiniPlayer({
  song,
  isPlaying,
  isLoading,
  currentTime,
  duration,
  volume,
  error,
  onTogglePlay,
  onSeek,
  onVolumeChange,
  onClose,
}) {
  if (!song || !song.title) return null;

  const safeDuration = duration > 0 ? duration : 30;
  const progressPercent = Math.min(100, Math.max(0, (currentTime / safeDuration) * 100));
  const isMuted = volume === 0;
  const externalUrl = getExternalMusicUrl(song);

  return (
    <aside
      aria-label="Pemutar lagu"
      className="animate-slide-up-bar fixed bottom-0 left-0 right-0 z-40 border-t border-[#F0B8CE] bg-gradient-to-r from-[#FFF4F8]/95 via-[#FCE7F3]/95 to-[#FBCFE8]/95 shadow-[0_-8px_30px_-18px_rgba(190,24,93,0.32)] backdrop-blur-md"
    >
      {/* Bar progres atas yang bisa digeser */}
      <div className="relative h-[3px] w-full bg-[#F3CBD9]">
        <div
          className="h-full bg-gradient-to-r from-[#F472B6] via-[#EC4899] to-[#BE185D] transition-[width] duration-150 ease-linear"
          style={{ width: `${progressPercent}%` }}
        />
        <input
          type="range"
          min={0}
          max={safeDuration}
          step={0.1}
          value={Math.min(currentTime, safeDuration)}
          onChange={(e) => onSeek(Number(e.target.value))}
          disabled={!duration || Boolean(error)}
          aria-label={`Posisi lagu ${song.title}`}
          className="audio-range absolute inset-x-0 -top-[6px]"
        />
      </div>

      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3 sm:gap-4 sm:px-6 lg:px-8">
        {/* Sampul album / ikon piringan */}
        <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg border border-[#F3CBD9] bg-white">
          {song.artworkUrl ? (
            <img
              src={song.artworkUrl}
              alt={`Sampul ${song.title}`}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-[#FCE7F3]">
              <Disc3
                className={`h-5 w-5 text-[#7F4E66] ${isPlaying ? 'animate-spin text-[#DB2777]' : ''}`}
                style={{ animationDuration: '4s' }}
              />
            </div>
          )}
        </div>

        {/* Info lagu */}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <p className="truncate font-sans text-xs font-medium text-[#3B1628] sm:text-sm">
              {song.title}
            </p>
            <span className="hidden shrink-0 rounded-lg border border-[#F3CBD9] bg-white/80 px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-wider text-[#7F4E66] sm:inline-block">
              Pratinjau 30 dtk
            </span>
          </div>
          {error ? (
            <p className="truncate font-sans text-[11px] text-[#BE185D]">{error}</p>
          ) : (
            <p className="truncate font-sans text-[11px] text-[#7F4E66]">
              {song.artist || 'Artis tidak disebutkan'}
            </p>
          )}
        </div>

        {/* Waktu putar */}
        <span className="hidden shrink-0 font-mono text-[11px] text-[#7F4E66] sm:inline-block">
          {formatSeconds(currentTime)} / {formatSeconds(duration > 0 ? duration : 30)}
        </span>

        {/* Kontrol Play/Pause */}
        <button
          type="button"
          onClick={onTogglePlay}
          aria-label={isPlaying ? `Jeda ${song.title}` : `Putar ${song.title}`}
          className="btn-pink-gradient flex h-9 w-9 shrink-0 items-center justify-center rounded-full border"
        >
          {isLoading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : isPlaying ? (
            <Pause className="h-3.5 w-3.5" />
          ) : (
            <Play className="h-3.5 w-3.5 translate-x-[1px]" />
          )}
        </button>

        {/* Tombol Mute/Unmute (desktop) */}
        <button
          type="button"
          onClick={() => onVolumeChange(isMuted ? 0.85 : 0)}
          aria-label={isMuted ? 'Nyalakan suara' : 'Bisukan suara'}
          className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#F3CBD9] bg-white/90 text-[#7F4E66] transition-colors hover:border-[#DB2777] hover:text-[#DB2777] sm:flex"
        >
          {isMuted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
        </button>

        {/* Tautan luar ke lagu penuh */}
        {externalUrl && (
          <a
            href={externalUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Dengarkan versi penuh ${song.title}`}
            title="Dengarkan versi penuh"
            className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#F3CBD9] bg-white/90 text-[#7F4E66] transition-colors hover:border-[#DB2777] hover:text-[#DB2777] md:flex"
          >
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        )}

        {/* Tutup Mini Player */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup pemutar lagu"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#F3CBD9] bg-white/90 text-[#7F4E66] transition-colors hover:border-[#DB2777] hover:text-[#DB2777]"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </aside>
  );
}
