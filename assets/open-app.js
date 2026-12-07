// joinnewbie.com/e/ and /c/ (round T3): the fallback page for a link shared from the app. Points
// "open in newbie*" at the app's own link for this event or club (newbie://events/<id>), from
// the id in the address. It fetches nothing (the page's CSP has connect-src 'none') and shows no
// event or club data. Without it, the link opens the app's home.
(function () {
  var link = document.getElementById('open-app');
  if (!link) return;
  var route = link.getAttribute('data-app-route');
  var match = /[?&]id=([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})(?:&|$)/i.exec(window.location.search);
  if ((route === 'events' || route === 'clubs') && match) {
    link.href = 'newbie://' + route + '/' + match[1].toLowerCase();
  }
})();
