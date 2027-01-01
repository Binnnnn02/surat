import React, { useCallback, useEffect, useState } from 'react';
import Header from './components/Header';
import MiniPlayer from './components/MiniPlayer';
import WallPage from './pages/WallPage';
import ComposePage from './pages/ComposePage';
import AdminPage from './pages/AdminPage';
import useAudioPlayer from './hooks/useAudioPlayer';
import {
  deleteMessageInDb,
  fetchMessages,
  fetchRequireApproval,
  insertMessage,
  isSupabaseConfigured,
  saveRequireApproval,
  supabase,
  updateMessageStatusInDb,
} from './utils/supabase';

function getInitialView() {
  const hash = window.location.hash.replace('#', '').toLowerCase();
  if (hash === 'admin' || hash === 'compose' || hash === 'wall') {
    return hash;
  }
  return 'wall';
}

export default function App() {
  const [activeView, setActiveView] = useState(getInitialView);
  const [messages, setMessages] = useState([]);
  const [requireApproval, setRequireApproval] = useState(false);
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [dataError, setDataError] = useState('');
  const audioPlayer = useAudioPlayer();

  const loadAllData = useCallback(async () => {
    if (!isSupabaseConfigured) {
      setDataError(
        'Konfigurasi Supabase belum lengkap. Pastikan VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY sudah diatur.'
      );
      setIsLoadingData(false);
      return;
    }

    setIsLoadingData(true);
    setDataError('');
    try {
      const [loadedMessages, loadedApproval] = await Promise.all([
        fetchMessages(),
        fetchRequireApproval(),
      ]);
      setMessages(loadedMessages);
      setRequireApproval(loadedApproval);
    } catch (err) {
      setDataError(
        err?.message || 'Gagal memuat data dari Supabase. Periksa koneksi dan policy RLS.'
      );
    } finally {
      setIsLoadingData(false);
    }
  }, []);

  useEffect(() => {
    loadAllData();
  }, [loadAllData]);

  useEffect(() => {
    if (!supabase) return undefined;

    const channel = supabase
      .channel('catatan-veven-sync')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'messages' },
        () => {
          fetchMessages()
            .then(setMessages)
            .catch(() => {});
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'app_settings' },
        () => {
          fetchRequireApproval()
            .then(setRequireApproval)
            .catch(() => {});
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  useEffect(() => {
    function handleHashChange() {
      const hash = window.location.hash.replace('#', '').toLowerCase();
      if (hash === 'admin' || hash === 'compose' || hash === 'wall') {
        setActiveView(hash);
      }
    }
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  function navigateTo(view) {
    if (view !== 'wall' && view !== 'compose' && view !== 'admin') return;
    setActiveView(view);
    const nextHash = view === 'wall' ? '' : `#${view}`;
    if (window.location.hash !== nextHash) {
      window.history.replaceState(null, '', nextHash || window.location.pathname);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function addMessage(fields) {
    setDataError('');
    let latestRequireApproval = requireApproval;
    try {
      latestRequireApproval = await fetchRequireApproval();
      setRequireApproval(latestRequireApproval);
    } catch {
      // Fail-safe: jika gagal cek pengaturan terbaru dari Supabase, tahan di antrean moderasi.
      latestRequireApproval = true;
    }
    const letter = await insertMessage({
      ...fields,
      status: latestRequireApproval ? 'pending' : 'approved',
    });
    setMessages((current) => [letter, ...current.filter((item) => item.id !== letter.id)]);
    return letter;
  }

  async function updateMessageStatus(id, status) {
    if (status !== 'approved' && status !== 'pending' && status !== 'hidden') return;
    setDataError('');
    const updated = await updateMessageStatusInDb(id, status);
    setMessages((current) =>
      current.map((item) => (item.id === id ? updated : item))
    );
  }

  async function deleteMessage(id) {
    setDataError('');
    await deleteMessageInDb(id);
    setMessages((current) => current.filter((item) => item.id !== id));
  }

  async function toggleRequireApproval(nextValue) {
    setDataError('');
    const saved = await saveRequireApproval(nextValue);
    setRequireApproval(saved);
  }

  const hasMiniPlayer = Boolean(audioPlayer.activeTrackId && audioPlayer.activeSong);

  return (
    <div className="bg-pink-gradient flex min-h-screen flex-col text-[#3B1628]">
      <div className="paper-texture pointer-events-none fixed inset-0 z-0" />
      <Header activeView={activeView} navigateTo={navigateTo} />

      <main
        className={`relative z-10 mx-auto w-full max-w-6xl flex-1 px-4 pt-10 sm:px-6 sm:pt-14 lg:px-8 ${
          hasMiniPlayer ? 'pb-32' : 'pb-20'
        }`}
      >
        {dataError && (
          <div
            role="alert"
            className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#DB2777]/40 bg-white/90 px-4 py-3 font-sans text-xs text-[#BE185D]"
          >
            <span>{dataError}</span>
            <button
              type="button"
              onClick={loadAllData}
              className="rounded-lg border border-[#DB2777]/40 bg-[#FFF1F6] px-2.5 py-1 font-medium text-[#BE185D] transition-colors hover:bg-[#DB2777] hover:text-white"
            >
              Muat ulang
            </button>
          </div>
        )}

        {activeView === 'wall' ? (
          <WallPage
            messages={messages}
            isLoading={isLoadingData}
            navigateTo={navigateTo}
            audioPlayer={audioPlayer}
            onDeleteMessage={deleteMessage}
          />
        ) : activeView === 'compose' ? (
          <ComposePage
            navigateTo={navigateTo}
            onSubmit={addMessage}
            audioPlayer={audioPlayer}
            requireApproval={requireApproval}
          />
        ) : (
          <AdminPage
            messages={messages}
            isLoading={isLoadingData}
            onRefresh={loadAllData}
            requireApproval={requireApproval}
            onToggleRequireApproval={toggleRequireApproval}
            onUpdateStatus={updateMessageStatus}
            onDeleteMessage={deleteMessage}
            navigateTo={navigateTo}
            audioPlayer={audioPlayer}
          />
        )}
      </main>

      <footer
        className={`relative z-10 border-t border-[#F3CBD9] bg-[#FFF4F8]/50 ${hasMiniPlayer ? 'pb-20' : ''}`}
      >
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-8 sm:px-6 lg:px-8">
          <p className="font-serif text-sm text-[#7F4E66]">
            Catatan untuk Veven.
          </p>
          <p className="font-mono text-[11px] text-[#7F4E66]">
            Developed by <a href="https://portofolio-three-neon-82.vercel.app/" target="_blank" rel="noopener noreferrer" className="text-[#7F4E66] hover:underline">
              Nendra.
            </a>
          </p>
          <p className="font-mono text-[11px] text-[#7F4E66]">
            Pratinjau lagu via iTunes.
          </p>
        </div>
      </footer>

      {hasMiniPlayer && (
        <MiniPlayer
          song={audioPlayer.activeSong}
          isPlaying={audioPlayer.isPlaying}
          isLoading={audioPlayer.isLoading}
          currentTime={audioPlayer.currentTime}
          duration={audioPlayer.duration}
          volume={audioPlayer.volume}
          error={audioPlayer.error}
          onTogglePlay={() =>
            audioPlayer.togglePlay(audioPlayer.activeTrackId, audioPlayer.activeSong)
          }
          onSeek={audioPlayer.seek}
          onVolumeChange={audioPlayer.setVolume}
          onClose={audioPlayer.stop}
        />
      )}
    </div>
  );
}
