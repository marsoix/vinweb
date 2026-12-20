/*
 * 123com.online — Fuel Economy Explorer
 */

const FuelEconomy = (() => {
  const makeSelect = $('#fe-make');
  const yearSelect = $('#fe-year');
  const loadBtn = $('#fe-load');
  const tableBody = $('#fe-table-body');
  const errorBox = $('#fe-error');
  const loader = $('#fe-loader');
  const searchInput = $('#fe-search');
  const tableWrap = $('#fe-table-wrap');
  const emptyState = $('#fe-empty');

  let allRecords = [];
  let sortCol = null;
  let sortDir = 'asc';

  function setLoading(loading) {
    if (loader) loader.classList.toggle('hidden', !loading);
    if (loadBtn) {
      loadBtn.disabled = loading;
      loadBtn.textContent = loading ? 'Loading…' : 'Load records';
    }
    App.hide(errorBox);
  }

  function render() {
    App.hide(tableWrap);
    App.hide(emptyState);

    let rows = [...allRecords];

    // Search filter
    const q = String(searchInput.value).trim().toLowerCase();
    if (q) {
      rows = rows.filter(r =>
        String(r.model || '').toLowerCase().includes(q) ||
        String(r.make || '').toLowerCase().includes(q)
      );
    }

    // Sort
    if (sortCol) {
      rows.sort((a, b) => {
        const av = a[sortCol] == null ? '' : a[sortCol];
        const bv = b[sortCol] == null ? '' : b[sortCol];
        const an = Number(av);
        const bn = Number(bv);
        if (!Number.isNaN(an) && !Number.isNaN(bn)) {
          return sortDir === 'asc' ? an - bn : bn - an;
        }
        const sa = String(av).toLowerCase();
        const sb = String(bv).toLowerCase();
        return sortDir === 'asc' ? sa.localeCompare(sb) : sb.localeCompare(sa);
      });
    }

    if (rows.length === 0) {
      App.show(emptyState);
      return;
    }

    tableBody.innerHTML = rows.map(r => `
      <tr>
        <td>${App.escapeHtml(r.model || '—')}</td>
        <td class="num">${App.formatInt(r.year)}</td>
        <td class="num">${App.formatMpg(r.city08 != null ? r.city08 : r.city)}</td>
        <td class="num">${App.formatMpg(r.highway08 != null ? r.highway08 : r.highway)}</td>
        <td class="num"><strong>${App.formatMpg(r.comb08 != null ? r.comb08 : r.combined)}</strong></td>
        <td class="num">${r.range != null ? App.formatInt(r.range) : '—'}</td>
        <td class="num">${r.evRange != null ? App.formatInt(r.evRange) : '—'}</td>
        <td>${App.escapeHtml(r.fuelType || '—')}</td>
      </tr>
    `).join('');

    App.show(tableWrap);
  }

  async function loadMakes() {
    const res = await App.request('/api/v1/makes');
    if (!res.ok) {
      App.setError('#fe-error', res.error || 'Unable to load makes.', res.status ? String(res.status) : '');
      return;
    }

    const makes = res.data.makes || res.data || [];
    makeSelect.innerHTML = '<option value="">Select a make</option>';
    makes.forEach((m) => {
      const name = m.name || m.make || m;
      const opt = document.createElement('option');
      opt.value = name;
      opt.textContent = name;
      makeSelect.appendChild(opt);
    });
  }

  async function loadRecords() {
    const make = makeSelect.value;
    const year = yearSelect.value;
    if (!make || !year) return;

    App.clearError('#fe-error');
    setLoading(true);
    tableBody.innerHTML = '';

    try {
      const res = await App.request(`/api/v1/fuel-economy?make=${encodeURIComponent(make)}&year=${encodeURIComponent(year)}`);
      if (!res.ok) {
        App.setError('#fe-error', res.error || 'No records found.', res.status ? String(res.status) : '');
        setLoading(false);
        return;
      }

      const raw = res.data.records || res.data.results || res.data || [];
      allRecords = Array.isArray(raw) ? raw : [];
      sortCol = null;
      sortDir = 'asc';
      render();
    } catch (err) {
      App.setError('#fe-error', 'Unexpected error loading fuel economy records.', '');
    } finally {
      setLoading(false);
    }
  }

  function init() {
    if (!makeSelect) return;

    // Year range 2010–2026
    const now = new Date().getFullYear();
    const maxYear = Math.min(now + 1, 2026);
    for (let y = maxYear; y >= 2010; y--) {
      const opt = document.createElement('option');
      opt.value = y;
      opt.textContent = y;
      yearSelect.appendChild(opt);
    }

    loadMakes();

    loadBtn.addEventListener('click', loadRecords);
    searchInput.addEventListener('input', render);

    // Sortable headers
    $$('#fe-table th.sortable').forEach((th) => {
      th.addEventListener('click', () => {
        const col = th.dataset.sort;
        if (sortCol === col) {
          sortDir = sortDir === 'asc' ? 'desc' : 'asc';
        } else {
          sortCol = col;
          sortDir = 'asc';
        }
        $$('#fe-table th').forEach((h) => h.classList.remove('sorted', 'desc'));
        th.classList.add('sorted');
        if (sortDir === 'desc') th.classList.add('desc');
        render();
      });
    });
  }

  return { init };
})();
