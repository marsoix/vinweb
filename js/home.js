/*
 * 123com.online — Home page: VIN decoder + unified profile
 */

const Home = (() => {
  const vinInput = $('#home-vin');
  const yearInput = $('#home-year');
  const searchBtn = $('#home-search');
  const resultBox = $('#home-results');
  const errorBox = $('#home-error');
  const loader = $('#home-loader');

  const exampleVins = [
    '1HGCM82633A004352',
    '1FTFW1EF5EFA60819',
    '5YJ3E1EA0JF003426',
  ];

  // ---------- UI ----------
  function setLoading(loading) {
    if (loader) loader.classList.toggle('hidden', !loading);
    if (searchBtn) {
      searchBtn.disabled = loading;
      searchBtn.textContent = loading ? 'Searching…' : 'Search VIN';
    }
    hide(errorBox);
  }

  function showSection(id) {
    $$('#home-results > section').forEach((s) => hide(s));
    const el = $(`#${id}`);
    if (el) show(el);
    show(resultBox);
  }

  // ---------- Renderers ----------
  function renderVehicle(data) {
    const v = App.get(data, 'vehicle', data);
    const epa = App.get(data, 'epa', data) || {};
    const rdw = App.get(data, 'rdw', data) || {};

    const fields = [
      { label: 'Make', value: v.make || '—' },
      { label: 'Model', value: v.model || '—' },
      { label: 'Model Year', value: v.modelYear || v.year || '—' },
      { label: 'Trim', value: v.trim || '—' },
      { label: 'Manufacturer', value: v.manufacturer || '—' },
      { label: 'Vehicle Type', value: v.vehicleType || '—' },
      { label: 'Body Class', value: v.bodyClass || '—' },
      { label: 'Doors', value: v.doors != null ? v.doors : '—' },
      { label: 'Drive Type', value: v.driveType || '—' },
      { label: 'Cylinders', value: v.engineCylinders != null ? v.engineCylinders : '—' },
      { label: 'Displacement (L)', value: v.displacementL != null ? v.displacementL : '—' },
      { label: 'Engine HP', value: v.engineHP != null ? v.engineHP : '—' },
      { label: 'Fuel Type', value: v.fuelType || '—' },
      { label: 'Electrification', value: v.electrificationLevel || '—' },
      { label: 'Plant Country', value: v.plantCountry || '—' },
    ];

    let specHtml = fields.map(f => `
      <div class="spec-item">
        <span class="label">${App.escapeHtml(f.label)}</span>
        <span class="value ${f.value === '—' ? 'na' : ''}">${App.escapeHtml(f.value)}</span>
      </div>
    `).join('');

    const attrs = v.attributes;
    if (attrs && typeof attrs === 'object') {
      Object.entries(attrs).forEach(([k, val]) => {
        specHtml += `
          <div class="spec-item">
            <span class="label">${App.escapeHtml(k)}</span>
            <span class="value">${App.escapeHtml(val)}</span>
          </div>
        `;
      });
    }

    $('#home-specs').innerHTML = specHtml;

    // Vehicle header
    $('#home-veh-title').textContent = `${v.make || ''} ${v.model || ''}`.trim() || 'Vehicle';
    $('#home-veh-sub').textContent = `${v.modelYear || v.year || ''} ${v.trim || ''}`.trim() || '';

    // EPA fuel economy block
    const city = epa.city08 != null ? epa.city08 : epa.city;
    const hwy = epa.highway08 != null ? epa.highway08 : epa.highway;
    const comb = epa.comb08 != null ? epa.comb08 : epa.combined;
    const range = epa.range != null ? epa.range : (epa.evRange || epa.rangeCity);
    const evRange = epa.evRange || epa.evRangeCity || epa.evRangeMi;

    $('#home-fuel-city').textContent = App.formatMpg(city);
    $('#home-fuel-hwy').textContent = App.formatMpg(hwy);
    $('#home-fuel-comb').textContent = App.formatMpg(comb);
    $('#home-fuel-range').textContent = range != null ? `${App.formatInt(range)} mi` : '—';
    $('#home-fuel-ev').textContent = evRange != null ? `${App.formatInt(evRange)} mi` : '—';

    const hasFuel = city != null || hwy != null || comb != null;
    showOrHide('#home-fuel-block', hasFuel);

    // Init calculator
    initCalculator(comb);

    // Attributes / enrichment
    const enrichList = [];
    if (v.electrificationLevel) enrichList.push(`Electrification: ${v.electrificationLevel}`);
    if (rdw && rdw.rdwValid !== undefined) enrichList.push(`RDW record available`);
    $('#home-enrichment').innerHTML = enrichList.length
      ? enrichList.map(e => `<li>${App.escapeHtml(e)}</li>`).join('')
      : '<li style="color:var(--muted); font-size:0.85rem;">No additional enrichment data available.</li>';
  }

  function showOrHide(sel, condition) {
    const el = $(sel);
    if (el) el.classList.toggle('hidden', !condition);
  }

  function initCalculator(comb) {
    const milesInp = $('#calc-miles');
    const priceInp = $('#calc-price');
    const btn = $('#calc-calc');
    const outCost = $('#calc-cost');
    const outGallons = $('#calc-gallons');
    const outMonthly = $('#calc-monthly');

    milesInp.value = milesInp.value || '12000';
    priceInp.value = priceInp.value || '3.50';

    function compute() {
      const miles = Number(milesInp.value) || 0;
      const price = Number(priceInp.value) || 0;
      if (!comb || miles <= 0) {
        outCost.textContent = '—';
        outGallons.textContent = '—';
        outMonthly.textContent = '—';
        return;
      }
      const gallons = miles / comb;
      const cost = gallons * price;
      outCost.textContent = App.formatMoney(cost);
      outGallons.textContent = `${App.formatInt(gallons)} gal`;
      outMonthly.textContent = App.formatMoney(cost / 12);
    }

    btn.addEventListener('click', compute);
    [milesInp, priceInp].forEach((i) => i.addEventListener('input', compute));
    compute();
  }

  function renderRecalls(recalls) {
    const container = $('#home-recalls-list');
    const empty = $('#home-recalls-empty');
    const countEl = $('#home-recalls-count');

    if (!recalls || recalls.length === 0) {
      hide(container);
      show(empty);
      if (countEl) countEl.textContent = 'No safety recalls found for this VIN.';
      return;
    }

    hide(empty);
    show(container);
    if (countEl) countEl.textContent = `${recalls.length} safety recall(s) found.`;

    container.innerHTML = recalls.map(r => `
      <article class="recall-card">
        <div class="head">
          <div class="title">${App.escapeHtml(r.component || r.title || 'Safety Recall')}</div>
          ${r.campaignNumber || r.nhtsaCampaignNumber || r.id
            ? `<span class="campaign">${App.escapeHtml(r.campaignNumber || r.nhtsaCampaignNumber || r.id)}</span>`
            : ''}
        </div>
        <p>${App.escapeHtml(r.consequence || r.summary || 'No further details available.')}</p>
        ${r.remedy ? `<p><strong>Remedy:</strong> ${App.escapeHtml(r.remedy)}</p>` : ''}
        <div class="flex" style="margin-top:0.5rem; gap:1rem; font-size:0.8rem; color:var(--muted);">
          <span>Manufacturer: ${App.escapeHtml(r.manufacturer || '—')}</span>
          ${r.reportReceivedDate ? `<span>Reported: ${App.escapeHtml(r.reportReceivedDate)}</span>` : ''}
        </div>
      </article>
    `).join('');
  }

  // ---------- Search flow ----------
  async function search() {
    const vin = String(vinInput.value).trim().toUpperCase();
    const year = String(yearInput.value).trim();

    if (!App.isValidVin(vin)) {
      App.setError('#home-error', 'Please enter a valid VIN (3 to 17 alphanumeric characters).', '400');
      return;
    }

    clearError('#home-error');
    setLoading(true);
    resultBox.classList.add('hidden');

    try {
      const modelyear = year ? `?modelyear=${year}` : '';
      const [vehRes, recRes] = await Promise.allSettled([
        App.request(`/api/v1/vin/${vin}/unified${modelyear}`),
        App.request(`/api/v1/recalls/${vin}`),
      ]);

      const veh = vehRes.status === 'fulfilled' ? vehRes.value : { ok: false, error: 'Vehicle lookup failed' };
      const rec = recRes.status === 'fulfilled' ? recRes.value : { ok: false, error: 'Recalls lookup failed' };

      if (!veh.ok) {
        App.setError('#home-error', veh.error || 'Unable to load vehicle data.', veh.status ? String(veh.status) : '');
        setLoading(false);
        return;
      }

      renderVehicle(veh.data);

      if (!rec.ok) {
        // Still show vehicle info; warn about recalls
        $('#home-recalls-list').innerHTML = `<p style="color:var(--muted); font-size:0.85rem;">Recalls could not be loaded: ${App.escapeHtml(rec.error)}</p>`;
        show($('#home-recalls-list'));
        hide($('#home-recalls-empty'));
      } else {
        renderRecalls(rec.data.recalls || rec.data || []);
      }

      showSection('home-profile');
    } catch (err) {
      App.setError('#home-error', 'Unexpected error while searching. Please try again.', '');
    } finally {
      setLoading(false);
    }
  }

  // ---------- Init ----------
  function init() {
    if (!vinInput) return;

    // Example VIN buttons
    const exampleContainer = $('#home-examples');
    if (exampleContainer) {
      exampleVins.forEach((v) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'btn btn-outline btn-sm';
        b.textContent = `Try ${v}`;
        b.addEventListener('click', () => {
          vinInput.value = v;
          yearInput.value = '';
          hide(errorBox);
        });
        exampleContainer.appendChild(b);
      });
    }

    searchBtn.addEventListener('click', search);
    vinInput.addEventListener('keypress', (e) => { if (e.key === 'Enter') search(); });
    yearInput.addEventListener('keypress', (e) => { if (e.key === 'Enter') search(); });

    // Auto-format VIN to uppercase as user types
    vinInput.addEventListener('input', (e) => {
      e.target.value = e.target.value.toUpperCase().replace(/[^A-Za-z0-9]/g, '');
      hide(errorBox);
    });
  }

  return { init };
})();
