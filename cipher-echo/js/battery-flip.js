/* Battery result card in "How long it lasts".
   Tap the result ("48.7 days on one charge") and it flips over to show the maths
   for whatever time the slider is set to. Uses the same datasheet figures as the page. */
(function () {
  var CAP = 800, LISTEN = 6.544, SLEEP = 0.03295;   // mAh, mA (listening), mA (asleep)
  var duty = document.getElementById('duty');
  var life = document.getElementById('life-out');
  if (!duty || !life) return;
  var result = life.closest('.pc-life');

  // build the card around the existing result line
  var card = document.createElement('button');
  card.type = 'button';
  card.className = 'bf-card';
  card.setAttribute('aria-pressed', 'false');
  card.innerHTML =
    '<span class="bf-in">' +
      '<span class="bf-face bf-front"><span class="bf-hint mono">Tap to see the maths ↻</span></span>' +
      '<span class="bf-face bf-back" aria-live="polite"></span>' +
    '</span>';
  result.parentNode.insertBefore(card, result);
  card.querySelector('.bf-front').insertBefore(result, card.querySelector('.bf-hint'));
  var back = card.querySelector('.bf-back');

  function n(v, d) { return v.toFixed(d); }
  function hs(v) { return (Math.round(v * 10) / 10).toString(); }   // same rounding as the slider label

  function draw() {
    var on = +duty.value, off = 24 - on;
    var listenMah = on * LISTEN, sleepMah = off * SLEEP, perDay = listenMah + sleepMah;
    var days = CAP / perDay;
    back.innerHTML =
      '<span class="bf-title mono">How the battery life is worked out</span>' +
      '<span class="bf-row"><span>Battery: 2 cells × 400 mAh</span><b class="mono">' + CAP + ' mAh</b></span>' +
      '<span class="bf-row"><span>Listening: ' + LISTEN + ' mA × ' + hs(on) + ' h</span><b class="mono">' + n(listenMah, 3) + ' mAh</b></span>' +
      '<span class="bf-row"><span>Asleep: ' + SLEEP + ' mA × ' + hs(off) + ' h</span><b class="mono">' + n(sleepMah, 3) + ' mAh</b></span>' +
      '<span class="bf-row"><span>Used each day</span><b class="mono">' + n(perDay, 3) + ' mAh</b></span>' +
      '<span class="bf-row bf-total"><span>' + CAP + ' mAh ÷ ' + n(perDay, 3) + ' mAh a day</span><b class="mono">' +
        (days < 3 ? n(days * 24, 1) + ' hours' : n(days, 1) + ' days') + '</b></span>' +
      '<span class="bf-hint mono">Tap to flip back ↻</span>';
    card.setAttribute('aria-label', card.getAttribute('aria-pressed') === 'true'
      ? 'Battery maths shown. Tap to flip back.' : life.textContent + ' on one charge. Tap to see the maths.');
  }

  card.addEventListener('click', function () {
    card.setAttribute('aria-pressed', card.getAttribute('aria-pressed') === 'true' ? 'false' : 'true');
    draw();
  });
  duty.addEventListener('input', draw);
  draw();
})();
