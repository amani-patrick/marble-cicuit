const BRAND_KEY = 'mc_brand_slug';

export function captureBrandFromUrl(): string | null {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  const brand = params.get('brand');
  if (brand) {
    localStorage.setItem(BRAND_KEY, brand);
    return brand;
  }
  return localStorage.getItem(BRAND_KEY);
}

export function getBrandSlug(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(BRAND_KEY);
}

export function applyBrandCssVars(primaryColor: string, accentColor: string) {
  if (typeof document === 'undefined') return;
  document.documentElement.style.setProperty('--accent', primaryColor);
  document.documentElement.style.setProperty('--gold', accentColor);
}
