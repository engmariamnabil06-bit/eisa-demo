/* Math · Mr Ahmed Eisa — small interactions. No framework. */
(function () {
  'use strict';

  /* reveal on scroll */
  var rvs = document.querySelectorAll('.rv');
  if ('IntersectionObserver' in window && rvs.length) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.06 });
    rvs.forEach(function (el) { io.observe(el); });
  } else {
    rvs.forEach(function (el) { el.classList.add('in'); });
  }

  /* grade / unit tabs */
  document.querySelectorAll('[data-tabs]').forEach(function (group) {
    var tabs = group.querySelectorAll('[data-g]');
    tabs.forEach(function (t) {
      t.addEventListener('click', function () {
        tabs.forEach(function (x) { x.classList.remove('on'); x.setAttribute('aria-selected', 'false'); });
        t.classList.add('on'); t.setAttribute('aria-selected', 'true');
        group.querySelectorAll('[data-panel]').forEach(function (p) {
          p.hidden = p.getAttribute('data-panel') !== t.getAttribute('data-g');
        });
      });
    });
  });

  /* language switch keeps the section you were reading */
  document.querySelectorAll('a[data-lang]').forEach(function (a) {
    a.addEventListener('click', function () {
      try {
        var id = (location.hash || '').replace('#', '');
        if (!id) return;
        var base = a.getAttribute('href').split('#')[0];
        a.setAttribute('href', base + '#' + id);
      } catch (err) { /* ignore */ }
    });
  });


  /* course cards: build the player in place only when the card is clicked */
  document.querySelectorAll('.lcard .thumb[data-vid]').forEach(function (thumb) {
    thumb.addEventListener('click', function (ev) {
      var btn = thumb.querySelector('.vcard');
      if (!btn || thumb.dataset.loaded === '1') return;
      ev.preventDefault();
      thumb.dataset.loaded = '1';
      var id = thumb.getAttribute('data-vid');
      var frame = document.createElement('iframe');
      frame.src = 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&rel=0';
      frame.title = thumb.getAttribute('data-title') || 'Lesson video';
      frame.allow = 'accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture';
      frame.allowFullscreen = true;
      frame.setAttribute('loading', 'eager');
      btn.remove();
      thumb.insertBefore(frame, thumb.firstChild);
    });
  });

  /* youtube facade: swap in the player only when the student presses play */
  var player = document.getElementById('player');
  if (player) {
    player.addEventListener('click', function () {
      if (player.dataset.loaded === '1') return;
      player.dataset.loaded = '1';
      var id = player.getAttribute('data-vid');
      var frame = document.createElement('iframe');
      frame.src = 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&rel=0';
      frame.title = player.getAttribute('data-title') || 'Lesson video';
      frame.allow = 'accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture';
      frame.allowFullscreen = true;
      player.innerHTML = '';
      player.appendChild(frame);
    });
  }

  /* single practice question on the lesson page */
  var practice = document.getElementById('practice');
  if (practice) {
    practice.addEventListener('click', function (ev) {
      var opt = ev.target.closest('.opt');
      if (!opt || practice.dataset.done === '1') return;
      practice.dataset.done = '1';
      var answer = practice.getAttribute('data-answer');
      practice.querySelectorAll('.opt').forEach(function (o) {
        var k = o.getAttribute('data-k');
        var mk = o.querySelector('.mk');
        if (k === answer) { o.classList.add('right'); if (mk) mk.textContent = '✓'; }
        if (k === opt.getAttribute('data-k') && k !== answer) { o.classList.add('wrong'); if (mk) mk.textContent = '✕'; }
      });
    });
  }

  /* exam: pick, hand in, mark */
  var exam = document.getElementById('exam');
  if (exam) {
    var qs = exam.querySelectorAll('.q');
    var answered = 0;

    exam.addEventListener('click', function (ev) {
      var opt = ev.target.closest('.opt');
      if (!opt || exam.dataset.done === '1') return;
      var q = opt.closest('.q');
      if (q.querySelector('.opt.sel')) return;
      opt.classList.add('sel');
      var mk = opt.querySelector('.mk'); if (mk) mk.textContent = '✓';
      q.dataset.pick = opt.getAttribute('data-k');
      answered++;
      var counter = document.getElementById('answered');
      if (counter) counter.textContent = answered + ' / ' + qs.length;
    });

    var handIn = document.getElementById('handin');
    if (handIn) handIn.addEventListener('click', function () {
      if (exam.dataset.done === '1') return;
      exam.dataset.done = '1';
      var score = 0;
      qs.forEach(function (q) {
        var correct = q.getAttribute('data-answer');
        q.querySelectorAll('.opt').forEach(function (o) {
          var k = o.getAttribute('data-k');
          var mk = o.querySelector('.mk');
          if (k === correct) { o.classList.add('right'); if (mk) mk.textContent = '✓'; }
          if (k === q.dataset.pick && k !== correct) { o.classList.add('wrong'); if (mk) mk.textContent = '✕'; }
        });
        if (q.dataset.pick === correct) score++;
        var why = q.querySelector('.why'); if (why) why.hidden = false;
      });
      var out = document.getElementById('score');
      if (out) {
        out.hidden = false;
        out.querySelector('b').textContent = score + ' / ' + qs.length;
      }
      handIn.disabled = true;
      handIn.textContent = handIn.getAttribute('data-done') || 'Handed in';
      var t = document.getElementById('clock'); if (t) t.dataset.stop = '1';
    });

    /* timer */
    var clock = document.getElementById('clock');
    if (clock) {
      var left = parseInt(clock.getAttribute('data-minutes') || '10', 10) * 60;
      var tick = function () {
        if (clock.dataset.stop === '1') return;
        left--;
        if (left <= 0) { left = 0; }
        var m = Math.floor(left / 60), s = left % 60;
        clock.querySelector('b').textContent = m + ':' + (s < 10 ? '0' + s : s);
        if (left > 0) setTimeout(tick, 1000);
      };
      setTimeout(tick, 1000);
    }
  }
})();
