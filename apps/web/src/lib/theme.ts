export const THEME_KEY = 'themePatientManagement';
const THEMES = ['light', 'dark', 'default'] as const;
export type Theme = (typeof THEMES)[number];

export const applySavedThemeScript = `try{document.documentElement.dataset.theme=localStorage.getItem('${THEME_KEY}')??'default'}catch(error){console.warn('The saved theme could not be read',error)}`;

export const readTheme = (): Theme =>
  THEMES.find((theme) => theme === document.documentElement.dataset.theme) ??
  'default';

export function applySavedTheme() {
  try {
    document.documentElement.dataset.theme =
      localStorage.getItem(THEME_KEY) ?? 'default';
  } catch (error) {
    console.warn('The saved theme could not be read', error);
  }
}

export function chooseTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch (error) {
    console.warn('The theme could not be saved', error);
  }
}

export function watchTheme(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, {
    attributeFilter: ['data-theme'],
  });
  return () => observer.disconnect();
}
