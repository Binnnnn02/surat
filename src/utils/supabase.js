import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

function ensureClient() {
  if (!supabase) {
    throw new Error(
      'Konfigurasi Supabase belum lengkap. Pastikan VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY sudah diisi.'
    );
  }
  return supabase;
}

export function mapRowToMessage(row) {
  const hasSong = Boolean(row.song_title);
  return {
    id: row.id,
    letterNo: row.letter_no,
    senderName: row.sender_name || '',
    isAnonymous: Boolean(row.is_anonymous),
    message: row.message,
    status: row.status || 'approved',
    createdAt: row.created_at,
    song: hasSong
      ? {
          title: row.song_title,
          artist: row.song_artist || 'Pilihan Pengirim',
          album: row.song_album || '',
          duration: row.song_duration || '3:30',
          artworkUrl: row.song_artwork_url || '',
          previewUrl: row.song_preview_url || '',
          trackViewUrl: row.song_track_view_url || '',
        }
      : null,
  };
}

function generateLetterNo() {
  const randomPart =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().slice(0, 6).toUpperCase()
      : Math.random().toString(36).slice(2, 8).toUpperCase();
  return `No. ${randomPart}`;
}

export async function fetchMessages() {
  const client = ensureClient();
  const { data, error } = await client
    .from('messages')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) throw error;
  return (data || []).map(mapRowToMessage);
}

export async function insertMessage({ senderName, isAnonymous, message, song, status }) {
  const client = ensureClient();
  const payload = {
    letter_no: generateLetterNo(),
    sender_name: isAnonymous ? '' : senderName || '',
    is_anonymous: Boolean(isAnonymous),
    message,
    song_title: song?.title || null,
    song_artist: song?.artist || null,
    song_album: song?.album || null,
    song_duration: song?.duration || null,
    song_artwork_url: song?.artworkUrl || null,
    song_preview_url: song?.previewUrl || null,
    song_track_view_url: song?.trackViewUrl || null,
    status: status === 'pending' ? 'pending' : 'approved',
  };

  const { data, error } = await client
    .from('messages')
    .insert([payload])
    .select()
    .single();

  if (error) throw error;
  return mapRowToMessage(data);
}

export async function updateMessageStatusInDb(id, status) {
  const client = ensureClient();
  const { data, error } = await client
    .from('messages')
    .update({ status })
    .eq('id', id)
    .select()
    .single();

  if (error) throw error;
  return mapRowToMessage(data);
}

export async function deleteMessageInDb(id) {
  const client = ensureClient();
  const { error } = await client.from('messages').delete().eq('id', id);
  if (error) throw error;
}

export async function fetchRequireApproval() {
  const client = ensureClient();
  const { data, error } = await client
    .from('app_settings')
    .select('value')
    .eq('key', 'moderation')
    .maybeSingle();

  if (error) throw error;
  return Boolean(data?.value?.require_approval);
}

export async function saveRequireApproval(requireApproval) {
  const client = ensureClient();
  const { error } = await client.from('app_settings').upsert(
    {
      key: 'moderation',
      value: { require_approval: Boolean(requireApproval) },
    },
    { onConflict: 'key' }
  );

  if (error) throw error;
  return Boolean(requireApproval);
}
