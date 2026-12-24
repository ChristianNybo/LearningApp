/**
 * Hands the backup to the phone's share sheet, or downloads it where sharing files is not
 * possible. Must run inside a tap. Returns false if the person cancelled.
 */
export async function saveBackupFile(text: string): Promise<boolean> {
  const now = new Date();
  const date = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
  // Plain text, because phones refuse to share many other file types.
  const file = new File([text], `klodser-${date}.txt`, { type: 'text/plain' });
  const isPhone = window.matchMedia('(pointer: coarse)').matches;
  if (isPhone && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return true;
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return false;
      // Sharing was refused, so fall through to a download.
    }
  }
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = file.name;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
  return true;
}

const MAX_BYTES = 5_000_000;

export async function readBackupFile(file: File): Promise<string | null> {
  if (file.size > MAX_BYTES) return null;
  try {
    return await file.text();
  } catch {
    return null;
  }
}
