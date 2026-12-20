// newbie* waitlist: the seat ticket, the three friend seats, the share link and the crewneck
// line, shared by the homepage (after /join), /confirm/ and /spot/. Also the two small forms
// those pages share: "know a club?" (/suggest-club) and "check your spot" (/check-spot).
// Needs api.js first.
(function () {
  "use strict";
  const N = window.Newbie;
  const { h, lower, num } = N;
  const PITCH = "a new app for making friends through run clubs, dinners and plans nearby.";

  // docs/PLAN.md "The crewneck": the share message says why you're asking while crewnecks are
  // left; otherwise Lucy's original. Someone who already finished their seats isn't asking.
  N.shareMessage = function (ticket, counts) {
    const left = counts ? counts.crewnecks_left : null;
    const asking = left !== null && left !== undefined && left > 0 && !ticket.founding_friend && !ticket.crewneck;
    return asking
      ? `help me get a free crewneck: take a seat on newbie*, ${PITCH} ${ticket.link}`
      : `i just saved us a seat on newbie*, ${PITCH} join the waitlist with me: ${ticket.link}`;
  };

  const crewOn = (counts) => counts && counts.crewnecks_left !== null && counts.crewnecks_left !== undefined;

  // ADMIT ONE · name · city · invited by · SEAT n. The number is always on the ticket.
  N.ticket = function (t) {
    const city = lower(t.city);
    const by = t.invited_by ? `invited by ${t.invited_by}` : "your seat for launch";
    const seat = num(t.seat);
    return h("div", { class: "tk", role: "img", "aria-label": `your ticket. admit one: ${t.first_name}, ${city}. ${by}. seat ${seat}.` },
      h("div", { class: "a", "aria-hidden": "true" },
        h("small", { text: "admit one · newbie*" }),
        h("b", { text: `${t.first_name} · ${city}` }),
        h("small", { class: "by", text: by })),
      h("div", { class: "b", "aria-hidden": "true" },
        h("small", { text: "seat" }),
        h("b", { class: seat.length > 5 ? "long" : null, text: seat })));
  };

  function seats(friends) {
    return h("ul", { class: "seats", "aria-label": "your 3 friend seats" },
      [0, 1, 2].map((k) => friends[k]
        ? h("li", { class: "on" }, h("span", { class: "face", "aria-hidden": "true", text: friends[k].charAt(0).toUpperCase() }), friends[k])
        : h("li", null, h("span", { class: "face", "aria-hidden": "true", text: "+" }), h("span", null, "a seat for", h("br"), "a friend"))));
  }

  function shareBox(t, counts) {
    const toast = h("p", { class: "toast", role: "status", "aria-live": "polite" });
    const input = h("span", { class: "url", text: N.shortLink(t.link) });
    const copyBtn = h("button", { type: "button", class: "btn navy", text: "copy", "aria-label": "copy your invite link",
      onclick: async () => N.say(toast, (await N.copy(t.link)) ? "link copied." : "couldn't copy. press and hold the link to copy it.") });
    const textBtn = h("button", { type: "button", class: "btn block", text: "text a friend",
      onclick: async () => {
        const text = N.shareMessage(t, counts);
        if (navigator.share) {
          try { await navigator.share({ text }); return; } catch (e) { if (e && e.name === "AbortError") return; }
        }
        N.say(toast, (await N.copy(text)) ? "message copied. paste it to a friend." : "couldn't copy. press and hold the link to copy it.");
      } });
    return [h("div", { class: "share-link", role: "group", "aria-label": "your invite link" }, input, copyBtn), textBtn, toast];
  }

  function crewLine(t, counts) {
    if (!crewOn(counts)) return null;
    const rules = h("a", { href: "/crewneck-rules/", "data-keep-mock": "", text: "rules" });
    if (t.crewneck) return h("p", { class: "crew" }, `crewneck #${t.crewneck.number} is yours! we'll email you for your size. `, rules);
    if (counts.crewnecks_left > 0) return h("p", { class: "crew" }, `${counts.crewnecks_left} of ${counts.crewneck_limit} crewnecks left · `, rules);
    return h("p", { class: "crew" }, t.founding_friend
      ? "the crewnecks are gone, but you're still a founding friend."
      : "the crewnecks are gone, but you can still be a founding friend.");
  }

  function earlyLine(t) {
    const words = {
      asked: "you asked to try newbie* early. lucy picks testers in small rounds; if you're picked, the TestFlight link comes by email.",
      picked: "you're in an early-access round! the TestFlight link is on its way to your email.",
      invited: "you're invited to try newbie* early. the TestFlight link is in your email.",
    }[t.early_access];
    return words ? h("p", { class: "status-line", text: words }) : null;
  }

  // The whole "after" state: heading, ticket, friends, share, crewneck, city count.
  // data = {ticket, friends, friends_count, counts}. Returns a node; the caller focuses the heading.
  N.seatView = function (data, { heading, sub, note, level } = {}) {
    const t = data.ticket;
    const counts = data.counts || {};
    const friends = data.friends || [];
    const n = Math.max(data.friends_count || 0, friends.length);
    const filled = Math.min(n, 3);
    const crew = crewOn(counts) && counts.crewnecks_left > 0;
    const explain = "who would you bring? each friend who joins and confirms their email moves you up 10 seats. fill all 3 and you're a founding friend" +
      (crew && !t.founding_friend ? `, and the first ${counts.crewneck_limit} get a free crewneck.` : ".");

    const h2 = h(level || "h2", { tabindex: "-1", text: heading || `you're on the list, ${t.first_name}!` });
    return h("div", { class: "result" },
      h2,
      h("p", { class: "sub", text: sub || "your seat's saved for launch." }),
      N.ticket(t),
      counts.city_people !== null && counts.city_people !== undefined
        ? h("p", { class: "status-line" }, h("b", { text: num(counts.city_people) }), ` people are saving seats in ${lower(t.city)}`)
        : null,
      earlyLine(t),
      note || null,
      h("section", { class: "panel", "aria-labelledby": "friends-h" },
        h("h3", { id: "friends-h", text: t.founding_friend ? "you're a founding friend!" : "save 3 seats for your friends" }),
        h("p", { class: "m", text: t.founding_friend ? "all 3 of your seats are filled. friends who join after this still move you up." : explain }),
        seats(friends),
        ...shareBox(t, counts),
        h("div", { class: "progress", "aria-hidden": "true" }, [0, 1, 2].map((k) => h("i", { class: k < filled ? "on" : null }))),
        h("p", { class: "pl" },
          `${filled} of 3 seats filled` + (n > 3 ? `, plus ${n - 3} more` : ""),
          t.founding_friend ? h("span", { class: "badge", text: "founding friend ✓" }) : null),
        crewLine(t, counts)));
  };

  // "know a club that should be here? tell us" → /suggest-club. Starts closed unless `open`.
  N.suggestPanel = function ({ getCity, getRef, open } = {}) {
    const id = "suggest-" + Math.random().toString(36).slice(2, 7);
    const input = h("input", { id: id + "-name", class: "input", type: "text", maxlength: "100", autocomplete: "off", placeholder: "club name or @instagram", "aria-describedby": id + "-err" });
    const hp = h("input", { type: "text", name: "website", tabindex: "-1", autocomplete: "off", value: "" });
    const err = h("p", { id: id + "-err", class: "err", "aria-live": "polite" });
    const done = h("p", { class: "done-note", role: "status", "aria-live": "polite" });
    const send = h("button", { type: "submit", class: "btn outline sm", text: "tell us" });
    const form = h("form", { class: "inline-panel", id, hidden: !open, novalidate: true },
      h("label", { class: "legend", for: id + "-name", text: "which club?" }),
      h("p", { class: "hint", text: "a run club, supper club or anything you love. we'll invite them." }),
      h("div", { class: "row" }, input, send),
      h("div", { class: "hp", "aria-hidden": "true" }, h("label", null, "website", hp)),
      err, done);
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      err.textContent = ""; input.removeAttribute("aria-invalid");
      const name = input.value.trim();
      if (!name) { err.textContent = N.copyFor("invalid_club_name", "suggest"); input.setAttribute("aria-invalid", "true"); input.focus(); return; }
      send.disabled = true; send.textContent = "sending…";
      const city = getCity ? getCity() : null;
      const ref = getRef ? getRef() : null;
      const { data } = await N.api.post("/suggest-club", { name, city: city || null, ref: ref || null, website: hp.value });
      send.disabled = false; send.textContent = "tell us";
      if (data.status === "thanks") {
        input.value = "";
        done.textContent = `thanks! we'll invite ${name}. know another? tell us that one too.`;
      } else {
        err.textContent = N.copyFor(data.error, "suggest");
        if (data.error === "invalid_club_name") input.setAttribute("aria-invalid", "true");
        input.focus();
      }
    });
    const toggle = h("button", { type: "button", class: "link-btn", "aria-expanded": open ? "true" : "false", "aria-controls": id,
      text: "tell us →",
      onclick: () => {
        const show = form.hidden;
        form.hidden = !show; toggle.setAttribute("aria-expanded", String(show));
        if (show) input.focus();
      } });
    return { toggle, form };
  };

  // "check your spot": email → /check-spot → always "check your email" (never says if it's on the list).
  N.spotForm = function ({ intro, button } = {}) {
    const id = "spot-" + Math.random().toString(36).slice(2, 7);
    const input = h("input", { id: id + "-email", class: "input", type: "email", name: "email", autocomplete: "email", inputmode: "email", maxlength: "254", placeholder: "you@email.com", "aria-describedby": id + "-err" });
    const hp = h("input", { type: "text", name: "website", tabindex: "-1", autocomplete: "off", value: "" });
    const err = h("p", { id: id + "-err", class: "err", "aria-live": "polite" });
    const btn = h("button", { type: "submit", class: "btn block", text: button || "email me the link" });
    const form = h("form", { novalidate: true },
      intro ? h("p", { class: "sub", text: intro }) : null,
      h("div", { class: "field" }, h("label", { for: id + "-email", text: "email" }), input, err),
      h("div", { class: "hp", "aria-hidden": "true" }, h("label", null, "website", hp)),
      h("div", { class: "submit" }, btn));
    const wrap = h("div", null, form);
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      err.textContent = ""; input.removeAttribute("aria-invalid");
      const email = input.value.trim();
      if (!N.looksLikeEmail(email)) { err.textContent = N.copyFor("invalid_email", "spot"); input.setAttribute("aria-invalid", "true"); input.focus(); return; }
      btn.disabled = true; btn.textContent = "sending…";
      const { data } = await N.api.post("/check-spot", { email, website: hp.value });
      btn.disabled = false; btn.textContent = button || "email me the link";
      if (data.status === "sent") {
        const head = h("h3", { tabindex: "-1", text: "check your email" });
        wrap.replaceChildren(h("div", { class: "panel", role: "status" }, head,
          h("p", { class: "m", text: "if that email is on the list, we just sent it a link to see your spot. it works for 30 minutes. nothing there? check spam." })));
        head.focus();
      } else {
        err.textContent = N.copyFor(data.error, "spot");
        input.focus();
      }
    });
    return wrap;
  };

  // joinnewbie.com/?ref=k7m2qp: what the link box shows (copy and share use the full link).
  N.shortLink = (link) => String(link || "").replace(/^https?:\/\/(www\.)?/, "");

  N.looksLikeEmail = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s) && s.length <= 254;
})();
