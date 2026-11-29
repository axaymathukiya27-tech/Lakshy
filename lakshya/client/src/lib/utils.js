import { clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs) {
  return twMerge(clsx(inputs))
}

/**
 * Converts a Google Drive download link to a view/preview link.
 * @param {string} url - The original URL.
 * @returns {string} - The converted URL or original if not a Drive download link.
 */
export function getDriveViewUrl(url) {
  if (!url || url === '#') return '#';
  
  // Handle case where url might be an array (though unlikely from API)
  const targetUrl = Array.isArray(url) ? url[0] : url;
  if (typeof targetUrl !== 'string') return '#';

  const driveMatch = targetUrl.match(/(?:googledrive\.com\/uc\?export=download&id=|drive\.google\.com\/uc\?export=download&id=|drive\.google\.com\/file\/d\/)([a-zA-Z0-9_-]+)/);

  // If it's already a view link, return as is
  if (url.includes('/file/d/') && url.includes('/view')) return url;

  // Handle uc?export=download&id=...
  if (url.includes('drive.google.com/uc') && url.includes('id=')) {
    try {
      const urlObj = new URL(url);
      const id = urlObj.searchParams.get('id');
      if (id) {
        return `https://drive.google.com/file/d/${id}/view?usp=sharing`;
      }
    } catch (e) {
      // Fallback for malformed URLs
      const match = url.match(/[?&]id=([^&]+)/);
      if (match && match[1]) {
        return `https://drive.google.com/file/d/${match[1]}/view?usp=sharing`;
      }
    }
  }

  // Handle open?id=...
  if (url.includes('drive.google.com/open') && url.includes('id=')) {
    try {
      const urlObj = new URL(url);
      const id = urlObj.searchParams.get('id');
      if (id) {
        return `https://drive.google.com/file/d/${id}/view?usp=sharing`;
      }
    } catch (e) {
      const match = url.match(/[?&]id=([^&]+)/);
      if (match && match[1]) {
        return `https://drive.google.com/file/d/${match[1]}/view?usp=sharing`;
      }
    }
  }

  return url;
}
