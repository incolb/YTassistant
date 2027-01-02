// YT Assistant v9.0 — Printable / PDF Study Notes Sheet Exporter
// Builds a clean, print-ready HTML5 Study Sheet (Summary, Analysis, Mind-Map SVG, Bookmarks, Vocabulary, Q&A)
// and opens it in a sandbox-safe Blob URL tab with 1-click Save as PDF (zero innerHTML in extension DOM).
(() => {
  "use strict";

  function escHtml(s) {
    return String(s || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function fmtSec(sec) {
    const s = Math.max(0, Math.floor(Number(sec) || 0));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const r = s % 60;
    return h > 0
      ? `${h}:${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`
      : `${m}:${String(r).padStart(2, "0")}`;
  }

  function sanitizeSafeUrl(raw) {
    const s = String(raw || "").trim();
    return /^https?:\/\//i.test(s) ? s : "";
  }

  function sanitizeSvgStrict(rawSvg) {
    return String(rawSvg || "")
      .replace(/<script[\s\S]*?<\/script>/gi, "")
      .replace(/<script[^>]*\/?>/gi, "")
      .replace(/<(foreignObject|iframe|object|embed|animate|set)[\s\S]*?<\/\1>/gi, "")
      .replace(/<(foreignObject|iframe|object|embed|animate|set)[^>]*\/?>/gi, "")
      .replace(/\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "")
      .replace(/(?:href|xlink:href)\s*=\s*(?:"\s*javascript:[^"]*"|'\s*javascript:[^']*')/gi, "");
  }

  function mdToSafeHtml(raw) {
    const lines = String(raw || "").replace(/\r/g, "").split("\n");
    const out = [];
    let listTag = "";
    let inCode = false;
    const inline = (txt) => {
      // Extract inline code spans first so **bold** / *italic* regex never corrupts code!
      const codes = [];
      let s = escHtml(txt).replace(/`([^`]+)`/g, (_, c) => {
        codes.push(`<code>${c}</code>`);
        return `\x00CODE${codes.length - 1}\x00`;
      });
      s = s
        .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
        .replace(/(^|[^\w*])\*([^*]+)\*(?!\w)/g, "$1<em>$2</em>");
      return s.replace(/\x00CODE(\d+)\x00/g, (_, idx) => codes[Number(idx)] || "");
    };

    const closeList = () => {
      if (listTag) {
        out.push(`</${listTag}>`);
        listTag = "";
      }
    };

    for (const line of lines) {
      if (line.trim().startsWith("```")) {
        closeList();
        if (!inCode) {
          inCode = true;
          out.push("<pre><code>");
        } else {
          inCode = false;
          out.push("</code></pre>");
        }
        continue;
      }
      if (inCode) {
        out.push(escHtml(line) + "\n");
        continue;
      }
      const h = line.match(/^(#{1,4})\s+(.+)/);
      if (h) {
        closeList();
        const lvl = Math.min(4, Math.max(2, h[1].length + 1));
        out.push(`<h${lvl}>${inline(h[2])}</h${lvl}>`);
        continue;
      }
      const bq = line.match(/^\s*>\s+(.+)/);
      if (bq) {
        closeList();
        out.push(`<blockquote>${inline(bq[1])}</blockquote>`);
        continue;
      }
      const ul = line.match(/^\s*[-*•]\s+(.+)/);
      if (ul) {
        if (listTag !== "ul") {
          closeList();
          listTag = "ul";
          out.push("<ul>");
        }
        out.push(`<li>${inline(ul[1])}</li>`);
        continue;
      }
      const ol = line.match(/^\s*\d+[.)]\s+(.+)/);
      if (ol) {
        if (listTag !== "ol") {
          closeList();
          listTag = "ol";
          out.push("<ol>");
        }
        out.push(`<li>${inline(ol[1])}</li>`);
        continue;
      }
      if (!line.trim()) {
        closeList();
        continue;
      }
      closeList();
      out.push(`<p>${inline(line)}</p>`);
    }
    closeList();
    if (inCode) out.push("</code></pre>");
    return out.join("\n");
  }

  const SHEET_LABELS = {
    uz: { sum: "Xulosa", an: "Chuqur tahlil", bm: "Belgilar", vc: "Saqlangan lug'at", qa: "Savol-Javob", tCol: "Vaqt", nCol: "Izoh", wCol: "So'z", trCol: "Tarjima", ctxCol: "Kontekst", qRole: "Savol", print: "Chop etish / PDF saqlash (Ctrl+P)", bar: "YT Assistant v10.2 — O'quv varaqa" },
    ru: { sum: "Краткое содержание", an: "Глубокий анализ", bm: "Закладки", vc: "Словарь", qa: "Вопросы и ответы", tCol: "Время", nCol: "Заметка", wCol: "Слово", trCol: "Перевод", ctxCol: "Контекст", qRole: "Вопрос", print: "Печать / Сохранить PDF (Ctrl+P)", bar: "YT Assistant v10.2 — Конспект" },
    en: { sum: "Summary", an: "Deep Analysis", bm: "Bookmarks", vc: "Saved Vocabulary", qa: "Q&A", tCol: "Time", nCol: "Note", wCol: "Word", trCol: "Translation", ctxCol: "Context", qRole: "Question", print: "Print / Save as PDF (Ctrl+P)", bar: "YT Assistant v10.2 — Study Sheet" },
  };

  /**
   * Build a complete standalone print-ready HTML document for PDF / study archive export (zero inline JS for YouTube CSP!).
   */
  function buildStudySheetHtml(data = {}) {
    const lang = SHEET_LABELS[data.lang] ? data.lang : "uz";
    const L = SHEET_LABELS[lang];
    const title = String(data.title || "YT Assistant — Study Sheet");
    const channel = String(data.channel || "");
    const videoUrl = sanitizeSafeUrl(data.videoUrl);
    const exportedAt = new Date().toLocaleString();
    const summaryText = String(data.summaryText || "");
    const analysisText = String(data.analysisText || "");
    const mindMapSvg = String(data.mindMapSvg || "");
    const bookmarks = Array.isArray(data.bookmarks) ? data.bookmarks : [];
    const vocab = Array.isArray(data.vocab) ? data.vocab : [];
    const chat = Array.isArray(data.chat) ? data.chat : [];

    const sections = [];

    if (summaryText) {
      sections.push(`<section class="card"><h2>${escHtml(L.sum)}</h2>${mdToSafeHtml(summaryText)}</section>`);
    }
    if (analysisText) {
      sections.push(`<section class="card"><h2>${escHtml(L.an)}</h2>${mdToSafeHtml(analysisText)}</section>`);
    }
    if (mindMapSvg && mindMapSvg.includes("<svg")) {
      const safeSvg = sanitizeSvgStrict(mindMapSvg);
      sections.push(`<section class="card page-break"><h2>Mind-Map</h2><div class="mm-wrap">${safeSvg}</div></section>`);
    }
    if (bookmarks.length) {
      const rows = bookmarks
        .map(
          (bm) =>
            `<tr><td class="ts">[${fmtSec(bm.t)}]</td><td><strong>${escHtml(bm.note || "")}</strong>${
              bm.text ? `<div class="sub">${escHtml(bm.text)}</div>` : ""
            }</td></tr>`
        )
        .join("");
      sections.push(
        `<section class="card"><h2>${escHtml(L.bm)} (${bookmarks.length})</h2><table><thead><tr><th>${escHtml(L.tCol)}</th><th>${escHtml(L.nCol)}</th></tr></thead><tbody>${rows}</tbody></table></section>`
      );
    }
    if (vocab.length) {
      const rows = vocab
        .map(
          (v) =>
            `<tr><td><strong>${escHtml(v.word)}</strong></td><td>${escHtml(v.translation || "")}</td><td class="sub">${escHtml(
              v.context || ""
            )}</td></tr>`
        )
        .join("");
      sections.push(
        `<section class="card"><h2>${escHtml(L.vc)} (${vocab.length})</h2><table><thead><tr><th>${escHtml(L.wCol)}</th><th>${escHtml(L.trCol)}</th><th>${escHtml(L.ctxCol)}</th></tr></thead><tbody>${rows}</tbody></table></section>`
      );
    }
    if (chat.length) {
      const qaHtml = chat
        .filter((m) => m && (m.role === "user" || m.role === "assistant") && m.content)
        .map(
          (m) =>
            `<div class="qa ${m.role === "user" ? "q" : "a"}"><div class="qa-role">${
              m.role === "user" ? escHtml(L.qRole) : "YT Assistant AI"
            }</div>${mdToSafeHtml(m.content)}</div>`
        )
        .join("");
      if (qaHtml) sections.push(`<section class="card"><h2>${escHtml(L.qa)}</h2>${qaHtml}</section>`);
    }

    return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<title>${escHtml(title)} — YT Assistant Study Notes</title>
<style>
  :root{--fg:#0f172a;--muted:#475569;--line:#e2e8f0;--bg:#f8fafc;--card:#ffffff;--acc:#2563eb;}
  *{box-sizing:border-box}
  body{margin:0;background:var(--bg);color:var(--fg);font:14px/1.6 -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;}
  .bar{position:sticky;top:0;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 24px;background:#0f172a;color:#fff;z-index:10}
  .bar button{border:0;border-radius:8px;padding:8px 16px;background:#38bdf8;color:#041a2b;font:700 13px/1 inherit;cursor:pointer}
  main{max-width:860px;margin:24px auto 48px;padding:0 20px;display:flex;flex-direction:column;gap:16px}
  header.hero{background:var(--card);border:1px solid var(--line);border-left:5px solid var(--acc);border-radius:12px;padding:18px 20px}
  header.hero h1{margin:0 0 6px;font-size:21px;line-height:1.3}
  .meta{font-size:12.5px;color:var(--muted);display:flex;flex-wrap:wrap;gap:10px}
  .meta a{color:var(--acc);text-decoration:none}
  .card{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:18px 20px}
  .card h2{margin:0 0 10px;font-size:16px;color:var(--acc);border-bottom:1px solid var(--line);padding-bottom:6px}
  .card h3,.card h4{margin:12px 0 6px;font-size:14.5px}
  .card p{margin:0 0 8px}
  .card ul,.card ol{margin:4px 0 10px;padding-left:20px}
  .card li{margin-bottom:4px}
  blockquote{margin:8px 0;padding:8px 12px;border-left:3px solid var(--acc);background:#f1f5f9;border-radius:6px;color:var(--muted)}
  pre{background:#f1f5f9;padding:10px 12px;border-radius:8px;overflow:auto;font:12px/1.45 ui-monospace,Consolas,monospace}
  code{background:#f1f5f9;padding:1px 4px;border-radius:4px;font:12.5px ui-monospace,Consolas,monospace}
  table{width:100%;border-collapse:collapse;font-size:13px}
  th,td{text-align:left;padding:7px 9px;border-bottom:1px solid var(--line);vertical-align:top}
  th{font-size:11.5px;text-transform:uppercase;color:var(--muted);letter-spacing:.04em}
  .ts{font:700 12px ui-monospace,Consolas,monospace;color:var(--acc);white-space:nowrap}
  .sub{font-size:12px;color:var(--muted);margin-top:2px}
  .mm-wrap{overflow:auto;padding:6px;background:#f8fafc;border-radius:10px;border:1px solid var(--line)}
  .mm-wrap svg{max-width:100%;height:auto;display:block}
  .qa{padding:10px 12px;border-radius:9px;margin-bottom:8px;border:1px solid var(--line)}
  .qa.q{background:#eff6ff;border-color:#bfdbfe}
  .qa-role{font:700 11px/1 ui-monospace,Consolas,monospace;text-transform:uppercase;color:var(--muted);margin-bottom:5px}
  @media print{
    body{background:#fff}
    .bar{display:none!important}
    main{margin:0;max-width:none;padding:0}
    header.hero,tr,.qa,.mm-wrap{break-inside:avoid}
    .card{box-shadow:none}
    .page-break{break-before:page}
  }
</style>
</head>
<body>
  <div class="bar">
    <strong>${escHtml(L.bar)}</strong>
    <button type="button" id="yta-print-btn">${escHtml(L.print)}</button>
  </div>
  <main>
    <header class="hero">
      <h1>${escHtml(title)}</h1>
      <div class="meta">
        ${channel ? `<span>${escHtml(channel)}</span>` : ""}
        ${videoUrl ? `<a href="${escHtml(videoUrl)}" target="_blank" rel="noopener">${escHtml(videoUrl)}</a>` : ""}
        <span>${escHtml(exportedAt)}</span>
      </div>
    </header>
    ${sections.join("\n")}
  </main>
</body>
</html>`;
  }

  function openPrintableStudySheet(data = {}) {
    const html = buildStudySheetHtml(data);
    const blob = new Blob([html], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    // Do NOT pass "noopener" (which always returns null and hides popup blocking); bind print handler programmatically so YouTube CSP never blocks onclick!
    const win = window.open(url, "_blank");
    if (win) {
      const bindPrint = () => {
        try {
          const btn = win.document && win.document.getElementById("yta-print-btn");
          if (btn) btn.addEventListener("click", () => win.print());
          win.opener = null;
        } catch (_) {}
      };
      try {
        win.addEventListener("load", bindPrint, { once: true });
      } catch (_) {}
      setTimeout(() => URL.revokeObjectURL(url), 300000);
      return { ok: true, mode: "tab", url };
    }
    // Popup blocked fallback: download standalone HTML file cleanly
    try {
      const a = document.createElement("a");
      a.href = url;
      a.download = "yt-assistant-study-sheet.html";
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
      return { ok: true, mode: "download", url };
    } catch (_) {
      URL.revokeObjectURL(url);
      return { ok: false, mode: "blocked", url: "" };
    }
  }

  globalThis.__YTA_STUDY_EXPORT = Object.freeze({
    escHtml,
    mdToSafeHtml,
    buildStudySheetHtml,
    openPrintableStudySheet,
  });
})();
