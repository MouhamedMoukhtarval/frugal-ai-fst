import type { ShareTarget } from '../domain/ports.ts';

/** Web Share API + Clipboard API, with a fallback for browsers without them. */
export class BrowserShare implements ShareTarget {
  canShareNative(): boolean {
    return typeof navigator.share === 'function';
  }

  async shareNative(text: string, title: string): Promise<boolean> {
    try {
      await navigator.share({ title, text });
      return true;
    } catch {
      // AbortError: the user closed the sheet.
      return false;
    }
  }

  async copy(text: string): Promise<boolean> {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      return copyWithSelection(text);
    }
  }
}

/** Older browsers or non-secure pages: copy through a temporary text area. */
function copyWithSelection(text: string): boolean {
  const area = document.createElement('textarea');
  area.value = text;
  area.setAttribute('readonly', '');
  area.style.position = 'fixed';
  area.style.opacity = '0';
  document.body.append(area);
  area.select();
  try {
    return document.execCommand('copy');
  } catch {
    return false;
  } finally {
    area.remove();
  }
}
