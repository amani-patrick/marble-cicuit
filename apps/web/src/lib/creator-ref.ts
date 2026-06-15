const STORAGE_KEY = 'mc_creator_ref';

export function persistCreatorRef(ref: string): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(STORAGE_KEY, ref.trim().toLowerCase());
}

export function getCreatorRef(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(STORAGE_KEY);
}

export function captureCreatorRefFromUrl(): string | null {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  const ref = params.get('ref');
  if (ref) {
    persistCreatorRef(ref);
    return ref.toLowerCase();
  }
  return getCreatorRef();
}
