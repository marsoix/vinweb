/*
 * 123com.online — Shared client-side module
 * Calls https://data.ai-kit.net (public, no API key). No backend.
 */

const API_BASE = 'https://data.ai-kit.net';

const App = (() => {
  // ---------- Fetch wrapper with clear error classification ----------
  async function request(path, { timeoutMs = 15000 } = {}) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const res = await fetch(`${API_BASE}${path}`, {
        signal: controller.signal,
        headers: { Accept: 'application/json' },
      });

      if (!res.ok) {
        let message;
        switch (res.status) {
          case 400:
            message = 'Invalid request. Please check the VIN and try again.';
            break;
          case 404:
            message = 'No data found for this VIN.';
            break;
          case 429:
            message = 'Too many requests. Please wait a moment and try again.';
            break;
          case 502:
            message = 'The vehicle data service is not responding right now. Please try again later.';
            break;
          default:
            message = `Server error (${res.status}). Please try again later.`;
        }
        return { ok: false, status: res.status, error: message };
      }

      const data = await res.json();
      return { ok: true, data };
    } catch (err) {
      clearTimeout(timer);
      if (err.name === 'AbortError') {
        return { ok: false, error: 'The request took too long. Please try again.' };
      }
      if (!navigator.onLine) {
        return { ok: false, error: 'No internet connection. Please check your network and try again.' };
      }
      return { ok: false, error: 'Unable to reach the data service. Please try again later.' };
    } finally {
      clearTimeout(timer);
    }
  }

  // ---------- Helpers ----------
  function $ (sel, ctx = document) { return ctx.querySelector(sel); }
  function $$ (sel, ctx = document) { return Array.from(ctx.querySelectorAll(sel)); }

  function show(el) {
    if (!el) return;
    el.classList.remove('hidden');
    el.style.display = '';
  }
  function hide(el) {
    if (!el) return;
    el.classList.add('hidden');
  }

  function setError(containerId, message, code) {
    const container = $(containerId);
    if (!container) return;
    container.innerHTML = `
      <div class="error-banner">
        ${code ? `<span class="code">${code}</span>` : ''}
        ${escapeHtml(message)}
      </div>
    `;
    show(container);
  }

  function clearError(containerId) {
    const container = $(containerId);
    if (container) container.innerHTML = '';
  }

  function escapeHtml(str) {
    if (str == null) return '';
    const div = document.createElement('div');
    div.textContent = String(str);
    return div.innerHTML;
  }

  function formatMpg(n) {
    if (n == null || Number.isNaN(Number(n))) return '—';
    return Number(n).toFixed(1);
  }

  function formatMoney(n) {
    if (n == null || Number.isNaN(Number(n))) return '$0.00';
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(Number(n));
  }

  function formatInt(n) {
    if (n == null || Number.isNaN(Number(n))) return '—';
    return new Intl.NumberFormat('en-US').format(Math.round(Number(n)));
  }

  function yesNo(v) {
    return v == null || v === false ? 'No' : 'Yes';
  }

  // VIN: 3–17 alphanumeric characters (partial or complete)
  function isValidVin(vin) {
    return /^[A-Za-z0-9]{3,17}$/.test(String(vin).trim());
  }

  // Safely dig into nested objects
  function get(obj, path, def) {
    return path.split('.').reduce((acc, part) => (acc && acc[part] !== undefined ? acc[part] : def), obj);
  }

  return {
    API_BASE,
    request,
    $, $$,
    show, hide,
    setError, clearError,
    escapeHtml,
    formatMpg, formatMoney, formatInt, yesNo,
    isValidVin, get,
  };
})();
