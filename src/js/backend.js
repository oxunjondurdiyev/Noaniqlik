/* ═══════════════════════════════════════════════════════════════
   BACKEND.JS — qaysi xostda qaysi orqa tomon (Firebase → o'z server, egasi qarori 2026-12-21).
   ─────────────────────────────────────────────────────────────
   O'z serverdagi domen(lar)da — o'z API (/api/v1/…, server/), boshqa xostlarda (GitHub Pages) — Firebase.
   Ro'yxat src/ui/visits/model.js::API_HOSTS bilan bir xil (test). firebase-config.js, auth.js shundan oldin yuklanadi.
   Brauzer: window.UCBackend ('api' | 'firebase'). Node (testlar): module.exports.
═══════════════════════════════════════════════════════════════ */
(function (root) {
  'use strict';
  const API_HOSTS = ['noaniqlik.ilmstandart.com'];
  const backendFor = host => (API_HOSTS.includes(String(host || '').toLowerCase()) ? 'api' : 'firebase');
  const api = { API_HOSTS, backendFor };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root && root.document) {
    root.UCBackendInfo = api;
    root.UCBackend = backendFor(root.location && root.location.hostname);
  }
})(typeof window !== 'undefined' ? window : globalThis);
