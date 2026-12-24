// newbie* waitlist: the homepage section (design B). The two doors, the people form, invite
// links, the after-join ticket, "check your spot", "know a club?", the club form, and the
// popping invite tags. Needs api.js and ticket.js first. Contract: docs/API.md.
(function () {
  "use strict";
  const N = window.Newbie;
  const { h, $, $$, lower, num, params } = N;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const scrollTo = (el) => el.scrollIntoView({ behavior: reduceMotion.matches ? "auto" : "smooth", block: "start" });

  // ---------------------------------------------------------------- the two doors
  const tabs = { people: $("#tab-people"), club: $("#tab-club") };
  const panels = { people: $("#door-people"), club: $("#door-club") };
  function openDoor(door, { focus } = {}) {
    for (const k of Object.keys(tabs)) {
      const on = k === door;
      tabs[k].setAttribute("aria-selected", String(on));
      tabs[k].tabIndex = on ? 0 : -1;
      panels[k].hidden = !on;
    }
    if (focus === "tab") tabs[door].focus();
    if (focus === "field") {
      const first = door === "club" ? $("#c-name") : $("#j-first");
      if (first && first.offsetParent) first.focus({ preventScroll: true }); else tabs[door].focus({ preventScroll: true });
    }
  }
  for (const [k, tab] of Object.entries(tabs)) {
    tab.addEventListener("click", () => openDoor(k));
    tab.addEventListener("keydown", (e) => {
      const order = ["people", "club"];
      let i = order.indexOf(k);
      if (e.key === "ArrowRight" || e.key === "ArrowDown") i = (i + 1) % 2;
      else if (e.key === "ArrowLeft" || e.key === "ArrowUp") i = (i + 1) % 2;
      else if (e.key === "Home") i = 0;
      else if (e.key === "End") i = 1;
      else return;
      e.preventDefault();
      openDoor(order[i], { focus: "tab" });
    });
  }
  for (const a of $$("[data-door]")) {
    a.addEventListener("click", (e) => {
      e.preventDefault();
      openDoor(a.dataset.door);
      scrollTo($("#waitlist"));
      openDoor(a.dataset.door, { focus: "field" });
    });
  }
  for (const b of $$("[data-door-switch]")) {
    b.addEventListener("click", () => { openDoor(b.dataset.doorSwitch, { focus: "tab" }); scrollTo($("#waitlist")); });
  }
  if (location.hash === "#club" || params.get("door") === "club") openDoor("club");

  // ---------------------------------------------------------------- shared form bits
  function fillCities(select) {
    select.append(h("option", { value: "", text: "pick your city" }));
    for (const c of N.CITIES) select.append(h("option", { value: c, text: c }));
    select.append(h("option", { value: "other", text: "somewhere else" }));
  }
  function wireCity(select, wrap, other, onCity) {
    fillCities(select);
    select.addEventListener("change", () => {
      wrap.hidden = select.value !== "other";
      if (select.value === "other") other.focus();
      if (onCity) onCity();
    });
    other.addEventListener("change", () => onCity && onCity());
  }
  const cityOf = (select, other) => select.value === "other" ? other.value.trim() : select.value;

  // Clears and shows errors: each {key, input (focus target), err (message node), mark (gets aria-invalid)}.
  function clearErrors(form, summary) {
    for (const el of $$('[aria-invalid="true"]', form)) el.removeAttribute("aria-invalid");
    for (const el of $$(".bad", form)) el.classList.remove("bad");
    for (const el of $$(".err", form)) el.textContent = "";
    summary.textContent = "";
  }
  function showErrors(list, summary, formName) {
    for (const e of list) {
      if (e.err) e.err.textContent = N.copyFor(e.key, formName);
      for (const m of [].concat(e.mark || e.input || [])) {
        if (m.tagName === "FIELDSET") m.classList.add("bad"); else m.setAttribute("aria-invalid", "true");
      }
    }
    summary.textContent = list.length === 1 ? N.copyFor(list[0].key, formName)
      : `a few things to fix: ${list.map((e) => N.copyFor(e.key, formName)).join(" ")}`;
    const first = list.find((e) => e.input);
    if (first) {
      const target = first.input.tagName === "FIELDSET" ? $("input", first.input) : first.input;
      target.focus();
    } else {
      summary.setAttribute("tabindex", "-1");
      summary.focus();
    }
  }
  function busy(btn, on, label) {
    btn.disabled = on;
    btn.setAttribute("aria-busy", String(on));
    btn.textContent = label;
  }
  const honeypot = (form) => (form.querySelector('[name="website"]') || {}).value || "";

  // ---------------------------------------------------------------- people: interests
  // docs/reference/TAGS.md, interests only. The first 11 are Lucy's (docs/lucy/WAITLIST.md); then the rest in TAGS order.
  const TAGS = [["running", "running"], ["coffee", "coffee"], ["brunch", "brunch"], ["hiking", "hiking"], ["music", "music"],
    ["beach", "beach"], ["comedy", "comedy"], ["farmers-markets", "farmers markets"], ["thrifting", "thrifting"],
    ["pickleball", "pickleball"], ["book-club", "book club"],
    ["yoga", "yoga"], ["pilates", "pilates"], ["wine-tasting", "wine tasting"], ["art", "art & culture"],
    ["photography", "photography"], ["cooking", "cooking"], ["dancing", "dancing"], ["travel", "travel"], ["movies", "movies"],
    ["gaming", "gaming"], ["volunteering", "volunteering"], ["meditation", "meditation"], ["cycling", "cycling"],
    ["swimming", "swimming"], ["tennis", "tennis"], ["pottery", "pottery"], ["gardening", "gardening"], ["baking", "baking"],
    ["fashion", "fashion"], ["tech", "tech"], ["writing", "writing"], ["karaoke", "karaoke"], ["gym", "gym"], ["sports", "sports"],
    ["basketball", "basketball"], ["soccer", "soccer"], ["football", "football"], ["golf", "golf"], ["beer-and-bars", "beer & bars"],
    ["concerts", "concerts"], ["networking", "networking"], ["entrepreneurship", "entrepreneurship"], ["climbing", "climbing"],
    ["martial-arts", "martial arts"], ["skiing", "skiing"], ["surfing", "surfing"]];
  const chip = ([slug, label]) => h("label", { class: "choice" }, h("input", { type: "checkbox", name: "interests", value: slug }), h("span", { text: label }));
  const tagBox = $("#j-tags");
  const moreBox = $("#j-tags-more");
  TAGS.slice(0, 11).forEach((t) => tagBox.append(chip(t)));
  TAGS.slice(11).forEach((t) => moreBox.append(chip(t)));
  const moreBtn = h("button", { type: "button", class: "more", "aria-expanded": "false", "aria-controls": "j-tags-more", text: "+ more" });
  moreBtn.addEventListener("click", () => {
    const open = moreBox.hidden;
    moreBox.hidden = !open;
    moreBtn.setAttribute("aria-expanded", String(open));
    moreBtn.textContent = open ? "show fewer" : "+ more";
    if (open) $("input", moreBox).focus();
  });
  tagBox.append(moreBtn);

  // ---------------------------------------------------------------- people: city, count, early access
  const jCity = $("#j-city"), jOther = $("#j-city-other"), jCount = $("#j-city-count");
  let countSeq = 0;
  async function refreshCount() {
    const city = cityOf(jCity, jOther);
    const mine = ++countSeq;
    if (!city) { jCount.textContent = ""; return; }
    const { data } = await N.api.get("/counts", { city });
    if (mine !== countSeq) return;
    jCount.replaceChildren();
    if (data && data.city_people !== null && data.city_people !== undefined) {
      jCount.append(h("b", { text: num(data.city_people) }), ` people are saving seats in ${lower(city)}`);
    }
  }
  wireCity(jCity, $("#j-city-other-wrap"), jOther, refreshCount);

  const early = $("#j-early"), why = $("#j-why"), whyCount = $("#j-why-count");
  const chars = (s) => Array.from(s).length;
  early.addEventListener("change", () => { $("#j-why-wrap").hidden = !early.checked; });
  why.addEventListener("input", () => {
    const n = chars(why.value);
    whyCount.textContent = `${n} / 280`;
    whyCount.classList.toggle("over", n > 280);
  });

  // ---------------------------------------------------------------- invite links: ?ref= and ?club=
  const clean = (code) => (code && /^[A-Za-z0-9_-]{2,32}$/.test(code) ? code : null);
  const invite = { ref: clean(params.get("ref")), club: clean(params.get("club")) };
  const utm = {
    utm_source: (params.get("utm_source") || "").slice(0, 100) || null,
    utm_campaign: (params.get("utm_campaign") || "").slice(0, 100) || null,
  };
  const jSubmit = $("#j-submit");
  let seatLabel = "save my seat";
  async function readInvite() {
    const q = invite.ref ? { code: invite.ref } : invite.club ? { club: invite.club } : null;
    if (!q) return;
    const { status, data } = await N.api.get("/invite", q);
    if (status === 404) { invite.ref = null; invite.club = null; return; } // a dead link: just a normal signup
    if (status !== 200) return; // keep the code; the server decides
    const name = data.kind === "club" ? data.name : data.first_name;
    if (!name) return;
    const pill = $("#invited");
    pill.classList.toggle("club", data.kind === "club");
    $(".face", pill).textContent = name.charAt(0).toUpperCase();
    $(".who", pill).textContent = `${name} saved you a seat`;
    pill.hidden = false;
    seatLabel = "take my seat";
    jSubmit.textContent = seatLabel;
  }
  readInvite();

  // ---------------------------------------------------------------- people: "know a club?"
  const formSuggest = N.suggestPanel({ getCity: () => cityOf(jCity, jOther) || null, getRef: () => null });
  $("#suggest-slot").append(formSuggest.toggle);
  $("#people-under").append(formSuggest.form);

  // ---------------------------------------------------------------- people: views that replace the form
  const joinForm = $("#join-form"), under = $("#people-under"), view = $("#people-view"), foot = $("#people-foot");
  function showView(nodes, { keepFoot } = {}) {
    joinForm.hidden = true; under.hidden = true; foot.hidden = !keepFoot;
    view.replaceChildren(...nodes);
    view.hidden = false;
    N.keepMock(view);
    scrollTo($("#waitlist"));
    const head = $("h2", view);
    if (head) head.focus({ preventScroll: true });
  }
  function backToForm(focusEl) {
    view.hidden = true; view.replaceChildren();
    joinForm.hidden = false; under.hidden = false; foot.hidden = false;
    (focusEl || $("#j-first")).focus();
  }
  const backBtn = (focusEl) => h("button", { type: "button", class: "link-btn plain back", text: "← back", onclick: () => backToForm(focusEl) });

  $("#check-open").addEventListener("click", () => {
    showView([
      h("h2", { tabindex: "-1", text: "check your spot" }),
      N.spotForm({ intro: "we'll email you a link to see it." }),
      backBtn($("#check-open")),
    ]);
  });

  function alreadyView(email) {
    const toast = h("p", { class: "toast", role: "status", "aria-live": "polite" });
    const again = h("button", { type: "button", class: "link-btn inline", text: "send it again" });
    again.addEventListener("click", async () => {
      again.disabled = true;
      const { data } = await N.api.post("/check-spot", { email, website: "" });
      again.disabled = false;
      N.say(toast, data.status === "sent" ? "sent again. it can take a minute." : N.copyFor(data.error));
    });
    showView([
      h("h2", { tabindex: "-1", text: "you're already on the list!" }),
      h("p", { class: "sub", text: "we just emailed you a link to see your spot." }),
      h("div", { class: "panel" },
        h("h3", { text: "check your email" }),
        h("p", { class: "m" }, "the link works for 30 minutes. nothing there? check spam, or ", again, "."),
        toast),
      h("p", { class: "foot", text: "we never show someone's spot just from an email address." }),
      backBtn(),
    ]);
  }

  function joinedView(data) {
    const t = data.ticket;
    const note = t.confirmed ? null : h("div", { class: "confirm-note" },
      h("b", { text: "one more step: confirm your email" }),
      "we just emailed you a \"confirm my email\" button. tap it so your seat counts. nothing there? check spam, or use \"check your spot\": that link confirms you too.");
    const suggest = N.suggestPanel({ getCity: () => t.city, getRef: () => t.ref_code });
    showView([
      N.seatView(data, { note }),
      h("section", { class: "panel", "aria-labelledby": "club-q" },
        h("h3", { id: "club-q", text: "know a club?" }),
        h("p", { class: "m" }, "know a club that should be here? ", suggest.toggle),
        suggest.form),
      h("p", { class: "foot", text: "we sent this to your email too, so you can find your link later." }),
    ]);
    $("#invited").hidden = true;
  }

  // ---------------------------------------------------------------- people: submit /join
  const jErr = $("#j-error");
  joinForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    clearErrors(joinForm, jErr);
    const f = {
      first: $("#j-first"), email: $("#j-email"), phone: $("#j-phone"), side: $("#j-side"), interests: $("#j-interests"),
      consent: $("#j-consent"), texts: $("#j-texts"),
    };
    const body = {
      first_name: f.first.value.trim(),
      email: f.email.value.trim(),
      phone: f.phone.value.trim() || null,
      city: jCity.value === "other" ? "other" : jCity.value,
      city_other: jCity.value === "other" ? jOther.value.trim() : null,
      side: (joinForm.querySelector('input[name="side"]:checked') || {}).value || null,
      interests: $$('input[name="interests"]:checked', joinForm).map((i) => i.value),
      email_consent: f.consent.checked,
      text_consent: f.texts.checked,
      early_access: early.checked,
      early_access_why: early.checked && why.value.trim() ? why.value.trim() : null,
      ref: invite.ref, club: invite.club,
      utm_source: utm.utm_source, utm_campaign: utm.utm_campaign,
      website: honeypot(joinForm),
    };
    const cityInput = jCity.value === "other" ? jOther : jCity;
    const where = {
      invalid_first_name: { input: f.first, err: $("#j-first-err") },
      invalid_email: { input: f.email, err: $("#j-email-err") },
      invalid_phone: { input: f.phone, err: $("#j-phone-err") },
      invalid_city: { input: cityInput, err: $("#j-city-err") },
      invalid_side: { input: f.side, err: $("#j-side-err") },
      invalid_interests: { input: f.interests, err: $("#j-interests-err") },
      consent_required: { input: f.consent, err: $("#j-consent-err") },
      text_consent_needs_phone: { input: f.phone, mark: [f.phone, f.texts], err: $("#j-texts-err") },
      invalid_early_access_why: { input: why, err: $("#j-why-err") },
    };
    const bad = [];
    if (!body.first_name || chars(body.first_name) > 50) bad.push("invalid_first_name");
    if (!N.looksLikeEmail(body.email)) bad.push("invalid_email");
    if (body.phone && !/^\+?[\d\s().-]{7,20}$/.test(body.phone)) bad.push("invalid_phone");
    if (!body.city || (body.city === "other" && !body.city_other)) bad.push("invalid_city");
    if (!body.side) bad.push("invalid_side");
    if (!body.email_consent) bad.push("consent_required");
    if (body.text_consent && !body.phone) bad.push("text_consent_needs_phone");
    if (body.early_access_why && chars(body.early_access_why) > 280) bad.push("invalid_early_access_why");
    if (bad.length) { showErrors(bad.map((key) => ({ key, ...where[key] })), jErr, "join"); return; }

    busy(jSubmit, true, "saving your seat…");
    const { data } = await N.api.post("/join", body);
    busy(jSubmit, false, seatLabel);
    if (data.status === "joined") joinedView(data);
    else if (data.status === "already_on_list") alreadyView(body.email);
    else showErrors([{ key: data.error, ...(where[data.error] || {}) }], jErr, "join");
  });

  // ---------------------------------------------------------------- clubs: events
  const evBox = $("#c-events"), addBtn = $("#c-add");
  const MAX_EVENTS = 20;
  function renumber() {
    $$(".event", evBox).forEach((ev, i) => { $(".event-head b", ev).textContent = `event ${i + 1}`; $(".event-head button", ev).setAttribute("aria-label", `remove event ${i + 1}`); });
    addBtn.hidden = $$(".event", evBox).length >= MAX_EVENTS;
  }
  let evSeq = 0;
  function addEvent() {
    const id = "ev" + ++evSeq;
    const field = (key, label, ph) => h("div", { class: "field" },
      h("label", { for: `${id}-${key}`, text: label }),
      h("input", { class: "input", id: `${id}-${key}`, "data-ev": key, type: "text", maxlength: key === "place" ? "120" : "80", autocomplete: "off", placeholder: ph }));
    const ev = h("div", { class: "event", role: "group", "aria-labelledby": `${id}-h` },
      h("div", { class: "event-head" }, h("b", { id: `${id}-h` }),
        h("button", { type: "button", text: "remove", onclick: () => {
          const all = $$(".event", evBox); const i = all.indexOf(ev);
          ev.remove(); renumber();
          const left = $$(".event", evBox);
          (left[Math.max(0, i - 1)] ? $("input", left[Math.max(0, i - 1)]) : addBtn).focus();
        } })),
      field("name", "event name", "saturday 5k"),
      field("when", "day and time", "saturdays 8am"),
      field("place", "place", "silver lake reservoir"));
    evBox.append(ev);
    renumber();
    $("input", ev).focus();
  }
  addBtn.addEventListener("click", addEvent);
  const readEvents = () => $$(".event", evBox).map((ev) => ({
    name: $('[data-ev="name"]', ev).value.trim(), when: $('[data-ev="when"]', ev).value.trim(), place: $('[data-ev="place"]', ev).value.trim(), el: ev,
  })).filter((e) => e.name || e.when || e.place);

  // size: optional, so a second tap clears it
  let lastSize = null;
  for (const r of $$('input[name="size"]')) {
    r.addEventListener("click", () => {
      if (lastSize === r.value) { r.checked = false; lastSize = null; } else lastSize = r.value;
    });
  }

  wireCity($("#c-city"), $("#c-city-other-wrap"), $("#c-city-other"));

  // "@silverlakerunclub", "silverlakerunclub" or an instagram.com link → "@silverlakerunclub"
  function handle(raw) {
    let s = raw.trim().replace(/^https?:\/\//i, "").replace(/^(www\.)?instagram\.com\//i, "").replace(/[/?#].*$/, "").replace(/^@/, "");
    return /^[A-Za-z0-9._]{1,30}$/.test(s) ? "@" + s.toLowerCase() : null;
  }

  // ---------------------------------------------------------------- clubs: submit /club
  const clubForm = $("#club-form"), clubView = $("#club-view"), clubUnder = $("#club-under"), cErr = $("#c-error"), cSubmit = $("#c-submit");
  function showClubView(nodes) {
    clubForm.hidden = true; clubUnder.hidden = true;
    clubView.replaceChildren(...nodes); clubView.hidden = false;
    scrollTo($("#waitlist"));
    $("h2", clubView).focus({ preventScroll: true });
  }
  function clubBack() {
    clubView.hidden = true; clubView.replaceChildren();
    clubForm.hidden = false; clubUnder.hidden = false;
    $("#c-instagram").focus();
  }
  function clubDone(club, events) {
    const toast = h("p", { class: "toast", role: "status", "aria-live": "polite" });
    const input = h("span", { class: "url", text: N.shortLink(club.link) });
    const message = `${club.name} is on newbie*, a new app for making friends through run clubs, dinners and plans nearby. save your seat with us: ${club.link}`;
    const members = club.members || 0;
    showClubView([
      h("p", null, h("span", { class: "badge coral", text: "founding club" })),
      h("h2", { tabindex: "-1", text: `${club.name} is in!` }),
      h("p", { class: "sub", text: "we'll check it's your club (usually within a day) and email you." }),
      h("section", { class: "panel", "aria-labelledby": "members-h" },
        h("h3", { id: "members-h", text: "bring your members" }),
        h("p", { class: "m", text: "share your club's link. everyone who joins with it is on the list as your member, and your page opens with them on day one." }),
        h("div", { class: "share-link", role: "group", "aria-label": "your club's link" }, input,
          h("button", { type: "button", class: "btn navy", text: "copy", "aria-label": "copy your club's link", onclick: async () => N.say(toast, (await N.copy(club.link)) ? "link copied." : "couldn't copy. press and hold the link to copy it.") })),
        h("button", { type: "button", class: "btn block", text: "share with your members", onclick: async () => {
          if (navigator.share) { try { await navigator.share({ text: message }); return; } catch (e) { if (e && e.name === "AbortError") return; } }
          N.say(toast, (await N.copy(message)) ? "message copied. paste it to your members." : "couldn't copy. press and hold the link to copy it.");
        } }),
        toast,
        h("p", { class: "pl", text: members === 1 ? "1 member joined so far" : `${num(members)} members joined so far` })),
      events.length ? h("section", { class: "panel", "aria-labelledby": "ev-h" },
        h("h3", { id: "ev-h", text: events.length === 1 ? "1 event ready for launch" : `${events.length} events ready for launch` }),
        h("ul", { class: "ev-list" }, events.map((ev) => h("li", null, h("b", { text: ev.name }), h("span", { text: [ev.when, ev.place].filter(Boolean).join(" · ") }))))) : null,
      h("section", { class: "panel", "aria-labelledby": "perks-h" },
        h("h3", { id: "perks-h", text: "what founding clubs get" }),
        h("ul", { class: "perks" },
          h("li", { text: "your club page and events ready at launch" }),
          h("li", { text: "a founding club mark on it" }),
          h("li", { text: "your members already following along" }))),
    ]);
  }

  clubForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    clearErrors(clubForm, cErr);
    const cCity = $("#c-city"), cOther = $("#c-city-other");
    const events = readEvents();
    const ig = $("#c-instagram").value;
    const body = {
      name: $("#c-name").value.trim(),
      kind: (clubForm.querySelector('input[name="kind"]:checked') || {}).value || null,
      city: cCity.value === "other" ? "other" : cCity.value,
      city_other: cCity.value === "other" ? cOther.value.trim() : null,
      instagram: handle(ig) || ig.trim(),
      organizer_first_name: $("#c-first").value.trim(),
      organizer_email: $("#c-email").value.trim(),
      size: (clubForm.querySelector('input[name="size"]:checked') || {}).value || null,
      events: events.map(({ name, when, place }) => ({ name, when: when || null, place: place || null })),
      consent: $("#c-consent").checked,
      website: honeypot(clubForm),
    };
    const badEvent = events.find((ev) => !ev.name);
    const where = {
      invalid_club_name: { input: $("#c-name"), err: $("#c-name-err") },
      invalid_kind: { input: $("#c-kind"), err: $("#c-kind-err") },
      invalid_city: { input: cCity.value === "other" ? cOther : cCity, err: $("#c-city-err") },
      invalid_instagram: { input: $("#c-instagram"), err: $("#c-instagram-err") },
      invalid_first_name: { input: $("#c-first"), err: $("#c-first-err") },
      invalid_email: { input: $("#c-email"), err: $("#c-email-err") },
      invalid_size: { input: $("#c-size"), err: $("#c-size-err") },
      invalid_events: { input: badEvent ? $('[data-ev="name"]', badEvent.el) : (evBox.querySelector("input") || addBtn), err: $("#c-events-err") },
      consent_required: { input: $("#c-consent"), err: $("#c-consent-err") },
    };
    const bad = [];
    if (!body.name) bad.push("invalid_club_name");
    if (!body.kind) bad.push("invalid_kind");
    if (!body.city || (body.city === "other" && !body.city_other)) bad.push("invalid_city");
    if (!handle(ig)) bad.push("invalid_instagram");
    if (!body.organizer_first_name) bad.push("invalid_first_name");
    if (!N.looksLikeEmail(body.organizer_email)) bad.push("invalid_email");
    if (badEvent || events.length > MAX_EVENTS) bad.push("invalid_events");
    if (!body.consent) bad.push("consent_required");
    if (bad.length) { showErrors(bad.map((key) => ({ key, ...where[key] })), cErr, "club"); return; }

    busy(cSubmit, true, "claiming your spot…");
    const { data } = await N.api.post("/club", body);
    busy(cSubmit, false, "claim our spot");
    if (data.status === "claimed") clubDone(data.club, body.events);
    else if (data.status === "already_claimed") {
      showClubView([
        h("h2", { tabindex: "-1", text: "this club's already claimed" }),
        h("p", { class: "sub", text: "we just emailed the address that claimed it. if that wasn't you, write to support@joinnewbie.com and we'll sort it out." }),
        h("button", { type: "button", class: "link-btn plain back", text: "← back", onclick: clubBack }),
      ]);
    } else showErrors([{ key: data.error, ...(where[data.error] || {}) }], cErr, "club");
  });

  // ---------------------------------------------------------------- the invite tags (homepage only)
  // docs/reference/welcomeTags.ts: the same words, colors and six spots; one swaps every 1.2 s.
  const INVITES = [["pickup basketball", "blue"], ["happy hour run club", "club"], ["sunrise lake walk", "pink"], ["trivia night", "white"],
    ["sunset hike", "blue"], ["matcha + a walk", "pink"], ["beach volleyball", "white"], ["book club", "club"], ["thrift crawl", "pink"],
    ["pickleball doubles", "blue"], ["farmers market", "white"], ["comedy night", "pink"], ["surf at sunrise", "blue"],
    ["pilates in the park", "pink"], ["taco tuesday", "white"], ["climbing night", "blue"], ["bottomless brunch", "pink"],
    ["dodgers game", "blue"], ["wine + paint", "club"], ["coffee crawl", "white"], ["beach bonfire", "club"], ["5k + tacos", "club"],
    ["movie in the park", "white"], ["golf range", "blue"], ["girls' dinner", "pink"], ["open mic", "white"],
    ["soccer in the park", "blue"], ["yoga on the beach", "pink"], ["karaoke night", "club"], ["hike + brunch", "white"]];
  const SLOTS = [{ x: 0.24, y: 0.16, tilt: -3 }, { x: 0.72, y: 0.12, tilt: 2.5 }, { x: 0.5, y: 0.4, tilt: -1.5 },
    { x: 0.2, y: 0.66, tilt: 2 }, { x: 0.76, y: 0.62, tilt: -2.5 }, { x: 0.46, y: 0.88, tilt: 1.5 }];
  const SWAP_MS = 1200, OUT_MS = 400, FIRST_MS = 200, STAGGER_MS = 180;
  const stage = $("#stage");
  $("#stage-text").textContent = `plans like ${INVITES.slice(0, 12).map((i) => i[0]).join(", ")}, and more.`;
  const shown = SLOTS.map((_, i) => i);
  const tagEls = SLOTS.map((slot, i) => {
    const el = h("span", { class: INVITES[i][1], text: INVITES[i][0] });
    stage.append(el);
    return el;
  });
  function place(el, slot, scale) {
    const W = stage.clientWidth, H = stage.clientHeight, w = el.offsetWidth, ht = el.offsetHeight;
    el.style.left = Math.max(0, Math.min(slot.x * W - w / 2, W - w)) + "px";
    el.style.top = Math.max(0, Math.min(slot.y * H - ht / 2, H - ht)) + "px";
    el.style.transform = `rotate(${slot.tilt}deg) scale(${scale})`;
  }
  function setTag(i, invite) {
    const el = tagEls[i];
    el.textContent = INVITES[invite][0];
    el.className = INVITES[invite][1];
    shown[i] = invite;
  }
  let turn = 0, timer = null, paused = false;
  const timeouts = [];
  function still() {
    SLOTS.forEach((slot, i) => { setTag(i, i); place(tagEls[i], slot, 1); tagEls[i].classList.remove("out"); });
    turn = 0;
  }
  function swap() {
    const slot = turn % SLOTS.length;
    const invite = (SLOTS.length + turn) % INVITES.length;
    turn += 1;
    const el = tagEls[slot];
    el.classList.add("out");
    el.style.transform = `rotate(${SLOTS[slot].tilt}deg) scale(.6)`;
    timeouts.push(setTimeout(() => {
      setTag(slot, invite);
      el.classList.add("out");
      place(el, SLOTS[slot], 0.6);
      requestAnimationFrame(() => requestAnimationFrame(() => { el.classList.remove("out"); place(el, SLOTS[slot], 1); }));
    }, OUT_MS));
  }
  function stop() { clearInterval(timer); timer = null; while (timeouts.length) clearTimeout(timeouts.pop()); }
  function start() {
    stop();
    if (reduceMotion.matches || paused || document.hidden) return;
    timer = setInterval(swap, SWAP_MS);
  }
  function intro() {
    if (reduceMotion.matches) { still(); return; }
    SLOTS.forEach((slot, i) => { tagEls[i].classList.add("out"); place(tagEls[i], slot, 0.6); });
    SLOTS.forEach((slot, i) => timeouts.push(setTimeout(() => { tagEls[i].classList.remove("out"); place(tagEls[i], slot, 1); }, FIRST_MS + i * STAGGER_MS)));
    timeouts.push(setTimeout(start, FIRST_MS + SLOTS.length * STAGGER_MS));
  }
  const pauseBtn = $("#tags-pause");
  pauseBtn.addEventListener("click", () => {
    paused = !paused;
    pauseBtn.setAttribute("aria-pressed", String(paused));
    pauseBtn.textContent = paused ? "play" : "pause";
    if (paused) { stop(); SLOTS.forEach((slot, i) => { tagEls[i].classList.remove("out"); place(tagEls[i], slot, 1); }); } else start();
  });
  reduceMotion.addEventListener("change", () => { stop(); if (reduceMotion.matches) still(); else start(); });
  document.addEventListener("visibilitychange", () => { if (document.hidden) stop(); else start(); });
  let resizeT;
  window.addEventListener("resize", () => {
    clearTimeout(resizeT);
    resizeT = setTimeout(() => SLOTS.forEach((slot, i) => { if (!tagEls[i].classList.contains("out")) place(tagEls[i], slot, 1); }), 100);
  });
  intro();

  N.keepMock(document);
})();
