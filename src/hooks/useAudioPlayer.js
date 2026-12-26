import { useCallback, useEffect, useRef, useState } from 'react';
import { resolveSongPreview } from '../utils/music';

function getSongCacheKey(song) {
  if (!song || !song.title) return '';
  const title = song.title.toLowerCase().trim();
  const artist = (song.artist || '').toLowerCase().trim();
  return `${title}|${artist}`;
}

export default function useAudioPlayer() {
  const audioRef = useRef(null);
  const requestIdRef = useRef(0);
  const abortRef = useRef(null);
  const activeTrackIdRef = useRef(null);
  const activeSongKeyRef = useRef('');

  const [activeTrackId, setActiveTrackId] = useState(null);
  const [activeSong, setActiveSong] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolumeState] = useState(0.85);
  const [error, setError] = useState(null);
  const [resolvedSongs, setResolvedSongs] = useState({});

  useEffect(() => {
    activeTrackIdRef.current = activeTrackId;
  }, [activeTrackId]);

  useEffect(() => {
    activeSongKeyRef.current = getSongCacheKey(activeSong);
  }, [activeSong]);

  useEffect(() => {
    const audio = new Audio();
    audio.preload = 'metadata';
    audio.volume = 0.85;
    audioRef.current = audio;

    const handleTimeUpdate = () => setCurrentTime(audio.currentTime || 0);
    const handleLoadedMetadata = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        setDuration(audio.duration);
      }
    };
    const handleCanPlay = () => setIsLoading(false);
    const handlePlaying = () => {
      setIsPlaying(true);
      setIsLoading(false);
      setError(null);
    };
    const handlePause = () => setIsPlaying(false);
    const handleEnded = () => {
      setIsPlaying(false);
      setCurrentTime(0);
      audio.currentTime = 0;
    };
    const handleWaiting = () => setIsLoading(true);
    const handleError = () => {
      setIsPlaying(false);
      setIsLoading(false);
      if (activeTrackIdRef.current) {
        setError('Audio tidak dapat diputar. Coba buka di Spotify atau ulangi.');
      }
    };

    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('loadedmetadata', handleLoadedMetadata);
    audio.addEventListener('canplay', handleCanPlay);
    audio.addEventListener('playing', handlePlaying);
    audio.addEventListener('pause', handlePause);
    audio.addEventListener('ended', handleEnded);
    audio.addEventListener('waiting', handleWaiting);
    audio.addEventListener('error', handleError);

    return () => {
      abortRef.current?.abort();
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
      audio.removeEventListener('canplay', handleCanPlay);
      audio.removeEventListener('playing', handlePlaying);
      audio.removeEventListener('pause', handlePause);
      audio.removeEventListener('ended', handleEnded);
      audio.removeEventListener('waiting', handleWaiting);
      audio.removeEventListener('error', handleError);
    };
  }, []);

  const stop = useCallback(() => {
    abortRef.current?.abort();
    requestIdRef.current += 1;
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
    }
    setActiveTrackId(null);
    setActiveSong(null);
    setIsPlaying(false);
    setIsLoading(false);
    setCurrentTime(0);
    setDuration(0);
    setError(null);
  }, []);

  const togglePlay = useCallback(
    async (trackId, song) => {
      const audio = audioRef.current;
      if (!audio || !song || !song.title) return;

      const songKey = getSongCacheKey(song);

      // Jika lagu yang sama persis sedang aktif, cukup toggle play/pause.
      if (
        activeTrackIdRef.current === trackId &&
        activeSongKeyRef.current === songKey &&
        audio.src &&
        !error
      ) {
        if (audio.paused) {
          try {
            setIsLoading(true);
            await audio.play();
          } catch {
            setIsLoading(false);
            setIsPlaying(false);
            setError('Peramban menahan pemutaran otomatis. Tekan putar kembali.');
          }
        } else {
          audio.pause();
        }
        return;
      }

      // Batalkan pencarian lagu sebelumnya jika ada.
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      const myRequestId = ++requestIdRef.current;

      audio.pause();
      audio.currentTime = 0;
      setCurrentTime(0);
      setDuration(0);
      setError(null);
      setIsPlaying(false);
      setIsLoading(true);
      setActiveTrackId(trackId);

      const cached = resolvedSongs[songKey];
      const mergedSong = cached ? { ...cached, ...song, artworkUrl: song.artworkUrl || cached.artworkUrl, previewUrl: song.previewUrl || cached.previewUrl, trackViewUrl: song.trackViewUrl || cached.trackViewUrl, album: song.album || cached.album } : song;
      setActiveSong(mergedSong);

      try {
        const resolved = mergedSong.previewUrl
          ? mergedSong
          : await resolveSongPreview(mergedSong, { signal: controller.signal });

        if (requestIdRef.current !== myRequestId) return;

        if (!resolved || !resolved.previewUrl) {
          setIsLoading(false);
          setError('Pratinjau lagu tidak ditemukan. Kamu tetap bisa membukanya di Spotify.');
          return;
        }

        setResolvedSongs((prev) => ({ ...prev, [songKey]: resolved }));
        setActiveSong(resolved);

        audio.src = resolved.previewUrl;
        audio.volume = volume;
        audio.load();
        await audio.play();
      } catch (err) {
        if (controller.signal.aborted || requestIdRef.current !== myRequestId) return;
        setIsLoading(false);
        setIsPlaying(false);
        if (err?.name === 'NotAllowedError') {
          setError('Tekan tombol putar sekali lagi untuk memulai audio.');
        } else {
          setError('Gagal memuat pratinjau audio. Periksa koneksi internetmu.');
        }
      }
    },
    [error, resolvedSongs, volume]
  );

  const seek = useCallback((nextTimeSeconds) => {
    const audio = audioRef.current;
    if (!audio || !Number.isFinite(nextTimeSeconds)) return;
    const max = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 0;
    const clamped = Math.min(Math.max(0, nextTimeSeconds), max || nextTimeSeconds);
    audio.currentTime = clamped;
    setCurrentTime(clamped);
  }, []);

  const setVolume = useCallback((nextVolume) => {
    const clamped = Math.min(1, Math.max(0, nextVolume));
    setVolumeState(clamped);
    if (audioRef.current) {
      audioRef.current.volume = clamped;
    }
  }, []);

  const getSongWithMeta = useCallback(
    (trackId, song) => {
      if (!song) return null;
      const songKey = getSongCacheKey(song);
      const resolved = resolvedSongs[songKey];
      if (!resolved) return song;
      return {
        ...song,
        artworkUrl: song.artworkUrl || resolved.artworkUrl,
        previewUrl: song.previewUrl || resolved.previewUrl,
        trackViewUrl: song.trackViewUrl || resolved.trackViewUrl,
        album: song.album || resolved.album,
      };
    },
    [resolvedSongs]
  );

  return {
    activeTrackId,
    activeSong,
    isPlaying,
    isLoading,
    currentTime,
    duration,
    volume,
    error,
    togglePlay,
    seek,
    stop,
    setVolume,
    getSongWithMeta,
  };
}
