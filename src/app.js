const STORAGE_KEY = "citexlr_refs_v1";
const COL_KEY = "citexlr_cols_v1";
const THEME_KEY = "citexlr_theme";

let refs = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
let collections = JSON.parse(localStorage.getItem(COL_KEY) || '["Referensi Utama"]');
let activeFilter = "all";
let selectedId = null;
let lastAuditUsed = [];

const $ = (s) => document.querySelector(s);

// Restore saved theme
const savedTheme = localStorage.getItem(THEME_KEY) || "dark";
document.documentElement.setAttribute("data-theme", savedTheme);

const CORP_HINTS = /\b(kemantren|pemerintah|kementerian|dinas|badan|bps|who|unesco|ieee|iso|sekretariat|universitas|institut|lembaga|komisi|bappeda|pemkot|pemkab|pemprov|organization|ministry|department)\b/i;

function getActiveCollection() {
  if (activeFilter.startsWith("col:")) return activeFilter.slice(4);
  return collections[0] || "";
}

function ensureCollection(name) {
  const clean = (name || "").trim();
  if (clean && !collections.includes(clean)) collections.push(clean);
  return clean;
}

function isCorporate(r) {
  if (typeof r.corporate === "boolean") return r.corporate;
  const auth = parseAuthors(r.authors);
  return auth.length === 1 && !auth[0].includes(",") && CORP_HINTS.test(auth[0]);
}

function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(refs));
  localStorage.setItem(COL_KEY, JSON.stringify(collections));
}

function toast(msg) {
  const el = $("#toast");
  el.textContent = msg;
  el.classList.add("show");
  setTimeout(() => el.classList.remove("show"), 2700);
}

function uid() {
  return "r_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

function esc(s) {
  return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function parseAuthors(str) {
  return (str || "").split(";").map((s) => s.trim()).filter(Boolean);
}

function surname(a) {
  if (a.includes(",")) return a.split(",")[0].trim();
  const parts = a.split(/\s+/);
  return parts[parts.length - 1] || a;
}

function shortAuthorsLabel(r) {
  if (isCorporate(r)) return parseAuthors(r.authors)[0] || "";
  const auth = parseAuthors(r.authors);
  const etal = $("#etal-select").value;
  if (auth.length === 0) return "";
  if (auth.length === 1) return surname(auth[0]);
  if (auth.length === 2) return `${surname(auth[0])} & ${surname(auth[1])}`;
  return `${surname(auth[0])} ${etal}`;
}

function formatAuthorsAPA(r) {
  const authors = parseAuthors(r.authors);
  if (isCorporate(r)) return authors.join("; ") + ".";
  const fmt = (a) => {
    if (a.includes(",")) {
      const [last, first] = a.split(",").map((x) => x.trim());
      const init = (first || "").split(/\s+/).filter(Boolean).map((n) => n[0].toUpperCase() + ".").join(" ");
      return init ? `${last}, ${init}` : last;
    }
    const parts = a.split(/\s+/);
    if (parts.length === 1) return parts[0];
    const last = parts.pop();
    const init = parts.map((n) => n[0].toUpperCase() + ".").join(" ");
    return `${last}, ${init}`;
  };
  const list = authors.map(fmt);
  if (list.length === 0) return "";
  if (list.length === 1) return list[0];
  if (list.length === 2) return `${list[0]}, & ${list[1]}`;
  return `${list.slice(0, -1).join(", ")}, & ${list[list.length - 1]}`;
}

function formatInText(r, idx = 1, narrative = false) {
  const style = $("#style-select").value;
  if (style === "ieee") return `[${idx}]`;
  const who = shortAuthorsLabel(r);
  if (!who) return `(${r.year})`;
  if (narrative) return `${who} (${r.year})`;
  const sep = style === "harvard" ? " " : ", ";
  return `(${who}${sep}${r.year})`;
}

function formatBibParts(r, idx = 1) {
  const style = $("#style-select").value;
  const doiRaw = (r.doi || "").trim();
  const isIsbn = /^(97[89][\-\s]?)?[0-9\-]{9,17}[0-9Xx]$/.test(doiRaw);
  const doiUrl = doiRaw && !isIsbn ? (doiRaw.startsWith("http") ? doiRaw : `https://doi.org/${doiRaw}`) : (r.url || "");
  const isbnTxt = isIsbn ? `ISBN: ${doiRaw}.` : "";

  if (style === "ieee") {
    const aStr = isCorporate(r) ? r.authors : parseAuthors(r.authors).join(", ");
    const vol = r.volume ? `, vol. ${r.volume}` : "";
    const iss = r.issue ? `, no. ${r.issue}` : "";
    const pg = r.pages ? `, pp. ${r.pages}` : "";
    const tail = doiUrl ? ` ${doiUrl}` : "";
    const plain = `[${idx}] ${aStr}, "${r.title}," ${r.source || ""}${vol}${iss}${pg}, ${r.year}.${tail}`.replace(/\s+/g, " ").trim();
    const html = `[${idx}] ${esc(aStr)}, "${esc(r.title)}," <i>${esc(r.source || "")}</i>${esc(vol + iss + pg)}, ${esc(r.year)}.${tail ? " " + esc(tail.trim()) : ""}`;
    return { plain, html };
  }

  const aApa = formatAuthorsAPA(r);
  if (r.type === "book" || r.type === "regulation") {
    const src = r.source ? `${r.source}.` : "";
    const plain = `${aApa} (${r.year}). ${r.title}. ${src} ${isbnTxt} ${doiUrl}`.replace(/\s+/g, " ").trim();
    const html = `${esc(aApa)} (${esc(r.year)}). <i>${esc(r.title)}</i>. ${esc(src)} ${esc(isbnTxt)} ${esc(doiUrl)}`.replace(/\s+/g, " ").trim();
    return { plain, html };
  }

  const vol = r.volume ? `${r.volume}` : "";
  const iss = r.issue ? `(${r.issue})` : "";
  const pg = r.pages ? `, ${r.pages}` : "";
  const srcPlain = r.source ? `${r.source}${vol ? ", " + vol + iss : ""}${pg}.` : "";
  const srcHtml = r.source ? `<i>${esc(r.source)}</i>${vol ? `, <i>${esc(vol)}</i>${esc(iss)}` : ""}${esc(pg)}.` : "";
  const plain = `${aApa} (${r.year}). ${r.title}. ${srcPlain} ${doiUrl}`.replace(/\s+/g, " ").trim();
  const html = `${esc(aApa)} (${esc(r.year)}). ${esc(r.title)}. ${srcHtml} ${esc(doiUrl)}`.replace(/\s+/g, " ").trim();
  return { plain, html };
}

function getFiltered() {
  const q = $("#search").value.trim().toLowerCase();
  const sortMode = $("#sort-select").value;
  return refs
    .filter((r) => {
      if (activeFilter === "all") return true;
      if (activeFilter === "fav") return !!r.fav;
      if (activeFilter === "unread") return (r.status || "unread") === "unread";
      if (activeFilter.startsWith("col:")) return (r.collection || "") === activeFilter.slice(4);
      return r.type === activeFilter;
    })
    .filter((r) => {
      if (!q) return true;
      return [r.title, r.authors, r.year, r.source, r.doi, r.tags, r.notes, r.collection].join(" ").toLowerCase().includes(q);
    })
    .sort((a, b) => {
      if (sortMode === "year-desc") return (Number(b.year) || 0) - (Number(a.year) || 0);
      if (sortMode === "year-asc") return (Number(a.year) || 0) - (Number(b.year) || 0);
      if (sortMode === "type") return (a.type || "").localeCompare(b.type || "");
      return formatBibParts(a).plain.localeCompare(formatBibParts(b).plain);
    });
}

function renderCounts() {
  $("#cnt-all").textContent = refs.length;
  ["journal", "book", "proceedings", "regulation", "website"].forEach((t) => {
    $("#cnt-" + t).textContent = refs.filter((r) => r.type === t).length;
  });
  $("#cnt-fav").textContent = refs.filter((r) => r.fav).length;
  $("#cnt-unread").textContent = refs.filter((r) => (r.status || "unread") === "unread").length;

  const colList = $("#collections-list");
  const dl = $("#col-datalist");
  colList.innerHTML = "";
  dl.innerHTML = "";
  collections.forEach((c) => {
    const opt = document.createElement("option");
    opt.value = c;
    dl.appendChild(opt);

    const row = document.createElement("div");
    row.className = "col-row";
    const btn = document.createElement("button");
    btn.className = "nav-btn" + (activeFilter === "col:" + c ? " active" : "");
    btn.dataset.filter = "col:" + c;
    const cnt = refs.filter((r) => (r.collection || "") === c).length;
    btn.innerHTML = `${esc(c)} <span>${cnt}</span>`;
    btn.onclick = () => setFilter("col:" + c, c);
    row.appendChild(btn);

    if (collections.length > 1) {
      const del = document.createElement("button");
      del.className = "col-del";
      del.title = `Hapus koleksi "${c}"`;
      del.textContent = "×";
      del.onclick = (e) => {
        e.stopPropagation();
        if (!confirm(`Hapus koleksi "${c}"? Referensi di dalamnya tetap tersimpan di Semua Referensi.`)) return;
        collections = collections.filter((x) => x !== c);
        if (activeFilter === "col:" + c) activeFilter = "all";
        save();
        render();
        toast(`Koleksi "${c}" dihapus`);
      };
      row.appendChild(del);
    }
    colList.appendChild(row);
  });
}

function setFilter(f, label) {
  activeFilter = f;
  document.querySelectorAll(".sidebar .nav-btn").forEach((b) => b.classList.toggle("active", b.dataset.filter === f));
  $("#list-title").textContent = label || f;
  render();
}

function render() {
  renderCounts();
  const list = getFiltered();
  const container = $("#ref-list");
  if (!list.length) {
    container.innerHTML = `<div class="empty-state">Belum ada referensi di tampilan ini.<br/>Tarik lewat <strong>DOI / arXiv / ISBN</strong>, klik <strong>+ Tambah</strong>, atau <strong>Import (.json / .bib / .ris)</strong>.</div>`;
    $("#detail-pane").innerHTML = `<div class="empty-state">Pilih referensi untuk melihat detail, sitasi, atau catatan.</div>`;
    return;
  }
  container.innerHTML = "";
  list.forEach((r) => {
    const card = document.createElement("div");
    card.className = "ref-card" + (r.id === selectedId ? " selected" : "");
    const statusBadge = r.status === "done" ? `<span class="badge done">Selesai</span>` : "";
    const corpBadge = isCorporate(r) ? `<span class="badge corp">Instansi</span>` : "";
    card.innerHTML = `
      <div class="ref-card-title">${esc(r.title)}</div>
      <div class="ref-card-meta">
        <span class="badge">${esc(r.type)}</span>${corpBadge}${statusBadge}
        ${esc(shortAuthorsLabel(r))} (${esc(r.year)}) ${r.source ? "• " + esc(r.source) : ""} ${r.fav ? "★" : ""}
      </div>
    `;
    card.onclick = () => { selectedId = r.id; render(); };
    container.appendChild(card);
  });
  const sel = list.find((x) => x.id === selectedId) || list[0];
  selectedId = sel.id;
  renderDetail(sel, list.indexOf(sel) + 1);
}

function renderDetail(r, idx) {
  const inTextParen = formatInText(r, idx, false);
  const inTextNarr = formatInText(r, idx, true);
  const bib = formatBibParts(r, idx);
  $("#detail-pane").innerHTML = `
    <div class="detail-box">
      <div style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start;">
        <h3 style="margin:0 0 6px;font-size:15px;">${esc(r.title)}</h3>
        <button class="chip-btn" id="btn-fav">${r.fav ? "★ Favorit" : "☆ Favorit"}</button>
      </div>
      <p class="muted"><strong>Penulis:</strong> ${esc(r.authors)} ${isCorporate(r) ? "(<em>Instansi</em>)" : ""}</p>
      <p class="muted"><strong>Sumber:</strong> ${esc(r.source || "-")} ${r.volume ? `• Vol ${esc(r.volume)}` : ""}${r.issue ? `(${esc(r.issue)})` : ""} ${r.pages ? `• hlm. ${esc(r.pages)}` : ""}</p>
      <p class="muted"><strong>Tahun:</strong> ${esc(r.year)} ${r.collection ? `• <strong>Koleksi:</strong> ${esc(r.collection)}` : ""}</p>
      ${r.doi ? `<p class="muted"><strong>DOI/ISBN:</strong> ${esc(r.doi)}</p>` : ""}
      ${r.tags ? `<p class="muted"><strong>Tag:</strong> ${esc(r.tags)}</p>` : ""}
      <div class="btn-row" style="margin-top:10px;">
        <button class="btn-outline" id="btn-edit">Edit</button>
        <button class="btn-outline" id="btn-toggle-read">${r.status === "done" ? "Tandai Belum Dibaca" : "Tandai Selesai Baca"}</button>
        <button class="btn-danger" id="btn-del">Hapus</button>
      </div>
    </div>

    <div class="detail-box">
      <h4>Sitasi Dalam Teks (${$("#style-select").value.toUpperCase()})</h4>
      <div class="cite-preview"><strong>Parentetik:</strong> ${esc(inTextParen)} &nbsp;|&nbsp; <strong>Naratif:</strong> ${esc(inTextNarr)}</div>
      <div class="btn-row">
        <button class="chip-btn" id="btn-copy-paren">Salin Parentetik</button>
        <button class="chip-btn" id="btn-copy-narr">Salin Naratif</button>
      </div>
    </div>

    <div class="detail-box">
      <h4>Entri Daftar Pustaka (Cetak Miring Otomatis)</h4>
      <div class="cite-preview">${bib.html}</div>
      <button class="chip-btn" id="btn-copy-one">Salin Entri ke Word</button>
    </div>

    <div class="detail-box">
      <h4>Catatan / Kutipan</h4>
      <div class="cite-preview">${r.notes ? esc(r.notes).replace(/\n/g, "<br>") : "<em>Belum ada catatan.</em>"}</div>
    </div>
  `;
  $("#btn-fav").onclick = () => { r.fav = !r.fav; save(); render(); };
  $("#btn-toggle-read").onclick = () => { r.status = r.status === "done" ? "unread" : "done"; save(); render(); };
  $("#btn-edit").onclick = () => openModal(r);
  $("#btn-del").onclick = () => {
    refs = refs.filter((x) => x.id !== r.id);
    selectedId = null;
    save(); render(); toast("Referensi dihapus");
  };
  $("#btn-copy-paren").onclick = () => { navigator.clipboard.writeText(inTextParen); toast("Sitasi parentetik disalin"); };
  $("#btn-copy-narr").onclick = () => { navigator.clipboard.writeText(inTextNarr); toast("Sitasi naratif disalin"); };
  $("#btn-copy-one").onclick = () => copyRichHtml(bib.html, bib.plain, "Entri rapi disalin (siap tempel ke Word)");
}

async function copyRichHtml(html, plain, msg) {
  try {
    if (window.ClipboardItem) {
      const item = new ClipboardItem({
        "text/html": new Blob([html], { type: "text/html" }),
        "text/plain": new Blob([plain], { type: "text/plain" })
      });
      await navigator.clipboard.write([item]);
    } else {
      await navigator.clipboard.writeText(plain);
    }
    toast(msg);
  } catch {
    await navigator.clipboard.writeText(plain);
    toast(msg);
  }
}

function copyBibList(list) {
  const parts = list.map((r, i) => formatBibParts(r, i + 1));
  const html = parts.map((p) => `<p style="margin:0 0 8pt 0.5in;text-indent:-0.5in;font-family:'Times New Roman',serif;font-size:12pt;line-height:1.15;text-align:left;">${p.html}</p>`).join("");
  const plain = parts.map((p) => p.plain).join("\n\n");
  copyRichHtml(html, plain, `${list.length} entri disalin lengkap dengan cetak miring!`);
}

function openModal(r = null) {
  $("#modal-title").textContent = r ? "Edit Referensi" : "Tambah Referensi";
  $("#f-id").value = r?.id || "";
  $("#f-type").value = r?.type || "journal";
  $("#f-year").value = r?.year || new Date().getFullYear();
  $("#f-status").value = r?.status || "unread";
  $("#f-title").value = r?.title || "";
  $("#f-authors").value = r?.authors || "";
  $("#f-corporate").checked = r ? isCorporate(r) : false;
  $("#f-source").value = r?.source || "";
  $("#f-collection").value = r ? (r.collection || "") : getActiveCollection();
  $("#f-volume").value = r?.volume || "";
  $("#f-issue").value = r?.issue || "";
  $("#f-pages").value = r?.pages || "";
  $("#f-doi").value = r?.doi || "";
  $("#f-url").value = r?.url || "";
  $("#f-tags").value = r?.tags || "";
  $("#f-notes").value = r?.notes || "";
  $("#ref-modal").showModal();
}

function downloadFile(name, content, mime) {
  const blob = new Blob([content], { type: mime });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
}

function buildWordSourcesXml(list) {
  const items = list.map((r, i) => {
    const tag = (surname(parseAuthors(r.authors)[0] || "Ref") + r.year + "_" + (i + 1)).replace(/[^a-zA-Z0-9_]/g, "");
    const typeMap = { journal: "JournalArticle", book: "Book", proceedings: "ConferenceProceedings", regulation: "Report", website: "InternetSite" };
    let authorXml;
    if (isCorporate(r)) {
      authorXml = `<b:Corporate>${esc(parseAuthors(r.authors).join("; "))}</b:Corporate>`;
    } else {
      const persons = parseAuthors(r.authors).map((a) => {
        if (a.includes(",")) {
          const [last, first] = a.split(",").map((x) => x.trim());
          return `<b:Person><b:Last>${esc(last)}</b:Last><b:First>${esc(first)}</b:First></b:Person>`;
        }
        const p = a.split(/\s+/);
        const last = p.pop();
        return `<b:Person><b:Last>${esc(last)}</b:Last><b:First>${esc(p.join(" "))}</b:First></b:Person>`;
      }).join("");
      authorXml = `<b:NameList>${persons}</b:NameList>`;
    }
    const sourceTag = r.type === "journal"
      ? `<b:JournalName>${esc(r.source)}</b:JournalName>`
      : (r.type === "proceedings"
          ? `<b:ConferenceName>${esc(r.source)}</b:ConferenceName>`
          : `<b:Publisher>${esc(r.source)}</b:Publisher>`);
    return `<b:Source>
      <b:Tag>${tag}</b:Tag>
      <b:SourceType>${typeMap[r.type] || "JournalArticle"}</b:SourceType>
      <b:Author><b:Author>${authorXml}</b:Author></b:Author>
      <b:Title>${esc(r.title)}</b:Title>
      <b:Year>${esc(r.year)}</b:Year>
      ${r.source ? sourceTag : ""}
      ${r.volume ? `<b:Volume>${esc(r.volume)}</b:Volume>` : ""}
      ${r.issue ? `<b:Issue>${esc(r.issue)}</b:Issue>` : ""}
      ${r.pages ? `<b:Pages>${esc(r.pages)}</b:Pages>` : ""}
      ${r.doi ? `<b:DOI>${esc(r.doi)}</b:DOI>` : ""}
      ${r.url ? `<b:URL>${esc(r.url)}</b:URL>` : ""}
    </b:Source>`;
  }).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<b:Sources xmlns:b="http://schemas.openxmlformats.org/officeDocument/2006/bibliography" xmlns="http://schemas.openxmlformats.org/officeDocument/2006/bibliography">\n${items}\n</b:Sources>`;
}

async function syncWordOneClick() {
  const list = getFiltered();
  if (!list.length) return toast("Tidak ada referensi pada tampilan ini untuk dikirim ke Word");
  const xml = buildWordSourcesXml(list);
  const tauriInvoke = window.__TAURI__?.core?.invoke || window.__TAURI__?.invoke;
  if (tauriInvoke) {
    try {
      await tauriInvoke("sync_word_sources", { xmlContent: xml });
      toast(`✓ ${list.length} referensi dikirim ke Word! Restart Word lalu cek Manage Sources.`);
      return;
    } catch (e) {
      toast("Gagal sync otomatis: " + e);
    }
  }
  downloadFile("Sources_CITEXLR.xml", xml, "application/xml;charset=utf-8");
  toast("Sources.xml diunduh (Corporate Author sudah otomatis rapi)");
}

function exportWordDoc(list, filename = "Daftar_Pustaka_CITEXLR.doc") {
  const rows = list.map((r, i) => {
    const p = formatBibParts(r, i + 1);
    return `<p style="margin:0 0 8pt 0.5in;text-indent:-0.5in;font-family:'Times New Roman',serif;font-size:12pt;line-height:1.15;text-align:left;">${p.html}</p>`;
  }).join("\n");
  const html = `<html><head><meta charset="utf-8"><title>Daftar Pustaka</title></head><body><h2 style="text-align:center;font-family:'Times New Roman',serif;font-size:14pt;">DAFTAR PUSTAKA</h2>${rows}</body></html>`;
  downloadFile(filename, html, "application/msword;charset=utf-8");
  toast(`${filename} diunduh (rapi + cetak miring!)`);
}

function exportBib(list) {
  const out = list.map((r, i) => {
    const key = (surname(parseAuthors(r.authors)[0] || "ref") + r.year + "_" + (i + 1)).toLowerCase().replace(/[^a-z0-9_]/g, "");
    const t = r.type === "book" ? "book" : (r.type === "proceedings" ? "inproceedings" : "article");
    return `@${t}{${key},\n  author = {${parseAuthors(r.authors).join(" and ")}},\n  title = {${r.title}},\n  journal = {${r.source || ""}},\n  year = {${r.year}},\n  volume = {${r.volume || ""}},\n  number = {${r.issue || ""}},\n  pages = {${r.pages || ""}},\n  doi = {${r.doi || ""}}\n}`;
  }).join("\n\n");
  downloadFile("citexlr_references.bib", out, "text/plain;charset=utf-8");
  toast("File .bib diunduh");
}

function exportRis(list) {
  const out = list.map((r) => {
    const ty = r.type === "book" ? "BOOK" : (r.type === "proceedings" ? "CONF" : "JOUR");
    const au = parseAuthors(r.authors).map((a) => `AU  - ${a}`).join("\n");
    return `TY  - ${ty}\n${au}\nTI  - ${r.title}\nJO  - ${r.source || ""}\nPY  - ${r.year}\nVL  - ${r.volume || ""}\nIS  - ${r.issue || ""}\nSP  - ${r.pages || ""}\nDO  - ${r.doi || ""}\nER  - `;
  }).join("\n\n");
  downloadFile("citexlr_references.ris", out, "text/plain;charset=utf-8");
  toast("File .ris diunduh");
}

// Smart Fetch: DOI / arXiv / ISBN (automatically saves into active collection!)
async function fetchAutoId() {
  const raw = $("#doi-input").value.trim();
  if (!raw) return toast("Tempel DOI, arXiv ID, atau ISBN terlebih dahulu");
  const targetCol = ensureCollection(getActiveCollection());
  $("#doi-status").textContent = "Mencari metadata...";
  try {
    let entry = null;
    if (/^\d{4}\.\d{4,5}(v\d+)?$/i.test(raw) || /arxiv\.org/i.test(raw)) {
      const id = raw.replace(/.*abs\//i, "").replace(/v\d+$/i, "").trim();
      const res = await fetch(`https://export.arxiv.org/api/query?id_list=${encodeURIComponent(id)}`);
      const xml = new DOMParser().parseFromString(await res.text(), "text/xml");
      const ent = xml.querySelector("entry");
      if (!ent) throw new Error("arXiv ID tidak ditemukan");
      const title = (ent.querySelector("title")?.textContent || id).replace(/\s+/g, " ").trim();
      const authors = Array.from(ent.querySelectorAll("author > name")).map((n) => n.textContent.trim()).join("; ");
      const year = (ent.querySelector("published")?.textContent || "").slice(0, 4) || String(new Date().getFullYear());
      entry = { id: uid(), type: "journal", title, authors, source: `arXiv preprint arXiv:${id}`, year, volume: "", issue: "", pages: "", doi: "", url: `https://arxiv.org/abs/${id}`, collection: targetCol, tags: "arXiv", notes: "", fav: false, status: "unread", corporate: false };
    } else if (/^(97[89][\-\s]?)?[0-9\-]{9,17}[0-9Xx]$/.test(raw)) {
      const isbn = raw.replace(/[^0-9Xx]/g, "");
      const res = await fetch(`https://openlibrary.org/api/books?bibkeys=ISBN:${isbn}&format=json&jscmd=data`);
      const data = await res.json();
      const book = data[`ISBN:${isbn}`];
      if (!book) throw new Error("ISBN tidak ditemukan");
      const authors = (book.authors || []).map((a) => a.name).join("; ");
      const year = (book.publish_date || "").match(/\d{4}/)?.[0] || String(new Date().getFullYear());
      entry = { id: uid(), type: "book", title: book.title || isbn, authors, source: (book.publishers?.[0]?.name || ""), year, volume: "", issue: "", pages: "", doi: raw, url: book.url || "", collection: targetCol, tags: "ISBN, Buku", notes: "", fav: false, status: "unread", corporate: false };
    } else {
      const doi = raw.replace(/^https?:\/\/(dx\.)?doi\.org\//i, "");
      const res = await fetch(`https://api.crossref.org/works/${encodeURIComponent(doi)}`);
      if (!res.ok) throw new Error("DOI tidak ditemukan. Pastikan input berupa DOI (10.xxxx/...), bukan URL halaman web.");
      const { message: m } = await res.json();
      const authors = (m.author || []).map((a) => `${a.family || ""}, ${a.given || ""}`.replace(/,\s*$/, "")).join("; ");
      const year = m.issued?.["date-parts"]?.[0]?.[0] || new Date().getFullYear();
      entry = {
        id: uid(),
        type: m.type === "book" ? "book" : (m.type === "proceedings-article" ? "proceedings" : "journal"),
        title: (m.title && m.title[0]) || doi,
        authors,
        source: (m["container-title"] && m["container-title"][0]) || "",
        year: String(year),
        volume: m.volume || "",
        issue: m.issue || "",
        pages: m.page || "",
        doi,
        url: m.URL || `https://doi.org/${doi}`,
        collection: targetCol,
        tags: "", notes: "", fav: false, status: "unread", corporate: false
      };
    }
    refs.unshift(entry);
    selectedId = entry.id;
    save(); render();
    $("#doi-input").value = "";
    $("#doi-status").textContent = `Masuk ke "${targetCol}"`;
    toast(`✓ Ditambahkan ke koleksi "${targetCol}"`);
  } catch (e) {
    $("#doi-status").textContent = "Gagal mengambil data";
    toast("Error: " + e.message);
  }
}

// Robust .bib parser (handles nested braces & quoted values)
function parseBibImport(txt, targetCol) {
  const blocks = txt.split(/@\w+\s*\{/i).slice(1);
  return blocks.map((b) => {
    const field = (name) => {
      const m = b.match(new RegExp("\\b" + name + "\\s*=\\s*(\\{((?:[^{}]|\\{[^{}]*\\})*)\\}|\"([^\"]*)\"|(\\d{4}))", "i"));
      return (m?.[2] ?? m?.[3] ?? m?.[4] ?? "").replace(/[{}]/g, "").trim();
    };
    const title = field("title");
    if (!title) return null;
    return {
      id: uid(),
      type: /\bbook\b/i.test(b.slice(0, 20)) ? "book" : (/\binproceedings\b/i.test(b.slice(0, 24)) ? "proceedings" : "journal"),
      title,
      authors: field("author").replace(/\s+and\s+/gi, "; "),
      source: field("journal") || field("booktitle") || field("publisher"),
      year: field("year") || String(new Date().getFullYear()),
      volume: field("volume"),
      issue: field("number"),
      pages: field("pages"),
      doi: field("doi"),
      url: field("url"),
      collection: targetCol, tags: "BibTeX", notes: "", fav: false, status: "unread", corporate: false
    };
  }).filter(Boolean);
}

function parseRisImport(txt, targetCol) {
  return txt.split(/\nER\s*-/).map((b) => {
    const lines = b.split(/\r?\n/);
    const get = (k) => lines.filter((l) => l.startsWith(k + "  -")).map((l) => l.slice(6).trim());
    const title = get("TI")[0] || get("T1")[0] || "";
    if (!title) return null;
    const ty = get("TY")[0] || "JOUR";
    return {
      id: uid(),
      type: ty === "BOOK" ? "book" : (ty === "CONF" ? "proceedings" : "journal"),
      title,
      authors: get("AU").join("; "),
      source: get("JO")[0] || get("T2")[0] || get("PB")[0] || "",
      year: (get("PY")[0] || "").slice(0, 4) || String(new Date().getFullYear()),
      volume: get("VL")[0] || "",
      issue: get("IS")[0] || "",
      pages: get("SP")[0] || "",
      doi: get("DO")[0] || "",
      url: get("UR")[0] || "",
      collection: targetCol, tags: "RIS", notes: "", fav: false, status: "unread", corporate: false
    };
  }).filter(Boolean);
}

// Pure-JS DOCX text extractor
async function extractDocxText(arrayBuffer) {
  const bytes = new Uint8Array(arrayBuffer);
  const view = new DataView(arrayBuffer);
  let pos = 0;
  while (pos + 30 < bytes.length) {
    const sig = view.getUint32(pos, true);
    if (sig !== 0x04034b50) break;
    const method = view.getUint16(pos + 8, true);
    const compSize = view.getUint32(pos + 18, true);
    const nameLen = view.getUint16(pos + 26, true);
    const extraLen = view.getUint16(pos + 28, true);
    const name = new TextDecoder().decode(bytes.subarray(pos + 30, pos + 30 + nameLen));
    const dataStart = pos + 30 + nameLen + extraLen;
    if (name === "word/document.xml") {
      const comp = bytes.subarray(dataStart, dataStart + compSize);
      let xmlBytes = comp;
      if (method === 8) {
        const ds = new DecompressionStream("deflate-raw");
        const stream = new Blob([comp]).stream().pipeThrough(ds);
        xmlBytes = new Uint8Array(await new Response(stream).arrayBuffer());
      }
      const xmlText = new TextDecoder().decode(xmlBytes);
      return xmlText.replace(/<\/w:p>/g, "\n").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
    }
    pos = dataStart + compSize;
  }
  throw new Error("word/document.xml tidak ditemukan di file .docx ini.");
}

// Event bindings
document.querySelectorAll(".sidebar .nav-btn").forEach((b) => {
  b.onclick = () => setFilter(b.dataset.filter, b.childNodes[0].textContent.trim());
});
$("#search").oninput = render;
$("#sort-select").onchange = render;
$("#style-select").onchange = render;
$("#etal-select").onchange = render;
$("#btn-theme").onclick = () => {
  const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
  document.documentElement.setAttribute("data-theme", next);
  localStorage.setItem(THEME_KEY, next);
};
$("#btn-new").onclick = () => openModal(null);
$("#btn-cancel-modal").onclick = () => $("#ref-modal").close();
$("#btn-fetch-id").onclick = fetchAutoId;
$("#doi-input").onkeydown = (e) => { if (e.key === "Enter") { e.preventDefault(); fetchAutoId(); } };
$("#btn-sync-word").onclick = syncWordOneClick;

$("#btn-add-col").onclick = () => {
  const name = prompt("Nama koleksi baru:");
  const clean = (name || "").trim();
  if (clean && !collections.includes(clean)) {
    collections.push(clean);
    save();
    setFilter("col:" + clean, clean);
    toast(`Koleksi "${clean}" dibuat dan aktif`);
  }
};

$("#btn-dedupe").onclick = () => {
  const seen = new Set();
  const before = refs.length;
  refs = refs.filter((r) => {
    const key = r.doi ? "doi:" + r.doi.toLowerCase() : "t:" + (r.title || "").toLowerCase().trim() + "|" + r.year;
    if (seen.has(key)) return false;
    seen.add(key); return true;
  });
  save(); render();
  toast(before === refs.length ? "Tidak ada duplikat ditemukan" : `${before - refs.length} referensi duplikat dihapus`);
};

$("#ref-form").onsubmit = (e) => {
  e.preventDefault();
  const id = $("#f-id").value;
  const col = ensureCollection($("#f-collection").value);
  const data = {
    id: id || uid(),
    type: $("#f-type").value,
    year: $("#f-year").value.trim(),
    status: $("#f-status").value,
    title: $("#f-title").value.trim(),
    authors: $("#f-authors").value.trim(),
    corporate: $("#f-corporate").checked,
    source: $("#f-source").value.trim(),
    collection: col,
    volume: $("#f-volume").value.trim(),
    issue: $("#f-issue").value.trim(),
    pages: $("#f-pages").value.trim(),
    doi: $("#f-doi").value.trim(),
    url: $("#f-url").value.trim(),
    tags: $("#f-tags").value.trim(),
    notes: $("#f-notes").value.trim(),
    fav: id ? !!refs.find((x) => x.id === id)?.fav : false
  };
  if (id) refs = refs.map((x) => (x.id === id ? data : x));
  else refs.unshift(data);
  selectedId = data.id;
  save(); $("#ref-modal").close(); render();
  toast(id ? "Perubahan disimpan" : `Referensi disimpan ke "${col || "Semua Referensi"}"`);
};

$("#btn-copy-bib").onclick = () => copyBibList(getFiltered());
$("#btn-exp-word").onclick = () => exportWordDoc(getFiltered());
$("#btn-exp-xml").onclick = () => {
  downloadFile("Sources_CITEXLR.xml", buildWordSourcesXml(getFiltered()), "application/xml;charset=utf-8");
  toast("Sources.xml diunduh");
};
$("#btn-exp-bib").onclick = () => exportBib(getFiltered());
$("#btn-exp-ris").onclick = () => exportRis(getFiltered());
$("#btn-exp-json").onclick = () => downloadFile("citexlr_backup.json", JSON.stringify(getFiltered(), null, 2), "application/json");

$("#btn-import").onclick = () => $("#file-import").click();
$("#file-import").onchange = async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const text = await file.text();
  const targetCol = ensureCollection(getActiveCollection());
  let added = 0;
  try {
    if (file.name.endsWith(".json")) {
      const arr = JSON.parse(text);
      if (Array.isArray(arr)) {
        arr.forEach((x) => {
          const col = x.collection ? ensureCollection(x.collection) : targetCol;
          refs.push({ ...x, id: uid(), collection: col });
        });
        added = arr.length;
      }
    } else if (file.name.endsWith(".bib")) {
      const arr = parseBibImport(text, targetCol);
      arr.forEach((x) => refs.push(x));
      added = arr.length;
    } else if (file.name.endsWith(".ris")) {
      const arr = parseRisImport(text, targetCol);
      arr.forEach((x) => refs.push(x));
      added = arr.length;
    }
    save(); render(); toast(`${added} referensi berhasil diimpor`);
  } catch (err) {
    toast("Gagal impor: " + err.message);
  }
  e.target.value = "";
};

// Audit Word (.docx / Teks)
$("#btn-audit-tab").onclick = () => $("#audit-modal").showModal();
$("#btn-close-audit").onclick = () => $("#audit-modal").close();
$("#btn-pick-docx").onclick = () => $("#file-docx").click();
$("#file-docx").onchange = async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  $("#docx-status").textContent = "Membaca " + file.name + "...";
  try {
    const txt = file.name.endsWith(".docx") ? await extractDocxText(await file.arrayBuffer()) : await file.text();
    $("#audit-text").value = txt;
    $("#docx-status").textContent = `✓ ${file.name} berhasil dibaca (${txt.length.toLocaleString("id-ID")} karakter)`;
    $("#btn-run-audit").click();
  } catch (err) {
    $("#docx-status").textContent = "Gagal membaca .docx: " + err.message;
  }
  e.target.value = "";
};

$("#btn-run-audit").onclick = () => {
  const raw = $("#audit-text").value;
  const txt = raw.toLowerCase();
  const used = [];
  const unused = [];
  refs.forEach((r) => {
    const checkKey = isCorporate(r) ? (parseAuthors(r.authors)[0] || "").toLowerCase() : surname(parseAuthors(r.authors)[0] || "").toLowerCase();
    const ok = checkKey && txt.includes(checkKey) && txt.includes(String(r.year));
    if (ok) used.push(r); else unused.push(r);
  });
  lastAuditUsed = used;
  $("#btn-copy-used-bib").style.display = used.length ? "inline-block" : "none";
  $("#btn-exp-used-doc").style.display = used.length ? "inline-block" : "none";

  const hasEtAl = /et al\./i.test(raw);
  const hasDkk = /\bdkk\./i.test(raw);
  const warn = hasEtAl && hasDkk
    ? `<div class="warn-bar">⚠️ Terdeteksi campuran <strong>et al.</strong> dan <strong>dkk.</strong> dalam naskah. Sebaiknya seragamkan salah satu menggunakan Find & Replace (<code>Ctrl+H</code>) di Word.</div>`
    : "";
  $("#audit-result").innerHTML = `
    ${warn}
    <div class="audit-grid">
      <div class="audit-box">
        <h4 style="color:#10b981;">✓ Dipakai di Laporan (${used.length})</h4>
        <ul>${used.map((r) => `<li>${esc(shortAuthorsLabel(r))} (${esc(r.year)})</li>`).join("") || "<li>Tidak ada</li>"}</ul>
      </div>
      <div class="audit-box">
        <h4 style="color:#ef4444;">✗ Belum Terdeteksi (${unused.length})</h4>
        <ul>${unused.map((r) => `<li>${esc(shortAuthorsLabel(r))} (${esc(r.year)})</li>`).join("") || "<li>Semua terpakai!</li>"}</ul>
      </div>
    </div>
  `;
};
$("#btn-copy-used-bib").onclick = () => copyBibList(lastAuditUsed);
$("#btn-exp-used-doc").onclick = () => exportWordDoc(lastAuditUsed, "Daftar_Pustaka_Terpakai_CITEXLR.doc");

// Keyboard shortcuts
document.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
    e.preventDefault(); $("#search").focus();
  }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "n") {
    e.preventDefault(); openModal(null);
  }
});

render();
