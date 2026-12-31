import { supabase } from '../lib/supabase';
export async function uploadAvatar(file: File, userId: string): Promise<string> {
  if (!supabase) throw new Error('로그인 후 사진을 올릴 수 있어요.');
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((res, rej) => {
      const i = new Image(); i.onload = () => res(i);
      i.onerror = () => rej(new Error('이 사진은 읽을 수 없어요. 다른 사진으로 골라주세요.'));
      i.src = url;
    });
    const size = Math.min(256, img.width, img.height);
    const c = document.createElement('canvas'); c.width = c.height = size;
    const x = c.getContext('2d')!; const m = Math.min(img.width, img.height);
    x.drawImage(img, (img.width-m)/2, (img.height-m)/2, m, m, 0, 0, size, size);
    let blob = await new Promise<Blob|null>(r => c.toBlob(r, 'image/webp', 0.8));
    let ext = 'webp';
    if (!blob || blob.type !== 'image/webp') { blob = await new Promise<Blob|null>(r => c.toBlob(r, 'image/jpeg', 0.8)); ext = 'jpg'; }
    if (!blob) throw new Error('사진 변환에 실패했어요.');
    if (blob.size > 300_000) throw new Error('사진 용량이 너무 커요.');
    const path = `${userId}/avatar.${ext}`;
    const { error } = await supabase.storage.from('partner-avatars').upload(path, blob, { upsert: true, contentType: blob.type });
    if (error) throw error;
    const { data } = supabase.storage.from('partner-avatars').getPublicUrl(path);
    const avatarUrl = `${data.publicUrl}?v=${Date.now()}`;
    const { error: e2 } = await supabase.from('profiles').update({ avatar_url: avatarUrl }).eq('id', userId);
    if (e2) throw e2;
    return avatarUrl;
  } finally { URL.revokeObjectURL(url); }
}
export async function deleteAvatar(userId: string): Promise<void> {
  if (!supabase) return;
  await supabase.storage.from('partner-avatars').remove([`${userId}/avatar.webp`, `${userId}/avatar.jpg`]);
  await supabase.from('profiles').update({ avatar_url: null }).eq('id', userId);
}
