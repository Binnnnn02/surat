export function formatIndonesianDate(isoString) {
  try {
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) return isoString;
    return new Intl.DateTimeFormat('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(date);
  } catch {
    return isoString;
  }
}

export function formatSeconds(sec) {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const total = Math.floor(sec);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export function formatMillis(ms) {
  if (!Number.isFinite(ms) || ms <= 0) return '3:30';
  return formatSeconds(ms / 1000);
}

export function parseDurationToSeconds(durationStr = '3:30') {
  if (typeof durationStr !== 'string') return 210;
  const parts = durationStr.split(':').map(Number);
  if (parts.length === 2 && Number.isFinite(parts[0]) && Number.isFinite(parts[1])) {
    return Math.max(0, parts[0] * 60 + parts[1]);
  }
  return 210;
}

export function getExternalMusicUrl(song) {
  if (!song) return '';
  if (song.trackViewUrl) return song.trackViewUrl;
  const query = encodeURIComponent(`${song.title || ''} ${song.artist || ''}`.trim());
  return `https://open.spotify.com/search/${query}`;
}
