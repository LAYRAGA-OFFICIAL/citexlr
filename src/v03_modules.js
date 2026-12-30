(function () {
  "use strict";
  const STORE_PAGES = "citexlr_v03_page_index";
  const tauriInvoke = (cmd, args) => {
    const inv = window.__TAURI__?.core?.invoke || window.__TAURI__?.invoke;
    return typeof inv === "function" ? inv(cmd, args) : Promise.reject(new Error("NO_TAURI"));
  };
  const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const getRefs = () => { try { return JSON.parse(localStorage.getItem("citexlr_refs_v1") || "[]"); } catch (_) { return []; } };
  const saveRefs = (arr) => {
    localStorage.setItem("citexlr_refs_v1", JSON.stringify(arr));
    if (typeof window.render === "function") try { window.render(); } catch (_) {}
  };
  const getPages = () => { try { return JSON.parse(localStorage.getItem(STORE_PAGES) || "[]"); } catch (_) { return []; } };
  const savePages = (arr) => { try { localStorage.setItem(STORE_PAGES, JSON.stringify(arr)); } catch (_) {} };
  const activeCol = () => document.querySelector("#collections-list .nav-btn.active")?.dataset?.col || "Referensi Utama";
  const toast = (m) => {
    const t = document.getElementById("toast");
    if (!t) return;
    t.textContent = m; t.classList.add("show");
    clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove("show"), 3000);
  };
  const firstLast = (r) => {
    const a = String(r.authors || "Anonim").split(";")[0].trim();
    return a.includes(",") ? a.split(",")[0].trim() : (a.split(/\s+/).pop() || "Anonim");
  };
  const citeWithPage = (r, pg, etal) => {
    const n = String(r.authors || "").split(";").filter(Boolean).length || 1;
    const p = pg ? `, ${etal === "dkk." ? "hlm." : "p."} ${pg}` : "";
    if (n === 1) return `(${firstLast(r)}, ${r.year || "n.d."}${p})`;
    if (n === 2) {
      const a2 = firstLast({ authors: String(r.authors).split(";")[1] || "" });
      return `(${firstLast(r)} ${etal === "dkk." ? "dan" : "&"} ${a2}, ${r.year || "n.d."}${p})`;
    }
    return `(${firstLast(r)} ${etal}, ${r.year || "n.d."}${p})`;
  };

  function crc32(b) {
    let c = 0xffffffff;
    for (let i = 0; i < b.length; i++) { c ^= b[i]; for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0); }
    return (c ^ 0xffffffff) >>> 0;
  }
  function makeZip(files) {
    const enc = new TextEncoder(), loc = [], cen = [];
    let off = 0;
    files.forEach((f) => {
      const nb = enc.encode(f.name), db = enc.encode(f.data), crc = crc32(db);
      const lh = new Uint8Array(30 + nb.length), dv = new DataView(lh.buffer);
      dv.setUint32(0, 0x04034b50, true); dv.setUint16(4, 20, true);
      dv.setUint32(14, crc, true); dv.setUint32(18, db.length, true); dv.setUint32(22, db.length, true);
      dv.setUint16(26, nb.length, true); lh.set(nb, 30); loc.push(lh, db);
      const ch = new Uint8Array(46 + nb.length), cv = new DataView(ch.buffer);
      cv.setUint32(0, 0x02014b50, true); cv.setUint16(4, 20, true); cv.setUint16(6, 20, true);
      cv.setUint32(16, crc, true); cv.setUint32(20, db.length, true); cv.setUint32(24, db.length, true);
      cv.setUint16(28, nb.length, true); cv.setUint32(42, off, true); ch.set(nb, 46); cen.push(ch);
      off += lh.length + db.length;
    });
    const cdSz = cen.reduce((s, x) => s + x.length, 0);
    const eocd = new Uint8Array(22), ev = new DataView(eocd.buffer);
    ev.setUint32(0, 0x06054b50, true); ev.setUint16(8, files.length, true); ev.setUint16(10, files.length, true);
    ev.setUint32(12, cdSz, true); ev.setUint32(16, off, true);
    return new Blob([...loc, ...cen, eocd], { type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" });
  }
  function exportBibDocx(spacing) {
    const refs = [...getRefs()].sort((a, b) => firstLast(a).localeCompare(firstLast(b)));
    const twip = Math.round((parseFloat(spacing) || 1.5) * 240);
    const x = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    const ps = [`<w:p><w:pPr><w:jc w:val="center"/><w:spacing w:after="240" w:line="${twip}" w:lineRule="auto"/></w:pPr><w:r><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman"/><w:b/><w:sz w:val="24"/></w:rPr><w:t>DAFTAR PUSTAKA</w:t></w:r></w:p>`];
    refs.forEach((r) => {
      const line = `${r.authors || "Anonim"} (${r.year || "n.d."}). ${r.title || ""}. ${r.source || ""}${r.volume ? ", " + r.volume : ""}${r.issue ? "(" + r.issue + ")" : ""}${r.pages ? ", " + r.pages : ""}.${r.doi ? " https://doi.org/" + r.doi.replace(/^https?:\/\/doi\.org\//i, "") : ""}`;
      ps.push(`<w:p><w:pPr><w:ind w:left="720" w:hanging="720"/><w:jc w:val="left"/><w:spacing w:after="120" w:line="${twip}" w:lineRule="auto"/></w:pPr><w:r><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman"/><w:sz w:val="24"/></w:rPr><w:t xml:space="preserve">${x(line)}</w:t></w:r></w:p>`);
    });
    const blob = makeZip([
      { name: "[Content_Types].xml", data: `<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>` },
      { name: "_rels/.rels", data: `<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>` },
      { name: "word/document.xml", data: `<?xml version="1.0" encoding="UTF-8"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${ps.join("")}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1701" w:right="1701" w:bottom="1701" w:left="2268"/></w:sectPr></w:body></w:document>` },
    ]);
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = "Daftar_Pustaka_CITEXLR_v040.docx"; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 500);
    toast("✓ Daftar Pustaka .docx asli berhasil diunduh!");
  }

  function tokens(s) { return String(s || "").toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter((w) => w.length > 2); }
  function sim(q, t) {
    const qt = new Set(tokens(q)), ts = new Set(tokens(t));
    if (!qt.size || !ts.size) return 0;
    let h = 0; qt.forEach((w) => { if (ts.has(w)) h++; });
    return h / qt.size;
  }
  function parsePages(raw) {
    const parts = raw.split(/(?:^|\n)\s*\[?(?:Halaman|Hal\.?|Page|P\.?)\s*(\d+)\]?\s*[:\-]?\s*\n?/gi);
    if (parts.length > 2) {
      const out = [];
      for (let i = 1; i < parts.length; i += 2) {
        const txt = (parts[i + 1] || "").trim();
        if (txt) out.push({ page: parseInt(parts[i], 10) || 1, text: txt });
      }
      return out;
    }
    return [{ page: 1, text: raw.trim() }];
  }

  async function scrapeOjs(url) {
    let html = "";
    try { html = await tauriInvoke("fetch_url_text", { url }); }
    catch (_) { const r = await fetch(url); if (!r.ok) throw new Error("HTTP " + r.status); html = await r.text(); }
    const doc = new DOMParser().parseFromString(html, "text/html");
    const all = (n) => Array.from(doc.querySelectorAll(`meta[name="${n}"],meta[property="${n}"]`)).map((m) => m.content?.trim()).filter(Boolean);
    const one = (n) => all(n)[0] || "";
    const yr = (one("citation_publication_date") || one("citation_date") || one("DC.Date.issued")).match(/\d{4}/);
    const title = one("citation_title") || one("DC.Title") || one("og:title") || doc.title;
    if (!title) throw new Error("Metadata artikel tidak ditemukan.");
    return {
      id: "ojs_" + Date.now(), type: one("citation_journal_title") ? "journal" : "website",
      title, authors: all("citation_author").join("; ") || "Anonim",
      year: yr ? yr[0] : String(new Date().getFullYear()),
      source: one("citation_journal_title") || one("citation_conference_title") || "",
      volume: one("citation_volume"), issue: one("citation_issue"),
      pages: one("citation_firstpage") && one("citation_lastpage") ? `${one("citation_firstpage")}–${one("citation_lastpage")}` : one("citation_firstpage"),
      doi: one("citation_doi") || one("DC.Identifier.DOI"), url, tags: "OJS",
      collection: activeCol(), notes: "", fav: false, read: false,
    };
  }

  function openModal(tab) {
    const m = document.getElementById("v03-modal");
    if (!m) return;
    m.classList.remove("hidden");
    renderTab(tab || "ojs");
  }
  function renderTab(tab) {
    document.querySelectorAll(".v03-tab").forEach((t) => t.classList.toggle("active", t.dataset.tab === tab));
    const b = document.getElementById("v03-body");
    if (!b) return;
    if (tab === "ojs") {
      b.innerHTML = `<div class="v03-card"><h4>Tarik Metadata Otomatis dari URL Artikel / OJS</h4>
        <div class="v03-row"><input id="ojs-u" type="url" placeholder="https://jurnal.kampus.ac.id/index.php/jurnal/article/view/123" /><button class="btn-primary" id="ojs-go">Tarik OJS</button></div>
        <div id="ojs-st" class="v03-muted">Membaca tag <code>citation_title</code>, <code>citation_author</code>, <code>citation_doi</code>, volume & halaman.</div></div>`;
      b.querySelector("#ojs-go").onclick = async () => {
        const u = b.querySelector("#ojs-u").value.trim(), st = b.querySelector("#ojs-st");
        if (!u) return toast("Masukkan URL artikel.");
        st.textContent = "Mengambil metadata...";
        try {
          const item = await scrapeOjs(u);
          const refs = getRefs(); refs.unshift(item); saveRefs(refs);
          st.innerHTML = `<span class="v03-pill">Berhasil!</span> Masuk ke <b>${esc(item.collection)}</b>: ${esc(item.title)}`;
          toast("✓ Artikel OJS ditambahkan!");
        } catch (e) { st.innerHTML = `<span class="v03-pill bad">Gagal</span> ${esc(e.message)}`; }
      };
    } else if (tab === "docx") {
      b.innerHTML = `<div class="v03-card"><h4>1. Ekspor Daftar Pustaka ke .docx Asli</h4>
        <div class="v03-row"><select id="sp-sel"><option value="1.0">Spasi 1.0</option><option value="1.15">Spasi 1.15</option><option value="1.5" selected>Spasi 1.5</option><option value="2.0">Spasi 2.0</option></select>
        <button class="btn-primary" id="btn-exp-real-docx">Unduh Daftar Pustaka .docx</button></div>
        <div class="v03-muted">Format otomatis Times New Roman 12pt, rata kiri, hanging indent 0.5 inci.</div></div>
        <div class="v03-card"><h4>2. Standarisasi Sitasi Teks (dkk. ↔ et al.)</h4>
        <textarea id="conv-txt" class="v03-area" placeholder="Tempel teks laporan yang masih campur dkk. dan et al. ..."></textarea>
        <div class="v03-row"><button class="btn-primary" id="btn-to-etal">Seragamkan ke et al.</button><button class="btn-outline" id="btn-to-dkk">Seragamkan ke dkk.</button><button class="btn-outline" id="btn-copy-conv">Salin Hasil</button></div></div>`;
      b.querySelector("#btn-exp-real-docx").onclick = () => exportBibDocx(b.querySelector("#sp-sel").value);
      const area = b.querySelector("#conv-txt");
      b.querySelector("#btn-to-etal").onclick = () => { area.value = area.value.replace(/\bdkk\.(?!\w)/g, "et al.").replace(/\s+dan\s+(?=[A-Z][a-z]+,\s*\d{4})/g, " & "); toast("✓ Diseragamkan ke et al."); };
      b.querySelector("#btn-to-dkk").onclick = () => { area.value = area.value.replace(/\bet al\.(?!\w)/g, "dkk.").replace(/\s+&\s+(?=[A-Z][a-z]+,\s*\d{4})/g, " dan "); toast("✓ Diseragamkan ke dkk."); };
      b.querySelector("#btn-copy-conv").onclick = () => { navigator.clipboard?.writeText(area.value); toast("Hasil disalin!"); };
    } else if (tab === "pdf") {
      const refs = getRefs(), idx = getPages();
      const etal = document.getElementById("etal-select")?.value || "et al.";
      b.innerHTML = `<div class="v03-card"><h4>1. Indeks Teks / Halaman Referensi</h4>
        <div class="v03-row"><select id="p-ref"><option value="">-- Pilih Referensi --</option>${refs.map((r) => `<option value="${esc(r.id)}">${esc(firstLast(r))} (${esc(r.year)}) — ${esc(r.title.slice(0,45))}</option>`).join("")}</select></div>
        <textarea id="p-txt" class="v03-area" placeholder="Tempel teks PDF dengan penanda: Halaman 1, Halaman 2, dst. ..."></textarea>
        <div class="v03-row"><button class="btn-primary" id="p-save">Simpan Indeks Halaman</button><button class="btn-outline" id="p-clr">Kosongkan (${idx.length} hal.)</button></div></div>
        <div class="v03-card"><h4>2. Cari Kutipan + Nomor Halaman</h4>
        <div class="v03-row"><input id="q-in" type="text" placeholder="Ketik/tempel kalimat yang ingin dicari sumber & halamannya..." /><button class="btn-primary" id="q-go">Cari</button></div>
        <div id="q-out" class="v03-muted"></div></div>`;
      b.querySelector("#p-save").onclick = () => {
        const rid = b.querySelector("#p-ref").value, raw = b.querySelector("#p-txt").value.trim();
        if (!rid || !raw) return toast("Pilih referensi & isi teks.");
        const ps = parsePages(raw), cur = getPages().filter((x) => x.refId !== rid);
        ps.forEach((p) => cur.push({ refId: rid, page: p.page, text: p.text }));
        savePages(cur); toast(`✓ ${ps.length} halaman disimpan!`); renderTab("pdf");
      };
      b.querySelector("#p-clr").onclick = () => { savePages([]); renderTab("pdf"); };
      b.querySelector("#q-go").onclick = () => {
        const q = b.querySelector("#q-in").value.trim(), out = b.querySelector("#q-out");
        const hits = getPages().map((it) => ({ ...it, sc: sim(q, it.text) })).filter((x) => x.sc >= 0.2).sort((a, b) => b.sc - a.sc).slice(0, 6);
        out.innerHTML = hits.length ? hits.map((h) => {
          const r = refs.find((x) => x.id === h.refId) || { authors: "Referensi", year: "n.d." };
          const c = citeWithPage(r, h.page, etal);
          return `<div class="v03-card" style="margin-top:6px"><div class="v03-row" style="justify-content:space-between"><strong>${esc(firstLast(r))} (${esc(r.year)}) — Hal. ${h.page}</strong><span class="v03-pill">${Math.round(h.sc * 100)}%</span></div><div class="v03-muted">"${esc(h.text.slice(0, 260))}..."</div><div class="v03-row"><code>${esc(c)}</code><button class="btn-outline" data-cp="${esc(c)}">Salin</button></div></div>`;
        }).join("") : "Belum ada kutipan yang cocok.";
        out.querySelectorAll("[data-cp]").forEach((btn) => { btn.onclick = () => { navigator.clipboard?.writeText(btn.dataset.cp); toast("Disalin: " + btn.dataset.cp); }; });
      };
    }
  }

  function init() {
    if (document.getElementById("v03-modal")) return;
    const footer = document.querySelector(".sidebar-footer");
    if (footer) {
      const nav = document.createElement("div");
      nav.className = "v03-nav";
      nav.innerHTML = `<div class="v03-lbl"><span>FITUR BARU</span><span class="v03-badge">v0.4.0</span></div>
        <button class="v03-btn" data-o="ojs">🌐 Tarik URL OJS</button>
        <button class="v03-btn" data-o="docx">📄 Ekspor .docx & dkk↔et al.</button>
        <button class="v03-btn" data-o="pdf">🔎 Kutipan PDF & Halaman</button>`;
      footer.parentNode.insertBefore(nav, footer);
      nav.querySelectorAll("[data-o]").forEach((btn) => { btn.onclick = () => openModal(btn.dataset.o); });
    }
    const m = document.createElement("div");
    m.id = "v03-modal"; m.className = "v03-modal hidden";
    m.innerHTML = `<div class="v03-dialog"><div class="v03-head"><h3><img src="assets/logo.png" alt="" style="width:20px;height:20px;object-fit:contain"/> CITEXLR v0.4.0 Tools</h3><button id="v03-x" class="btn-outline" style="padding:4px 10px">Tutup</button></div>
      <div class="v03-tabs"><button class="v03-tab" data-tab="ojs">🌐 Tarik URL OJS</button><button class="v03-tab" data-tab="docx">📄 .docx & dkk↔et al.</button><button class="v03-tab" data-tab="pdf">🔎 Kutipan & Halaman</button></div>
      <div id="v03-body" class="v03-body"></div></div>`;
    document.body.appendChild(m);
    m.querySelector("#v03-x").onclick = () => m.classList.add("hidden");
    m.addEventListener("click", (e) => { if (e.target === m) m.classList.add("hidden"); });
    m.querySelectorAll(".v03-tab").forEach((t) => { t.onclick = () => renderTab(t.dataset.tab); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
