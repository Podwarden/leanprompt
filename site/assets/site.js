// The site's only behaviour: the menu (lmwarden.com's), the theme toggle, the audit index sort and copy buttons.
// Everything works without it: the menu is a <details>, the toggle and copy buttons stay hidden.
(function () {
  "use strict";
  var root = document.documentElement;

  // Menu: a <details>. From 1280px its links sit in the bar, so it is kept open there; below, it is
  // the Menu button and its full-screen sheet, which a chosen link or Escape closes.
  var menu = document.querySelector(".menu");
  if (menu) {
    var wide = window.matchMedia("(min-width: 1280px)");
    var fit = function () { menu.open = wide.matches; };
    fit();
    if (wide.addEventListener) wide.addEventListener("change", fit);
    menu.querySelector(".panel").addEventListener("click", function (ev) {
      if (!wide.matches && ev.target.closest && ev.target.closest("a")) menu.open = false;
    });
    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape" && menu.open && !wide.matches) {
        menu.open = false; menu.querySelector("summary").focus();
      }
    });
  }

  // Theme toggle: dark (default) or light, remembered in this browser only.
  var toggle = document.querySelector("button.theme");
  if (toggle) {
    var label = function () {
      var light = root.getAttribute("data-theme") === "light";
      toggle.setAttribute("aria-label", light ? toggle.dataset.labelDark : toggle.dataset.labelLight);
      toggle.setAttribute("aria-pressed", light ? "true" : "false");
    };
    label();
    toggle.hidden = false;
    toggle.addEventListener("click", function () {
      var next = root.getAttribute("data-theme") === "light" ? "dark" : "light";
      root.setAttribute("data-theme", next);
      try { localStorage.setItem("lp-theme", next); } catch (e) { /* not remembered */ }
      label();
    });
  }

  // Audit index sort: Severity (the order the page is built in), Stars or Recent, from data-* on each card.
  var sorter = document.querySelector(".audit-sort");
  var list = sorter && sorter.nextElementSibling;
  if (sorter && list) {
    var cards = Array.prototype.slice.call(list.children);
    var keyOf = { severity: "severity", stars: "stars", date: "date" };
    var sortBy = function (key) {
      var attr = keyOf[key];
      var sorted = cards.slice().sort(function (x, y) {
        var a = x.getAttribute("data-" + attr), b = y.getAttribute("data-" + attr);
        var d = attr === "date" ? (b < a ? -1 : b > a ? 1 : 0) : Number(b) - Number(a);
        return d || cards.indexOf(x) - cards.indexOf(y);
      });
      sorted.forEach(function (li) { list.appendChild(li); });
      sorter.querySelectorAll("button").forEach(function (btn) {
        btn.setAttribute("aria-pressed", btn.getAttribute("data-sort") === key ? "true" : "false");
      });
      try { localStorage.setItem("lp-audit-sort", key); } catch (e) { /* not remembered */ }
    };
    sorter.hidden = false;
    sorter.addEventListener("click", function (ev) {
      var btn = ev.target.closest && ev.target.closest("button[data-sort]");
      if (btn) sortBy(btn.getAttribute("data-sort"));
    });
    var saved = null;
    try { saved = localStorage.getItem("lp-audit-sort"); } catch (e) { /* none */ }
    if (saved && saved !== "severity" && keyOf[saved]) sortBy(saved);
  }

  // Copy buttons: the text of the element named by data-copy.
  document.querySelectorAll("button[data-copy]").forEach(function (btn) {
    var span = btn.querySelector("span"), idle = span.textContent;
    btn.hidden = false;
    btn.addEventListener("click", function () {
      var src = document.getElementById(btn.getAttribute("data-copy"));
      var done = function () {
        btn.setAttribute("data-state", "done"); span.textContent = "Copied";
        setTimeout(function () { btn.removeAttribute("data-state"); span.textContent = idle; }, 1800);
      };
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(src.textContent).then(done, function () { span.textContent = "Press Ctrl+C"; });
      } else {
        span.textContent = "Press Ctrl+C";
      }
    });
  });
})();
