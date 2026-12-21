const K = 'pwc.results';
export const loadResults = () => { try { return JSON.parse(localStorage.getItem(K)) || []; } catch { return []; } };
export const saveResult = (r) => { try { localStorage.setItem(K, JSON.stringify([r, ...loadResults()].slice(0, 20))); } catch { /* sin almacenamiento */ } };
