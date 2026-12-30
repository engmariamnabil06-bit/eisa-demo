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

  /* lesson page: real player with a checkpoint and an end-of-lesson quiz */
  var lessonEl = document.getElementById('player');
  if (lessonEl) {
    var CP = parseInt(lessonEl.getAttribute('data-cp') || '0', 10);
    var cpBox = document.getElementById('cp');
    var cpFb = document.getElementById('cp-fb');
    var cpOpts = document.getElementById('cp-opts');
    var veil = document.getElementById('cp-veil');
    var qzBox = document.getElementById('qz');
    var yt = null, answered = false, cpShown = false, quizShown = false;

    function loadApi(cb) {
      if (window.YT && window.YT.Player) { cb(); return; }
      window.__ytq = window.__ytq || [];
      window.__ytq.push(cb);
      if (document.getElementById('yt-api')) return;
      var sc = document.createElement('script');
      sc.id = 'yt-api';
      sc.src = 'https://www.youtube.com/iframe_api';
      document.head.appendChild(sc);
      window.onYouTubeIframeAPIReady = function () {
        var q = window.__ytq || [];
        window.__ytq = [];
        q.forEach(function (f) { try { f(); } catch (err) {} });
      };
    }

    function showCheckpoint() {
      if (answered || cpShown || !cpBox) return;
      cpShown = true;
      cpBox.hidden = false;
      if (veil) veil.hidden = false;
      lessonEl.classList.add('is-paused');
      cpBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }

    function passCheckpoint() {
      answered = true;
      if (veil) veil.hidden = true;
      lessonEl.classList.remove('is-paused');
    }

    function showQuiz() {
      if (quizShown || !qzBox) return;
      quizShown = true;
      if (veil) veil.hidden = true;
      lessonEl.classList.remove('is-paused');
      qzBox.hidden = false;
      qzBox.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    loadApi(function () {});

    lessonEl.addEventListener('click', function () {
      if (yt) return;
      var facade = lessonEl.querySelector('.vplay');
      if (!facade) return;
      facade.remove();
      var id = lessonEl.getAttribute('data-vid');
      var frame = document.createElement('iframe');
      frame.id = 'ytframe';
      frame.src = 'https://www.youtube-nocookie.com/embed/' + id +
        '?autoplay=1&rel=0&playsinline=1&enablejsapi=1&origin=' + encodeURIComponent(location.origin);
      frame.title = lessonEl.getAttribute('data-title') || 'Lesson video';
      frame.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture';
      frame.allowFullscreen = true;
      lessonEl.insertBefore(frame, lessonEl.firstChild);
      loadApi(function () {
        yt = new YT.Player('ytframe', {
          events: {
            onReady: function (e) { e.target.playVideo(); },
            onStateChange: function (e) {
              if (e.data === 0) { answered = true; showQuiz(); }
            }
          }
        });
        setInterval(function () {
          if (!yt || !yt.getCurrentTime) return;
          if (answered || !CP) return;
          var t = yt.getCurrentTime();
          var st = yt.getPlayerState();
          if (t >= CP) {
            if (st === 1 || st === 3) { yt.pauseVideo(); }
            showCheckpoint();
          }
        }, 400);
      });
    });

    if (cpBox && cpOpts) {
      cpBox.addEventListener('click', function (ev) {
        var opt = ev.target.closest('.opt');
        if (!opt || answered) return;
        var answer = cpOpts.getAttribute('data-answer');
        var k = opt.getAttribute('data-k');
        var mk = opt.querySelector('.mk');
        if (k === answer) {
          opt.classList.add('right');
          if (mk) mk.textContent = '\u2713';
          if (cpFb) {
            cpFb.hidden = false;
            cpFb.className = 'cp-fb ok';
            cpFb.textContent = cpBox.getAttribute('data-ok') || '';
          }
          passCheckpoint();
          setTimeout(function () {
            if (cpBox) cpBox.hidden = true;
            if (yt && yt.playVideo) yt.playVideo();
          }, 1500);
        } else {
          opt.classList.add('wrong');
          if (mk) mk.textContent = '\u2715';
          if (cpFb) {
            cpFb.hidden = false;
            cpFb.className = 'cp-fb no';
            cpFb.textContent = cpBox.getAttribute('data-why') || '';
          }
        }
      });
    }

    if (qzBox) {
      var check = document.getElementById('qz-check');
      qzBox.addEventListener('click', function (ev) {
        var opt = ev.target.closest('.opt');
        if (!opt || qzBox.dataset.done === '1') return;
        var qi = opt.closest('.qi');
        if (!qi || qi.querySelector('.opt.sel')) return;
        opt.classList.add('sel');
        var mk = opt.querySelector('.mk');
        if (mk) mk.textContent = '\u2713';
        qi.dataset.pick = opt.getAttribute('data-k');
      });
      if (check) check.addEventListener('click', function () {
        var qis = qzBox.querySelectorAll('.qi');
        if (qzBox.dataset.done === '1') {
          qzBox.dataset.done = '0';
          qis.forEach(function (qi) {
            qi.dataset.pick = '';
            qi.querySelectorAll('.opt').forEach(function (o) {
              o.classList.remove('sel', 'right', 'wrong');
              var m = o.querySelector('.mk');
              if (m) m.textContent = '';
            });
            var w = qi.querySelector('.qi-why');
            if (w) w.hidden = true;
          });
          var sc = document.getElementById('qz-score');
          if (sc) sc.hidden = true;
          check.textContent = check.getAttribute('data-check') || '';
          return;
        }
        qzBox.dataset.done = '1';
        var score = 0;
        qis.forEach(function (qi) {
          var correct = qi.getAttribute('data-answer');
          qi.querySelectorAll('.opt').forEach(function (o) {
            var k = o.getAttribute('data-k');
            var m = o.querySelector('.mk');
            if (k === correct) { o.classList.add('right'); if (m) m.textContent = '\u2713'; }
            if (k === qi.dataset.pick && k !== correct) { o.classList.add('wrong'); if (m) m.textContent = '\u2715'; }
          });
          if (qi.dataset.pick === correct) score++;
          var w = qi.querySelector('.qi-why');
          if (w) w.hidden = false;
        });
        var out = document.getElementById('qz-score');
        if (out) { out.hidden = false; out.querySelector('b').textContent = score; }
        check.textContent = check.getAttribute('data-again') || '';
      });
    }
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

/* mobile menu: opens the header links and the language switch below 820px */
(function () {
  var btn = document.querySelector('.navbtn');
  var panel = document.getElementById('mnav');
  if (!btn || !panel) return;
  function set(open) {
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    panel.hidden = !open;
  }
  btn.addEventListener('click', function (ev) {
    ev.stopPropagation();
    set(panel.hidden);
  });
  panel.addEventListener('click', function (ev) {
    if (ev.target.closest('a')) set(false);
  });
  document.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape' && !panel.hidden) { set(false); btn.focus(); }
  });
  document.addEventListener('click', function (ev) {
    if (!panel.hidden && !panel.contains(ev.target) && !btn.contains(ev.target)) set(false);
  });
  window.addEventListener('resize', function () {
    if (window.innerWidth > 820) set(false);
  });
})();

/* typing headline: types the hero headline, then puts the original markup back */
(function () {
  var h = document.querySelector('.hero h1') || document.querySelector('h1.type-h');
  if (!h) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var html = h.innerHTML;
  var full = h.textContent.replace(/\s+/g, ' ').trim();
  if (full.length < 8) return;
  h.setAttribute('aria-label', full);
  h.textContent = '';
  var caret = document.createElement('span');
  caret.className = 'caret'; caret.setAttribute('aria-hidden', 'true');
  h.appendChild(caret);
  var i = 0;
  function step() {
    if (i >= full.length) {
      h.innerHTML = html;
      return;
    }
    caret.insertAdjacentText('beforebegin', full.charAt(i++));
    setTimeout(step, 24 + Math.random() * 30);
  }
  setTimeout(step, 260);
})();

/* teacher dashboard: real local upload for videos and material */
(function () {
  function human(n) {
    if (n > 1048576) return (n / 1048576).toFixed(1) + ' MB';
    if (n > 1024) return Math.round(n / 1024) + ' KB';
    return n + ' B';
  }
  function wire(inputId, listId, dropId, acceptVideo) {
    var input = document.getElementById(inputId);
    var list = document.getElementById(listId);
    var drop = document.getElementById(dropId);
    if (!input || !list || !drop) return;
    function addRow(file) {
      var row = document.createElement('div');
      row.className = 'uprow';
      var nm = document.createElement('span'); nm.className = 'nm'; nm.textContent = file.name;
      var sz = document.createElement('span'); sz.className = 'sz'; sz.textContent = human(file.size);
      var bar = document.createElement('span'); bar.className = 'bar2';
      var rm = document.createElement('button'); rm.type = 'button'; rm.className = 'rm'; rm.textContent = '×';
      rm.setAttribute('aria-label', 'remove');
      rm.addEventListener('click', function () { row.remove(); });
      row.appendChild(nm); row.appendChild(sz); row.appendChild(rm); row.appendChild(bar);
      list.appendChild(row);
      var reader = new FileReader();
      reader.onprogress = function (e) {
        if (e.lengthComputable) bar.style.width = Math.round(e.loaded / e.total * 100) + '%';
      };
      reader.onload = function () { bar.style.width = '100%'; sz.textContent = human(file.size) + ' ✓'; };
      reader.readAsArrayBuffer(file);
    }
    input.addEventListener('change', function () {
      [].forEach.call(input.files, addRow);
      input.value = '';
    });
    ['dragenter', 'dragover'].forEach(function (ev) {
      drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.add('over'); });
    });
    ['dragleave', 'drop'].forEach(function (ev) {
      drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.remove('over'); });
    });
    drop.addEventListener('drop', function (e) {
      if (!e.dataTransfer) return;
      [].forEach.call(e.dataTransfer.files, addRow);
    });
  }
  wire('vf', 'vlist', 'vd', true);
  wire('mf', 'mlist', 'md', false);
})();

/* lesson AI panel: works from the lesson's own content on the page */
(function () {
  var out = document.getElementById('aiout');
  var btns = document.querySelectorAll('[data-ai]');
  if (!out || !btns.length) return;
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt) e.textContent = txt; return e; }
  function clear() { out.innerHTML = ''; }
  [].forEach.call(btns, function (b) {
    b.addEventListener('click', function () {
      var kind = b.getAttribute('data-ai');
      clear();
      out.appendChild(el('h4', 'ai-h', b.textContent.trim()));
      if (kind === 'explain') {
        var ps = document.querySelectorAll('.prose p');
        for (var i = 0; i < Math.min(2, ps.length); i++) out.appendChild(el('p', 'ai-p', ps[i].textContent.trim()));
        if (!ps.length) out.appendChild(el('p', 'ai-p', '—'));
      } else if (kind === 'notes') {
        var list = el('ul', 'ai-list');
        document.querySelectorAll('.prose h2, .prose h3').forEach(function (hd) {
          var li = document.createElement('li');
          var b2 = el('b', '', hd.textContent.trim());
          li.appendChild(b2);
          var nx = hd.nextElementSibling;
          if (nx && nx.tagName === 'P') {
            var t = nx.textContent.trim();
            li.appendChild(document.createTextNode(' — ' + t.slice(0, 150) + (t.length > 150 ? '…' : '')));
          }
          list.appendChild(li);
        });
        out.appendChild(list);
      } else {
        var qs = [].slice.call(document.querySelectorAll('#qz .qi')).slice(0, 3);
        qs.forEach(function (qi) {
          var c = qi.cloneNode(true);
          c.querySelectorAll('.opt').forEach(function (o) {
            o.classList.remove('sel', 'right', 'wrong');
            var m = o.querySelector('.mk'); if (m) m.textContent = '';
          });
          var why = c.querySelector('.qi-why'); if (why) why.hidden = true;
          c.addEventListener('click', function (ev) {
            var o = ev.target.closest('.opt');
            if (!o || c.dataset.done === '1') return;
            c.dataset.done = '1';
            var correct = c.getAttribute('data-answer');
            c.querySelectorAll('.opt').forEach(function (x) {
              var k = x.getAttribute('data-k'), m = x.querySelector('.mk');
              if (k === correct) { x.classList.add('right'); if (m) m.textContent = '\u2713'; }
              if (x === o && k !== correct) { x.classList.add('wrong'); if (m) m.textContent = '\u2715'; }
            });
          });
          out.appendChild(c);
        });
      }
    });
  });
})();
