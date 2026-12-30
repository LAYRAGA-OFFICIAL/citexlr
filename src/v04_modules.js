(function () {
  "use strict";
  const STORE_AI = "citexlr_v04_ai_config";
  const tauriInvoke = (cmd, args) => {
    const inv = window.__TAURI__?.core?.invoke || window.__TAURI__?.invoke;
    return typeof inv === "function" ? inv(cmd, args) : Promise.reject(new Error("NO_TAURI"));
  };
  const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const getRefs = () => { try { return JSON.parse(localStorage.getItem("citexlr_refs_v1") || "[]"); } catch (_) { return []; } };
  const saveRefs = (arr) => {
    localStorage.setItem("citexlr_refs_v1", JSON.stringify(arr));
    syncBridge();
    if (typeof window.render === "function") try { window.render(); } catch (_) {}
  };
  const activeCol = () => document.querySelector("#collections-list .nav-btn.active")?.dataset?.col || "Referensi Utama";
  const toast = (m) => { const t = document.getElementById("toast"); if (!t) return; t.textContent = m; t.classList.add("show"); clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove("show"), 3200); };
  const syncBridge = () => { tauriInvoke("update_bridge_refs", { refsJson: JSON.stringify(getRefs()) }).catch(() => {}); };

  const defaultAi = () => ({
    providers: [
      { id: "openrouter", label: "OpenRouter (Gratis — openrouter/free)", baseUrl: "https://openrouter.ai/api/v1", model: "openrouter/free", apiKey: "", enabled: true, url: "https://openrouter.ai/keys" },
      { id: "gemini", label: "Google Gemini API (AI Studio)", baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai", model: "gemini-2.5-flash", apiKey: "", enabled: true, url: "https://aistudio.google.com/apikey" },
      { id: "groq", label: "Groq Free (Super Cepat)", baseUrl: "https://api.groq.com/openai/v1", model: "openai/gpt-oss-120b", apiKey: "", enabled: true, url: "https://console.groq.com/keys" },
      { id: "mistral", label: "Mistral Free Mode", baseUrl: "https://api.mistral.ai/v1", model: "mistral-small-latest", apiKey: "", enabled: false, url: "https://console.mistral.ai/api-keys/" },
    ],
  });
  const loadAi = () => { try { return JSON.parse(localStorage.getItem(STORE_AI) || "null") || defaultAi(); } catch (_) { return defaultAi(); } };
  const saveAi = (c) => { try { localStorage.setItem(STORE_AI, JSON.stringify(c)); } catch (_) {} };

  async function callFreeAI(sys, user) {
    const cfg = loadAi();
    const list = (cfg.providers || []).filter((p) => p.enabled && p.apiKey);
    if (!list.length) throw new Error("Isi minimal 1 API Key gratis terlebih dahulu.");
    let err = "";
    for (const p of list) {
      try {
        const hdr = { "Content-Type": "application/json", Authorization: "Bearer " + p.apiKey };
        if (p.id === "openrouter") { hdr["HTTP-Referer"] = "https://github.com/LAYRAGA-OFFICIAL/citexlr"; hdr["X-Title"] = "CITEXLR"; }
        const r = await fetch(p.baseUrl.replace(/\/+$/, "") + "/chat/completions", {
          method: "POST", headers: hdr,
          body: JSON.stringify({ model: p.model, messages: [{ role: "system", content: sys }, { role: "user", content: user }], temperature: 0.3 }),
        });
        if (r.status === 429) { err = `${p.label}: limit 429`; continue; }
        if (!r.ok) { err = `${p.label}: HTTP ${r.status}`; continue; }
        const j = await r.json();
        const txt = j?.choices?.[0]?.message?.content;
        if (txt) return { text: txt, provider: p.label, model: p.model };
      } catch (e) { err = `${p.label}: ${e.message}`; }
    }
    throw new Error("Semua provider gagal: " + err);
  }

  function openModal(tab) {
    const m = document.getElementById("v04-modal");
    if (!m) return;
    m.classList.remove("hidden");
    renderTab(tab || "online");
  }
  function renderTab(tab) {
    document.querySelectorAll(".v04-tab").forEach((t) => t.classList.toggle("active", t.dataset.tab === tab));
    const b = document.getElementById("v04-body");
    if (!b) return;
    if (tab === "online") {
      b.innerHTML = `<div class="v03-card"><h4>Cari Paper Pendukung Online Gratis (OpenAlex API)</h4>
        <div class="v03-row"><input id="oa-q" type="text" placeholder="Ketik topik/kalimat penelitian (mis. chatbot pelayanan publik RAG)..." /><button class="btn-primary" id="oa-go">Cari Paper</button></div>
        <div id="oa-res" class="v03-muted">Klik <b>+ Tambah</b> untuk langsung memasukkan ke koleksi aktif (<b>${esc(activeCol())}</b>).</div></div>`;
      b.querySelector("#oa-go").onclick = async () => {
        const q = b.querySelector("#oa-q").value.trim(), out = b.querySelector("#oa-res");
        if (!q) return toast("Masukkan kata kunci pencarian.");
        out.textContent = "Mencari di OpenAlex...";
        try {
          const r = await fetch(`https://api.openalex.org/works?search=${encodeURIComponent(q)}&per-page=8&sort=relevance_score:desc`);
          if (!r.ok) throw new Error("HTTP " + r.status);
          const works = (await r.json()).results || [];
          out.innerHTML = works.length ? works.map((w, i) => {
            const auth = (w.authorships || []).map((a) => a.author?.display_name).filter(Boolean).join("; ") || "Anonim";
            const doi = (w.doi || "").replace(/^https?:\/\/doi\.org\//i, "");
            const src = w.primary_location?.source?.display_name || "";
            const payload = esc(JSON.stringify({ type: "journal", title: w.title || "Tanpa Judul", authors: auth, year: String(w.publication_year || ""), source: src, doi, url: w.doi || w.id || "", tags: "OpenAlex", collection: activeCol() }));
            return `<div class="v03-card" style="margin-top:6px"><div class="v03-row" style="justify-content:space-between"><strong>${i + 1}. ${esc(w.title || "")}</strong><span class="v03-pill">${w.cited_by_count || 0} sitasi</span></div><div class="v03-muted">${esc(auth)} (${esc(w.publication_year || "")}) • ${esc(src)}</div><div><button class="btn-primary" style="padding:4px 9px;font-size:11px" data-add="${payload}">+ Tambah</button></div></div>`;
          }).join("") : "Tidak ada hasil.";
          out.querySelectorAll("[data-add]").forEach((btn) => {
            btn.onclick = () => {
              const obj = JSON.parse(btn.dataset.add);
              const refs = getRefs(); refs.unshift({ id: "oa_" + Date.now() + Math.random().toString(36).slice(2, 5), ...obj, notes: "", fav: false, read: false });
              saveRefs(refs); btn.disabled = true; btn.textContent = "✓ Ditambahkan"; toast("✓ Paper ditambahkan!");
            };
          });
        } catch (e) { out.innerHTML = `<span class="v03-pill bad">${esc(e.message)}</span>`; }
      };
    } else if (tab === "audit") {
      b.innerHTML = `<div class="v03-card"><h4>1. Detektor Klaim Tanpa Sitasi</h4>
        <textarea id="mc-txt" class="v03-area" placeholder="Tempel paragraf laporan/skripsi untuk mencari kalimat angka/klaim yang belum bersitasi..."></textarea>
        <div class="v03-row"><button class="btn-primary" id="mc-go">Deteksi Klaim</button></div><div id="mc-out" class="v03-muted"></div></div>
        <div class="v03-card"><h4>2. Audit Usia Referensi & Cek DOI / Retraction (Crossref)</h4>
        <div class="v03-row"><button class="btn-outline" id="age-go">Cek Usia (&gt;5 Tahun)</button><button class="btn-outline" id="doi-go">Cek DOI Aktif & Retraction</button></div><div id="hl-out" class="v03-muted"></div></div>`;
      b.querySelector("#mc-go").onclick = () => {
        const sents = b.querySelector("#mc-txt").value.split(/(?<=[.!?])\s+/).map((s) => s.trim()).filter((s) => s.length > 25);
        const miss = sents.filter((s) => /(\d+\s?%|menunjukkan bahwa|hasil penelitian|menurut|ditemukan bahwa|secara signifikan)/i.test(s) && !(/\([A-Z][^)]*\d{4}[^)]*\)|\[\d+\]/.test(s)));
        b.querySelector("#mc-out").innerHTML = miss.length ? `<ul>${miss.map((m) => `<li><span class="v03-pill warn">Perlu Sitasi</span> ${esc(m)}</li>`).join("")}</ul>` : `<span class="v03-pill">Semua klaim utama sudah bersitasi!</span>`;
      };
      b.querySelector("#age-go").onclick = () => {
        const y = new Date().getFullYear(), old = getRefs().filter((r) => y - (parseInt(r.year, 10) || y) > 5);
        b.querySelector("#hl-out").innerHTML = old.length ? `<span class="v03-pill warn">${old.length} referensi &gt;5 tahun</span><ul>${old.map((r) => `<li>(${esc(r.year)}) ${esc(r.title)}</li>`).join("")}</ul>` : `<span class="v03-pill">Semua referensi masih mutakhir (≤5 tahun).</span>`;
      };
      b.querySelector("#doi-go").onclick = async () => {
        const out = b.querySelector("#hl-out"), list = getRefs().filter((r) => r.doi && r.doi.trim()).slice(0, 20);
        if (!list.length) return (out.textContent = "Tidak ada DOI tersimpan.");
        out.textContent = `Memeriksa ${list.length} DOI...`;
        const bad = [];
        for (const r of list) {
          const clean = r.doi.replace(/^https?:\/\/doi\.org\//i, "").trim();
          try {
            const resp = await fetch(`https://api.crossref.org/works/${encodeURIComponent(clean)}`);
            if (!resp.ok) bad.push(`<li><span class="v03-pill bad">Error ${resp.status}</span> ${esc(clean)}</li>`);
            else {
              const j = await resp.json();
              const ret = (j?.message?.["update-to"] || []).some((u) => /retract/i.test(u.type || u.label || "")) || !!j?.message?.relation?.["is-retracted-by"];
              if (ret) bad.push(`<li><span class="v03-pill bad">RETRACTED</span> ${esc(clean)} — ${esc(r.title)}</li>`);
            }
          } catch (_) { bad.push(`<li><span class="v03-pill warn">Timeout</span> ${esc(clean)}</li>`); }
        }
        out.innerHTML = bad.length ? `<ul>${bad.join("")}</ul>` : `<span class="v03-pill">Semua ${list.length} DOI aktif & aman!</span>`;
      };
    } else if (tab === "ai") {
      const cfg = loadAi();
      b.innerHTML = `<div class="v03-card"><div class="v03-row" style="justify-content:space-between"><h4>AI Gratis Hub (Auto-Failover HTTP 429)</h4><span class="v03-pill"><span class="v04-dot"></span>Word Bridge: 127.0.0.1:47821</span></div>
        <div class="v03-muted">API key disimpan lokal di perangkatmu. Hindari mengirim dokumen rahasia/pribadi pada tier gratis penyedia.</div>
        ${cfg.providers.map((p, i) => `<div class="v03-card" style="background:var(--bg)"><div class="v03-row" style="justify-content:space-between"><label><input type="checkbox" data-en="${i}" ${p.enabled ? "checked" : ""}/> <b>${esc(p.label)}</b></label><a href="${esc(p.url)}" target="_blank" rel="noopener" style="font-size:11px;color:#22d3ee">Ambil API Key ↗</a></div>
          <div class="v04-grid"><input class="v04-input" data-md="${i}" value="${esc(p.model)}" /><input class="v04-input" type="password" data-ky="${i}" value="${esc(p.apiKey)}" placeholder="Tempel API Key..." /></div></div>`).join("")}
        <div class="v03-row"><button class="btn-primary" id="ai-save">Simpan</button><button class="btn-outline" id="ai-test">Tes Koneksi</button><span id="ai-st" class="v03-muted"></span></div></div>`;
      const collect = () => { cfg.providers.forEach((p, i) => { p.enabled = b.querySelector(`[data-en="${i}"]`).checked; p.model = b.querySelector(`[data-md="${i}"]`).value.trim(); p.apiKey = b.querySelector(`[data-ky="${i}"]`).value.trim(); }); return cfg; };
      b.querySelector("#ai-save").onclick = () => { saveAi(collect()); toast("✓ Pengaturan AI Gratis disimpan!"); };
      b.querySelector("#ai-test").onclick = async () => {
        saveAi(collect());
        const st = b.querySelector("#ai-st"); st.textContent = "Menguji...";
        try { const res = await callFreeAI("Balas singkat.", "Balas: OK CITEXLR"); st.innerHTML = `<span class="v03-pill">Terhubung: ${esc(res.provider)}</span>`; }
        catch (e) { st.innerHTML = `<span class="v03-pill bad">${esc(e.message)}</span>`; }
      };
    }
  }

  function init() {
    if (document.getElementById("v04-modal")) return;
    syncBridge();
    const nav = document.querySelector(".v03-nav");
    if (nav) {
      const badge = nav.querySelector(".v03-badge"); if (badge) badge.textContent = "v0.4.0";
      nav.insertAdjacentHTML("beforeend", `<button class="v03-btn" data-v04="online">🌍 Riset Online & OpenAlex</button><button class="v03-btn" data-v04="audit">🛡️ Klaim & Cek DOI/Retract</button><button class="v03-btn" data-v04="ai">🤖 AI Gratis & Word Bridge</button>`);
      nav.querySelectorAll("[data-v04]").forEach((btn) => { btn.onclick = () => openModal(btn.dataset.v04); });
    }
    const m = document.createElement("div");
    m.id = "v04-modal"; m.className = "v03-modal hidden";
    m.innerHTML = `<div class="v03-dialog"><div class="v03-head"><h3><img src="assets/logo.png" alt="" style="width:20px;height:20px;object-fit:contain"/> CITEXLR v0.4.0 Studio</h3><button id="v04-x" class="btn-outline" style="padding:4px 10px">Tutup</button></div>
      <div class="v03-tabs"><button class="v04-tab v03-tab" data-tab="online">🌍 Riset Online</button><button class="v04-tab v03-tab" data-tab="audit">🛡️ Klaim & DOI</button><button class="v04-tab v03-tab" data-tab="ai">🤖 AI Gratis & Word</button></div>
      <div id="v04-body" class="v03-body"></div></div>`;
    document.body.appendChild(m);
    m.querySelector("#v04-x").onclick = () => m.classList.add("hidden");
    m.addEventListener("click", (e) => { if (e.target === m) m.classList.add("hidden"); });
    m.querySelectorAll(".v04-tab").forEach((t) => { t.onclick = () => renderTab(t.dataset.tab); });
    window.CITEXLR_AI = { callFreeAI, syncBridge };
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
