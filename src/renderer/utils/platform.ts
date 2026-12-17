export function isIOS(): boolean {
  if (typeof navigator === 'undefined') {
    return false;
  }
  const ua = navigator.userAgent || '';
  if (/iPad|iPhone|iPod/i.test(ua)) {
    return true;
  }
  const platform = navigator.platform || '';
  const maxTouchPoints = typeof navigator.maxTouchPoints === 'number' ? navigator.maxTouchPoints : 0;
  return platform === 'MacIntel' && maxTouchPoints > 1;
}

export function isMacOS(): boolean {
  if (typeof navigator === 'undefined') {
    return false;
  }
  if (isIOS()) {
    return false;
  }
  const platform = navigator.platform || '';
  const ua = navigator.userAgent || '';
  return /Mac/i.test(platform) || /Macintosh|Mac OS X/i.test(ua);
}

export function isTouchDevice(): boolean {
  const hasTouchPoints =
    typeof navigator !== 'undefined' &&
    typeof navigator.maxTouchPoints === 'number' &&
    navigator.maxTouchPoints > 0;

  if (hasTouchPoints) {
    return true;
  }

  if (typeof window === 'undefined') {
    return false;
  }

  if ('ontouchstart' in window) {
    return true;
  }

  if (typeof window.matchMedia === 'function') {
    return window.matchMedia('(pointer: coarse)').matches;
  }

  return false;
}

export function getModifierSymbol(): string {
  return isMacOS() || isIOS() ? '⌘' : 'Ctrl+';
}
