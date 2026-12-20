/*
 * 123com.online — Safety Recalls check by VIN
 */

const RecallsPage = (() => {
  const vinInput = $('#rc-vin');
  const searchBtn = $('#rc-search');
  const resultBox = $('#rc-results');
  const errorBox = $('#rc-error');
  const loader = $('#rc-loader');
  const list = $('#rc-list');
  const empty = $('#rc-empty');
  const countEl = $('#rc-count');

  function setLoading(loading) {
    if (loader) loader.classList.toggle('hidden', !loading);
    if (searchBtn) {
      searchBtn.disabled = loading;
      searchBtn.textContent = loading ? 'Checking…' : 'Check Recalls';
    }
    App.hide(errorBox);
  }

  async function search() {
    const vin = String(vinInput.value).trim().toUpperCase();
    if (!App.isValidVin(vin)) {
      App.setError('#rc-error', 'Please enter a valid VIN (3 to 17 alphanumeric characters).', '400');
      return;
    }

    App.clearError('#rc-error');
    setLoading(true);
    App.hide(resultBox);

    try {
      const res = await App.request(`/api/v1/recalls/${vin}`);

      if (!res.ok) {
        App.setError('#rc-error', res.error || 'Unable to check recalls.', res.status ? String(res.status) : '');
        setLoading(false);
        return;
      }

      const recalls = res.data.recalls || res.data || [];
      if (!recalls || recalls.length === 0) {
        App.hide(list);
        App.show(empty);
        if (countEl) countEl.textContent = 'No safety recalls found for this VIN.';
      } else {
        App.hide(empty);
        App.show(list);
        if (countEl) countEl.textContent = `${recalls.length} safety recall(s) found.`;

        list.innerHTML = recalls.map(r => `
          <article class="recall-card">
            <div class="head">
              <div class="title">${App.escapeHtml(r.component || r.title || 'Safety Recall')}</div>
              ${r.campaignNumber || r.nhtsaCampaignNumber || r.id
                ? `<span class="campaign">${App.escapeHtml(r.campaignNumber || r.nhtsaCampaignNumber || r.id)}</span>`
                : ''}
            </div>
            <p>${App.escapeHtml(r.consequence || r.summary || 'No further details available.')}</p>
            ${r.remedy ? `<p><strong>Remedy:</strong> ${App.escapeHtml(r.remedy)}</p>` : ''}
            ${r.riskDescription ? `<p><strong>Safety risk:</strong> ${App.escapeHtml(r.riskDescription)}</p>` : ''}
            <div class="flex" style="margin-top:0.5rem; gap:1rem; font-size:0.8rem; color:var(--muted); flex-wrap:wrap;">
              <span>Manufacturer: ${App.escapeHtml(r.manufacturer || '—')}</span>
              ${r.reportReceivedDate ? `<span>Report received: ${App.escapeHtml(r.reportReceivedDate)}</span>` : ''}
              ${r.notificationDate ? `<span>Owner notification: ${App.escapeHtml(r.notificationDate)}</span>` : ''}
            </div>
          </article>
        `).join('');
      }

      App.show(resultBox);
    } catch (err) {
      App.setError('#rc-error', 'Unexpected error while checking recalls. Please try again.', '');
    } finally {
      setLoading(false);
    }
  }

  function init() {
    if (!vinInput) return;

    searchBtn.addEventListener('click', search);
    vinInput.addEventListener('keypress', (e) => { if (e.key === 'Enter') search(); });
    vinInput.addEventListener('input', (e) => {
      e.target.value = e.target.value.toUpperCase().replace(/[^A-Za-z0-9]/g, '');
      App.hide(errorBox);
    });
  }

  return { init };
})();
