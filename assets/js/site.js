// Labels, from the theme's translation files (i18n/), carried on the search panel. English if missing.
var TEXT = (function () {
  try { return JSON.parse(document.querySelector("[data-search-dialog]").dataset.text) || {}; } catch (err) { return {}; }
})();
function tr(key, fallback) { return TEXT[key] || fallback; }

// Theme toggle. The saved choice is applied by an inline script in <head>
// before the page draws; this handles the button, the browser's bar colour,
// and handing control back to the system when you pick what it already uses.
(function () {
  var root = document.documentElement;
  var media = window.matchMedia("(prefers-color-scheme: dark)");
  var still = window.matchMedia("(prefers-reduced-motion: reduce)");
  function system() { return media.matches ? "dark" : "light"; }
  function current() { return root.dataset.theme || system(); }
  function sync() {
    var dark = current() === "dark";
    var next = dark ? tr("lightTheme", "Light theme") : tr("darkTheme", "Dark theme");
    var label = dark ? tr("switchToLight", "Switch to light theme") : tr("switchToDark", "Switch to dark theme");
    document.querySelectorAll("[data-theme-label]").forEach(function (el) { el.textContent = next; });
    document.querySelectorAll("[data-theme-toggle][aria-label]").forEach(function (el) { el.setAttribute("aria-label", label); });
    // The browser's bar follows the page, not only the system setting.
    var paper = getComputedStyle(root).getPropertyValue("--paper").trim();
    document.querySelectorAll('meta[name="theme-color"]').forEach(function (m) { if (paper) m.setAttribute("content", paper); });
  }
  function set(theme) {
    // Choosing what the system already uses means "follow the system" from now on.
    if (theme === system()) {
      delete root.dataset.theme;
      try { localStorage.removeItem("theme"); } catch (err) {}
    } else {
      root.dataset.theme = theme;
      try { localStorage.setItem("theme", theme); } catch (err) {}
    }
    sync();
  }
  document.addEventListener("click", function (e) {
    if (!e.target.closest("[data-theme-toggle]")) return;
    var next = current() === "dark" ? "light" : "dark";
    if (document.startViewTransition && !still.matches) {
      root.classList.add("theming");
      document.startViewTransition(function () { set(next); }).finished.then(function () { root.classList.remove("theming"); });
    } else set(next);
  });
  media.addEventListener("change", sync);
  sync();
})();

// Page weight: about what this page downloads, shown in the footer (and on the
// Colophon). Grows as lazy images and media load. Browsers can report no size for
// a file they already have saved, so the theme's own files fall back to the sizes
// in the footer's data-sizes. If an image has no size, the weight isn't shown.
(function () {
  var out = document.querySelectorAll("[data-weight]");
  if (!out.length || !window.performance || !performance.getEntriesByType) return;
  var seen = {}, known = {}, files = [], unsized = {};
  function abs(u) { return new URL(u, location.href).href; }
  try { files = JSON.parse(document.querySelector("[data-sizes]").dataset.sizes); } catch (err) {}
  files.forEach(function (f) { f.u = abs(f.u); known[f.u] = f.n; });
  function show() {
    var total = 0, hide = Object.keys(unsized).length > 0;
    for (var u in seen) total += seen[u];
    var kb = Math.max(1, Math.round(total / 1024));
    var text = kb >= 1024 ? (kb / 1024).toFixed(1) + " MB" : kb + " KB";
    out.forEach(function (el) { el.textContent = text; });
    document.querySelectorAll("[data-weight-line]").forEach(function (el) { el.hidden = hide; });
  }
  function add(e) {
    var n = e.encodedBodySize || e.transferSize || known[e.name] || 0;
    if (n) { seen[e.name] = Math.max(n, seen[e.name] || 0); delete unsized[e.name]; }
    else if (/^(img|image|css)$/.test(e.initiatorType) && !seen[e.name]) unsized[e.name] = 1;
  }
  // Files this page uses that the browser didn't list at all.
  function fill() {
    var used = {};
    if (document.fonts) document.fonts.forEach(function (f) {
      if (f.status === "loaded") used[(f.family.replace(/["']/g, "") + "/" + f.style + "/" + f.weight.replace("normal", "400")).toLowerCase()] = 1;
    });
    files.forEach(function (f) { if (!seen[f.u] && (!f.f || used[f.f.toLowerCase()])) seen[f.u] = f.n; });
  }
  function all() {
    // The page itself: with no size reported, about what its HTML compresses to.
    var nav = performance.getEntriesByType("navigation")[0];
    seen[abs("")] = (nav && (nav.encodedBodySize || nav.transferSize)) || Math.round(document.documentElement.outerHTML.length / 4);
    performance.getEntriesByType("resource").forEach(add);
    fill(); show();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { fill(); show(); });
    if (window.PerformanceObserver) try {
      new PerformanceObserver(function (l) { l.getEntries().forEach(add); fill(); show(); }).observe({ type: "resource" });
    } catch (err) {}
  }
  if (document.readyState === "complete") all(); else addEventListener("load", all);
})();

// Copy buttons on code blocks (shown only when the clipboard is available).
(function () {
  if (!navigator.clipboard) return;
  document.querySelectorAll("[data-copy]").forEach(function (btn) {
    btn.hidden = false;
    btn.addEventListener("click", function () {
      var code = btn.closest(".code").querySelector("pre code");
      var text = Array.prototype.map.call(code.querySelectorAll(".cl"), function (l) { return l.textContent; }).join("") || code.textContent;
      navigator.clipboard.writeText(text).then(function () {
        btn.textContent = tr("copied", "Copied");
        setTimeout(function () { btn.textContent = tr("copy", "Copy"); }, 1600);
      }, function () { btn.textContent = tr("pressToCopy", "Press ⌘C"); });
    });
  });
})();

// Contents: mark the section being read, and how far through the post you are.
(function () {
  var prose = document.querySelector(".post .prose");
  if (!prose) return;
  var heads = Array.prototype.slice.call(prose.querySelectorAll("h2[id]"));
  var links = document.querySelectorAll("#TableOfContents a");
  var bars = document.querySelectorAll("[data-progress]");
  var current = document.querySelector("[data-current]");
  if (!heads.length && !bars.length) return;
  var ticking = false;
  function update() {
    ticking = false;
    var r = prose.getBoundingClientRect();
    var span = r.height - window.innerHeight * 0.6;
    var p = Math.max(0, Math.min(1, (-r.top + window.innerHeight * 0.2) / (span > 0 ? span : 1)));
    bars.forEach(function (b) { b.style.setProperty("--p", (p * 100).toFixed(1) + "%"); });
    var on = -1;
    heads.forEach(function (h, i) { if (h.getBoundingClientRect().top < 120) on = i; });
    links.forEach(function (a) {
      var match = on >= 0 && a.getAttribute("href") === "#" + heads[on].id;
      a.classList.toggle("on", match);
      if (match) a.setAttribute("aria-current", "location"); else a.removeAttribute("aria-current");
    });
    if (current) current.textContent = on >= 0 ? "§" + (on + 1) + " " + heads[on].textContent : "";
  }
  window.addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  window.addEventListener("resize", update);
  document.querySelectorAll(".toc-m #TableOfContents a").forEach(function (a) {
    a.addEventListener("click", function () { a.closest("details").open = false; });
  });
  update();
})();

// Looping videos: a pause button, and paused from the start under reduced motion.
(function () {
  var still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.querySelectorAll(".vid").forEach(function (box) {
    var v = box.querySelector("video"), btn = box.querySelector("[data-pause]");
    function show() { var t = v.paused ? tr("play", "Play") : tr("pause", "Pause"); btn.textContent = t; btn.setAttribute("aria-label", t); }
    if (still) { v.removeAttribute("autoplay"); v.pause(); }
    btn.addEventListener("click", function () { if (v.paused) v.play(); else v.pause(); });
    v.addEventListener("play", show); v.addEventListener("pause", show); show();
  });
})();

// Posts: tag chips filter the list in place. Without JS they are links to the tag pages.
(function () {
  var list = document.querySelector("[data-list]");
  if (!list) return;
  var chips = document.querySelectorAll("[data-filter]");
  var rows = list.querySelectorAll("[data-tags]");
  var empty = document.querySelector("[data-empty]");
  function apply(tag) {
    var shown = 0;
    chips.forEach(function (c) {
      var on = c.getAttribute("data-filter") === tag;
      c.classList.toggle("on", on);
      c.setAttribute("aria-pressed", on ? "true" : "false");
    });
    rows.forEach(function (r) {
      var ok = !tag || r.getAttribute("data-tags").split("|").indexOf(tag) >= 0;
      r.hidden = !ok;
      if (ok) shown++;
    });
    if (empty) empty.hidden = shown > 0;
  }
  chips.forEach(function (c) {
    c.setAttribute("role", "button");
    c.addEventListener("click", function (e) {
      e.preventDefault();
      var tag = c.getAttribute("data-filter");
      apply(tag);
      history.replaceState(null, "", tag ? "#tag=" + encodeURIComponent(tag) : location.pathname);
    });
  });
  function fromHash() {
    var m = location.hash.match(/^#tag=(.+)$/);
    apply(m ? decodeURIComponent(m[1]) : "");
  }
  window.addEventListener("hashchange", fromHash);
  if (location.hash) fromHash();
})();

// Shelves that scroll sideways (phones) open at the newest end, where the current book is.
document.querySelectorAll(".shelf").forEach(function (s) {
  if (s.scrollWidth > s.clientWidth) s.scrollLeft = s.scrollWidth;
});

// Search: a panel over the page, fed by the Pagefind index in /pagefind/.
(function () {
  var dlg = document.querySelector("[data-search-dialog]");
  if (!dlg || typeof dlg.showModal !== "function") return;
  var input = dlg.querySelector("input");
  var list = dlg.querySelector("#s-list");
  var status = dlg.querySelector("[data-search-status]");
  var mac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
  document.querySelectorAll(".srch kbd").forEach(function (k) { k.textContent = mac ? "⌘K" : "Ctrl K"; });

  // The site root, worked out from this script's own address (js/site.….js), so it holds on any host or path.
  var me = document.querySelector('script[src*="site"]');
  var root = new URL("../", me ? me.src : location.href);
  var pf = null, loading = null, failed = false, marks = {};
  function load() {
    if (!loading) fetch(new URL("search-icons.json", root)).then(function (r) { return r.ok ? r.json() : {}; }).then(function (j) { marks = j; if (q.trim()) run(); }).catch(function () {});
    if (!loading) loading = import(new URL("pagefind/pagefind.js", root).href).then(function (m) {
      pf = m;
      return Promise.resolve(m.options({ baseUrl: root.pathname, excerptLength: 18 })).then(function () { m.init(); });
    }).catch(function () { failed = true; });
    return loading;
  }

  var ORDER = ["posts", "projects", "books", "tags", "pages"];
  var KINDS = TEXT.kinds || { posts: "Posts", projects: "Projects", books: "Books", tags: "Tags", pages: "Pages" };
  var themeBtn = document.querySelector("[data-theme-toggle]");
  function dark() { var t = document.documentElement.dataset.theme; return t ? t === "dark" : matchMedia("(prefers-color-scheme: dark)").matches; }
  var ICON = {
    theme: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>',
    rss: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M5 11a8 8 0 0 1 8 8M5 5a14 14 0 0 1 14 14"/><circle cx="6" cy="18" r="1.5"/></svg>',
    tags: '<span class="s-hash">#</span>'
  };
  function actions() {
    var a = [{ label: dark() ? tr("switchToLight", "Switch to light theme") : tr("switchToDark", "Switch to dark theme"), words: "theme dark light mode colour color", icon: ICON.theme, run: function () { if (themeBtn) themeBtn.click(); render(lastGroups); } }];
    if (dlg.dataset.rss) a.push({ label: tr("searchCopyFeed", "Copy RSS feed link"), words: "rss feed subscribe atom", icon: ICON.rss, run: function (el) {
      if (navigator.clipboard) navigator.clipboard.writeText(dlg.dataset.rss).then(function () { el.querySelector(".s-t").textContent = tr("searchCopiedFeed", "Copied the feed link"); });
    } });
    a.push({ label: tr("allTags", "All tags"), words: "tags topics browse", icon: ICON.tags, href: dlg.dataset.tags });
    return a;
  }

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function hl(text, q) {
    var words = q.trim().split(/\s+/).filter(function (w) { return w.length > 1; }).map(function (w) { return w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); });
    var out = esc(text);
    if (words.length) out = out.replace(new RegExp("(" + words.join("|") + ")", "gi"), "<mark>$1</mark>");
    return out;
  }
  function icon(r) {
    var m = r.meta || {};
    if (marks[r.raw_url]) return marks[r.raw_url];
    if (m.spine) return '<i class="s-spine" style="--bg:' + esc(m.spine) + '"></i>';
    if (m.kind === "tags") return ICON.tags;
    return "";
  }

  var opts = [], active = -1, lastGroups = [], q = "";
  function render(groups) {
    lastGroups = groups;
    var html = "", n = 0, total = 0;
    opts = [];
    groups.forEach(function (g) {
      html += '<div class="mono s-group" role="presentation"><span>' + esc(KINDS[g.kind] || g.kind) + "</span><span>" + g.items.length + "</span></div>";
      g.items.forEach(function (r) {
        total++;
        var m = r.meta || {};
        var sub = m.kind === "posts" || m.kind === "pages" || !m.sub ? r.excerpt : esc(m.sub);
        html += '<a class="s-opt" id="s-o' + n + '" role="option" href="' + esc(r.url) + '"><span class="s-ic">' + icon(r) + '</span><span class="s-tx"><span class="s-t">' + hl(m.title || r.url, q) + '</span><span class="s-d">' + (sub || "") + "</span></span></a>";
        opts.push(null); n++;
      });
    });
    var acts = actions().filter(function (a) { var s = q.trim().toLowerCase(); return !s || (a.label + " " + a.words).toLowerCase().indexOf(s) >= 0; });
    if (acts.length) {
      if (html) html += '<div class="s-rule" role="presentation"></div>';
      html += '<div class="mono s-group" role="presentation"><span>' + esc(tr("searchDo", "Do")) + '</span><span></span></div>';
      acts.forEach(function (a) {
        html += (a.href ? '<a href="' + esc(a.href) + '"' : "<button type=\"button\"") + ' class="s-opt s-act" id="s-o' + n + '" role="option"><span class="s-ic">' + a.icon + '</span><span class="s-tx"><span class="s-t">' + esc(a.label) + "</span></span>" + (a.href ? "</a>" : "</button>");
        opts.push(a); n++;
      });
    }
    list.innerHTML = html;
    list.querySelectorAll(".s-opt").forEach(function (el, i) {
      el.addEventListener("mousemove", function () { if (active !== i) setActive(i, true); });
      if (opts[i] && opts[i].run) el.addEventListener("click", function () { opts[i].run(el); });
    });
    if (failed && q.trim()) status.textContent = tr("searchUnavailable", "Search isn’t available on this copy of the site");
    else status.textContent = q.trim() ? (total === 1 ? tr("searchResultOne", "{n} result") : tr("searchResultOther", "{n} results")).replace("{n}", total) : "";
    setActive(q.trim() && total ? 0 : -1);
  }
  function setActive(i, fromMouse) {
    var els = list.querySelectorAll(".s-opt");
    if (active >= 0 && els[active]) els[active].removeAttribute("aria-selected");
    active = i;
    if (i >= 0 && els[i]) {
      els[i].setAttribute("aria-selected", "true");
      input.setAttribute("aria-activedescendant", els[i].id);
      if (!fromMouse) els[i].scrollIntoView({ block: "nearest" });
    } else input.removeAttribute("aria-activedescendant");
  }

  var seq = 0;
  function run() {
    q = input.value;
    var my = ++seq;
    if (!q.trim()) { render([]); return; }
    load().then(function () {
      if (failed || !pf) { render([]); return; }
      return pf.debouncedSearch(q, {}, 120).then(function (s) {
        if (!s || my !== seq) return;
        return Promise.all(s.results.slice(0, 24).map(function (r) { return r.data(); })).then(function (rs) {
          if (my !== seq) return;
          var by = {};
          rs.forEach(function (r) { var k = (r.meta && r.meta.kind) || "pages"; (by[k] = by[k] || []).push(r); });
          render(ORDER.filter(function (k) { return by[k]; }).map(function (k) { return { kind: k, items: by[k].slice(0, 5) }; }));
        });
      });
    });
  }

  function open() {
    if (dlg.open) return;
    dlg.showModal();
    input.select();
    load();
    run();
  }
  function close() { if (dlg.open) dlg.close(); }
  document.querySelectorAll("[data-search]").forEach(function (b) { b.addEventListener("click", open); });
  dlg.querySelector("[data-search-close]").addEventListener("click", close);
  dlg.addEventListener("click", function (e) { if (e.target === dlg) close(); });
  input.addEventListener("input", run);
  input.addEventListener("keydown", function (e) {
    var n = list.querySelectorAll(".s-opt").length;
    if (e.key === "ArrowDown" && n) { e.preventDefault(); setActive((active + 1) % n); }
    else if (e.key === "ArrowUp" && n) { e.preventDefault(); setActive(active <= 0 ? n - 1 : active - 1); }
    else if (e.key === "Escape") { e.preventDefault(); close(); }
    else if (e.key === "Enter" && active >= 0) { e.preventDefault(); list.querySelectorAll(".s-opt")[active].click(); }
  });
  document.addEventListener("keydown", function (e) {
    var t = e.target, typing = t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
    if ((e.metaKey || e.ctrlKey) && (e.key === "k" || e.key === "K")) { e.preventDefault(); dlg.open ? close() : open(); }
    else if (e.key === "/" && !typing && !dlg.open) { e.preventDefault(); open(); }
  });
})();
