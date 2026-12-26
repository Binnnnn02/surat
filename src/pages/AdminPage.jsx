import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  EyeOff,
  Trash2,
  Search,
  Download,
  Music2,
  Shield,
  Play,
  Pause,
  Loader2,
  Inbox,
  Lock,
  KeyRound,
  RefreshCw,
} from 'lucide-react';
import { formatIndonesianDate } from '../utils/format';

// Atur PIN melalui environment variable VITE_ADMIN_PIN (default: 123456).
// Catatan: untuk keamanan produksi, verifikasi PIN harus dipindahkan ke backend.
const ADMIN_PIN = import.meta.env.VITE_ADMIN_PIN || '123456';

const STATUS_TABS = [
  { id: 'all', label: 'Semua' },
  { id: 'approved', label: 'Ditampilkan' },
  { id: 'pending', label: 'Menunggu' },
  { id: 'hidden', label: 'Disembunyikan' },
];

const STATUS_META = {
  approved: {
    label: 'Ditampilkan',
    className: 'border-[#2F6F5E]/30 bg-[#2F6F5E]/10 text-[#2F6F5E]',
  },
  pending: {
    label: 'Menunggu',
    className: 'border-[#DB2777]/35 bg-[#DB2777]/10 text-[#DB2777]',
  },
  hidden: {
    label: 'Disembunyikan',
    className: 'border-[#E59BB8] bg-[#FFF1F6] text-[#7F4E66]',
  },
};

export default function AdminPage({
  messages,
  isLoading = false,
  onRefresh,
  requireApproval,
  onToggleRequireApproval,
  onUpdateStatus,
  onDeleteMessage,
  navigateTo,
  audioPlayer,
}) {
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');

  const [statusTab, setStatusTab] = useState('all');
  const [query, setQuery] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [actionError, setActionError] = useState('');
  const [isSavingApproval, setIsSavingApproval] = useState(false);
  const [busyMessageId, setBusyMessageId] = useState(null);

  const stats = useMemo(() => {
    const result = { total: messages.length, approved: 0, pending: 0, hidden: 0, withSong: 0 };
    for (const m of messages) {
      const st = m.status || 'approved';
      if (st === 'approved') result.approved += 1;
      else if (st === 'pending') result.pending += 1;
      else if (st === 'hidden') result.hidden += 1;
      if (m.song?.title) result.withSong += 1;
    }
    return result;
  }, [messages]);

  const filteredMessages = useMemo(() => {
    const q = query.trim().toLowerCase();
    return messages.filter((m) => {
      const st = m.status || 'approved';
      if (statusTab !== 'all' && st !== statusTab) return false;
      if (!q) return true;
      const haystack = [
        m.letterNo,
        m.senderName,
        m.isAnonymous ? 'anonim' : '',
        m.message,
        m.song?.title,
        m.song?.artist,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [messages, statusTab, query]);

  function handlePinSubmit(event) {
    event.preventDefault();
    if (pinInput.trim() === String(ADMIN_PIN)) {
      setIsUnlocked(true);
      setPinInput('');
      setPinError('');
    } else {
      setPinError('PIN salah. Silakan coba lagi.');
    }
  }

  function handleLock() {
    setIsUnlocked(false);
    setPinInput('');
    setPinError('');
  }

  function handleExportJson() {
    try {
      const blob = new Blob([JSON.stringify(messages, null, 2)], {
        type: 'application/json;charset=utf-8',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `catatan-untuk-veven-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {
      /* Abaikan jika unduhan diblokir peramban. */
    }
  }

  async function handleConfirmDelete(id) {
    setActionError('');
    setBusyMessageId(id);
    try {
      if (audioPlayer.activeTrackId === id) {
        audioPlayer.stop();
      }
      await onDeleteMessage(id);
      setConfirmDeleteId(null);
    } catch (err) {
      setActionError(err?.message || 'Gagal menghapus ucapan di Supabase.');
    } finally {
      setBusyMessageId(null);
    }
  }

  async function handleStatusChange(id, nextStatus) {
    setActionError('');
    setBusyMessageId(id);
    try {
      await onUpdateStatus(id, nextStatus);
    } catch (err) {
      setActionError(err?.message || 'Gagal mengubah status ucapan di Supabase.');
    } finally {
      setBusyMessageId(null);
    }
  }

  async function handleToggleApproval() {
    setActionError('');
    setIsSavingApproval(true);
    try {
      await onToggleRequireApproval(!requireApproval);
    } catch (err) {
      setActionError(
        err?.message || 'Gagal menyimpan pengaturan moderasi di Supabase.'
      );
    } finally {
      setIsSavingApproval(false);
    }
  }

  // Layar kunci PIN sebelum masuk ke Dashboard Admin
  if (!isUnlocked) {
    return (
      <section className="animate-fade-up mx-auto max-w-md py-6 sm:py-12">
        {navigateTo && (
          <button
            type="button"
            onClick={() => navigateTo('wall')}
            className="mb-6 inline-flex items-center gap-1.5 font-sans text-xs font-medium text-[#7F4E66] transition-colors hover:text-[#3B1628]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Kembali ke Dinding Ucapan
          </button>
        )}

        <div className="border border-[#F3CBD9] bg-white/92 p-7 backdrop-blur-sm sm:p-10">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-[#F3CBD9] bg-[#FFF1F6] text-[#DB2777]">
            <Lock className="h-5 w-5" />
          </div>

          <div className="mt-5 text-center">
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#DB2777]">
              Akses Terbatas
            </p>
            <h1 className="mt-2 font-serif text-3xl font-normal text-[#3B1628]">
              Masukkan PIN Admin.
            </h1>
            <p className="mt-2 font-sans text-xs leading-relaxed text-[#7F4E66]">
              Verifikasi PIN diperlukan untuk membuka panel moderasi ucapan.
            </p>
          </div>

          <form onSubmit={handlePinSubmit} className="mt-7 space-y-4">
            <div>
              <label htmlFor="admin-pin" className="sr-only">
                PIN Admin
              </label>
              <div className="relative">
                <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7F4E66]" />
                <input
                  id="admin-pin"
                  type="password"
                  inputMode="numeric"
                  autoComplete="current-password"
                  autoFocus
                  value={pinInput}
                  onChange={(e) => {
                    setPinInput(e.target.value);
                    if (pinError) setPinError('');
                  }}
                  placeholder="Masukkan PIN..."
                  className="w-full border border-[#F3CBD9] bg-[#FFF4F8]/70 py-3 pl-10 pr-4 text-center font-mono text-base tracking-[0.3em] text-[#3B1628] placeholder:tracking-normal placeholder:text-[#7F4E66]/60 focus:border-[#DB2777] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            {pinError && (
              <p
                role="alert"
                className="border border-[#DB2777]/40 bg-[#DB2777]/10 px-3 py-2 text-center font-sans text-xs text-[#BE185D]"
              >
                {pinError}
              </p>
            )}

            <button
              type="submit"
              className="btn-pink-gradient w-full border px-5 py-3 font-sans text-sm font-medium"
            >
              Masuk Dashboard
            </button>
          </form>
        </div>
      </section>
    );
  }

  return (
    <section className="animate-fade-up space-y-8">
      {/* Header Admin */}
      <div className="flex flex-col justify-between gap-4 border-b border-[#F3CBD9] pb-6 sm:flex-row sm:items-end">
        <div>
          {navigateTo && (
            <button
              type="button"
              onClick={() => navigateTo('wall')}
              className="mb-3 inline-flex items-center gap-1.5 font-sans text-xs font-medium text-[#7F4E66] transition-colors hover:text-[#3B1628]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Kembali ke Dinding Ucapan
            </button>
          )}
          <p className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.16em] text-[#DB2777]">
            <Shield className="h-3.5 w-3.5" />
            Panel Moderasi
          </p>
          <h1 className="mt-2 font-serif text-3xl font-normal text-[#3B1628] sm:text-4xl">
            Dashboard Admin.
          </h1>
          <p className="mt-1.5 font-sans text-sm text-[#7F4E66]">
            Kelola ucapan, atur status tampil, dan tinjau lagu yang disematkan. Semua data
            dan pengaturan tersimpan langsung di Supabase.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              disabled={isLoading}
              className="inline-flex items-center gap-1.5 border border-[#F3CBD9] bg-white/90 px-3.5 py-2 font-sans text-xs font-medium text-[#3B1628] transition-colors hover:border-[#DB2777] hover:text-[#DB2777] disabled:opacity-60"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          )}

          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center gap-1.5 border border-[#F3CBD9] bg-white/90 px-3.5 py-2 font-sans text-xs font-medium text-[#3B1628] transition-colors hover:border-[#DB2777] hover:text-[#DB2777]"
          >
            <Download className="h-3.5 w-3.5" />
            Ekspor JSON
          </button>

          <button
            type="button"
            onClick={handleLock}
            className="inline-flex items-center gap-1.5 border border-[#F3CBD9] bg-white/90 px-3.5 py-2 font-sans text-xs font-medium text-[#7F4E66] transition-colors hover:border-[#DB2777] hover:text-[#DB2777]"
          >
            <Lock className="h-3.5 w-3.5" />
            Kunci
          </button>
        </div>
      </div>

      {actionError && (
        <div
          role="alert"
          className="border border-[#DB2777]/40 bg-[#DB2777]/10 px-4 py-3 font-sans text-xs text-[#BE185D]"
        >
          {actionError}
        </div>
      )}

      {/* Ringkasan Statistik */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {[
          { label: 'Total Ucapan', value: stats.total, accent: 'text-[#3B1628]' },
          { label: 'Ditampilkan', value: stats.approved, accent: 'text-[#2F6F5E]' },
          { label: 'Menunggu', value: stats.pending, accent: 'text-[#DB2777]' },
          { label: 'Disembunyikan', value: stats.hidden, accent: 'text-[#7F4E66]' },
          { label: 'Dengan Lagu', value: stats.withSong, accent: 'text-[#3B1628]' },
        ].map((item) => (
          <div key={item.label} className="border border-[#F3CBD9] bg-white/90 px-4 py-3.5 backdrop-blur-sm">
            <p className="font-mono text-[10px] uppercase tracking-wider text-[#7F4E66]">
              {item.label}
            </p>
            <p className={`mt-1.5 font-serif text-3xl font-normal ${item.accent}`}>
              {item.value}
            </p>
          </div>
        ))}
      </div>

      {/* Pengaturan Moderasi */}
      <div className="flex flex-col justify-between gap-3 border border-[#F3CBD9] bg-[#FFF4F8]/85 px-5 py-4 sm:flex-row sm:items-center">
        <div>
          <p className="font-sans text-sm font-medium text-[#3B1628]">
            Moderasi pesan baru sebelum tampil
          </p>
          <p className="font-sans text-xs text-[#7F4E66]">
            {requireApproval
              ? 'Aktif — pesan baru masuk status Menunggu hingga kamu menyetujuinya di sini.'
              : 'Nonaktif — pesan baru langsung tampil di Dinding Ucapan.'}
          </p>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={requireApproval}
          disabled={isSavingApproval}
          onClick={handleToggleApproval}
          className={`inline-flex shrink-0 items-center gap-2 border px-3.5 py-2 font-sans text-xs font-medium transition-colors disabled:opacity-60 ${
            requireApproval
              ? 'btn-pink-gradient'
              : 'border-[#E59BB8] bg-white text-[#7F4E66] hover:border-[#DB2777] hover:text-[#DB2777]'
          }`}
        >
          {isSavingApproval ? (
            <Loader2 className="h-3 w-3 animate-spin" />
          ) : (
            <span
              className={`h-2 w-2 rounded-full ${
                requireApproval ? 'bg-white' : 'bg-[#E59BB8]'
              }`}
            />
          )}
          {isSavingApproval ? 'Menyimpan...' : requireApproval ? 'Aktif' : 'Nonaktif'}
        </button>
      </div>

      {/* Filter Status & Pencarian */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter status pesan">
          {STATUS_TABS.map((tab) => {
            const active = statusTab === tab.id;
            const count = tab.id === 'all' ? stats.total : stats[tab.id];
            return (
              <button
                key={tab.id}
                type="button"
                aria-pressed={active}
                onClick={() => setStatusTab(tab.id)}
                className={`border px-3 py-1.5 font-sans text-xs transition-colors ${
                  active
                    ? 'btn-pink-gradient'
                    : 'border-[#F3CBD9] bg-white/90 text-[#7F4E66] hover:border-[#DB2777]/50 hover:text-[#3B1628]'
                }`}
              >
                {tab.label} ({count})
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#7F4E66]" />
          <label htmlFor="admin-search" className="sr-only">
            Cari pesan, pengirim, atau lagu
          </label>
          <input
            id="admin-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari pengirim, isi, atau lagu..."
            className="w-full border border-[#F3CBD9] bg-white/90 py-2 pl-9 pr-3 font-sans text-xs text-[#3B1628] placeholder:text-[#7F4E66]/60 focus:border-[#DB2777] focus:outline-none"
          />
        </div>
      </div>

      {/* Daftar Pesan */}
      {filteredMessages.length === 0 ? (
        <div className="border border-dashed border-[#E59BB8] bg-white/70 px-6 py-14 text-center backdrop-blur-sm">
          <Inbox className="mx-auto h-6 w-6 text-[#7F4E66]/60" />
          <p className="mt-3 font-serif text-lg text-[#3B1628]">
            Tidak ada ucapan yang cocok.
          </p>
          <p className="mt-1 font-sans text-xs text-[#7F4E66]">
            Belum ada ucapan masuk atau coba ubah filter pencarian.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-[#FCE7F3] border border-[#F3CBD9] bg-white/92 backdrop-blur-sm">
          {filteredMessages.map((item) => {
            const st = item.status || 'approved';
            const badge = STATUS_META[st] || STATUS_META.approved;
            const song = item.song?.title
              ? audioPlayer.getSongWithMeta(item.id, item.song)
              : null;
            const isActive = audioPlayer.activeTrackId === item.id;
            const isPlaying = isActive && audioPlayer.isPlaying;
            const isLoading = isActive && audioPlayer.isLoading;

            return (
              <article key={item.id} className="p-5 sm:p-6">
                <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                  <div className="min-w-0 flex-1 space-y-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`border px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider ${badge.className}`}>
                        {badge.label}
                      </span>
                      <span className="font-mono text-[11px] text-[#7F4E66]">
                        {item.letterNo}
                      </span>
                      <span className="text-[#F3CBD9]">·</span>
                      <span className="font-mono text-[11px] text-[#7F4E66]">
                        {formatIndonesianDate(item.createdAt)}
                      </span>
                    </div>

                    <p className="whitespace-pre-line font-serif text-[17px] leading-relaxed text-[#3B1628]">
                      “{item.message}”
                    </p>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-1">
                      <span className="font-sans text-xs text-[#7F4E66]">
                        Pengirim:{' '}
                        <strong className="font-medium text-[#3B1628]">
                          {item.isAnonymous ? 'Anonim' : item.senderName}
                        </strong>
                      </span>

                      {song && (
                        <button
                          type="button"
                          onClick={() => audioPlayer.togglePlay(item.id, song)}
                          className={`inline-flex items-center gap-1.5 border px-2.5 py-1 font-sans text-[11px] transition-colors ${
                            isPlaying || isLoading
                              ? 'btn-pink-gradient'
                              : 'border-[#F3CBD9] bg-[#FFF1F6] text-[#3B1628] hover:border-[#DB2777] hover:text-[#DB2777]'
                          }`}
                        >
                          {isLoading ? (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          ) : isPlaying ? (
                            <Pause className="h-3 w-3" />
                          ) : (
                            <Play className="h-3 w-3" />
                          )}
                          <Music2 className="h-3 w-3 opacity-70" />
                          <span className="max-w-[200px] truncate">
                            {song.title} — {song.artist}
                          </span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Tombol Aksi Moderasi */}
                  <div className="flex shrink-0 flex-wrap items-center gap-2 lg:flex-col lg:items-end">
                    <div className="flex flex-wrap items-center gap-2">
                      {st !== 'approved' && (
                        <button
                          type="button"
                          disabled={busyMessageId === item.id}
                          onClick={() => handleStatusChange(item.id, 'approved')}
                          className="inline-flex items-center gap-1.5 border border-[#2F6F5E] bg-[#2F6F5E] px-3 py-1.5 font-sans text-xs font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-60"
                        >
                          <Check className="h-3.5 w-3.5" />
                          Tampilkan
                        </button>
                      )}

                      {st !== 'hidden' && (
                        <button
                          type="button"
                          disabled={busyMessageId === item.id}
                          onClick={() => handleStatusChange(item.id, 'hidden')}
                          className="inline-flex items-center gap-1.5 border border-[#F3CBD9] bg-[#FFF1F6] px-3 py-1.5 font-sans text-xs font-medium text-[#7F4E66] transition-colors hover:border-[#DB2777] hover:text-[#DB2777] disabled:opacity-60"
                        >
                          <EyeOff className="h-3.5 w-3.5" />
                          Sembunyikan
                        </button>
                      )}
                    </div>

                    {confirmDeleteId === item.id ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="border border-[#F3CBD9] bg-white px-2.5 py-1 font-sans text-[11px] text-[#7F4E66] hover:border-[#3B1628] hover:text-[#3B1628]"
                        >
                          Batal
                        </button>
                        <button
                          type="button"
                          onClick={() => handleConfirmDelete(item.id)}
                          className="btn-pink-gradient border px-2.5 py-1 font-sans text-[11px] font-medium"
                        >
                          Ya, hapus
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(item.id)}
                        className="inline-flex items-center gap-1 px-1 py-1 font-sans text-xs text-[#7F4E66] transition-colors hover:text-[#DB2777]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Hapus
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
