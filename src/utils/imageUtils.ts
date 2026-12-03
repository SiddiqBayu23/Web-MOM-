import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { EvidenceImage } from '../types/incident';

/**
 * Compresses an image File/Blob on the client-side using Canvas.
 * Max width: 1280px, JPEG quality: 0.82 (or PNG if transparent/small).
 */
export async function compressImage(
  file: Blob,
  maxWidth = 1280,
  quality = 0.82
): Promise<{ blob: Blob; dataUrl: string }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      let { width, height } = img;
      if (width > maxWidth) {
        height = Math.round((height * maxWidth) / width);
        width = maxWidth;
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Canvas 2D context unavailable'));
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);

      const mimeType = file.type === 'image/png' ? 'image/jpeg' : file.type || 'image/jpeg';
      canvas.toBlob(
        (blob) => {
          if (!blob) {
            reject(new Error('Image compression failed'));
            return;
          }
          const reader = new FileReader();
          reader.onloadend = () => {
            resolve({
              blob,
              dataUrl: reader.result as string,
            });
          };
          reader.readAsDataURL(blob);
        },
        mimeType,
        quality
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Failed to load image for compression'));
    };
    img.src = url;
  });
}

/**
 * Compresses and uploads an image to Supabase Storage (`incident-evidence`),
 * or falls back to a compressed Data URL if offline / Supabase not configured.
 */
export async function uploadEvidenceImage(
  file: File | Blob,
  fileName?: string
): Promise<EvidenceImage> {
  const id = crypto.randomUUID();
  const safeName = fileName || `screenshot-${Date.now()}.jpg`;
  const { blob, dataUrl } = await compressImage(file);

  if (isSupabaseConfigured && supabase && navigator.onLine) {
    try {
      const storagePath = `evidence/${Date.now()}-${id}.jpg`;
      const { error } = await supabase.storage
        .from('incident-evidence')
        .upload(storagePath, blob, {
          contentType: 'image/jpeg',
          upsert: false,
        });

      if (!error) {
        const { data: publicData } = supabase.storage
          .from('incident-evidence')
          .getPublicUrl(storagePath);

        if (publicData?.publicUrl) {
          return {
            id,
            url: publicData.publicUrl,
            name: safeName,
            storagePath,
          };
        }
      }
    } catch (err) {
      console.warn('Supabase upload failed, falling back to local dataUrl:', err);
    }
  }

  return {
    id,
    url: dataUrl,
    name: safeName,
  };
}
