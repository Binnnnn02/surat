import { formatMillis } from './format';

const searchCache = new Map();

function normalizeText(value = '') {
  return value.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
}

function mapItunesTrack(item) {
  const artwork = item.artworkUrl100 || item.artworkUrl60 || '';
  return {
    trackId: String(item.trackId || `${item.trackName}-${item.artistName}`),
    title: item.trackName || '',
    artist: item.artistName || '',
    album: item.collectionName || '',
    artworkUrl: artwork.replace('100x100bb', '200x200bb'),
    previewUrl: item.previewUrl || '',
    trackViewUrl: item.trackViewUrl || '',
    duration: formatMillis(item.trackTimeMillis),
  };
}

async function fetchItunes(term, limit, country, signal) {
  const params = new URLSearchParams({
    term,
    media: 'music',
    entity: 'song',
    limit: String(limit),
  });
  if (country) params.set('country', country);

  const response = await fetch(`https://itunes.apple.com/search?${params.toString()}`, {
    signal,
  });
  if (!response.ok) {
    throw new Error('Gagal terhubung ke layanan lagu.');
  }
  const data = await response.json();
  return Array.isArray(data.results) ? data.results.map(mapItunesTrack) : [];
}

/**
 * Mencari lagu melalui iTunes Search API (CORS aktif, tanpa API key)
 * untuk mendapatkan pratinjau audio 30 detik yang asli.
 */
export async function searchSongs(query, { limit = 6, signal } = {}) {
  const cleaned = query.trim();
  if (cleaned.length < 2) return [];

  const cacheKey = `${cleaned.toLowerCase()}|${limit}`;
  if (searchCache.has(cacheKey)) {
    return searchCache.get(cacheKey);
  }

  let results = await fetchItunes(cleaned, limit, 'ID', signal);
  if (results.length === 0) {
    results = await fetchItunes(cleaned, limit, '', signal);
  }

  const deduped = [];
  const seen = new Set();
  for (const item of results) {
    if (!item.title) continue;
    const key = `${normalizeText(item.title)}|${normalizeText(item.artist)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    deduped.push(item);
  }

  searchCache.set(cacheKey, deduped);
  return deduped;
}

function scoreCandidate(candidate, targetTitle, targetArtist) {
  const cTitle = normalizeText(candidate.title);
  const cArtist = normalizeText(candidate.artist);
  let score = 0;

  if (candidate.previewUrl) score += 20;
  if (cTitle === targetTitle) score += 50;
  else if (cTitle.includes(targetTitle) || targetTitle.includes(cTitle)) score += 25;

  if (targetArtist) {
    if (cArtist === targetArtist) score += 40;
    else if (cArtist.includes(targetArtist) || targetArtist.includes(cArtist)) score += 20;
  }

  return score;
}

/**
 * Mencari previewUrl dan metadata untuk sebuah lagu yang belum memiliki tautan audio.
 */
export async function resolveSongPreview(song, { signal } = {}) {
  if (!song || !song.title) return null;
  if (song.previewUrl) return song;

  const query = `${song.title} ${song.artist || ''}`.trim();
  const candidates = await searchSongs(query, { limit: 8, signal });
  if (candidates.length === 0) return null;

  const targetTitle = normalizeText(song.title);
  const targetArtist = normalizeText(song.artist || '');

  const ranked = [...candidates].sort(
    (a, b) => scoreCandidate(b, targetTitle, targetArtist) - scoreCandidate(a, targetTitle, targetArtist)
  );

  const best = ranked.find((item) => Boolean(item.previewUrl)) || ranked[0];
  if (!best) return null;

  return {
    ...song,
    artworkUrl: song.artworkUrl || best.artworkUrl,
    previewUrl: best.previewUrl,
    trackViewUrl: song.trackViewUrl || best.trackViewUrl,
    album: song.album || best.album,
    duration: song.duration || best.duration,
  };
}
