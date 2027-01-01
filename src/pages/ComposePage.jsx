import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  EyeOff,
  Music2,
  ShieldCheck,
  Feather,
  Search,
  Loader2,
  Play,
  Pause,
  X,
  Disc3,
} from 'lucide-react';
import { SONG_SUGGESTIONS } from '../data/messages';
import { searchSongs } from '../utils/music';
import SongBadge from '../components/SongBadge';

export default function ComposePage({ navigateTo, onSubmit, audioPlayer, requireApproval = false }) {
  const [senderName, setSenderName] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [messageText, setMessageText] = useState('');

  // State lagu
  const [selectedSong, setSelectedSong] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const searchContainerRef = useRef(null);
  const [manualMode, setManualMode] = useState(false);
  const [manualTitle, setManualTitle] = useState('');
  const [manualArtist, setManualArtist] = useState('');
  const [manualAudioUrl, setManualAudioUrl] = useState('');

  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [justSubmitted, setJustSubmitted] = useState(null);

  // Pencarian lagu iTunes dengan debounce
  useEffect(() => {
    if (manualMode) return undefined;
    const trimmed = searchQuery.trim();
    if (trimmed.length < 2) {
      setSearchResults([]);
      setSearchError('');
      setIsSearching(false);
      return undefined;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setIsSearching(true);
      setSearchError('');
      try {
        const results = await searchSongs(trimmed, { limit: 6, signal: controller.signal });
        setSearchResults(results);
        if (results.length === 0) {
          setSearchError('Lagu tidak ditemukan. Coba kata kunci lain atau isi manual.');
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setSearchError('Gagal mencari lagu. Periksa koneksi atau gunakan input manual.');
          setSearchResults([]);
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsSearching(false);
        }
      }
    }, 350);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [searchQuery, manualMode]);

  // Tutup dropdown saran lagu saat klik di luar atau tekan Escape
  useEffect(() => {
    if (!isSearchOpen) return undefined;
    function handleOutsideClick(event) {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(event.target)
      ) {
        setIsSearchOpen(false);
      }
    }
    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setIsSearchOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isSearchOpen]);

  function handleSelectSong(song) {
    if (audioPlayer.activeTrackId?.startsWith('compose-')) {
      audioPlayer.stop();
    }
    setSelectedSong(song);
    setSearchQuery('');
    setSearchResults([]);
    setSearchError('');
    setIsSearchOpen(false);
    setManualMode(false);
  }

  function handleClearSong() {
    if (audioPlayer.activeTrackId?.startsWith('compose-')) {
      audioPlayer.stop();
    }
    setSelectedSong(null);
    setManualTitle('');
    setManualArtist('');
    setManualAudioUrl('');
  }

  async function handleComposeSubmit(event) {
    event.preventDefault();
    if (isSubmitting) return;
    const message = messageText.trim();
    if (message.length < 8) {
      setFormError('Pesan minimal 8 karakter.');
      return;
    }
    if (!isAnonymous && !senderName.trim()) {
      setFormError('Isi nama pengirim atau pilih Kirim sebagai Anonim.');
      return;
    }

    let finalSong = null;
    if (selectedSong?.title) {
      finalSong = {
        title: selectedSong.title,
        artist: selectedSong.artist || 'Pilihan Pengirim',
        duration: selectedSong.duration || '3:30',
        artworkUrl: selectedSong.artworkUrl || '',
        previewUrl: selectedSong.previewUrl || '',
        trackViewUrl: selectedSong.trackViewUrl || '',
        album: selectedSong.album || '',
      };
    } else if (manualTitle.trim()) {
      finalSong = {
        title: manualTitle.trim(),
        artist: manualArtist.trim() || 'Pilihan Pengirim',
        duration: '3:30',
        previewUrl: manualAudioUrl.trim() || '',
      };
    }

    if (audioPlayer.activeTrackId?.startsWith('compose-')) {
      audioPlayer.stop();
    }

    setIsSubmitting(true);
    setFormError('');
    try {
      const letter = await onSubmit({
        senderName: isAnonymous ? '' : senderName.trim(),
        isAnonymous,
        message,
        song: finalSong,
      });

      setJustSubmitted(letter);
      setSenderName('');
      setIsAnonymous(false);
      setMessageText('');
      setSelectedSong(null);
      setSearchQuery('');
      setSearchResults([]);
      setManualTitle('');
      setManualArtist('');
      setManualAudioUrl('');
    } catch (err) {
      setFormError(
        err?.message || 'Gagal menyimpan pesan ke Supabase. Silakan coba lagi.'
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  const selectedTrackId = selectedSong
    ? `compose-selected-${selectedSong.trackId || `${selectedSong.title}-${selectedSong.artist}`}`
    : 'compose-selected';
  const isSelectedActive = audioPlayer.activeTrackId === selectedTrackId;

  return (
    <section className="animate-fade-up mx-auto max-w-2xl">
      <button
        type="button"
        onClick={() => navigateTo('wall')}
        className="mb-6 inline-flex items-center gap-1.5 font-sans text-xs font-medium text-[#7F4E66] transition-colors hover:text-[#3B1628]"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Kembali ke Dinding Ucapan
      </button>

      {justSubmitted ? (
        <div className="rounded-lg border border-[#F3CBD9] bg-white/90 p-8 text-center backdrop-blur-sm sm:p-12">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-[#2F6F5E]/30 bg-[#2F6F5E]/10 text-[#2F6F5E]">
            <Check className="h-5 w-5" />
          </div>
          <p className="mt-5 font-mono text-[11px] uppercase tracking-[0.16em] text-[#2F6F5E]">
            {justSubmitted.status === 'pending' ? 'Menunggu Moderasi' : 'Tersimpan & Ditampilkan'} ·{' '}
            {justSubmitted.letterNo}
          </p>
          <h2 className="mt-2 font-serif text-3xl font-normal text-[#3B1628]">
            {justSubmitted.status === 'pending'
              ? 'Terima kasih, suratmu masuk antrean.'
              : 'Terima kasih, suratmu sudah terpasang.'}
          </h2>
          <p className="mx-auto mt-4 max-w-md font-sans text-sm leading-relaxed text-[#7F4E66]">
            {justSubmitted.status === 'pending'
              ? 'Suratmu sudah dicatat dan akan tampil di Dinding Ucapan setelah disetujui.'
              : 'Suratmu sudah ditambahkan dan langsung tampil di Dinding Ucapan.'}
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => navigateTo('wall')}
              className="btn-pink-gradient rounded-lg border px-5 py-2.5 font-sans text-sm font-medium"
            >
              Lihat Dinding Ucapan
            </button>
            <button
              type="button"
              onClick={() => setJustSubmitted(null)}
              className="rounded-lg border border-[#F3CBD9] bg-white px-5 py-2.5 font-sans text-sm font-medium text-[#3B1628] transition-colors hover:border-[#DB2777] hover:text-[#DB2777]"
            >
              Tulis Pesan Lain
            </button>
          </div>
        </div>
      ) : (
        <div className="rounded-lg border border-[#F3CBD9] bg-white/92 p-6 backdrop-blur-sm sm:p-10">
          <div className="border-b border-[#F3CBD9] pb-6">
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#7F4E66]">
              Meja Surat Pribadi
            </p>
            <h1 className="mt-2 font-serif text-3xl font-normal text-[#3B1628] sm:text-4xl">
              Tulis sepatah kata.
            </h1>
            <p className="mt-2 font-sans text-sm text-[#7F4E66]">
              Sampaikan ucapan, harapan, atau lagu yang mengingatkanmu pada penerima.
            </p>
          </div>

          <form onSubmit={handleComposeSubmit} className="mt-7 space-y-6">
            {/* Pengirim + Toggle Anonim */}
            <div>
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="sender-name"
                  className="font-sans text-xs font-medium uppercase tracking-wider text-[#7F4E66]"
                >
                  Nama Pengirim
                </label>

                <button
                  type="button"
                  aria-pressed={isAnonymous}
                  onClick={() => setIsAnonymous((prev) => !prev)}
                  className={`inline-flex items-center gap-2 rounded-lg border px-2.5 py-1 font-sans text-xs transition-colors ${
                    isAnonymous
                      ? 'btn-pink-gradient'
                      : 'border-[#F3CBD9] bg-[#FFF1F6] text-[#7F4E66] hover:border-[#DB2777]/50'
                  }`}
                >
                  <span
                    className={`flex h-3.5 w-3.5 items-center justify-center rounded-sm border ${
                      isAnonymous
                        ? 'border-white bg-white text-[#DB2777]'
                        : 'border-[#7F4E66]/50'
                    }`}
                  >
                    {isAnonymous && <Check className="h-2.5 w-2.5" />}
                  </span>
                  Kirim sebagai Anonim
                </button>
              </div>

              {isAnonymous ? (
                <div className="flex items-center gap-2.5 rounded-lg border border-[#F3CBD9] bg-[#FFF1F6] px-4 py-3 font-serif text-sm italic text-[#7F4E66]">
                  <EyeOff className="h-4 w-4 shrink-0 text-[#DB2777]" />
                  Namamu disembunyikan. Surat ini akan ditampilkan sebagai “Anonim”.
                </div>
              ) : (
                <input
                  id="sender-name"
                  type="text"
                  value={senderName}
                  onChange={(e) => setSenderName(e.target.value)}
                  placeholder="Misal: Raka, atau teman lama di Bandung"
                  className="w-full rounded-lg border border-[#F3CBD9] bg-[#FFF4F8]/70 px-4 py-3 font-sans text-sm text-[#3B1628] placeholder:text-[#7F4E66]/60 focus:border-[#DB2777] focus:bg-white focus:outline-none"
                />
              )}
            </div>

            {/* Pesan Utama */}
            <div>
              <div className="mb-2 flex items-center justify-between">
                <label
                  htmlFor="message-body"
                  className="font-sans text-xs font-medium uppercase tracking-wider text-[#7F4E66]"
                >
                  Pesan / Ucapan
                </label>
                <span
                  className={`font-mono text-[11px] ${
                    messageText.length >= 560 ? 'text-[#DB2777]' : 'text-[#7F4E66]'
                  }`}
                >
                  {messageText.length} / 600
                </span>
              </div>
              <textarea
                id="message-body"
                rows={5}
                maxLength={600}
                value={messageText}
                onChange={(e) => setMessageText(e.target.value)}
                placeholder="Tuliskan pesan yang ingin kamu sampaikan dengan jujur dan hangat..."
                className="w-full resize-y rounded-lg border border-[#F3CBD9] bg-[#FFF4F8]/70 px-4 py-3.5 font-serif text-[17px] leading-relaxed text-[#3B1628] placeholder:font-serif placeholder:italic placeholder:text-[#7F4E66]/60 focus:border-[#DB2777] focus:bg-white focus:outline-none"
              />
            </div>

            {/* Lampiran Lagu Opsional */}
            <div className="border-t border-[#F3CBD9] pt-6">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Music2 className="h-4 w-4 text-[#DB2777]" />
                  <span className="font-sans text-xs font-medium uppercase tracking-wider text-[#3B1628]">
                    Sematkan Lagu{' '}
                    <span className="font-normal normal-case text-[#7F4E66]">
                      (opsional)
                    </span>
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    if (audioPlayer.activeTrackId?.startsWith('compose-')) {
                      audioPlayer.stop();
                    }
                    setSelectedSong(null);
                    setManualMode((prev) => !prev);
                    setSearchResults([]);
                    setSearchError('');
                  }}
                  className="font-sans text-[11px] text-[#7F4E66] underline decoration-[#E59BB8] underline-offset-4 transition-colors hover:text-[#DB2777]"
                >
                  {manualMode ? 'Cari lagu otomatis' : 'Input manual / tautan audio'}
                </button>
              </div>

              {selectedSong ? (
                <div className="space-y-2.5">
                  <SongBadge
                    song={audioPlayer.getSongWithMeta(selectedTrackId, selectedSong)}
                    isActive={isSelectedActive}
                    isPlaying={isSelectedActive && audioPlayer.isPlaying}
                    isLoading={isSelectedActive && audioPlayer.isLoading}
                    currentTime={isSelectedActive ? audioPlayer.currentTime : 0}
                    duration={isSelectedActive ? audioPlayer.duration : 0}
                    error={isSelectedActive ? audioPlayer.error : null}
                    onTogglePlay={() => audioPlayer.togglePlay(selectedTrackId, selectedSong)}
                    onSeek={isSelectedActive ? audioPlayer.seek : undefined}
                  />
                  <div className="flex items-center justify-between">
                    <span className="font-sans text-[11px] text-[#7F4E66]">
                      {selectedSong.previewUrl
                        ? 'Pratinjau 30 detik siap diputar.'
                        : 'Akan mencari pratinjau otomatis saat diputar.'}
                    </span>
                    <button
                      type="button"
                      onClick={handleClearSong}
                      className="inline-flex items-center gap-1 font-sans text-xs text-[#7F4E66] transition-colors hover:text-[#DB2777]"
                    >
                      <X className="h-3.5 w-3.5" />
                      Ganti lagu
                    </button>
                  </div>
                </div>
              ) : manualMode ? (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label htmlFor="song-title-manual" className="sr-only">
                        Judul lagu
                      </label>
                      <input
                        id="song-title-manual"
                        type="text"
                        value={manualTitle}
                        onChange={(e) => setManualTitle(e.target.value)}
                        placeholder="Judul lagu (misal: Evaluasi)"
                        className="w-full rounded-lg border border-[#F3CBD9] bg-[#FFF4F8]/70 px-3.5 py-2.5 font-sans text-sm text-[#3B1628] placeholder:text-[#7F4E66]/60 focus:border-[#DB2777] focus:bg-white focus:outline-none"
                      />
                    </div>
                    <div>
                      <label htmlFor="song-artist-manual" className="sr-only">
                        Nama artis
                      </label>
                      <input
                        id="song-artist-manual"
                        type="text"
                        value={manualArtist}
                        onChange={(e) => setManualArtist(e.target.value)}
                        placeholder="Nama artis (misal: Hindia)"
                        className="w-full rounded-lg border border-[#F3CBD9] bg-[#FFF4F8]/70 px-3.5 py-2.5 font-sans text-sm text-[#3B1628] placeholder:text-[#7F4E66]/60 focus:border-[#DB2777] focus:bg-white focus:outline-none"
                      />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="song-url-manual" className="sr-only">
                      Tautan audio langsung (opsional)
                    </label>
                    <input
                      id="song-url-manual"
                      type="url"
                      value={manualAudioUrl}
                      onChange={(e) => setManualAudioUrl(e.target.value)}
                      placeholder="Tautan file audio langsung .mp3 / .m4a (opsional)"
                      className="w-full rounded-lg border border-[#F3CBD9] bg-[#FFF4F8]/70 px-3.5 py-2.5 font-sans text-xs text-[#3B1628] placeholder:text-[#7F4E66]/60 focus:border-[#DB2777] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>
              ) : (
                <div ref={searchContainerRef}>
                  <label htmlFor="song-search" className="sr-only">
                    Cari judul lagu atau nama artis
                  </label>
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7F4E66]" />
                    <input
                      id="song-search"
                      type="search"
                      value={searchQuery}
                      onFocus={() => setIsSearchOpen(true)}
                      onClick={() => setIsSearchOpen(true)}
                      onChange={(e) => {
                        setSearchQuery(e.target.value);
                        setIsSearchOpen(true);
                      }}
                      placeholder="Klik untuk lihat saran atau ketik judul lagu / artis..."
                      aria-expanded={isSearchOpen}
                      aria-controls="song-search-suggestions"
                      className="w-full rounded-lg border border-[#F3CBD9] bg-[#FFF4F8]/70 py-2.5 pl-10 pr-10 font-sans text-sm text-[#3B1628] placeholder:text-[#7F4E66]/60 focus:border-[#DB2777] focus:bg-white focus:outline-none"
                    />
                    {isSearching && (
                      <Loader2 className="absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-[#DB2777]" />
                    )}
                  </div>

                  {searchError && searchQuery.trim().length >= 2 && (
                    <p className="mt-2 font-sans text-xs text-[#7F4E66]">{searchError}</p>
                  )}

                  {isSearchOpen && (() => {
                    const isShowingResults = searchQuery.trim().length >= 2;
                    const listItems = isShowingResults ? searchResults : SONG_SUGGESTIONS;
                    if (listItems.length === 0) return null;

                    return (
                      <div
                        id="song-search-suggestions"
                        className="mt-2 overflow-hidden rounded-lg border border-[#F3CBD9] bg-white shadow-sm"
                      >
                        <div className="flex items-center justify-between border-b border-[#FCE7F3] bg-[#FFF4F8]/80 px-3 py-1.5">
                          <span className="font-mono text-[10px] uppercase tracking-wider text-[#7F4E66]">
                            {isShowingResults ? 'Hasil Pencarian' : 'Saran Lagu'}
                          </span>
                          <button
                            type="button"
                            onClick={() => setIsSearchOpen(false)}
                            className="font-sans text-[10px] text-[#7F4E66] hover:text-[#3B1628]"
                          >
                            Tutup
                          </button>
                        </div>

                        <ul className="max-h-72 divide-y divide-[#FCE7F3] overflow-y-auto">
                          {listItems.map((track) => {
                            const metaTrack = audioPlayer.getSongWithMeta(
                              track.trackId || `${track.title}-${track.artist}`,
                              track
                            );
                            const previewTrackId = `compose-preview-${track.trackId || `${track.artist}-${track.title}`}`;
                            const isTrackActive = audioPlayer.activeTrackId === previewTrackId;
                            const isTrackPlaying = isTrackActive && audioPlayer.isPlaying;
                            const isTrackLoading = isTrackActive && audioPlayer.isLoading;

                            return (
                              <li
                                key={track.trackId || `${track.artist}-${track.title}`}
                                className="flex items-center gap-3 px-3 py-2.5 transition-colors hover:bg-[#FFF1F6]"
                              >
                                <button
                                  type="button"
                                  onClick={() => audioPlayer.togglePlay(previewTrackId, metaTrack)}
                                  aria-label={
                                    isTrackPlaying
                                      ? `Jeda ${track.title}`
                                      : `Dengar pratinjau ${track.title}`
                                  }
                                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-colors ${
                                    isTrackPlaying || isTrackLoading
                                      ? 'btn-pink-gradient'
                                      : 'border-[#E59BB8] bg-white text-[#3B1628] hover:border-[#DB2777] hover:text-[#DB2777]'
                                  }`}
                                >
                                  {isTrackLoading ? (
                                    <Loader2 className="h-3 w-3 animate-spin" />
                                  ) : isTrackPlaying ? (
                                    <Pause className="h-3 w-3" />
                                  ) : (
                                    <Play className="h-3 w-3 translate-x-[1px]" />
                                  )}
                                </button>

                                <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[#F3CBD9] bg-[#FFF1F6]">
                                  {metaTrack.artworkUrl ? (
                                    <img
                                      src={metaTrack.artworkUrl}
                                      alt=""
                                      loading="lazy"
                                      className="h-full w-full object-cover"
                                    />
                                  ) : (
                                    <Disc3 className="h-4 w-4 text-[#7F4E66]/70" />
                                  )}
                                </div>

                                <button
                                  type="button"
                                  onClick={() => handleSelectSong(metaTrack)}
                                  className="min-w-0 flex-1 text-left"
                                >
                                  <p className="truncate font-sans text-xs font-medium text-[#3B1628]">
                                    {track.title}
                                  </p>
                                  <p className="truncate font-sans text-[11px] text-[#7F4E66]">
                                    {track.artist}
                                    {track.duration ? ` · ${track.duration}` : ''}
                                  </p>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => handleSelectSong(metaTrack)}
                                  className="shrink-0 rounded-lg border border-[#F3CBD9] bg-[#FFF1F6] px-2.5 py-1 font-sans text-[11px] font-medium text-[#3B1628] transition-colors hover:border-[#DB2777] hover:bg-[#DB2777] hover:text-white"
                                >
                                  Pilih
                                </button>
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    );
                  })()}

                  {/* Rekomendasi Cepat */}
                  <div className="mt-3">
                    <p className="mb-2 font-sans text-[11px] text-[#7F4E66]">
                      Pilih cepat dari rekomendasi:
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {SONG_SUGGESTIONS.map((s) => (
                        <button
                          key={`${s.artist}-${s.title}`}
                          type="button"
                          onClick={() => handleSelectSong(s)}
                          className="rounded-lg border border-[#F3CBD9] bg-[#FFF1F6] px-2.5 py-1 font-sans text-[11px] text-[#7F4E66] transition-colors hover:border-[#DB2777] hover:text-[#DB2777]"
                        >
                          {s.artist} — {s.title}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Error Message */}
            {formError && (
              <div
                role="alert"
                className="rounded-lg border border-[#DB2777]/40 bg-[#DB2777]/10 px-4 py-3 font-sans text-xs text-[#BE185D]"
              >
                {formError}
              </div>
            )}

            {/* Catatan Privasi */}
            <div className="flex items-start gap-3 rounded-lg border border-[#F3CBD9] bg-[#FFF1F6] px-4 py-3.5">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#2F6F5E]" />
              <p className="font-sans text-xs leading-relaxed text-[#7F4E66]">
                <strong className="font-medium text-[#3B1628]">Privasi terjaga:</strong>{' '}
                Identitas pengirim anonim tidak akan ditampilkan di Dinding Ucapan.
              </p>
            </div>

            {/* Submit Button */}
            <div className="flex items-center justify-end pt-1">
              <button
                type="submit"
                disabled={isSubmitting}
                className="btn-pink-gradient inline-flex w-full items-center justify-center gap-2 rounded-lg border px-7 py-3 font-sans text-sm font-medium disabled:opacity-60 sm:w-auto"
              >
                {isSubmitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Feather className="h-4 w-4" />
                )}
                {isSubmitting
                  ? 'Menyimpan...'
                  : requireApproval
                    ? 'Kirim ke Antrean'
                    : 'Simpan & Tampilkan'}
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}
