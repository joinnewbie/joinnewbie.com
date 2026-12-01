// joinnewbie.com/business: no backend and no form service. "send" opens the visitor's own email
// app with a message to partners@joinnewbie.com, then shows the thank-you. Nothing is sent
// anywhere else, and nothing is stored.
(function () {
  var form = document.getElementById('biz-form');
  var thanks = document.getElementById('biz-thanks');
  if (!form || !thanks) return;

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    // Spam trap: people never see this field; bots that fill every field do.
    if (form.elements.website.value) return;
    if (!form.reportValidity()) return;

    var data = new FormData(form);
    var interests = data.getAll('interest');
    var lines = [
      'Name: ' + data.get('name'),
      'Business or organization: ' + data.get('business'),
      'Email: ' + data.get('email'),
      'City: ' + data.get('city'),
      'Interested in: ' + (interests.length ? interests.join(', ') : 'not picked'),
      '',
      String(data.get('more') || '').trim()
    ];
    var subject = 'business inquiry: ' + data.get('business');
    var href = 'mailto:partners@joinnewbie.com' +
      '?subject=' + encodeURIComponent(subject) +
      '&body=' + encodeURIComponent(lines.join('\n'));

    window.location.href = href;
    form.hidden = true;
    thanks.hidden = false;
    thanks.focus();
  });
})();
