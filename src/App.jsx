import React, { useEffect, useState } from 'react';
import Header from './components/Header';
import MiniPlayer from './components/MiniPlayer';
import WallPage from './pages/WallPage';
import ComposePage from './pages/ComposePage';
import AdminPage from './pages/AdminPage';
import useAudioPlayer from './hooks/useAudioPlayer';

const STORAGE_KEYS = {
  messages: 'catatan_veven_messages_v1',
  requireApproval: 'catatan_veven_require_approval_v1',
};

function loadStoredMessages() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.messages);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadStoredRequireApproval() {
  try {
    return window.localStorage.getItem(STORAGE_KEYS.requireApproval) === 'true';
  } catch {
    return false;
  }
}

function generateId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `msg-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function getInitialView() {
  const hash = window.location.hash.replace('#', '').toLowerCase();
  if (hash === 'admin' || hash === 'compose' || hash === 'wall') {
    return hash;
  }
  return 'wall';
}

export default function App() {
  const [activeView, setActiveView] = useState(getInitialView);
  const [messages, setMessages] = useState(loadStoredMessages);
  const [requireApproval, setRequireApproval] = useState(loadStoredRequireApproval);
  const audioPlayer = useAudioPlayer();

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.messages, JSON.stringify(messages));
    } catch {
      /* Abaikan jika localStorage penuh atau diblokir peramban. */
    }
  }, [messages]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.requireApproval, String(requireApproval));
    } catch {
      /* Abaikan jika localStorage penuh atau diblokir peramban. */
    }
  }, [requireApproval]);

  useEffect(() => {
    function handleStorageChange(event) {
      if (event.key === STORAGE_KEYS.messages) {
        setMessages(loadStoredMessages());
      } else if (event.key === STORAGE_KEYS.requireApproval) {
        setRequireApproval(loadStoredRequireApproval());
      }
    }
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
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

  function addMessage(fields) {
    const id = generateId();
    const letter = {
      ...fields,
      id,
      letterNo: `No. ${id.slice(0, 6).toUpperCase()}`,
      status: requireApproval ? 'pending' : 'approved',
      createdAt: new Date().toISOString(),
    };
    setMessages((current) => [letter, ...current]);
    return letter;
  }

  function updateMessageStatus(id, status) {
    if (status !== 'approved' && status !== 'pending' && status !== 'hidden') return;
    setMessages((current) =>
      current.map((item) => (item.id === id ? { ...item, status } : item))
    );
  }

  function deleteMessage(id) {
    setMessages((current) => current.filter((item) => item.id !== id));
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
        {activeView === 'wall' ? (
          <WallPage
            messages={messages}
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
            requireApproval={requireApproval}
            onToggleRequireApproval={setRequireApproval}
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
