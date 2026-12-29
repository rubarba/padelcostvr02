(function () {
  'use strict';
  const consentKey = 'padelcost-cookie-consent';
  const threshold = 10;

  async function track(key) {
    try {
      if (!window.PADEL_VIEWS_ENDPOINT || localStorage.getItem(consentKey) !== 'accepted') return null;
      const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(key));
      const id = Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('');
      const sessionKey = `padelcost-view:${id}`;
      let seen;
      try { seen = sessionStorage.getItem(sessionKey) === '1'; } catch (_) { return null; }
      const response = await fetch(`${window.PADEL_VIEWS_ENDPOINT}/v1/views/${id}`, {
        method: seen ? 'GET' : 'POST', credentials: 'omit', cache: 'no-store',
        headers: { apikey: window.PADEL_VIEWS_PUBLIC_KEY, Authorization: `Bearer ${window.PADEL_VIEWS_PUBLIC_KEY}` },
      });
      if (!response.ok) return null;
      const result = await response.json();
      if (!seen) sessionStorage.setItem(sessionKey, '1');
      const count = Number(result.views);
      return Number.isSafeInteger(count) && count >= threshold ? count : null;
    } catch (_) { return null; }
  }

  window.PadelCostViews = { track };
  document.addEventListener('DOMContentLoaded', async function () {
    const element = document.querySelector('[data-product-views]');
    if (!element) return;
    const count = await track(window.location.pathname);
    if (count === null) return;
    element.textContent = `👁 ${count.toLocaleString('pt-PT')} visualizações nos últimos 30 dias`;
    element.hidden = false;
  });
})();
