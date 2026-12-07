const ENDPOINTS = {
  combined: {
    url: 'https://publicreporting.cftc.gov/resource/kh3c-gbw2.json',
    label: 'Disaggregated Combined (Futures + Opzioni)'
  },
  futures: {
    url: 'https://publicreporting.cftc.gov/resource/72hh-3qpy.json',
    label: 'Disaggregated Only (Solo Futures)'
  }
};

const CACHE_TTL_MS = 1000 * 60 * 60 * 12;

const SECTORS = [
  {
    id: 'energia',
    name: 'Energia',
    icon: '🛢️',
    desc: 'Petrolio WTI, Gas Naturale, Benzina, Gasolio',
    items: [
      { code: '067651', name: 'Petrolio WTI (NYMEX)', ticker: 'CL' },
      { code: '023651', name: 'Gas Naturale (Henry Hub)', ticker: 'NG' },
      { code: '111659', name: 'Benzina RBOB (NYMEX)', ticker: 'RB' },
      { code: '022651', name: 'Gasolio / ULSD (NYMEX)', ticker: 'HO' }
    ]
  },
  {
    id: 'metalli',
    name: 'Metalli',
    icon: '🥇',
    desc: 'Oro, Argento, Rame, Platino, Palladio',
    items: [
      { code: '088691', name: 'Oro (COMEX)', ticker: 'GC' },
      { code: '084691', name: 'Argento (COMEX)', ticker: 'SI' },
      { code: '085692', name: 'Rame High Grade (COMEX)', ticker: 'HG' },
      { code: '076651', name: 'Platino (NYMEX)', ticker: 'PL' },
      { code: '075651', name: 'Palladio (NYMEX)', ticker: 'PA' }
    ]
  },
  {
    id: 'granaglie',
    name: 'Granaglie & Semi',
    icon: '🌾',
    desc: 'Mais, Grano Chicago, Soia, Olio e Farina di Soia',
    items: [
      { code: '002602', name: 'Mais / Corn (CBOT)', ticker: 'ZC' },
      { code: '001602', name: 'Grano SRW (CBOT)', ticker: 'ZW' },
      { code: '005602', name: 'Soia / Soybeans (CBOT)', ticker: 'ZS' },
      { code: '007601', name: 'Olio di Soia (CBOT)', ticker: 'ZL' },
      { code: '026603', name: 'Farina di Soia (CBOT)', ticker: 'ZM' }
    ]
  },
  {
    id: 'softs',
    name: 'Softs (Coloniali)',
    icon: '☕',
    desc: 'Caffè Arabica, Cacao, Zucchero #11, Cotone, Succo Arancia',
    items: [
      { code: '083731', name: 'Caffè Arabica (ICE)', ticker: 'KC' },
      { code: '073732', name: 'Cacao (ICE)', ticker: 'CC' },
      { code: '080732', name: 'Zucchero #11 (ICE)', ticker: 'SB' },
      { code: '033661', name: 'Cotone #2 (ICE)', ticker: 'CT' },
      { code: '040701', name: 'Succo d\'Arancia FCOJ (ICE)', ticker: 'OJ' }
    ]
  },
  {
    id: 'carni',
    name: 'Carni (Livestock)',
    icon: '🐄',
    desc: 'Bovini Vivi, Bovini da Ristallo, Suini Magri',
    items: [
      { code: '057642', name: 'Bovini Vivi / Live Cattle (CME)', ticker: 'LE' },
      { code: '061641', name: 'Bovini da Ristallo / Feeder (CME)', ticker: 'GF' },
      { code: '054642', name: 'Suini Magri / Lean Hogs (CME)', ticker: 'HE' }
    ]
  }
];

let currentDataset = 'combined';
let activeCommodity = null;
let deferredPrompt = null;

// --- SINTETIZZATORE AUDIO 80s (FGTH-STYLE) ---
let audioCtx = null;
let synthTimer = null;
let isPlayingSynth = false;
let stepIndex = 0;

function toggleSynth80s() {
  const btn = document.getElementById('soundToggleBtn');
  if (!isPlayingSynth) {
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!audioCtx) audioCtx = new AudioContextClass();
      if (audioCtx.state === 'suspended') audioCtx.resume();

      isPlayingSynth = true;
      btn.textContent = '🎵 Synth 80s: ON';
      btn.classList.add('btn-sound-on');
      stepIndex = 0;
      playSynthStep();
      synthTimer = setInterval(playSynthStep, 135);
    } catch (e) {
      alert('Audio non supportato da questo browser.');
    }
  } else {
    isPlayingSynth = false;
    clearInterval(synthTimer);
    synthTimer = null;
    btn.textContent = '🎵 Synth 80s: OFF';
    btn.classList.remove('btn-sound-on');
  }
}

function playSynthStep() {
  if (!audioCtx || !isPlayingSynth) return;
  const now = audioCtx.currentTime;

  // Sequenza basso pulsante stile Frankie Goes to Hollywood (Relax / Two Tribes vibe)
  const bassNotes = [73.42, 73.42, 146.83, 73.42, 87.31, 87.31, 98.00, 110.00];
  const arpNotes  = [293.66, 349.23, 440.00, 523.25, 440.00, 349.23, 329.63, 293.66];

  const bassFreq = bassNotes[stepIndex % bassNotes.length];
  const arpFreq = arpNotes[stepIndex % arpNotes.length];

  // Bassline sawtooth filtrato
  const oscBass = audioCtx.createOscillator();
  const filterBass = audioCtx.createBiquadFilter();
  const gainBass = audioCtx.createGain();
  oscBass.type = 'sawtooth';
  oscBass.frequency.setValueAtTime(bassFreq, now);
  filterBass.type = 'lowpass';
  filterBass.frequency.setValueAtTime(420, now);
  filterBass.frequency.exponentialRampToValueAtTime(110, now + 0.12);
  gainBass.gain.setValueAtTime(0.16, now);
  gainBass.gain.exponentialRampToValueAtTime(0.001, now + 0.125);
  oscBass.connect(filterBass);
  filterBass.connect(gainBass);
  gainBass.connect(audioCtx.destination);
  oscBass.start(now);
  oscBass.stop(now + 0.13);

  // Arpeggio synth cristallino ogni 2 step
  if (stepIndex % 2 === 0) {
    const oscArp = audioCtx.createOscillator();
    const gainArp = audioCtx.createGain();
    oscArp.type = 'square';
    oscArp.frequency.setValueAtTime(arpFreq, now);
    gainArp.gain.setValueAtTime(0.045, now);
    gainArp.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    oscArp.connect(gainArp);
    gainArp.connect(audioCtx.destination);
    oscArp.start(now);
    oscArp.stop(now + 0.23);
  }

  // Cassa elettronica 4/4 ogni 4 step
  if (stepIndex % 4 === 0) {
    const oscKick = audioCtx.createOscillator();
    const gainKick = audioCtx.createGain();
    oscKick.type = 'sine';
    oscKick.frequency.setValueAtTime(135, now);
    oscKick.frequency.exponentialRampToValueAtTime(38, now + 0.11);
    gainKick.gain.setValueAtTime(0.24, now);
    gainKick.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    oscKick.connect(gainKick);
    gainKick.connect(audioCtx.destination);
    oscKick.start(now);
    oscKick.stop(now + 0.13);
  }

  stepIndex++;
}

// --- ESPORTAZIONE PDF ---
function exportPdfReport() {
  const printDateEl = document.getElementById('printDate');
  if (printDateEl) {
    printDateEl.textContent = new Date().toLocaleDateString('it-IT', {
      day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit'
    });
  }
  window.print();
}

// --- INIZIALIZZAZIONE EVENTI ---
document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('brandHomeBtn').addEventListener('click', goHome);
  document.getElementById('soundToggleBtn').addEventListener('click', toggleSynth80s);
  document.getElementById('pdfTopBtn').addEventListener('click', exportPdfReport);

  const dsSelect = document.getElementById('datasetSelect');
  dsSelect.addEventListener('change', (e) => {
    currentDataset = e.target.value;
    if (activeCommodity) {
      openCommodity(activeCommodity.code, activeCommodity.name, activeCommodity.sectorId, false);
    }
  });

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    document.getElementById('installBtn').classList.remove('hidden');
  });

  document.getElementById('installBtn').addEventListener('click', async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    deferredPrompt = null;
    document.getElementById('installBtn').classList.add('hidden');
  });

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }

  goHome();
});

// --- NAVIGAZIONE ---
function goHome() {
  activeCommodity = null;
  renderBreadcrumb([{ label: '🏠 Settori', action: () => goHome() }]);
  const view = document.getElementById('appView');
  view.innerHTML = `
    <h2 style="font-size:1.25rem; margin-bottom:6px;">Seleziona un Settore</h2>
    <p style="color:var(--muted); font-size:0.9rem; margin-bottom:14px;">
      Dataset attivo: <strong style="color:var(--accent);">${ENDPOINTS[currentDataset].label}</strong>. Scegli un settore o cerca un contratto nel database CFTC.
    </p>
    <div class="grid-sectors" id="sectorsGrid"></div>

    <div class="search-box">
      <div style="font-weight:700; font-size:1rem;">🔍 Esplora l'intero database CFTC Disaggregated</div>
      <p style="color:var(--muted); font-size:0.85rem; margin-top:4px;">Cerca per nome inglese o codice CFTC (es. <em>OATS, LUMBER, MILK, COBALT, BRENT</em>).</p>
      <div class="search-row">
        <input type="text" id="cftcSearchInput" placeholder="Es. LUMBER oppure 075651..." />
        <button type="button" id="cftcSearchBtn" class="btn btn-primary">Cerca nel Database</button>
      </div>
      <div id="searchResults" style="margin-top:14px;"></div>
    </div>
  `;

  const grid = document.getElementById('sectorsGrid');
  SECTORS.forEach(s => {
    const card = document.createElement('div');
    card.className = 'card card-clickable';
    card.innerHTML = `
      <div class="sector-icon">${s.icon}</div>
      <div class="sector-title">${s.name}</div>
      <div class="sector-sub">${s.desc}</div>
    `;
    card.addEventListener('click', () => openSector(s.id));
    grid.appendChild(card);
  });

  document.getElementById('cftcSearchBtn').addEventListener('click', searchCftcContracts);
  document.getElementById('cftcSearchInput').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') searchCftcContracts();
  });
}

function openSector(sectorId) {
  activeCommodity = null;
  const sector = SECTORS.find(s => s.id === sectorId);
  if (!sector) return goHome();

  renderBreadcrumb([
    { label: '🏠 Settori', action: () => goHome() },
    { label: `${sector.icon} ${sector.name}`, action: () => openSector(sector.id) }
  ]);

  const view = document.getElementById('appView');
  view.innerHTML = `
    <h2 style="font-size:1.25rem; margin-bottom:6px;">${sector.icon} ${sector.name}</h2>
    <p style="color:var(--muted); font-size:0.9rem; margin-bottom:16px;">Seleziona una commodity per scaricare e analizzare gli ultimi 3 anni di dati (${ENDPOINTS[currentDataset].label}).</p>
    <div class="grid-sectors" id="commoditiesGrid"></div>
  `;

  const grid = document.getElementById('commoditiesGrid');
  sector.items.forEach(item => {
    const card = document.createElement('div');
    card.className = 'card card-clickable';
    card.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
        <span style="font-weight:700; font-size:1.05rem;">${item.name}</span>
        <span class="badge-ticker">${item.ticker}</span>
      </div>
      <div class="sector-sub">Codice CFTC: <strong>${item.code}</strong></div>
    `;
    card.addEventListener('click', () => openCommodity(item.code, item.name, sector.id));
    grid.appendChild(card);
  });
}

async function searchCftcContracts() {
  const query = document.getElementById('cftcSearchInput').value.trim().toUpperCase();
  const resDiv = document.getElementById('searchResults');
  if (query.length < 2) {
    resDiv.innerHTML = `<div style="color:var(--amber); font-size:0.85rem;">Inserisci almeno 2 caratteri.</div>`;
    return;
  }
  resDiv.innerHTML = `<div style="color:var(--accent); font-size:0.9rem;">Ricerca contratti CFTC in corso...</div>`;
  try {
    const baseUrl = ENDPOINTS[currentDataset].url;
    const whereClause = encodeURIComponent(`upper(market_and_exchange_names) like '%${query}%' OR cftc_contract_market_code like '%${query}%'`);
    const url = `${baseUrl}?$select=cftc_contract_market_code,market_and_exchange_names&$where=${whereClause}&$group=cftc_contract_market_code,market_and_exchange_names&$limit=25`;
    const resp = await fetch(url);
    if (!resp.ok) throw new Error('Errore connessione API CFTC');
    const data = await resp.json();
    if (!data.length) {
      resDiv.innerHTML = `<div style="color:var(--muted); font-size:0.9rem;">Nessun contratto trovato per "${query}".</div>`;
      return;
    }
    resDiv.innerHTML = `<div class="grid-sectors" id="searchGrid"></div>`;
    const grid = document.getElementById('searchGrid');
    data.forEach(d => {
      const card = document.createElement('div');
      card.className = 'card card-clickable';
      card.innerHTML = `
        <div style="font-weight:700; font-size:0.92rem; margin-bottom:4px;">${d.market_and_exchange_names}</div>
        <div class="sector-sub">Codice CFTC: <strong>${d.cftc_contract_market_code}</strong></div>
      `;
      card.addEventListener('click', () => openCommodity(d.cftc_contract_market_code, d.market_and_exchange_names, ''));
      grid.appendChild(card);
    });
  } catch (err) {
    resDiv.innerHTML = `<div class="error-box">Impossibile contattare il server CFTC: ${err.message}</div>`;
  }
}

async function openCommodity(code, name, sectorId, forceRefresh = false) {
  activeCommodity = { code, name, sectorId };
  const crumbs = [{ label: '🏠 Settori', action: () => goHome() }];
  if (sectorId) {
    const sec = SECTORS.find(s => s.id === sectorId);
    if (sec) crumbs.push({ label: `${sec.icon} ${sec.name}`, action: () => openSector(sec.id) });
  }
  crumbs.push({ label: name, action: null });
  renderBreadcrumb(crumbs);

  const view = document.getElementById('appView');
  view.innerHTML = `<div class="loader">⏳ Scaricamento dati ufficiali CFTC (${ENDPOINTS[currentDataset].label}) per ${name}...</div>`;

  try {
    const rows = await fetchCommodityData(code, currentDataset, forceRefresh);
    if (!rows || rows.length < 15) {
      throw new Error('Storico insufficiente o contratto non presente nel dataset selezionato.');
    }
    renderAnalysisReport(code, name, sectorId, rows);
  } catch (err) {
    view.innerHTML = `
      <div class="error-box">
        <strong>Errore nel caricamento dati:</strong> ${err.message}
        <div style="margin-top:10px;"><button type="button" class="btn" id="errBackBtn">Torna ai Settori</button></div>
      </div>
    `;
    document.getElementById('errBackBtn').addEventListener('click', goHome);
  }
}

async function fetchCommodityData(code, datasetKey, forceRefresh) {
  const cacheKey = `tradedome_${datasetKey}_${code}`;
  if (!forceRefresh) {
    const cachedRaw = localStorage.getItem(cacheKey);
    if (cachedRaw) {
      const cached = JSON.parse(cachedRaw);
      if (Date.now() - cached.timestamp < CACHE_TTL_MS && cached.data && cached.data.length > 0) {
        return cached.data;
      }
    }
  }
  const baseUrl = ENDPOINTS[datasetKey].url;
  const where = encodeURIComponent(`cftc_contract_market_code='${code}'`);
  const order = encodeURIComponent(`report_date_as_yyyy_mm_dd DESC`);
  const url = `${baseUrl}?$where=${where}&$order=${order}&$limit=160`;
  const resp = await fetch(url);
  if (!resp.ok) throw new Error(`HTTP ${resp.status} dal server CFTC`);
  const raw = await resp.json();

  const parsed = raw.map(r => {
    const mmLong = num(r.m_money_positions_long_all);
    const mmShort = num(r.m_money_positions_short_all);
    const prodLong = num(r.prod_merc_positions_long);
    const prodShort = num(r.prod_merc_positions_short);
    const swapLong = num(r.swap_positions_long_all);
    const swapShort = num(r.swap__positions_short_all || r.swap_positions_short_all);
    const otherLong = num(r.other_rept_positions_long);
    const otherShort = num(r.other_rept_positions_short);
    const oi = num(r.open_interest_all);
    const dateStr = (r.report_date_as_yyyy_mm_dd || '').slice(0, 10);

    return {
      date: dateStr,
      oi,
      mmLong, mmShort, mmNet: mmLong - mmShort,
      prodLong, prodShort, prodNet: prodLong - prodShort,
      swapLong, swapShort, swapNet: swapLong - swapShort,
      commLong: prodLong + swapLong,
      commShort: prodShort + swapShort,
      commNet: (prodLong - prodShort) + (swapLong - swapShort),
      otherLong, otherShort, otherNet: otherLong - otherShort
    };
  }).filter(x => x.date && x.oi > 0);

  localStorage.setItem(cacheKey, JSON.stringify({ timestamp: Date.now(), data: parsed }));
  return parsed;
}

function renderAnalysisReport(code, name, sectorId, rows) {
  const cur = rows[0];
  const w1 = rows[1] || cur;
  const w4 = rows[4] || rows[rows.length - 1];
  const w13 = rows[13] || rows[rows.length - 1];

  const slice3Y = rows.slice(0, 156);
  const mmNets = slice3Y.map(r => r.mmNet);
  const mmMin = Math.min(...mmNets);
  const mmMax = Math.max(...mmNets);
  const cotIndex = mmMax === mmMin ? 50 : ((cur.mmNet - mmMin) / (mmMax - mmMin)) * 100;

  const crowdingPct = (cur.mmNet / cur.oi) * 100;
  const absCrowding = Math.abs(crowdingPct);

  const dLong = cur.mmLong - w1.mmLong;
  const dShort = cur.mmShort - w1.mmShort;
  const dNet = cur.mmNet - w1.mmNet;
  let flowQuality = 'Neutrale / Misto';
  let flowDetail = `Variazione Long: ${fmtSigned(dLong)}, Variazione Short: ${fmtSigned(dShort)}.`;
  if (dNet > 0) {
    if (dLong > Math.abs(dShort)) {
      flowQuality = 'Bullish Reale (Nuovi Acquisti)';
      flowDetail = `L'aumento netto (${fmtSigned(dNet)}) è guidato dall'apertura di nuovi contratti Long (${fmtSigned(dLong)}) più che dalle chiusure Short (${fmtSigned(dShort)}).`;
    } else {
      flowQuality = 'Short Covering (Ricoperture)';
      flowDetail = `L'aumento netto (${fmtSigned(dNet)}) deriva principalmente dalla chiusura di posizioni Short (${fmtSigned(dShort)}) anziché da nuova liquidità Long.`;
    }
  } else if (dNet < 0) {
    if (dShort > Math.abs(dLong)) {
      flowQuality = 'Bearish Reale (Nuove Vendite)';
      flowDetail = `Il calo netto (${fmtSigned(dNet)}) è alimentato dall'apertura di nuovi Short (${fmtSigned(dShort)}). Pressione ribassista attiva.`;
    } else {
      flowQuality = 'Long Liquidation (Prese di Profitto)';
      flowDetail = `Il calo netto (${fmtSigned(dNet)}) è causato dalla chiusura di posizioni Long esistenti (${fmtSigned(dLong)}).`;
    }
  }

  const lsRatio = cur.mmShort > 0 ? (cur.mmLong / cur.mmShort) : cur.mmLong;
  const avgLsRatio = slice3Y.reduce((acc, r) => acc + (r.mmShort > 0 ? r.mmLong / r.mmShort : 1), 0) / slice3Y.length;

  const v1 = cur.mmNet - w1.mmNet;
  const v4 = cur.mmNet - w4.mmNet;
  const v13 = cur.mmNet - w13.mmNet;
  const s1 = Math.sign(v1), s4 = Math.sign(v4), s13 = Math.sign(v13);

  let alignmentTitle = 'Transizione / Divergenza di Breve';
  let alignmentDesc = `Flussi misti sui tre orizzonti (1W: ${fmtSigned(v1)}, 4W: ${fmtSigned(v4)}, 13W: ${fmtSigned(v13)}).`;
  if (s1 > 0 && s4 > 0 && s13 > 0) {
    alignmentTitle = 'Trend Rialzista Allineato (+ / + / +)';
    alignmentDesc = 'Accumulazione costante dei fondi su tutti e tre gli orizzonti temporali (settimanale, mensile e trimestrale).';
  } else if (s1 < 0 && s4 < 0 && s13 < 0) {
    alignmentTitle = 'Trend Ribassista Allineato (- / - / -)';
    alignmentDesc = 'Distribuzione e pressione in vendita coerente su 1W, 4W e 13W.';
  } else if (s1 > 0 && s4 > 0 && s13 < 0) {
    alignmentTitle = 'Accumulazione Silenziosa (+ / + / -)';
    alignmentDesc = 'Dopo un trimestre debole, i flussi settimanali e mensili sono tornati positivi.';
  } else if (s1 < 0 && s4 > 0 && s13 > 0) {
    alignmentTitle = 'Possibile Esaurimento / Pullback (- / + / +)';
    alignmentDesc = 'Trend trimestrale e mensile positivi, ma l\'ultima settimana registra prese di profitto.';
  }

  const checklist = buildOperationalChecklist(cotIndex, absCrowding, v1, v4, cur.oi);
  const quarters = buildQuarterlyTable(slice3Y);

  const view = document.getElementById('appView');
  view.innerHTML = `
    <div class="meta-bar">
      <div>
        <h2 style="font-size:1.25rem; margin-bottom:2px;">${name}</h2>
        <div style="font-size:0.85rem; color:var(--muted);">
          Dataset: <strong>${ENDPOINTS[currentDataset].label}</strong> • Codice CFTC: <strong>${code}</strong> • Report del <strong>${cur.date}</strong> • Open Interest: <strong>${fmt(cur.oi)}</strong> (${fmtPct(cur.oi, w1.oi)} vs 1W)
        </div>
      </div>
      <div class="action-group">
        <button type="button" id="refreshReportBtn" class="btn">🔄 Aggiorna Dati</button>
        <button type="button" id="printReportBtn" class="btn btn-pdf">📄 Esporta PDF</button>
      </div>
    </div>

    <div class="section-title">1. Riepilogo Posizioni Nette e Variazioni (1W – 4W – 13W)</div>
    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Categoria Operatori</th>
            <th>Long</th>
            <th>Short</th>
            <th>Net Position</th>
            <th>Var. 1W</th>
            <th>Var. 4W</th>
            <th>Var. 13W</th>
          </tr>
        </thead>
        <tbody>
          ${renderOperatorRow('Managed Money (Fondi)', cur.mmLong, cur.mmShort, cur.mmNet, w1.mmNet, w4.mmNet, w13.mmNet)}
          ${renderOperatorRow('Producer / Merchant', cur.prodLong, cur.prodShort, cur.prodNet, w1.prodNet, w4.prodNet, w13.prodNet)}
          ${renderOperatorRow('Swap Dealers', cur.swapLong, cur.swapShort, cur.swapNet, w1.swapNet, w4.swapNet, w13.swapNet)}
          ${renderOperatorRow('Totale Commercial (Prod+Swap)', cur.commLong, cur.commShort, cur.commNet, w1.commNet, w4.commNet, w13.commNet, true)}
          ${renderOperatorRow('Other Reportables', cur.otherLong, cur.otherShort, cur.otherNet, w1.otherNet, w4.otherNet, w13.otherNet)}
        </tbody>
      </table>
    </div>

    <div class="section-title">2. Confronto Trimestrale Storico (Ultimi 3 Anni – Medie Settimanali)</div>
    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Trimestre</th>
            <th>Report nel Trim.</th>
            <th>Media Net Managed Money</th>
            <th>Media Net Tot. Commercial</th>
            <th>Media Open Interest</th>
            <th>Regime Trimestrale</th>
          </tr>
        </thead>
        <tbody>
          ${quarters.map((q, idx) => `
            <tr style="${idx === 0 ? 'background:rgba(56, 189, 248, 0.08); font-weight:600;' : ''}">
              <td>${q.label} ${idx === 0 ? '(In corso)' : ''}</td>
              <td>${q.count} sett.</td>
              <td class="${q.avgMm >= 0 ? 'pos' : 'neg'}">${fmtSigned(Math.round(q.avgMm))}</td>
              <td class="${q.avgComm >= 0 ? 'pos' : 'neg'}">${fmtSigned(Math.round(q.avgComm))}</td>
              <td>${fmt(Math.round(q.avgOi))}</td>
              <td>${q.regime}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>

    <div class="section-title">3. Andamento Storico 3 Anni (Managed Money vs Totale Commercial)</div>
    <div class="chart-box">
      <div class="chart-legend">
        <span><span class="legend-dot" style="background:#38bdf8;"></span>Managed Money (Net)</span>
        <span><span class="legend-dot" style="background:#f59e0b;"></span>Totale Commercial (Net)</span>
      </div>
      <div id="svgChartContainer"></div>
    </div>

    <div class="section-title">4. Analisi Istituzionale Avanzata (5 Metriche)</div>
    <div class="metrics-grid">
      <div class="metric-card">
        <div class="metric-label">COT Index (156 Settimane)</div>
        <div class="metric-value ${cotIndex > 80 ? 'neg' : cotIndex < 20 ? 'pos' : ''}">${cotIndex.toFixed(1)}%</div>
        <div class="progress-bar"><div class="progress-fill" style="width:${cotIndex}%; background:${cotIndex > 80 ? 'var(--red)' : cotIndex < 20 ? 'var(--green)' : 'var(--accent)'};"></div></div>
        <div class="metric-desc">${cotIndex > 80 ? 'Fascia Ipercomprato (>80%). Rischio esaurimento trend.' : cotIndex < 20 ? 'Fascia Ipervenduto (<20%). Possibile accumulazione contrarian.' : 'Posizionamento intermedio rispetto agli estremi triennali.'}</div>
      </div>

      <div class="metric-card">
        <div class="metric-label">Indice di Affollamento (Crowding)</div>
        <div class="metric-value ${absCrowding > 30 ? 'neu' : ''}">${crowdingPct.toFixed(1)}% dell'OI</div>
        <div class="metric-desc">I Managed Money detengono una posizione netta pari al <strong>${absCrowding.toFixed(1)}%</strong> dell'intero Open Interest (${absCrowding > 30 ? 'Mercato molto affollato' : 'Esposizione equilibrata'}).</div>
      </div>

      <div class="metric-card">
        <div class="metric-label">Qualità del Movimento (1W)</div>
        <div class="metric-value" style="font-size:1.05rem;">${flowQuality}</div>
        <div class="metric-desc">${flowDetail}</div>
      </div>

      <div class="metric-card">
        <div class="metric-label">Radar Asimmetria (Long / Short Ratio)</div>
        <div class="metric-value">${lsRatio.toFixed(2)}x <span style="font-size:0.8rem; color:var(--muted); font-weight:400;">(Media 3Y: ${avgLsRatio.toFixed(2)}x)</span></div>
        <div class="metric-desc">Rapporto tra contratti Long (${fmt(cur.mmLong)}) e Short (${fmt(cur.mmShort)}) dei fondi speculativi.</div>
      </div>

      <div class="metric-card" style="grid-column: 1 / -1;">
        <div class="metric-label">Allineamento Multi-Orizzonte (1W – 4W – 13W)</div>
        <div class="metric-value" style="font-size:1.08rem;">${alignmentTitle}</div>
        <div class="metric-desc">${alignmentDesc}</div>
      </div>
    </div>

    <div class="section-title">5. Checklist Operativa Strutturata</div>
    <div class="checklist-box">
      <div class="checklist-item">
        <strong>Regime di Mercato & Affidabilità</strong>
        <div>${checklist.regime} — Affidabilità segnale: <strong>${checklist.confidence}</strong></div>
      </div>
      <div class="checklist-item">
        <strong>Scenario Primario (1–3 Settimane)</strong>
        <div>${checklist.scenario}</div>
      </div>
      <div class="checklist-item">
        <strong>Indicazione di Trading</strong>
        <div>${checklist.action}</div>
      </div>
      <div class="checklist-item">
        <strong>Trigger di Invalidazione</strong>
        <div>${checklist.invalidation}</div>
      </div>
    </div>
  `;

  document.getElementById('refreshReportBtn').addEventListener('click', () => openCommodity(code, name, sectorId, true));
  document.getElementById('printReportBtn').addEventListener('click', exportPdfReport);
  renderNativeSvgChart(slice3Y);
}

function renderOperatorRow(label, longVal, shortVal, net, net1w, net4w, net13w, highlight = false) {
  const d1 = net - net1w;
  const d4 = net - net4w;
  const d13 = net - net13w;
  return `
    <tr style="${highlight ? 'background:rgba(255,255,255,0.03); font-weight:600;' : ''}">
      <td>${label}</td>
      <td>${fmt(longVal)}</td>
      <td>${fmt(shortVal)}</td>
      <td class="${net >= 0 ? 'pos' : 'neg'}">${fmtSigned(net)}</td>
      <td class="${d1 >= 0 ? 'pos' : 'neg'}">${fmtSigned(d1)}</td>
      <td class="${d4 >= 0 ? 'pos' : 'neg'}">${fmtSigned(d4)}</td>
      <td class="${d13 >= 0 ? 'pos' : 'neg'}">${fmtSigned(d13)}</td>
    </tr>
  `;
}

function buildQuarterlyTable(rows) {
  const map = new Map();
  rows.forEach(r => {
    const [y, m] = r.date.split('-').map(Number);
    const q = Math.ceil(m / 3);
    const key = `${y}-Q${q}`;
    if (!map.has(key)) map.set(key, { label: `Q${q} ${y}`, count: 0, sumMm: 0, sumComm: 0, sumOi: 0 });
    const item = map.get(key);
    item.count++;
    item.sumMm += r.mmNet;
    item.sumComm += r.commNet;
    item.sumOi += r.oi;
  });

  return Array.from(map.values()).map(q => {
    const avgMm = q.sumMm / q.count;
    const avgComm = q.sumComm / q.count;
    const avgOi = q.sumOi / q.count;
    const ratio = avgMm / avgOi;
    let regime = 'Neutrale / Equilibrio';
    if (ratio > 0.25) regime = 'Eccesso Rialzista';
    else if (ratio > 0.08) regime = 'Accumulazione / Rialzista';
    else if (ratio < -0.15) regime = 'Ipervenduto / Ribassista';
    else if (ratio < -0.04) regime = 'Distribuzione / Debolezza';
    return { ...q, avgMm, avgComm, avgOi, regime };
  });
}

function buildOperationalChecklist(cotIdx, absCrowding, v1, v4, oi) {
  if (cotIdx >= 82) {
    return {
      regime: 'Trend Rialzista Maturo / Zona di Ipercomprato Estremo',
      confidence: absCrowding > 25 ? 'Alta' : 'Media',
      scenario: 'I fondi speculativi sono vicini ai massimi triennali mentre i Commercial assorbono la domanda con coperture short elevate. Alta probabilità di consolidamento o ritracciamento tecnico.',
      action: 'Evitare nuovi acquisti Long sulla forza; gestire eventuali posizioni rialziste con trailing stop. Valutare setup contrarian Short solo alla prima chiusura settimanale con flusso 1W negativo dei Managed Money.',
      invalidation: `Ulteriore espansione dell'Open Interest oltre ${fmt(Math.round(oi * 1.06))} contratti accompagnata da nuovi acquisti netti dei fondi superiori a +15.000 contratti.`
    };
  }
  if (cotIdx <= 18) {
    return {
      regime: 'Eccesso Ribassista / Zona di Capitolazione (Ipervenduto)',
      confidence: absCrowding > 20 ? 'Alta' : 'Media',
      scenario: 'Il posizionamento dei fondi è sui minimi degli ultimi 3 anni e i produttori fisici hanno ridotto al minimo le coperture short. Elevato potenziale per un rimbalzo o Short Squeeze.',
      action: 'Evitare nuove vendite allo scoperto sui minimi. Preparare ingressi Long graduali alla prima settimana di inversione positiva dei flussi (ricoperture Short o nuovi Long dei Managed Money).',
      invalidation: `Nuova ondata di vendite nette dei fondi superiore a -15.000 contratti con rottura dei minimi di Open Interest.`
    };
  }
  if (v1 > 0 && v4 > 0) {
    return {
      regime: 'Trend Rialzista in Sviluppo (Accumulazione Istituzionale)',
      confidence: 'Media-Alta',
      scenario: `Il COT Index (${cotIdx.toFixed(1)}%) lascia ancora ampio margine di crescita prima della zona di saturazione e i flussi 1W/4W confermano ingressi costanti.`,
      action: 'Privilegiare l\'operatività Long sui ritracciamenti intraday/settimanali seguendo il flusso dei Managed Money fino al raggiungimento della fascia 80-85% del COT Index.',
      invalidation: 'Inversione negativa sia del flusso settimanale (1W) che mensile (4W) con calo dell\'Open Interest.'
    };
  }
  if (v1 < 0 && v4 < 0) {
    return {
      regime: 'Trend Ribassista Attivo (Distribuzione Istituzionale)',
      confidence: 'Media-Alta',
      scenario: `I flussi settimanali e mensili sono entrambi in uscita e il COT Index (${cotIdx.toFixed(1)}%) ha ancora spazio di discesa prima di raggiungere gli estremi di ipervenduto.`,
      action: 'Privilegiare strategie Short sui rimbalzi tecnici finché il COT Index non scende sotto la soglia del 20%.',
      invalidation: 'Ritorno di flussi netti positivi su 1W e 4W sostenuti da nuovi acquisti Long.'
    };
  }
  return {
    regime: 'Fase di Transizione / Equilibrio',
    confidence: 'Bassa (Attendere Conferma)',
    scenario: 'Il posizionamento è in fascia neutrale e i flussi di breve (1W) non sono allineati con il trend mensile (4W).',
    action: 'Ridurre la size operativa e attendere che il COT Index raggiunga una fascia estrema (<20% o >80%) oppure un allineamento chiaro tra 1W e 4W.',
    invalidation: 'Accelerazione improvvisa dei flussi settimanali oltre il 5% dell\'Open Interest.'
  };
}

function renderNativeSvgChart(rows) {
  const container = document.getElementById('svgChartContainer');
  if (!container || rows.length < 2) return;

  const ordered = [...rows].reverse();
  const mmVals = ordered.map(r => r.mmNet);
  const commVals = ordered.map(r => r.commNet);
  const allVals = [...mmVals, ...commVals, 0];

  const minVal = Math.min(...allVals);
  const maxVal = Math.max(...allVals);
  const range = (maxVal - minVal) || 1;

  const width = 920;
  const height = 260;
  const padLeft = 72;
  const padRight = 18;
  const padTop = 16;
  const padBottom = 28;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const getX = (i) => padLeft + (i / (ordered.length - 1)) * plotW;
  const getY = (v) => padTop + ((maxVal - v) / range) * plotH;

  const mmPoints = mmVals.map((v, i) => `${getX(i).toFixed(1)},${getY(v).toFixed(1)}`).join(' ');
  const commPoints = commVals.map((v, i) => `${getX(i).toFixed(1)},${getY(v).toFixed(1)}`).join(' ');
  const zeroY = getY(0).toFixed(1);

  const firstDate = ordered[0].date;
  const midDate = ordered[Math.floor(ordered.length / 2)].date;
  const lastDate = ordered[ordered.length - 1].date;

  container.innerHTML = `
    <svg viewBox="0 0 ${width} ${height}" style="width:100%; height:auto; display:block;">
      <line x1="${padLeft}" y1="${zeroY}" x2="${width - padRight}" y2="${zeroY}" stroke="#64748b" stroke-width="1.2" stroke-dasharray="4,4" />
      <text x="${padLeft - 8}" y="${padTop + 10}" fill="#94a3b8" font-size="11" text-anchor="end">${fmt(maxVal)}</text>
      <text x="${padLeft - 8}" y="${Number(zeroY) + 4}" fill="#94a3b8" font-size="11" text-anchor="end">0</text>
      <text x="${padLeft - 8}" y="${height - padBottom}" fill="#94a3b8" font-size="11" text-anchor="end">${fmt(minVal)}</text>

      <polyline fill="none" stroke="#38bdf8" stroke-width="2.5" points="${mmPoints}" />
      <polyline fill="none" stroke="#f59e0b" stroke-width="2.5" points="${commPoints}" />

      <text x="${padLeft}" y="${height - 6}" fill="#94a3b8" font-size="11" text-anchor="start">${firstDate}</text>
      <text x="${padLeft + plotW / 2}" y="${height - 6}" fill="#94a3b8" font-size="11" text-anchor="middle">${midDate}</text>
      <text x="${width - padRight}" y="${height - 6}" fill="#94a3b8" font-size="11" text-anchor="end">${lastDate}</text>
    </svg>
  `;
}

function renderBreadcrumb(items) {
  const el = document.getElementById('breadcrumb');
  el.innerHTML = '';
  items.forEach((it, i) => {
    if (it.action) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn';
      btn.style.padding = '5px 10px';
      btn.style.fontSize = '0.82rem';
      btn.textContent = it.label;
      btn.addEventListener('click', it.action);
      el.appendChild(btn);
    } else {
      const span = document.createElement('span');
      span.style.fontWeight = '700';
      span.style.color = 'var(--accent)';
      span.style.fontSize = '0.9rem';
      span.textContent = it.label;
      el.appendChild(span);
    }
    if (i < items.length - 1) {
      const sep = document.createElement('span');
      sep.style.color = 'var(--muted)';
      sep.textContent = ' / ';
      el.appendChild(sep);
    }
  });
}

function num(v) { const n = Number(v); return Number.isFinite(n) ? n : 0; }
function fmt(n) { return Math.round(n).toLocaleString('it-IT'); }
function fmtSigned(n) { const r = Math.round(n); return (r > 0 ? '+' : '') + r.toLocaleString('it-IT'); }
function fmtPct(cur, prev) {
  if (!prev) return '0%';
  const p = ((cur - prev) / Math.abs(prev)) * 100;
  return (p > 0 ? '+' : '') + p.toFixed(1) + '%';
}
