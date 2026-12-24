// newbie* waitlist: the one client for docs/API.md, shared by every page, plus small DOM helpers
// and the words for every error key. No framework, no storage, no cookies.
// The API base is <meta name="waitlist-api">; `?api=mock` swaps in web/mock-api.js instead (localhost only).
(function () {
  "use strict";
  const N = (window.Newbie = window.Newbie || {});
  const here = document.currentScript ? document.currentScript.src : location.href;
  const params = new URLSearchParams(location.search);
  N.params = params;
  // The mock is for local development only: on a real site `?api=mock` is ignored (mock-api.js
  // isn't shipped there, and a typed-in parameter must not break the form).
  const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) || location.protocol === "file:";
  N.mock = local && params.get("api") === "mock";

  // ---- DOM: build nodes with text, never HTML strings, so names from the API can't inject markup.
  N.h = function h(tag, attrs, ...kids) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v === null || v === undefined || v === false) continue;
      if (k === "class") el.className = v;
      else if (k === "text") el.textContent = v;
      else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? "" : v);
    }
    for (const kid of kids.flat()) {
      if (kid === null || kid === undefined || kid === false) continue;
      el.append(kid instanceof Node ? kid : document.createTextNode(String(kid)));
    }
    return el;
  };
  N.$ = (sel, root) => (root || document).querySelector(sel);
  N.$$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  N.lower = (s) => String(s || "").toLowerCase();
  N.num = (n) => Number(n).toLocaleString("en-US");

  // Keeps ?api=mock on links between our pages, so a mock walk-through stays on the mock.
  N.keepMock = function (root) {
    if (!N.mock) return;
    for (const a of N.$$("a[data-keep-mock]", root)) {
      const u = new URL(a.getAttribute("href"), location.href);
      u.searchParams.set("api", "mock");
      a.setAttribute("href", u.pathname + u.search + u.hash);
    }
  };

  // ---- the API
  let mockReady = null;
  function loadMock() {
    if (!mockReady) {
      mockReady = new Promise((resolve, reject) => {
        const s = document.createElement("script");
        s.src = new URL("mock-api.js", here).href;
        s.onload = () => resolve(window.NewbieMock);
        s.onerror = () => reject(new Error("mock-api.js didn't load"));
        document.head.append(s);
      });
    }
    return mockReady;
  }
  function base() {
    const meta = document.querySelector('meta[name="waitlist-api"]');
    return (meta ? meta.content : "").replace(/\/+$/, "");
  }

  // Every call answers {status, data}. A network failure is {status: 0, data: {error: "network"}}.
  async function call(method, route, { query, body } = {}) {
    if (N.mock) {
      const mock = await loadMock();
      return mock.handle(method, route, query || {}, body);
    }
    let url = base() + route;
    if (query) {
      const q = new URLSearchParams();
      for (const [k, v] of Object.entries(query)) if (v !== null && v !== undefined && v !== "") q.set(k, v);
      if ([...q].length) url += "?" + q.toString();
    }
    try {
      const res = await fetch(url, {
        method,
        headers: body ? { "Content-Type": "application/json" } : {},
        body: body ? JSON.stringify(body) : undefined,
        credentials: "omit",
        cache: "no-store",
        referrerPolicy: "no-referrer",
      });
      let data = {};
      try { data = await res.json(); } catch { data = {}; }
      if (!res.ok && !data.error) data = { error: res.status >= 500 ? "server" : "unknown" };
      return { status: res.status, data };
    } catch {
      return { status: 0, data: { error: "network" } };
    }
  }
  N.api = {
    get: (route, query) => call("GET", route, { query }),
    post: (route, body) => call("POST", route, { body }),
  };

  // ---- words for every error key in docs/API.md (plus our own: network, server, unknown)
  N.errorCopy = {
    // every call
    too_large: "that's more than we can take in one go. shorten your answers and try again.",
    origin_not_allowed: "this form only works on joinnewbie.com.",
    rate_limited: "that's a lot of tries in a row. take a breather and try again in a few minutes.",
    network: "we couldn't reach newbie*. check your connection and try again.",
    server: "something went wrong on our side. try again in a minute.",
    unknown: "something went wrong. try again in a minute.",
    // /join
    invalid_first_name: "add your first name.",
    invalid_email: "that email doesn't look right. check it and try again.",
    invalid_phone: "that phone number doesn't look right. it's optional, so you can leave it blank.",
    invalid_city: "pick your city, or choose \"somewhere else\" and type it.",
    invalid_side: "pick a side: girls' side, guys' side or non-binary side.",
    invalid_interests: "one of those interests didn't work. untick it and try again.",
    consent_required: "tick the box so we can email you about your seat.",
    text_consent_needs_phone: "add a phone number for texts, or untick the texts box.",
    invalid_early_access_why: "keep your \"why\" to 280 characters.",
    // /invite
    not_found: "we couldn't find that link. you can still save your own seat.",
    // email links
    link_expired: "this link has expired.",
    // /suggest-club and /club
    invalid_club_name: "add the club's name.",
    invalid_kind: "pick what kind of club it is.",
    invalid_instagram: "add the club's instagram, like @silverlakerunclub.",
    invalid_size: "pick about how many members, or leave it blank.",
    invalid_events: "each event needs a name, and short details. up to 20 events.",
  };
  // Some keys read better per form.
  N.errorCopyFor = {
    club: {
      invalid_first_name: "add your first name.",
      invalid_email: "that email doesn't look right. check it and try again.",
      consent_required: "tick the box to say you run this club and it's ok to email you.",
      invalid_city: "pick the club's city, or choose \"somewhere else\" and type it.",
    },
    suggest: { invalid_club_name: "add the club's name or @instagram." },
    spot: { invalid_email: "that email doesn't look right. check it and try again." },
  };
  N.copyFor = (key, form) => (N.errorCopyFor[form] && N.errorCopyFor[form][key]) || N.errorCopy[key] || N.errorCopy.unknown;

  // ---- shared lists (docs/lucy/WAITLIST.md; values are what /join and /club take)
  N.CITIES = ["Los Angeles", "Atlanta", "Austin", "Boston", "Charlotte", "Chicago", "Columbus", "Dallas", "Denver", "Detroit",
    "Houston", "Kansas City", "Las Vegas", "Miami", "Minneapolis", "Nashville", "New Orleans", "New York", "Orlando",
    "Philadelphia", "Phoenix", "Pittsburgh", "Portland", "Raleigh", "Salt Lake City", "San Diego", "San Francisco",
    "Seattle", "Tampa", "Washington DC"];

  // Copy to the clipboard, with a fallback for older Safari. Resolves true when it worked.
  N.copy = async function (text, input) {
    try {
      if (navigator.clipboard && window.isSecureContext) { await navigator.clipboard.writeText(text); return true; }
    } catch { /* fall through */ }
    try {
      const el = input || N.h("textarea", { class: "sr-only", "aria-hidden": "true" });
      if (!input) { el.value = text; document.body.append(el); }
      el.select();
      const ok = document.execCommand("copy");
      if (!input) el.remove();
      return ok;
    } catch { return false; }
  };

  // A small sentence that disappears after a while, read out politely.
  N.say = function (el, text) {
    el.textContent = text;
    clearTimeout(el._t);
    el._t = setTimeout(() => { el.textContent = ""; }, 4000);
  };
})();
