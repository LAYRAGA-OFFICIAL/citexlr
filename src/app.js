const STORAGE_KEY = "citexlr_refs_v1";
const COL_KEY = "citexlr_cols_v1";

let refs = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
let collections = JSON.parse(localStorage.getItem(COL_KEY) || '["Bab I & II"]');
let activeFilter = "all";
let selectedId = null;

const $ = (s) => document.querySelector(s);

function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(refs));
  localStorage.setItem(COL_KEY, JSON.stringify(collections));
}

function toast(msg) {
  const el = $("#toast");
  el.textContent = msg;
  el.classList.add("show");
  setTimeout(() => el.classList.remove("show"), 2200);
}

function uid() {
  return "r_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

function parseAuthors(str) {
  return (str || "").split(";").map((s) => s.trim()).filter(Boolean);
}

function surname(a) {
  if (a.includes(",")) return a.split(",")[0].trim();
  const parts = a.split(/\s+/);
  return parts[parts.length - 1] || a;
}

function formatAuthorsAPA(authors) {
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

function formatInText(r, idx = 1) {
  const style = $("#style-select").value;
  const etal = $("#etal-select").value;
  if (style === "ieee") return `[${idx}]`;
  const auth = parseAuthors(r.authors);
  if (auth.length === 0) return `(${r.year})`;
  if (auth.length === 1) return `(${surname(auth[0])}, ${r.year})`;
  if (auth.length === 2) return `(${surname(auth[0])} & ${surname(auth[1])}, ${r.year})`;
  return `(${surname(auth[0])} ${etal} ${r.year})`;
}

function formatBibEntry(r, idx = 1) {
  const style = $("#style-select").value;
  const authors = parseAuthors(r.authors);
  const doiPart = r.doi ? (r.doi.startsWith("http") ? r.doi : `https://doi.org/${r.doi}`) : (r.url || "");
  if (style === "ieee") {
    const aStr = authors.join(", ");
    const vol = r.volume ? `, vol. ${r.volume}` : "";
    const iss = r.issue ? `, no. ${r.issue}` : "";
    const pg = r.pages ? `, pp. ${r.pages}` : "";
    return `[${idx}] ${aStr}, "${r.title}," ${r.source || ""}${vol}${iss}${pg}, ${r.year}. ${doiPart}`.trim();
  }
  const aApa = formatAuthorsAPA(authors);
  if (r.type === "book") {
    return `${aApa} (${r.year}). ${r.title}. ${r.source || ""}. ${doiPart}`.trim();
  }
  const vol = r.volume ? `${r.volume}` : "";
  const iss = r.issue ? `(${r.issue})` : "";
  const pg = r.pages ? `, ${r.pages}` : "";
  const srcPart = r.source ? `${r.source}${vol ? ", " + vol + iss : ""}${pg}.` : "";
  return `${aApa} (${r.year}). ${r.title}. ${srcPart} ${doiPart}`.replace(/\s+/g, " ").trim();
}

function getFiltered() {
  const q = $("#search").value.trim().toLowerCase();
  return refs
    .filter((r) => {
      if (activeFilter === "all") return true;
      if (activeFilter === "fav") return !!r.fav;
      if (activeFilter.startsWith("col:")) return (r.collection || "") === activeFilter.slice(4);
      return r.type === activeFilter;
    })
    .filter((r) => {
      if (!q) return true;
      return [r.title, r.authors, r.year, r.source, r.doi, r.tags, r.notes].join(" ").toLowerCase().includes(q);
    })
    .sort((a, b) => formatBibEntry(a).localeCompare(formatBibEntry(b)));
}

function renderCounts() {
  $("#cnt-all").textContent = refs.length;
  ["journal", "book", "proceedings", "regulation"].forEach((t) => {
    $("#cnt-" + t).textContent = refs.filter((r) => r.type === t).length;
  });
  $("#cnt-fav").textContent = refs.filter((r) => r.fav).length;
  const colList = $("#collections-list");
  colList.innerHTML = "";
  collections.forEach((c) => {
    const btn = document.createElement("button");
    btn.className = "nav-btn" + (activeFilter === "col:" + c ? " active" : "");
    btn.dataset.filter = "col:" + c;
    const cnt = refs.filter((r) => (r.collection || "") === c).length;
    btn.innerHTML = `${c} <span>${cnt}</span>`;
    btn.onclick = () => setFilter("col:" + c, c);
    colList.appendChild(btn);
  });
}

function setFilter(f, label) {
  activeFilter = f;
  document.querySelectorAll(".nav-btn").forEach((b) => b.classList.toggle("active", b.dataset.filter === f));
  $("#list-title").textContent = label || f;
  render();
}

function render() {
  renderCounts();
  const list = getFiltered();
  const container = $("#ref-list");
  if (!list.length) {
    container.innerHTML = `<div class="empty-state">Belum ada referensi. Tambah manual, tarik lewat DOI, atau import .json.</div>`;
    $("#detail-pane").innerHTML = `<div class="empty-state">Pilih referensi untuk melihat detail, sitasi, atau catatan.</div>`;
    return;
  }
  container.innerHTML = "";
  list.forEach((r) => {
    const card = document.createElement("div");
    card.className = "ref-card" + (r.id === selectedId ? " selected" : "");
    const auths = parseAuthors(r.authors);
    const shortAuth = auths.length > 1 ? `${surname(auths[0])} ${$("#etal-select").value}` : (auths[0] || "");
    card.innerHTML = `
      <div class="ref-card-title">${r.title}</div>
      <div class="ref-card-meta">
        <span class="badge">${r.type}</span>
        ${shortAuth} (${r.year}) ${r.source ? "• " + r.source : ""} ${r.fav ? "★" : ""}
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
  const inText = formatInText(r, idx);
  const bib = formatBibEntry(r, idx);
  $("#detail-pane").innerHTML = `
    <div class="detail-box">
      <div style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start;">
        <h3 style="margin:0 0 6px;font-size:15px;">${r.title}</h3>
        <button class="chip-btn" id="btn-fav">${r.fav ? "★ Favorit" : "☆ Favorit"}</button>
      </div>
      <p class="muted" style="margin:2px 0;"><strong>Penulis:</strong> ${r.authors}</p>
      <p class="muted" style="margin:2px 0;"><strong>Sumber:</strong> ${r.source || "-"} ${r.volume ? `• Vol ${r.volume}` : ""}${r.issue ? `(${r.issue})` : ""} ${r.pages ? `• hlm. ${r.pages}` : ""}</p>
      <p class="muted" style="margin:2px 0;"><strong>Tahun:</strong> ${r.year} ${r.collection ? `• <strong>Koleksi:</strong> ${r.collection}` : ""}</p>
      ${r.doi ? `<p class="muted" style="margin:2px 0;"><strong>DOI/ISBN:</strong> ${r.doi}</p>` : ""}
      ${r.tags ? `<p class="muted" style="margin:2px 0;"><strong>Tag:</strong> ${r.tags}</p>` : ""}
      <div style="display:flex;gap:8px;margin-top:10px;">
        <button class="btn-outline" id="btn-edit">Edit</button>
        <button class="btn-danger" id="btn-del">Hapus</button>
      </div>
    </div>

    <div class="detail-box">
      <h4>Sitasi Dalam Teks (${$("#style-select").value.toUpperCase()})</h4>
      <div class="cite-preview">${inText}</div>
      <button class="chip-btn" id="btn-copy-intext">Salin Sitasi</button>
    </div>

    <div class="detail-box">
      <h4>Entri Daftar Pustaka</h4>
      <div class="cite-preview">${bib}</div>
      <button class="chip-btn" id="btn-copy-one">Salin Entri</button>
    </div>

    <div class="detail-box">
      <h4>Catatan / Kutipan</h4>
      <div class="cite-preview">${r.notes ? r.notes.replace(/\n/g, "<br>") : "<em>Belum ada catatan.</em>"}</div>
    </div>
  `;
  $("#btn-fav").onclick = () => { r.fav = !r.fav; save(); render(); };
  $("#btn-edit").onclick = () => openModal(r);
  $("#btn-del").onclick = () => {
    refs = refs.filter((x) => x.id !== r.id);
    selectedId = null;
    save();
    render();
    toast("Referensi dihapus");
  };
  $("#btn-copy-intext").onclick = () => { navigator.clipboard.writeText(inText); toast("Sitasi disalin"); };
  $("#btn-copy-one").onclick = () => { navigator.clipboard.writeText(bib); toast("Entri daftar pustaka disalin"); };
}

function openModal(r = null) {
  $("#modal-title").textContent = r ? "Edit Referensi" : "Tambah Referensi";
  $("#f-id").value = r?.id || "";
  $("#f-type").value = r?.type || "journal";
  $("#f-year").value = r?.year || new Date().getFullYear();
  $("#f-title").value = r?.title || "";
  $("#f-authors").value = r?.authors || "";
  $("#f-source").value = r?.source || "";
  $("#f-collection").value = r?.collection || "";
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

function escXml(s) {
  return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function exportWordSourcesXml(list) {
  const items = list.map((r, i) => {
    const tag = (surname(parseAuthors(r.authors)[0] || "Ref") + r.year + "_" + (i + 1)).replace(/[^a-zA-Z0-9_]/g, "");
    const typeMap = { journal: "JournalArticle", book: "Book", proceedings: "ConferenceProceedings", regulation: "Report", website: "InternetSite" };
    const persons = parseAuthors(r.authors).map((a) => {
      if (a.includes(",")) {
        const [last, first] = a.split(",").map((x) => x.trim());
        return `<b:Person><b:Last>${escXml(last)}</b:Last><b:First>${escXml(first)}</b:First></b:Person>`;
      }
      const p = a.split(/\s+/);
      const last = p.pop();
      return `<b:Person><b:Last>${escXml(last)}</b:Last><b:First>${escXml(p.join(" "))}</b:First></b:Person>`;
    }).join("");
    return `<b:Source>
      <b:Tag>${tag}</b:Tag>
      <b:SourceType>${typeMap[r.type] || "JournalArticle"}</b:SourceType>
      <b:Author><b:Author><b:NameList>${persons}</b:NameList></b:Author></b:Author>
      <b:Title>${escXml(r.title)}</b:Title>
      <b:Year>${escXml(r.year)}</b:Year>
      <b:JournalName>${escXml(r.source)}</b:JournalName>
      <b:Volume>${escXml(r.volume)}</b:Volume>
      <b:Issue>${escXml(r.issue)}</b:Issue>
      <b:Pages>${escXml(r.pages)}</b:Pages>
      <b:DOI>${escXml(r.doi)}</b:DOI>
      <b:URL>${escXml(r.url)}</b:URL>
    </b:Source>`;
  }).join("\n");
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<b:Sources xmlns:b="http://schemas.openxmlformats.org/officeDocument/2006/bibliography" xmlns="http://schemas.openxmlformats.org/officeDocument/2006/bibliography">\n${items}\n</b:Sources>`;
  downloadFile("Sources_CITEXLR.xml", xml, "application/xml;charset=utf-8");
  toast("Sources.xml siap di-import ke Word");
}

function exportWordDoc(list) {
  const rows = list.map((r, i) => `<p style="margin:0 0 8pt 0.5in;text-indent:-0.5in;font-family:'Times New Roman',serif;font-size:12pt;line-height:1.15;text-align:left;">${formatBibEntry(r, i + 1)}</p>`).join("\n");
  const html = `<html><head><meta charset="utf-8"><title>Daftar Pustaka</title></head><body><h2 style="text-align:center;font-family:'Times New Roman',serif;font-size:14pt;">DAFTAR PUSTAKA</h2>${rows}</body></html>`;
  downloadFile("Daftar_Pustaka_CITEXLR.doc", html, "application/msword;charset=utf-8");
  toast("File Daftar Pustaka Word (.doc) diunduh");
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

async function fetchDOI() {
  const raw = $("#doi-input").value.trim().replace(/^https?:\/\/(dx\.)?doi\.org\//i, "");
  if (!raw) return toast("Masukkan DOI terlebih dahulu");
  $("#doi-status").textContent = "Mengambil metadata...";
  try {
    const res = await fetch(`https://api.crossref.org/works/${encodeURIComponent(raw)}`);
    if (!res.ok) throw new Error("DOI tidak ditemukan");
    const { message: m } = await res.json();
    const authors = (m.author || []).map((a) => `${a.family || ""}, ${a.given || ""}`.replace(/,\s*$/, "")).join("; ");
    const year = m.issued?.["date-parts"]?.[0]?.[0] || new Date().getFullYear();
    const entry = {
      id: uid(),
      type: m.type === "book" ? "book" : (m.type === "proceedings-article" ? "proceedings" : "journal"),
      title: (m.title && m.title[0]) || raw,
      authors,
      source: (m["container-title"] && m["container-title"][0]) || "",
      year: String(year),
      volume: m.volume || "",
      issue: m.issue || "",
      pages: m.page || "",
      doi: raw,
      url: m.URL || `https://doi.org/${raw}`,
      collection: "Bab I & II",
      tags: "",
      notes: "",
      fav: false
    };
    refs.unshift(entry);
    selectedId = entry.id;
    save();
    render();
    $("#doi-input").value = "";
    $("#doi-status").textContent = "Berhasil ditambahkan!";
    toast("Metadata DOI berhasil ditarik");
  } catch (e) {
    $("#doi-status").textContent = "Gagal mengambil DOI";
    toast("Error: " + e.message);
  }
}

document.querySelectorAll(".sidebar .nav-btn").forEach((b) => {
  b.onclick = () => setFilter(b.dataset.filter, b.childNodes[0].textContent.trim());
});
$("#search").oninput = render;
$("#style-select").onchange = render;
$("#etal-select").onchange = render;
$("#btn-new").onclick = () => openModal(null);
$("#btn-cancel-modal").onclick = () => $("#ref-modal").close();
$("#btn-fetch-doi").onclick = fetchDOI;
$("#doi-input").onkeydown = (e) => { if (e.key === "Enter") { e.preventDefault(); fetchDOI(); } };

$("#btn-add-col").onclick = () => {
  const name = prompt("Nama koleksi baru:");
  if (name && !collections.includes(name.trim())) {
    collections.push(name.trim());
    save();
    renderCounts();
  }
};

$("#ref-form").onsubmit = (e) => {
  e.preventDefault();
  const id = $("#f-id").value;
  const col = $("#f-collection").value.trim();
  if (col && !collections.includes(col)) collections.push(col);
  const data = {
    id: id || uid(),
    type: $("#f-type").value,
    year: $("#f-year").value.trim(),
    title: $("#f-title").value.trim(),
    authors: $("#f-authors").value.trim(),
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
  save();
  $("#ref-modal").close();
  render();
  toast(id ? "Perubahan disimpan" : "Referensi ditambahkan");
};

$("#btn-copy-bib").onclick = () => {
  const txt = getFiltered().map((r, i) => formatBibEntry(r, i + 1)).join("\n\n");
  navigator.clipboard.writeText(txt);
  toast("Seluruh daftar pustaka disalin");
};
$("#btn-exp-word").onclick = () => exportWordDoc(getFiltered());
$("#btn-exp-xml").onclick = () => exportWordSourcesXml(getFiltered());
$("#btn-exp-bib").onclick = () => exportBib(getFiltered());
$("#btn-exp-ris").onclick = () => exportRis(getFiltered());
$("#btn-exp-json").onclick = () => downloadFile("citexlr_backup.json", JSON.stringify(getFiltered(), null, 2), "application/json");

$("#btn-import").onclick = () => $("#file-import").click();
$("#file-import").onchange = async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const text = await file.text();
  if (file.name.endsWith(".json")) {
    const arr = JSON.parse(text);
    if (Array.isArray(arr)) {
      arr.forEach((x) => refs.push({ ...x, id: uid() }));
      save(); render(); toast(`${arr.length} referensi JSON diimpor`);
    }
  }
  e.target.value = "";
};

$("#btn-audit-tab").onclick = () => $("#audit-modal").showModal();
$("#btn-close-audit").onclick = () => $("#audit-modal").close();
$("#btn-run-audit").onclick = () => {
  const txt = $("#audit-text").value.toLowerCase();
  const used = [];
  const unused = [];
  refs.forEach((r) => {
    const last = surname(parseAuthors(r.authors)[0] || "").toLowerCase();
    const ok = last && txt.includes(last) && txt.includes(String(r.year));
    if (ok) used.push(r);
    else unused.push(r);
  });
  const hasEtAl = /et al\./i.test($("#audit-text").value);
  const hasDkk = /\bdkk\./i.test($("#audit-text").value);
  const warn = hasEtAl && hasDkk
    ? `<p style="color:#fbbf24;">⚠️ Ditemukan campuran <strong>et al.</strong> dan <strong>dkk.</strong> dalam teks.</p>`
    : "";
  $("#audit-result").innerHTML = `
    ${warn}
    <div class="audit-grid">
      <div class="audit-box">
        <h4 style="color:#34d399;">Dikutip di Teks (${used.length})</h4>
        <ul>${used.map((r) => `<li>${surname(parseAuthors(r.authors)[0] || "")} (${r.year})</li>`).join("") || "<li>Tidak ada</li>"}</ul>
      </div>
      <div class="audit-box">
        <h4 style="color:#f87171;">Belum Terdeteksi di Teks (${unused.length})</h4>
        <ul>${unused.map((r) => `<li>${surname(parseAuthors(r.authors)[0] || "")} (${r.year})</li>`).join("") || "<li>Semua terpakai!</li>"}</ul>
      </div>
    </div>
  `;
};

render();
