const K = 'pwc.settings', DEF = { speed: 1, theme: 'auto', cryVolume: 75, musicVolume: 25, effectsVolume: 70 };
export const loadSettings = () => { try { return { ...DEF, ...JSON.parse(localStorage.getItem(K)) }; } catch { return { ...DEF }; } };
export const saveSettings = (s) => { try { localStorage.setItem(K, JSON.stringify(s)); } catch { /* sin almacenamiento */ } };
export const applyTheme = (t) => { const d = document.documentElement; if (t === 'auto') delete d.dataset.theme; else d.dataset.theme = t; };
