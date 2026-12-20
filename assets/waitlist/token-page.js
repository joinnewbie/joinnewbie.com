// newbie* waitlist: the pages emails link to (/confirm/, /spot/, /unsubscribe/). Each reads ?t=
// and shows ONE button that POSTs the token. Nothing happens on load: mail scanners open links.
// Needs api.js and ticket.js first. The route comes from <body data-route>.
(function () {
  "use strict";
  const N = window.Newbie;
  const { h, $ } = N;
  const route = document.body.dataset.route;
  const app = $("#app");
  const token = (N.params.get("t") || "").trim();

  const PAGES = {
    confirm: {
      busy: "confirming…",
      expired: "confirm links work for 14 days, and only once. if you've confirmed already, you're all set. want to see your spot? we'll email you a fresh link.",
      done: (data) => [N.seatView(data, { level: "h1", heading: `you're confirmed, ${data.ticket.first_name}!`, sub: "your seat counts now. here's your ticket." })],
    },
    spot: {
      busy: "opening your spot…",
      expired: "spot links work for 30 minutes, and only once. we'll email you a fresh one.",
      done: (data) => [N.seatView(data, { level: "h1", heading: `here's your seat, ${data.ticket.first_name}!`, sub: "your spot right now. it moves up as your friends confirm." })],
    },
    unsubscribe: {
      busy: "unsubscribing…",
      expired: "unsubscribe links work for 60 days. we'll email you a fresh link to your spot, and every email has an unsubscribe link at the bottom. or write to support@joinnewbie.com and we'll stop the emails for you.",
      done: () => [
        h("h1", { tabindex: "-1", text: "you're unsubscribed" }),
        h("p", { class: "lede", text: "we won't email you again unless you ask for a new spot link. your seat's still saved." }),
      ],
    },
  };
  const page = PAGES[route];

  function show(nodes) {
    app.replaceChildren(...nodes);
    N.keepMock(app);
    const head = $("h1, h2", app);
    if (head) { head.setAttribute("tabindex", "-1"); head.focus(); }
  }

  function needNewLink(title, words) {
    show([
      h("h1", { text: title }),
      h("p", { class: "lede", text: words }),
      N.spotForm({ button: "email me a new link" }),
    ]);
  }

  // Suggest a club, after seeing the ticket (confirm and spot).
  function withSuggest(nodes, data) {
    if (!data.ticket) return nodes;
    const s = N.suggestPanel({ getCity: () => data.ticket.city, getRef: () => data.ticket.ref_code });
    return nodes.concat(h("section", { class: "panel", "aria-labelledby": "club-q" },
      h("h3", { id: "club-q", text: "know a club?" }),
      h("p", { class: "m" }, "know a club that should be here? ", s.toggle),
      s.form));
  }

  if (!token) {
    needNewLink("this link is missing a piece", "open the link from your email again, or get a new one here.");
    return;
  }

  const btn = $("#go");
  const err = $("#go-error");
  const label = btn.textContent;
  btn.disabled = false;
  btn.addEventListener("click", async () => {
    err.textContent = "";
    btn.disabled = true; btn.setAttribute("aria-busy", "true"); btn.textContent = page.busy;
    const { data } = await N.api.post("/" + route, { token });
    btn.disabled = false; btn.removeAttribute("aria-busy"); btn.textContent = label;
    if (data.error === "link_expired") return needNewLink("this link has expired", page.expired);
    if (data.error) { err.textContent = N.copyFor(data.error); btn.focus(); return; }
    show(withSuggest(page.done(data), data));
  });
})();
