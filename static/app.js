const FEATURES = ["N", "P", "K", "temperature", "humidity", "ph", "rainfall"];
const FEATURE_LABELS = {
  N: "Nitrogen (N)",
  P: "Fosfor (P)",
  K: "Kalium (K)",
  temperature: "Suhu (°C)",
  humidity: "Kelembapan (%)",
  ph: "pH Tanah",
  rainfall: "Curah Hujan (mm)"
};

const DEFAULT_VALUES = {
  N: 85,
  P: 48,
  K: 40,
  temperature: 23.5,
  humidity: 82,
  ph: 6.5,
  rainfall: 230
};

let appInfo = null;

document.addEventListener("DOMContentLoaded", () => {
  initRailToggle();
  initSmoothScrollNav();
  initScrollProgress();
  initHeroSearch();
  initRangeSync();
  initFormActions();
  loadAppInfo().then(() => runPrediction());
});

function initRailToggle() {
  const layout = document.getElementById("sage-layout");
  const rail = document.getElementById("left-rail");
  const toggleBtn = document.getElementById("btn-toggle-rail");
  if (!layout || !rail || !toggleBtn) return;

  toggleBtn.addEventListener("click", () => {
    const isOpen = layout.classList.toggle("rail-open");
    toggleBtn.setAttribute("aria-expanded", isOpen ? "true" : "false");
    rail.setAttribute("aria-hidden", isOpen ? "false" : "true");
  });
}

function scrollToTarget(selector) {
  const target = document.querySelector(selector);
  if (target) {
    target.scrollIntoView({ behavior: "smooth", block: "start" });
  }
}

function initSmoothScrollNav() {
  document.querySelectorAll("[data-scroll-target]").forEach((el) => {
    el.addEventListener("click", (e) => {
      e.preventDefault();
      const targetSel = el.dataset.scrollTarget;
      scrollToTarget(targetSel);
    });
  });
}

function initScrollProgress() {
  const fillEl = document.getElementById("scroll-progress-fill");
  const railCards = document.querySelectorAll(".rail-card[data-section]");
  const navLinks = document.querySelectorAll(".sage-nav-link[data-scroll-target]");
  const sections = ["sec-prediksi", "sec-evaluasi", "sec-katalog"]
    .map((id) => document.getElementById(id))
    .filter(Boolean);

  function updateProgress() {
    const doc = document.documentElement;
    const scrollTop = window.scrollY || doc.scrollTop || 0;
    const maxScroll = Math.max(doc.scrollHeight - window.innerHeight, 1);
    const pct = Math.min(100, Math.max(0, Math.round((scrollTop / maxScroll) * 100)));

    if (fillEl) {
      fillEl.style.height = `${pct}%`;
      fillEl.style.setProperty("--scroll-w", `${pct}%`);
    }

    // Scroll-spy for active section
    const probeY = scrollTop + window.innerHeight * 0.35;
    let activeId = sections[0]?.id || "sec-prediksi";
    for (const sec of sections) {
      if (probeY >= sec.offsetTop) {
        activeId = sec.id;
      }
    }

    railCards.forEach((card) => {
      card.classList.toggle("active", card.dataset.section === activeId);
    });

    navLinks.forEach((link) => {
      link.classList.toggle("active", link.dataset.scrollTarget === `#${activeId}`);
    });
  }

  window.addEventListener("scroll", updateProgress, { passive: true });
  window.addEventListener("resize", updateProgress, { passive: true });
  updateProgress();
}

function initHeroSearch() {
  const form = document.getElementById("hero-search-form");
  const input = document.getElementById("hero-quick-search");
  if (!form || !input) return;

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const q = input.value.trim().toLowerCase();
    if (!q) {
      scrollToTarget("#sec-katalog");
      return;
    }

    if (appInfo) {
      const profiles = appInfo.metadata.crop_profiles || {};
      const cropInfo = appInfo.crop_info || {};
      const match = Object.keys(profiles).find((key) => {
        const info = cropInfo[key] || { nama_id: key };
        return key.toLowerCase() === q || info.nama_id.toLowerCase().includes(q) || key.toLowerCase().includes(q);
      });

      if (match) {
        const prof = profiles[match];
        setFormValues({
          N: prof.N.mean,
          P: prof.P.mean,
          K: prof.K.mean,
          temperature: prof.temperature.mean,
          humidity: prof.humidity.mean,
          ph: prof.ph.mean,
          rainfall: prof.rainfall.mean
        });
        hideRandomBanner();
        scrollToTarget("#sec-prediksi");
        await runPrediction();
        return;
      }
    }

    const catSearch = document.getElementById("catalog-search");
    if (catSearch) catSearch.value = input.value.trim();
    renderCatalog(input.value.trim());
    scrollToTarget("#sec-katalog");
  });
}

function initRangeSync() {
  FEATURES.forEach((feat) => {
    const numEl = document.getElementById(`input-${feat}`);
    const rngEl = document.getElementById(`range-${feat}`);
    if (!numEl || !rngEl) return;

    rngEl.addEventListener("input", () => {
      numEl.value = rngEl.value;
    });

    numEl.addEventListener("input", () => {
      const val = parseFloat(numEl.value);
      if (!Number.isNaN(val)) {
        rngEl.value = Math.min(Math.max(val, parseFloat(rngEl.min)), parseFloat(rngEl.max));
      }
    });
  });
}

function setFormValues(values) {
  FEATURES.forEach((feat) => {
    if (values[feat] === undefined) return;
    const numEl = document.getElementById(`input-${feat}`);
    const rngEl = document.getElementById(`range-${feat}`);
    if (numEl) numEl.value = values[feat];
    if (rngEl) {
      const v = parseFloat(values[feat]);
      rngEl.value = Math.min(Math.max(v, parseFloat(rngEl.min)), parseFloat(rngEl.max));
    }
  });
}

async function triggerRandomSample(scrollToPredict = false) {
  try {
    const res = await fetch("/api/random-sample");
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Gagal mengambil sampel.");
    setFormValues(data.values);
    showRandomBanner(
      `Sampel Acak Dataset dimuat! Label Aktual di Dataset: <strong>${data.actual_nama_id} (${data.actual_label})</strong>`
    );
    await runPrediction();
    if (scrollToPredict) scrollToTarget("#sec-prediksi");
  } catch (err) {
    showError(err.message);
  }
}

function resetToDefault() {
  setFormValues(DEFAULT_VALUES);
  const selectK = document.getElementById("select-k");
  if (selectK) selectK.value = "5";
  hideRandomBanner();
  runPrediction();
}

function initFormActions() {
  const form = document.getElementById("predict-form");
  const resetBtn = document.getElementById("btn-reset");
  const dockResetBtn = document.getElementById("btn-dock-reset");
  const randomBtn = document.getElementById("btn-random");
  const heroRandomBtn = document.getElementById("btn-hero-random");
  const railRandomBtn = document.getElementById("btn-rail-random");
  const selectK = document.getElementById("select-k");

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    runPrediction();
  });

  selectK.addEventListener("change", () => {
    runPrediction();
  });

  resetBtn.addEventListener("click", resetToDefault);
  if (dockResetBtn) dockResetBtn.addEventListener("click", resetToDefault);

  randomBtn.addEventListener("click", () => triggerRandomSample(false));
  if (heroRandomBtn) heroRandomBtn.addEventListener("click", () => triggerRandomSample(true));
  if (railRandomBtn) railRandomBtn.addEventListener("click", () => triggerRandomSample(true));

  document.getElementById("catalog-search").addEventListener("input", (e) => {
    renderCatalog(e.target.value);
  });
}

function showRandomBanner(html) {
  const el = document.getElementById("random-actual-banner");
  el.innerHTML = html;
  el.classList.remove("hidden");
}

function hideRandomBanner() {
  const el = document.getElementById("random-actual-banner");
  el.classList.add("hidden");
  el.innerHTML = "";
}

function showError(msg) {
  const el = document.getElementById("form-error");
  el.textContent = msg;
  el.classList.remove("hidden");
}

function hideError() {
  const el = document.getElementById("form-error");
  el.classList.add("hidden");
  el.textContent = "";
}

async function loadAppInfo() {
  try {
    const res = await fetch("/api/info");
    appInfo = await res.json();
    renderPresets(appInfo.presets || []);
    renderEvaluationTab(appInfo.metadata);
    renderCatalog("");
  } catch (err) {
    console.error("Gagal memuat metadata:", err);
  }
}

function renderPresets(presets) {
  const container = document.getElementById("preset-buttons");
  container.innerHTML = "";
  presets.forEach((p) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "preset-chip";
    btn.textContent = p.label;
    btn.addEventListener("click", () => {
      setFormValues(p.values);
      hideRandomBanner();
      runPrediction();
    });
    container.appendChild(btn);
  });
}

async function runPrediction() {
  hideError();
  const payload = { k: parseInt(document.getElementById("select-k").value, 10) || 5 };
  FEATURES.forEach((feat) => {
    payload[feat] = parseFloat(document.getElementById(`input-${feat}`).value);
  });

  try {
    const res = await fetch("/api/predict", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok) {
      showError(data.error || "Terjadi kesalahan saat memprediksi.");
      return;
    }
    renderPredictionResult(data, payload);
  } catch (err) {
    showError("Tidak dapat terhubung ke server Flask.");
  }
}

function renderPredictionResult(data, payload) {
  const p = data.prediction;
  document.getElementById("res-title").textContent = `${p.nama_id} (${p.label.toUpperCase()})`;
  document.getElementById("res-category").textContent = p.kategori;
  document.getElementById("res-label-en").textContent = `Class: ${p.label}`;
  document.getElementById("res-confidence").textContent = `${p.confidence.toFixed(1)}%`;
  document.getElementById("res-votes").textContent = `${p.votes}/${p.k} suara KNN (K=${p.k})`;
  document.getElementById("res-desc").textContent = p.deskripsi;

  // Sync Hero "Recommended" Frosted Card
  const recTitle = document.getElementById("hero-rec-title");
  const recConf = document.getElementById("hero-rec-conf");
  const recSub = document.getElementById("hero-rec-sub");
  if (recTitle) recTitle.textContent = `${p.nama_id} (${p.kategori})`;
  if (recConf) recConf.textContent = `${p.confidence.toFixed(0)}%`;
  if (recSub && payload) {
    recSub.textContent = `N:${payload.N} • P:${payload.P} • K:${payload.K} • pH ${payload.ph} • ${payload.rainfall}mm`;
  }

  // Top candidates bars
  const candEl = document.getElementById("top-candidates-list");
  candEl.innerHTML = "";
  data.top_candidates.forEach((c) => {
    const row = document.createElement("div");
    row.className = "cand-row";
    row.innerHTML = `
      <div class="cand-head">
        <span>${c.nama_id} <span class="muted">(${c.label})</span></span>
        <span>${c.probability.toFixed(1)}% (${c.votes}/${p.k} suara)</span>
      </div>
      <div class="cand-bar-bg">
        <div class="cand-bar-fill" style="width: ${Math.max(c.probability, 2)}%"></div>
      </div>
    `;
    candEl.appendChild(row);
  });

  // Comparison table
  const compBody = document.getElementById("comparison-tbody");
  compBody.innerHTML = "";
  data.comparison.forEach((item) => {
    const tr = document.createElement("tr");
    const statusBadge = item.in_range
      ? `<span class="status-ok">Sesuai Rentang</span>`
      : `<span class="status-warn">Di Luar Rentang Umum</span>`;
    tr.innerHTML = `
      <td><strong>${FEATURE_LABELS[item.feature] || item.feature}</strong></td>
      <td>${item.input}</td>
      <td>${item.crop_mean}</td>
      <td>${item.crop_min} – ${item.crop_max}</td>
      <td>${statusBadge}</td>
    `;
    compBody.appendChild(tr);
  });

  // Nearest Neighbors table
  const nbBody = document.getElementById("neighbors-tbody");
  nbBody.innerHTML = "";
  data.neighbors.forEach((n) => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${n.rank}</td>
      <td><strong>${n.nama_id}</strong> <span class="muted">(${n.label})</span></td>
      <td><code>${n.distance.toFixed(4)}</code></td>
      <td>${n.N}</td>
      <td>${n.P}</td>
      <td>${n.K}</td>
      <td>${n.temperature}</td>
      <td>${n.humidity}</td>
      <td>${n.ph}</td>
      <td>${n.rainfall}</td>
    `;
    nbBody.appendChild(tr);
  });
}

function renderEvaluationTab(meta) {
  if (!meta) return;
  const m = meta.metrics;
  const d = meta.dataset;
  const cfg = meta.model_config;

  const accPct = `${(m.test_accuracy * 100).toFixed(2)}%`;
  const heroTrustAcc = document.getElementById("hero-trust-acc");
  const dockStatAcc = document.getElementById("dock-stat-acc");
  const dockStatRows = document.getElementById("dock-stat-rows");
  if (heroTrustAcc) heroTrustAcc.textContent = accPct;
  if (dockStatAcc) dockStatAcc.textContent = accPct;
  if (dockStatRows) dockStatRows.textContent = d.rows.toLocaleString("id-ID");

  const statsGrid = document.getElementById("eval-stats-grid");
  const stats = [
    { label: "Akurasi Uji (K=5, Scaled)", val: accPct, sub: `Tanpa scaling: ${(m.unscaled_test_accuracy * 100).toFixed(2)}%` },
    { label: "Precision & Recall Macro", val: `${(m.precision_macro * 100).toFixed(2)}%`, sub: `F1-Score Macro: ${(m.f1_macro * 100).toFixed(2)}%` },
    { label: "Ukuran Dataset", val: `${d.rows.toLocaleString("id-ID")}`, sub: `${d.train_size} Latih / ${d.test_size} Uji` },
    { label: "Klasifikasi Multi-Class", val: `${d.classes_count} Kelas`, sub: `${d.features_count} Fitur • ${d.missing_values} Missing Value` }
  ];

  statsGrid.innerHTML = stats
    .map(
      (s) => `
      <div class="stat-card">
        <div class="stat-label">${s.label}</div>
        <div class="stat-val">${s.val}</div>
        <div class="muted">${s.sub}</div>
      </div>`
    )
    .join("");

  const specList = document.getElementById("spec-list");
  const specs = [
    ["Algoritma", cfg.algorithm],
    ["Nilai K Awal", `K = ${cfg.k} (Bilangan Ganjil)`],
    ["Metrik Jarak", cfg.distance_metric],
    ["Normalisasi Fitur", cfg.scaler],
    ["Pembagian Data", "80% Latih (1.760) / 20% Uji (440) Stratified"],
    ["Sumber Data", "Kaggle — Crop Recommendation Dataset"]
  ];
  specList.innerHTML = specs.map(([k, v]) => `<li><span>${k}</span><span>${v}</span></li>`).join("");

  const extBody = document.getElementById("extreme-k-tbody");
  extBody.innerHTML = (m.extreme_k_comparison || [])
    .map(
      (r) => `
      <tr>
        <td><strong>K = ${r["Nilai K"]}</strong></td>
        <td>${(r["Akurasi Latih"] * 100).toFixed(2)}%</td>
        <td>${(r["Akurasi Uji"] * 100).toFixed(2)}%</td>
        <td>${(r["Selisih (Overfit Gap)"] * 100).toFixed(2)}%</td>
        <td>${r["Interpretasi"]}</td>
      </tr>`
    )
    .join("");

  renderKChart(m.k_tuning || []);
}

function renderKChart(points) {
  const container = document.getElementById("k-chart-container");
  if (!points.length) {
    container.innerHTML = "<p class='muted'>Data tuning K tidak tersedia.</p>";
    return;
  }

  const W = 820;
  const H = 290;
  const padL = 55;
  const padR = 25;
  const padT = 25;
  const padB = 45;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const minAcc = Math.min(...points.map((p) => Math.min(p.test_acc, p.cv_acc))) - 0.01;
  const maxAcc = 1.0;

  const xPos = (i) => padL + (i / (points.length - 1)) * plotW;
  const yPos = (val) => padT + ((maxAcc - val) / (maxAcc - minAcc)) * plotH;

  const testLine = points.map((p, i) => `${i === 0 ? "M" : "L"} ${xPos(i).toFixed(1)} ${yPos(p.test_acc).toFixed(1)}`).join(" ");
  const cvLine = points.map((p, i) => `${i === 0 ? "M" : "L"} ${xPos(i).toFixed(1)} ${yPos(p.cv_acc).toFixed(1)}`).join(" ");

  const yTicks = 5;
  let gridSvg = "";
  for (let t = 0; t <= yTicks; t++) {
    const val = minAcc + ((maxAcc - minAcc) * t) / yTicks;
    const y = yPos(val);
    gridSvg += `
      <line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="#e5ede8" stroke-width="1"/>
      <text x="${padL - 8}" y="${y + 4}" text-anchor="end" font-size="11" fill="#5a6c5d">${(val * 100).toFixed(1)}%</text>
    `;
  }

  let xLabels = "";
  let dotsSvg = "";
  points.forEach((p, i) => {
    const x = xPos(i);
    const yT = yPos(p.test_acc);
    const yC = yPos(p.cv_acc);
    xLabels += `<text x="${x}" y="${H - 18}" text-anchor="middle" font-size="11" fill="#5a6c5d">K=${p.k}</text>`;
    dotsSvg += `<circle cx="${x}" cy="${yT}" r="${p.k === 5 ? 6 : 4}" fill="${p.k === 5 ? "#f5a638" : "#587e5b"}"><title>K=${p.k} | Test Acc: ${(p.test_acc * 100).toFixed(2)}%</title></circle>`;
    dotsSvg += `<circle cx="${x}" cy="${yC}" r="3.5" fill="#18281a"><title>K=${p.k} | CV Acc: ${(p.cv_acc * 100).toFixed(2)}%</title></circle>`;
  });

  container.innerHTML = `
    <svg viewBox="0 0 ${W} ${H}" width="100%" style="max-width:${W}px;height:auto;">
      ${gridSvg}
      ${xLabels}
      <path d="${cvLine}" fill="none" stroke="#18281a" stroke-width="2" stroke-dasharray="5,4"/>
      <path d="${testLine}" fill="none" stroke="#587e5b" stroke-width="2.5"/>
      ${dotsSvg}
      <g transform="translate(${padL}, 8)">
        <rect x="0" y="0" width="12" height="3" fill="#587e5b"/><text x="18" y="5" font-size="11" fill="#172419">Test Accuracy</text>
        <rect x="120" y="0" width="12" height="3" fill="#18281a"/><text x="138" y="5" font-size="11" fill="#172419">5-Fold CV Accuracy</text>
        <circle cx="280" cy="1.5" r="4.5" fill="#f5a638"/><text x="290" y="5" font-size="11" fill="#172419">K = 5 (TP-10)</text>
      </g>
    </svg>
  `;
}

function renderCatalog(filterText) {
  if (!appInfo) return;
  const grid = document.getElementById("catalog-grid");
  const profiles = appInfo.metadata.crop_profiles || {};
  const cropInfo = appInfo.crop_info || {};
  const query = (filterText || "").trim().toLowerCase();

  const entries = Object.keys(profiles)
    .sort()
    .filter((key) => {
      const info = cropInfo[key] || { nama_id: key, kategori: "" };
      return (
        key.toLowerCase().includes(query) ||
        info.nama_id.toLowerCase().includes(query) ||
        info.kategori.toLowerCase().includes(query)
      );
    });

  grid.innerHTML = "";
  entries.forEach((key) => {
    const prof = profiles[key];
    const info = cropInfo[key] || { nama_id: key, kategori: "-", deskripsi: "" };

    const card = document.createElement("div");
    card.className = "crop-card";
    card.innerHTML = `
      <div>
        <div class="crop-card-head">
          <h3>${info.nama_id} <span class="muted">(${key})</span></h3>
          <span class="pill pill-subtle">${info.kategori}</span>
        </div>
        <p class="muted" style="margin-top:6px;">${info.deskripsi}</p>
      </div>
      <div class="crop-mini-stats">
        <div><strong>N:</strong> ${prof.N.mean}</div>
        <div><strong>P:</strong> ${prof.P.mean}</div>
        <div><strong>K:</strong> ${prof.K.mean}</div>
        <div><strong>Suhu:</strong> ${prof.temperature.mean}°C</div>
        <div><strong>Lembap:</strong> ${prof.humidity.mean}%</div>
        <div><strong>pH:</strong> ${prof.ph.mean}</div>
        <div style="grid-column:span 2;"><strong>Curah Hujan:</strong> ${prof.rainfall.mean} mm</div>
      </div>
      <button type="button" class="btn btn-outline btn-sm">Uji Profil Rata-rata</button>
    `;

    card.querySelector("button").addEventListener("click", () => {
      setFormValues({
        N: prof.N.mean,
        P: prof.P.mean,
        K: prof.K.mean,
        temperature: prof.temperature.mean,
        humidity: prof.humidity.mean,
        ph: prof.ph.mean,
        rainfall: prof.rainfall.mean
      });
      hideRandomBanner();
      scrollToTarget("#sec-prediksi");
      runPrediction();
    });

    grid.appendChild(card);
  });
}
