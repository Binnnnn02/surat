import React, { useEffect, useState } from 'react';
import { X, Trash2 } from 'lucide-react';
import SongBadge from './SongBadge';
import { formatIndonesianDate } from '../utils/format';

export default function LetterModal({
  selectedMessage,
  setSelectedMessage,
  audioPlayer,
  onDeleteMessage,
  canDelete = false,
}) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    setConfirmDelete(false);
    setIsDeleting(false);
  }, [selectedMessage?.id]);

  useEffect(() => {
    if (!selectedMessage) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e) => {
      if (e.key === 'Escape') setSelectedMessage(null);
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [selectedMessage, setSelectedMessage]);

  if (!selectedMessage) return null;

  const song = selectedMessage.song?.title
    ? audioPlayer.getSongWithMeta(selectedMessage.id, selectedMessage.song)
    : null;
  const isActive = audioPlayer.activeTrackId === selectedMessage.id;

  async function handleDelete() {
    if (!onDeleteMessage || isDeleting) return;
    setIsDeleting(true);
    try {
      if (isActive) audioPlayer.stop();
      await onDeleteMessage(selectedMessage.id);
      setSelectedMessage(null);
    } catch {
      setConfirmDelete(false);
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#3B1628]/40 p-4 backdrop-blur-[3px]"
      onClick={() => setSelectedMessage(null)}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="letter-modal-title"
        className="animate-fade-up relative max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-lg border border-[#F3CBD9] bg-gradient-to-br from-white via-[#FFF9FB] to-[#FCE7F3]/70 p-6 shadow-2xl sm:p-10"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={() => setSelectedMessage(null)}
          aria-label="Tutup surat"
          className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-lg border border-[#F3CBD9] bg-[#FFF1F6] text-[#7F4E66] transition-colors hover:border-[#DB2777] hover:text-[#DB2777] sm:right-5 sm:top-5"
        >
          <X className="h-4 w-4" />
        </button>

        <div
          id="letter-modal-title"
          className="flex flex-wrap items-center gap-x-2.5 gap-y-1 border-b border-[#F3CBD9] pb-4 pr-10"
        >
          <span className="font-mono text-xs text-[#7F4E66]">{selectedMessage.letterNo}</span>
          <span className="text-[#F3CBD9]">·</span>
          <span className="font-mono text-xs text-[#7F4E66]">
            {formatIndonesianDate(selectedMessage.createdAt)}
          </span>
        </div>

        <div className="py-7">
          <p className="whitespace-pre-line font-serif text-xl leading-[1.7] text-[#3B1628] sm:text-[22px]">
            “{selectedMessage.message}”
          </p>
        </div>

        {song && (
          <div className="mb-6">
            <SongBadge
              song={song}
              isActive={isActive}
              isPlaying={isActive && audioPlayer.isPlaying}
              isLoading={isActive && audioPlayer.isLoading}
              currentTime={isActive ? audioPlayer.currentTime : 0}
              duration={isActive ? audioPlayer.duration : 0}
              error={isActive ? audioPlayer.error : null}
              onTogglePlay={() => audioPlayer.togglePlay(selectedMessage.id, song)}
              onSeek={isActive ? audioPlayer.seek : undefined}
            />
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#F3CBD9] pt-4">
          <div className="flex items-center gap-2">
            <span className="font-sans text-xs text-[#7F4E66]">Ditulis oleh</span>
            {selectedMessage.isAnonymous ? (
              <span className="rounded-lg border border-[#F3CBD9] bg-[#FFF1F6] px-2.5 py-0.5 font-serif text-sm italic text-[#7F4E66]">
                Anonim
              </span>
            ) : (
              <span className="font-sans text-sm font-medium text-[#3B1628]">
                {selectedMessage.senderName}
              </span>
            )}
          </div>

          {canDelete && onDeleteMessage && (
            <div className="flex items-center gap-2">
              {confirmDelete ? (
                <>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="rounded-lg border border-[#F3CBD9] bg-white px-2.5 py-1 font-sans text-xs text-[#7F4E66] transition-colors hover:border-[#3B1628] hover:text-[#3B1628]"
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    onClick={handleDelete}
                    className="btn-pink-gradient rounded-lg border px-2.5 py-1 font-sans text-xs font-medium"
                  >
                    Ya, hapus
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="inline-flex items-center gap-1.5 font-sans text-xs text-[#7F4E66] transition-colors hover:text-[#DB2777]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Hapus surat
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
