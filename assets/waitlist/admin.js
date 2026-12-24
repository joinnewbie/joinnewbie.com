// Lucy's admin page (docs/API.md "Admin routes"). Plain JS, no framework. The session lives in
// sessionStorage for this tab only (no cookies). Everything people typed is set as text, never HTML.
"use strict";

const API = (document.querySelector('meta[name="waitlist-api"]')?.content || "").replace(/\/+$/, "");
const KEY = "newbie-waitlist-admin";
const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];

const CITIES = ["Los Angeles", "Atlanta", "Austin", "Boston", "Charlotte", "Chicago", "Columbus", "Dallas", "Denver", "Detroit",
  "Houston", "Kansas City", "Las Vegas", "Miami", "Minneapolis", "Nashville", "New Orleans", "New York", "Orlando", "Philadelphia",
  "Phoenix", "Pittsburgh", "Portland", "Raleigh", "Salt Lake City", "San Diego", "San Francisco", "Seattle", "Tampa", "Washington DC"];
const INTERESTS = ["running", "coffee", "brunch", "hiking", "music", "beach", "comedy", "farmers-markets", "thrifting", "pickleball",
  "yoga", "pilates", "wine-tasting", "book-club", "art", "photography", "cooking", "dancing", "travel", "movies", "gaming",
  "volunteering", "meditation", "cycling", "swimming", "tennis", "pottery", "gardening", "baking", "fashion", "tech", "writing",
  "karaoke", "gym", "sports", "basketball", "soccer", "football", "golf", "beer-and-bars", "concerts", "networking",
  "entrepreneurship", "climbing", "martial-arts", "skiing", "surfing"];
const label = (slug) => (slug === "art" ? "art & culture" : slug === "beer-and-bars" ? "beer & bars" : slug.replaceAll("-", " "));

const SIDES = { women: "girls' side", men: "guys' side", nonbinary: "non-binary side" };

const ERRORS = {
  not_signed_in: "You're signed out. Sign in again.",
  link_expired: "That sign-in link has expired or was already used. Ask for a new one.",
  rate_limited: "Too many tries. Wait a few minutes and try again.",
  invalid_email: "That doesn't look like an email address.",
  invalid_testflight_url: "Paste the TestFlight public link: https://testflight.apple.com/join/ and a code.",
  testflight_link_missing: "Paste the TestFlight link first (above).",
  invalid_round_name: "Give the round a name.",
  round_exists: "There's already a round with that name.",
  not_found: "That's gone. Reload the page.",
  not_eligible: "Only founding friends without a crewneck can get one.",
  no_crewnecks_left: "No crewnecks are free.",
  server_error: "Something went wrong on our side. Try again in a minute.",
};
const errorText = (key) => ERRORS[key] || `Something went wrong (${key}).`;

// ---- small DOM helpers ------------------------------------------------------------------------

function el(tag, attrs = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === null || v === undefined || v === false) continue;
    if (k === "class") n.className = v;
    else if (k.startsWith("on")) n.addEventListener(k.slice(2), v);
    else if (k === "text") n.textContent = v;
    else n.setAttribute(k, v === true ? "" : v);
  }
  for (const kid of kids.flat()) if (kid !== null && kid !== undefined && kid !== false) n.append(kid instanceof Node ? kid : String(kid));
  return n;
}
const fmtDate = (s) => (s ? new Date(s).toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) : "");
function say(node, text, kind = "") {
  node.textContent = text;
  node.className = `note ${kind}`.trim();
}

// ---- API ----------------------------------------------------------------------------------------

const session = () => sessionStorage.getItem(KEY);

async function api(method, route, body) {
  const headers = { "Content-Type": "application/json" };
  if (session()) headers["X-Admin-Session"] = session();
  let res;
  try {
    res = await fetch(`${API}/${route}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  } catch {
    throw Object.assign(new Error("network"), { key: "server_error" });
  }
  if (res.status === 401) {
    sessionStorage.removeItem(KEY);
    showSignIn();
  }
  const isCsv = (res.headers.get("content-type") || "").startsWith("text/csv");
  const data = isCsv ? await res.blob() : await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || "server_error"), { key: data.error || "server_error" });
  if (isCsv) return { blob: data, name: (res.headers.get("content-disposition") || "").match(/filename="([^"]+)"/)?.[1] || "export.csv" };
  return data;
}

// ---- sign in ------------------------------------------------------------------------------------

function showSignIn() {
  $("#app").hidden = true;
  $("#who").hidden = $("#sign-out").hidden = true;
  $("#sign-in").hidden = false;
  const t = new URLSearchParams(location.search).get("t");
  $("#sign-in-form").hidden = !!t;
  $("#sign-in-link").hidden = !t;
}

$("#sign-in-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const note = $("#sign-in-note");
  try {
    await api("POST", "admin/sign-in", { email: $("#sign-in-email").value });
    say(note, "If that address is on the admin list, a sign-in link is on its way. It works once, for 30 minutes.", "ok");
  } catch (err) {
    say(note, errorText(err.key), "error");
  }
});

$("#sign-in-button").addEventListener("click", async () => {
  const t = new URLSearchParams(location.search).get("t");
  const note = $("#sign-in-note");
  try {
    const s = await api("POST", "admin/session", { token: t });
    sessionStorage.setItem(KEY, s.session);
    sessionStorage.setItem(`${KEY}-email`, s.email);
    history.replaceState(null, "", location.pathname);
    start();
  } catch (err) {
    say(note, errorText(err.key), "error");
    history.replaceState(null, "", location.pathname);
    $("#sign-in-form").hidden = false;
    $("#sign-in-link").hidden = true;
  }
});

$("#sign-out").addEventListener("click", async () => {
  try { await api("POST", "admin/sign-out"); } catch { /* signed out either way */ }
  sessionStorage.removeItem(KEY);
  showSignIn();
});

// ---- tabs -----------------------------------------------------------------------------------------

const TABS = ["overview", "early", "people", "clubs"];
function selectTab(name) {
  for (const t of TABS) {
    const on = t === name;
    $(`#tab-${t}`).setAttribute("aria-selected", String(on));
    $(`#tab-${t}`).tabIndex = on ? 0 : -1;
    $(`#panel-${t}`).hidden = !on;
  }
  if (name === "overview") loadSummary();
  if (name === "early") { loadEarly(); loadList("early"); }
  if (name === "people") loadList("people");
  if (name === "clubs") loadClubs();
}
for (const t of TABS) $(`#tab-${t}`).addEventListener("click", () => selectTab(t));
$(".tabs").addEventListener("keydown", (e) => {
  const i = TABS.findIndex((t) => $(`#tab-${t}`).getAttribute("aria-selected") === "true");
  const next = e.key === "ArrowRight" ? (i + 1) % TABS.length : e.key === "ArrowLeft" ? (i + TABS.length - 1) % TABS.length : -1;
  if (next >= 0) { selectTab(TABS[next]); $(`#tab-${TABS[next]}`).focus(); }
});

// ---- overview -----------------------------------------------------------------------------------

let summary = null;
let clubs = [];

async function loadSummary() {
  try {
    summary = await api("GET", "admin/summary");
  } catch (err) {
    return say($("#status"), errorText(err.key), "error");
  }
  const s = summary;
  const tile = (n, text, cls = "") => el("div", { class: `tile ${cls}` }, el("b", { text: String(n) }), el("span", { text }));
  $("#tiles").replaceChildren(
    tile(s.people, "people on the list", "coral"),
    tile(s.confirmed, "confirmed their email"),
    tile(s.founding_friends, "founding friends"),
    tile(s.crewnecks.limit ? `${s.crewnecks.claimed}/${s.crewnecks.limit}` : "off", "crewnecks claimed"),
    tile(s.early_access.asked, "asked for early access"),
    tile(`${s.early_access.picked} · ${s.early_access.invited}`, "testers picked · invited"),
    tile(s.clubs.claimed, `clubs (${s.clubs.to_check.length} to check)`),
    tile(`${s.emails.sent_24h}/${s.emails.daily_cap}`, `emails in 24h${s.emails.queued ? ` · ${s.emails.queued} waiting` : ""}`),
  );
  const rows = (table, items, cells) => table.replaceChildren(...items.map((x) => el("tr", {}, ...cells(x).map((c) => el("td", {}, c)))));
  rows($("#by-city"), s.by_city, (x) => [x.city, x.people]);
  rows($("#by-source"), s.by_source, (x) => [x.source, x.people]);
  rows($("#by-side"), Object.entries(s.by_side), ([side, n]) => [SIDES[side] || side, n]);
  rows($("#inviters"), s.top_inviters, (x) => [
    el("button", { class: "inviter", type: "button", text: x.first_name, title: `show who ${x.first_name} invited`,
      onclick: () => { selectTab("people"); setFilter("people", "invited_by", x.ref_code); } }),
    `${x.city} · seat ${x.seat}${x.founding_friend ? " · founding" : ""}`, `${x.friends}`]);
  say($("#crewneck-note"), s.crewnecks.limit
    ? "Email these people for their size and address (no addresses are kept here)."
    : "Crewnecks are off (CREWNECK_LIMIT is 0).");
  rows($("#crewnecks"), s.crewnecks.people, (x) => [`#${x.number} ${x.first_name}`, x.email]);
}

for (const b of $$("[data-export]")) {
  b.addEventListener("click", async () => {
    try {
      const { blob, name } = await api("GET", `admin/export?list=${b.dataset.export}`);
      const a = el("a", { href: URL.createObjectURL(blob), download: name });
      document.body.append(a);
      a.click();
      setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    } catch (err) {
      say($("#status"), errorText(err.key), "error");
    }
  });
}

// ---- people lists (early access and everyone) ------------------------------------------------

const lists = {
  early: { filters: { early_access: "any" }, offset: 0, rows: [], total: 0 },
  people: { filters: {}, offset: 0, rows: [], total: 0 },
};

function filterForm(name) {
  const f = $(`form.filters[data-list="${name}"]`);
  if (f.childElementCount) return f;
  const sel = (key, text, options) => el("div", {},
    el("label", { for: `${name}-${key}`, text }),
    el("select", { id: `${name}-${key}`, name: key }, options.map(([v, t]) => el("option", { value: v, text: t }))));
  const status = name === "early"
    ? [["any", "everyone who asked"], ["asked", "asked, not picked"], ["picked", "picked, not sent"], ["invited", "invited"]]
    : [["", "anyone"], ["any", "asked for early access"], ["asked", "asked, not picked"], ["picked", "picked"], ["invited", "invited"]];
  f.append(
    sel("early_access", "early access", status),
    sel("city", "city", [["", "any city"], ...CITIES.map((c) => [c, c])]),
    sel("side", "side", [["", "all"], ...Object.entries(SIDES)]),
    sel("interest", "into", [["", "anything"], ...INTERESTS.map((i) => [i, label(i)])]),
    sel("club", "club", [["", "any or none"], ["any", "joined through a club"], ["none", "no club"], ...clubs.map((c) => [String(c.id), c.name])]),
    sel("confirmed", "email", [["", "any"], ["yes", "confirmed"], ["no", "not confirmed"]]),
    el("div", {}, el("label", { for: `${name}-invited_by`, text: "invited by (code)" }),
      el("input", { id: `${name}-invited_by`, name: "invited_by", placeholder: "any, none or a code", size: "14" })),
    el("div", {}, el("label", { for: `${name}-q`, text: "search" }),
      el("input", { id: `${name}-q`, name: "q", placeholder: "name or email", size: "16" })),
    el("button", { type: "submit", class: "pill ghost", text: "show" }),
  );
  if (name === "early") f.elements.early_access.value = "any";
  f.addEventListener("submit", (e) => { e.preventDefault(); lists[name].offset = 0; readFilters(name); loadList(name); });
  f.addEventListener("change", (e) => { if (e.target.tagName === "SELECT") f.requestSubmit(); });
  return f;
}

function readFilters(name) {
  const f = filterForm(name);
  const out = {};
  for (const k of ["early_access", "city", "side", "interest", "club", "confirmed", "invited_by", "q"]) {
    const v = f.elements[k].value.trim();
    if (v) out[k] = v;
  }
  if (name === "early" && $("#round").value && out.early_access !== "asked") {
    // picked/invited views follow the round chosen above
    if (out.early_access === "picked" || out.early_access === "invited") out.round_id = $("#round").value;
  }
  lists[name].filters = out;
}

function setFilter(name, key, value) {
  const f = filterForm(name);
  f.elements[key].value = value;
  lists[name].offset = 0;
  readFilters(name);
  loadList(name);
}

async function loadList(name) {
  filterForm(name);
  readFilters(name);
  const L = lists[name];
  let data;
  try {
    data = await api("POST", "admin/people", { ...L.filters, offset: String(L.offset) });
  } catch (err) {
    return say($("#status"), errorText(err.key), "error");
  }
  L.rows = data.people;
  L.total = data.total;
  renderList(name);
}

function renderList(name) {
  const L = lists[name];
  const early = name === "early";
  const head = el("tr", {},
    early ? el("th", {}, el("label", { class: "check" }, el("input", { type: "checkbox", "aria-label": "select all on this page",
      onchange: (e) => { for (const c of $$(`table[data-table="${name}"] tbody input`)) c.checked = e.target.checked; updateCount(name); } }))) : null,
    ...["name", "city", "side", "into", early ? "why" : "seat", "email", "invited by", "club", "early access", ""].map((t) => el("th", { text: t })));
  const body = el("tbody", {}, L.rows.map((p) => el("tr", {},
    early ? el("td", {}, el("label", { class: "check" }, el("input", { type: "checkbox", value: String(p.id), "aria-label": `select ${p.first_name}`,
      onchange: () => updateCount(name) }))) : null,
    el("td", {}, el("b", { text: p.first_name }), el("br"), el("span", { class: "note", text: p.email })),
    el("td", { text: p.city }),
    el("td", {}, el("span", { class: `tag ${p.side}`, text: (SIDES[p.side] || p.side).replace(/ side$/, "") })),
    el("td", { text: (p.interests || []).map(label).join(", ") }),
    early ? el("td", { class: "why", text: p.early_access_why || "" }) : el("td", { text: `${p.seat}${p.friends_count ? ` (${p.friends_count} friends)` : ""}` }),
    el("td", {}, p.confirmed ? el("span", { class: "tag", text: "confirmed" }) : el("span", { class: "tag no", text: "not confirmed" }),
      p.unsubscribed ? el("span", { class: "tag no", text: "unsubscribed" }) : null),
    el("td", {}, p.invited_by ? el("button", { class: "inviter", type: "button", text: p.invited_by.first_name,
      onclick: () => setFilter(name, "invited_by", p.invited_by.ref_code) }) : ""),
    el("td", { text: p.club ? p.club.name : "" }),
    el("td", {}, p.early_access === "none" ? "" : el("span", { class: `tag ${p.early_access}`, text: p.early_access }),
      p.round ? el("div", { class: "note", text: `${p.round.name}${p.invited_at ? ` · sent ${fmtDate(p.invited_at)}` : p.picked_at ? ` · picked ${fmtDate(p.picked_at)}` : ""}` }) : null),
    el("td", {}, removeButton(name, p)),
  )));
  $(`table[data-table="${name}"]`).replaceChildren(el("thead", {}, head), body);
  updateCount(name);
  const pager = $(`[data-pager="${name}"]`);
  const from = L.total ? L.offset + 1 : 0, to = L.offset + L.rows.length;
  pager.replaceChildren(
    el("span", { class: "note", text: `${from}–${to} of ${L.total}` }),
    el("button", { type: "button", class: "pill ghost", text: "newer", disabled: L.offset === 0,
      onclick: () => { L.offset = Math.max(0, L.offset - 100); loadList(name); } }),
    el("button", { type: "button", class: "pill ghost", text: "older", disabled: to >= L.total,
      onclick: () => { L.offset += 100; loadList(name); } }),
  );
}

// Removing a fake is two taps: "remove" then "really remove?"
function removeButton(name, p) {
  const b = el("button", { type: "button", class: "link", text: "remove", "aria-label": `remove ${p.first_name} as a fake` });
  b.addEventListener("click", async () => {
    if (b.dataset.armed !== "1") {
      b.dataset.armed = "1";
      b.textContent = "really remove?";
      setTimeout(() => { b.dataset.armed = ""; b.textContent = "remove"; }, 4000);
      return;
    }
    try {
      await api("POST", "admin/remove", { signup_id: p.id });
      say($("#status"), `${p.first_name} removed: out of the counts and seats.`, "ok");
      loadList(name);
    } catch (err) {
      say($("#status"), errorText(err.key), "error");
    }
  });
  return b;
}

function selected(name) {
  return $$(`table[data-table="${name}"] tbody input:checked`).map((c) => Number(c.value));
}
function updateCount(name) {
  const n = selected(name).length;
  const c = $(`[data-count="${name}"]`);
  if (c) c.textContent = name === "early" ? (n ? `${n} selected` : "") : `${lists[name].total} people`;
}

for (const b of $$('[data-act="pick"], [data-act="unpick"]')) {
  b.addEventListener("click", async () => {
    const ids = selected("early");
    if (!ids.length) return say($("#status"), "Tick some people first.", "error");
    try {
      if (b.dataset.act === "pick") {
        const round = $("#round").value;
        if (!round) return say($("#status"), "Add a testing round first.", "error");
        const r = await api("POST", "admin/pick", { round_id: Number(round), signup_ids: ids });
        const why = { already_picked: "already picked", not_asked: "didn't ask", not_confirmed: "email not confirmed", unsubscribed: "unsubscribed", removed: "removed", not_found: "gone" };
        const skipped = r.skipped.length ? ` Skipped ${r.skipped.length}: ${[...new Set(r.skipped.map((s) => why[s.reason] || s.reason))].join(", ")}.` : "";
        const roundName = rounds.find((x) => String(x.id) === round)?.name ?? "this round";
        say($("#status"), `Picked ${r.picked} for ${roundName}.${skipped}`, r.picked ? "ok" : "error");
      } else {
        const r = await api("POST", "admin/unpick", { signup_ids: ids });
        say($("#status"), `Took ${r.unpicked} out. (People already sent the link stay in.)`, "ok");
      }
      loadEarly();
      loadList("early");
    } catch (err) {
      say($("#status"), errorText(err.key), "error");
    }
  });
}

// ---- early access: link, rounds, sending ------------------------------------------------------

let rounds = [];

async function loadEarly() {
  try {
    const [settings, r, s] = await Promise.all([api("GET", "admin/settings"), api("GET", "admin/rounds"), api("GET", "admin/summary")]);
    summary = s;
    rounds = r;
    $("#tf-url").value = settings.testflight_url || "";
    say($("#tf-note"), settings.testflight_url
      ? `Saved by ${settings.updated_by}, ${fmtDate(settings.updated_at)}. Changing it doesn't resend anything.`
      : "Paste the public link from App Store Connect → TestFlight → External testing.");
    const keep = $("#round").value;
    $("#round").replaceChildren(...(rounds.length ? rounds : [{ id: "", name: "no rounds yet" }]).map((x) =>
      el("option", { value: String(x.id), text: x.id ? `${x.name} (${x.picked} picked, ${x.invited} sent)` : x.name })));
    if (keep && rounds.some((x) => String(x.id) === keep)) $("#round").value = keep;
    else if (rounds.length) $("#round").value = String(rounds[rounds.length - 1].id);
    updateSendButton();
  } catch (err) {
    say($("#status"), errorText(err.key), "error");
  }
}

function updateSendButton() {
  const round = rounds.find((x) => String(x.id) === $("#round").value);
  const ea = summary?.early_access;
  const btn = $("#send-round");
  $("#send-confirm").hidden = true;
  btn.disabled = !round || !round.picked;
  btn.textContent = round ? `send the testflight link to ${round.picked} picked in ${round.name}` : "send the testflight link";
  if (ea) {
    say($("#cap-note"), `${ea.left_today} of ${ea.daily_cap} invites left in the last 24 hours (the same email account sends the app's sign-in codes).` +
      (round && round.picked > ea.left_today ? ` ${round.picked - ea.left_today} will wait for room tomorrow.` : ""));
  }
}
$("#round").addEventListener("change", () => { updateSendButton(); loadList("early"); });

$("#send-round").addEventListener("click", () => {
  const round = rounds.find((x) => String(x.id) === $("#round").value);
  if (!round) return;
  const n = Math.min(round.picked, summary?.early_access?.left_today ?? round.picked);
  const c = $("#send-confirm");
  c.textContent = `yes, email ${n} ${n === 1 ? "person" : "people"} now`;
  c.hidden = false;
  c.focus();
});

$("#send-confirm").addEventListener("click", async () => {
  const c = $("#send-confirm");
  c.disabled = true;
  try {
    const r = await api("POST", "admin/send-round", { round_id: Number($("#round").value) });
    say($("#round-note"), `Sent to ${r.queued}.` + (r.waiting ? ` ${r.waiting} still picked: they go when there's room (${r.left_today} left today).` : ""), "ok");
    await loadEarly();
    loadList("early");
  } catch (err) {
    say($("#round-note"), errorText(err.key), "error");
  } finally {
    c.disabled = false;
    c.hidden = true;
  }
});

$("#tf-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  try {
    await api("POST", "admin/settings", { testflight_url: $("#tf-url").value.trim() });
    await loadEarly();
    say($("#tf-note"), "Saved.", "ok");
  } catch (err) {
    say($("#tf-note"), errorText(err.key), "error");
  }
});

$("#round-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  try {
    const r = await api("POST", "admin/rounds", { name: $("#round-name").value });
    $("#round-name").value = "";
    await loadEarly();
    $("#round").value = String(r.id);
    updateSendButton();
    say($("#round-note"), `Added ${r.name}. Tick people below and pick them for it.`, "ok");
  } catch (err) {
    say($("#round-note"), errorText(err.key), "error");
  }
});

// ---- clubs ------------------------------------------------------------------------------------------

async function loadClubs() {
  try {
    clubs = await api("GET", "admin/clubs");
  } catch (err) {
    return say($("#status"), errorText(err.key), "error");
  }
  const head = el("tr", {}, ...["club", "city", "instagram", "organizer", "members", "next events", ""].map((t) => el("th", { text: t })));
  const body = el("tbody", {}, clubs.map((c) => el("tr", {},
    el("td", {}, el("b", { text: c.name }), el("br"), el("span", { class: "note", text: `${c.kind.replaceAll("_", " ")}${c.size ? ` · ${c.size.replace("_", "–").replace("plus", "+").replace("under–", "under ")}` : ""}` })),
    el("td", { text: c.city }),
    el("td", {}, el("a", { href: `https://instagram.com/${encodeURIComponent(c.instagram)}`, target: "_blank", rel: "noopener noreferrer", text: `@${c.instagram}` })),
    el("td", {}, c.organizer_first_name, el("br"), el("span", { class: "note", text: c.organizer_email })),
    el("td", { text: String(c.members) }),
    el("td", { text: c.events.map((e) => [e.name, e.when, e.place].filter(Boolean).join(", ")).join(" · ") }),
    el("td", {}, c.checked ? el("span", { class: "tag invited", text: "founding" }) : el("button", { type: "button", class: "pill",
      text: "it's their club: make founding", onclick: async (e) => {
        e.target.disabled = true;
        try {
          await api("POST", "admin/clubs/check", { club_id: c.id });
          say($("#status"), `${c.name} is a founding club. They'll get the email.`, "ok");
          loadClubs();
        } catch (err) {
          e.target.disabled = false;
          say($("#status"), errorText(err.key), "error");
        }
      } })),
  )));
  $("#clubs").replaceChildren(el("thead", {}, head), body);
}

// ---- start ------------------------------------------------------------------------------------------

async function start() {
  if (!session()) return showSignIn();
  $("#sign-in").hidden = true;
  $("#app").hidden = false;
  $("#who").textContent = sessionStorage.getItem(`${KEY}-email`) || "";
  $("#who").hidden = $("#sign-out").hidden = false;
  try { clubs = await api("GET", "admin/clubs"); } catch { /* the filter just has fewer options */ }
  if (session()) selectTab(location.hash === "#early" ? "early" : "overview");
}

start();
