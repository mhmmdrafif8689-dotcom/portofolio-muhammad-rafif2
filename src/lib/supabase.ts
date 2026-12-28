import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() ?? '';
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() ?? '';

export const ADMIN_EMAIL_HINT =
  (import.meta.env.VITE_ADMIN_EMAIL as string | undefined)?.trim() ||
  'muhammadrafif2244@gmail.com';

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabaseAnonKey &&
    supabaseUrl.startsWith('https://') &&
    !supabaseUrl.includes('YOUR_SUPABASE')
);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

export const MEDIA_BUCKET = 'portfolio-media';

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const ALLOWED_AUDIO_TYPES = ['audio/mpeg', 'audio/mp3'];
const ALLOWED_CERT_TYPES = [...ALLOWED_IMAGE_TYPES, 'application/pdf'];

export type UploadFolder = 'profile' | 'projects' | 'certificates' | 'music';

function validateFile(file: File, folder: UploadFolder): string | null {
  const maxBytes = folder === 'music' ? 20 * 1024 * 1024 : 8 * 1024 * 1024;
  if (file.size > maxBytes) {
    return folder === 'music'
      ? 'MP3 file must be 20 MB or smaller.'
      : 'File must be 8 MB or smaller.';
  }
  const type = file.type.toLowerCase();
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';

  if (folder === 'music') {
    if (!ALLOWED_AUDIO_TYPES.includes(type) && ext !== 'mp3') {
      return 'Only MP3 audio files are supported.';
    }
    return null;
  }
  if (folder === 'certificates') {
    if (!ALLOWED_CERT_TYPES.includes(type) && !['jpg', 'jpeg', 'png', 'webp', 'gif', 'pdf'].includes(ext)) {
      return 'Only image files (JPG, PNG, WebP) or PDF documents are supported.';
    }
    return null;
  }
  if (!ALLOWED_IMAGE_TYPES.includes(type) && !['jpg', 'jpeg', 'png', 'webp', 'gif'].includes(ext)) {
    return 'Only JPG, PNG, WebP, or GIF images are supported.';
  }
  return null;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Failed to read file.'));
    reader.readAsDataURL(file);
  });
}

/**
 * Uploads media to Supabase Storage when configured.
 * When Supabase is not connected yet (local draft preview), returns a safe preview URL
 * so the owner can test image/MP3/PDF uploads in the browser.
 */
export async function uploadPortfolioFile(
  file: File,
  folder: UploadFolder
): Promise<{ url: string; fileType: 'image' | 'pdf' | 'audio'; storedInCloud: boolean }> {
  const error = validateFile(file, folder);
  if (error) {
    throw new Error(error);
  }

  const ext = (file.name.split('.').pop() || 'bin').toLowerCase().replace(/[^a-z0-9]/g, '');
  const isPdf = file.type === 'application/pdf' || ext === 'pdf';
  const isAudio = folder === 'music';
  const fileType = isAudio ? 'audio' : isPdf ? 'pdf' : 'image';

  if (supabase) {
    const safeName = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const { error: uploadError } = await supabase.storage
      .from(MEDIA_BUCKET)
      .upload(safeName, file, {
        cacheControl: '3600',
        upsert: false,
        contentType: file.type || (isAudio ? 'audio/mpeg' : isPdf ? 'application/pdf' : 'image/jpeg'),
      });
    if (uploadError) {
      throw new Error(uploadError.message);
    }
    const { data } = supabase.storage.from(MEDIA_BUCKET).getPublicUrl(safeName);
    return { url: data.publicUrl, fileType, storedInCloud: true };
  }

  // Local draft fallback (no cloud configured yet)
  if (isAudio) {
    // Use object URL for audio in local preview so large MP3 files don't blow localStorage quota
    return { url: URL.createObjectURL(file), fileType: 'audio', storedInCloud: false };
  }
  const dataUrl = await readFileAsDataUrl(file);
  return { url: dataUrl, fileType, storedInCloud: false };
}
