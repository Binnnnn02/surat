import React, { useMemo, useState } from 'react';
import { Feather, ArrowRight, BookOpen, RotateCcw } from 'lucide-react';
import SongBadge from '../components/SongBadge';
import LetterModal from '../components/LetterModal';
import { formatIndonesianDate } from '../utils/format';

const FILTERS = ['Semua', 'Dengan Lagu', 'Anonim'];

export default function WallPage({
  messages,
  isLoading = false,
  navigateTo,
  audioPlayer,
  onDeleteMessage,
}) {
  const [wallFilter, setWallFilter] = useState('Semua');
  const [selectedMessage, setSelectedMessage] = useState(null);

  const displayedWallMessages = useMemo(
    () =>
      messages.filter((m) => {
        if ((m.status || 'approved') !== 'approved') return false;
        if (wallFilter === 'Semua') return true;
        if (wallFilter === 'Dengan Lagu') return Boolean(m.song?.title);
        if (wallFilter === 'Anonim') return m.isAnonymous;
        return true;
      }),
    [messages, wallFilter]
  );

  function handleCardKeyDown(event, item) {
    if (event.target !== event.currentTarget) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      setSelectedMessage(item);
    }
  }

  return (
    <>
      <section className="animate-fade-up">
        {/* Hero Editorial Ringkas */}
        <div className="mx-auto max-w-2xl text-center">
          <p className="mb-3 font-mono text-[11px] uppercase tracking-[0.18em] text-[#7F4E66]">
            Ruang Surat &amp; Dedikasi Lagu
          </p>
          <h1 className="font-serif text-4xl font-normal leading-[1.12] tracking-tight text-[#3B1628] sm:text-5xl">
            Beberapa kata lebih indah ketika disampaikan dengan{' '}
            <em className="text-pink-gradient italic">tenang.</em>
          </h1>
          <p className="mx-auto mt-5 max-w-lg font-sans text-sm leading-relaxed text-[#7F4E66] sm:text-[15px]">
            Baca ucapan dan putar dedikasi lagu yang tersimpan di dinding ini.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => navigateTo('compose')}
              className="btn-pink-gradient inline-flex items-center gap-2 rounded-lg border px-6 py-2.5 font-sans text-sm font-medium"
            >
              <Feather className="h-4 w-4" />
              Tulis Ucapan
            </button>
            <a
              href="#arsip-ucapan"
              className="inline-flex items-center gap-2 rounded-lg border border-[#F3CBD9] bg-white/85 px-5 py-2.5 font-sans text-sm font-medium text-[#3B1628] transition-colors hover:border-[#DB2777] hover:text-[#DB2777]"
            >
              Baca Dinding
              <ArrowRight className="h-3.5 w-3.5 text-[#7F4E66]" />
            </a>
          </div>
        </div>

        {/* Garis Pemisah & Filter */}
        <div
          id="arsip-ucapan"
          className="mt-16 flex flex-col items-start justify-between gap-4 border-b border-[#F3CBD9] pb-4 lg:flex-row lg:items-center"
        >
          <div className="flex items-center gap-2.5">
            <span className="font-mono text-xs text-[#7F4E66]">
              Ditampilkan ({displayedWallMessages.length})
            </span>
            <span className="text-[#F3CBD9]">/</span>
            <span className="font-sans text-xs text-[#7F4E66]">
              Ucapan di dinding
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter ucapan">
            {FILTERS.map((filter) => {
              const active = wallFilter === filter;
              return (
                <button
                  key={filter}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setWallFilter(filter)}
                  className={`rounded-lg border px-3 py-1 font-sans text-xs transition-colors ${
                    active
                      ? 'btn-pink-gradient'
                      : 'border-transparent bg-transparent text-[#7F4E66] hover:border-[#F3CBD9] hover:bg-white/80 hover:text-[#3B1628]'
                  }`}
                >
                  {filter}
                </button>
              );
            })}
          </div>
        </div>

        {/* Masonry Grid Kartu Pos Editorial */}
        {isLoading ? (
          <div className="mt-12 rounded-lg border border-[#F3CBD9] bg-white/70 px-6 py-16 text-center backdrop-blur-sm">
            <p className="font-serif text-lg text-[#3B1628]">Memuat ucapan...</p>
            <p className="mt-1 font-sans text-xs text-[#7F4E66]">
              Mengambil data terbaru dari Supabase.
            </p>
          </div>
        ) : displayedWallMessages.length === 0 ? (
          <div className="mt-12 rounded-lg border border-dashed border-[#E59BB8] bg-white/65 px-6 py-16 text-center backdrop-blur-sm">
            <BookOpen className="mx-auto h-6 w-6 text-[#7F4E66]/60" />
            <p className="mt-3 font-serif text-lg text-[#3B1628]">
              Belum ada ucapan pada kategori ini.
            </p>
            <p className="mt-1 font-sans text-sm text-[#7F4E66]">
              Coba pilih filter lain atau jadilah yang pertama menuliskan pesan.
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => setWallFilter('Semua')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#F3CBD9] bg-white px-4 py-2 font-sans text-xs font-medium text-[#3B1628] transition-colors hover:border-[#DB2777] hover:text-[#DB2777]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset filter
              </button>
              <button
                type="button"
                onClick={() => navigateTo('compose')}
                className="btn-pink-gradient inline-flex items-center gap-1.5 rounded-lg border px-4 py-2 font-sans text-xs font-medium"
              >
                <Feather className="h-3.5 w-3.5" />
                Tulis ucapan
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-8 columns-1 gap-6 sm:columns-2 lg:columns-3">
            {displayedWallMessages.map((item) => {
              const song = item.song?.title
                ? audioPlayer.getSongWithMeta(item.id, item.song)
                : null;
              const isActive = audioPlayer.activeTrackId === item.id;

              return (
                <article
                  key={item.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => setSelectedMessage(item)}
                  onKeyDown={(e) => handleCardKeyDown(e, item)}
                  className="card-editorial mb-6 inline-block w-full break-inside-avoid cursor-pointer p-6 text-left"
                >
                  {/* Meta Atas: Nomor Surat & Tanggal */}
                  <div className="mb-4 flex items-center justify-between border-b border-[#FCE7F3] pb-3">
                    <span className="font-mono text-[11px] text-[#7F4E66]">
                      {item.letterNo}
                    </span>
                    <span className="font-mono text-[11px] text-[#7F4E66]">
                      {formatIndonesianDate(item.createdAt)}
                    </span>
                  </div>

                  {/* Kutipan Pesan */}
                  <p className="whitespace-pre-line font-serif text-[17px] leading-[1.68] text-[#3B1628]">
                    “{item.message}”
                  </p>

                  {/* Lampiran Lagu Mini */}
                  {song && (
                    <div className="mt-5">
                      <SongBadge
                        song={song}
                        compact
                        isActive={isActive}
                        isPlaying={isActive && audioPlayer.isPlaying}
                        isLoading={isActive && audioPlayer.isLoading}
                        currentTime={isActive ? audioPlayer.currentTime : 0}
                        duration={isActive ? audioPlayer.duration : 0}
                        error={isActive ? audioPlayer.error : null}
                        onTogglePlay={() => audioPlayer.togglePlay(item.id, song)}
                        onSeek={isActive ? audioPlayer.seek : undefined}
                      />
                    </div>
                  )}

                  {/* Pengirim */}
                  <div className="mt-5 flex items-center gap-2 pt-1">
                    <span className="font-sans text-[11px] text-[#7F4E66]">
                      dari
                    </span>
                    {item.isAnonymous ? (
                      <span className="inline-flex items-center gap-1 rounded-lg border border-[#F3CBD9] bg-[#FFF1F6] px-2 py-0.5 font-serif text-xs italic text-[#7F4E66]">
                        Anonim
                      </span>
                    ) : (
                      <span className="font-sans text-xs font-medium text-[#3B1628]">
                        {item.senderName}
                      </span>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <LetterModal
        selectedMessage={selectedMessage}
        setSelectedMessage={setSelectedMessage}
        audioPlayer={audioPlayer}
        onDeleteMessage={onDeleteMessage}
        canDelete={Boolean(selectedMessage)}
      />
    </>
  );
}
