/* ==========================================================================
   Uvindu Seneviratne · portfolio · interactions
   Plain JavaScript, no build step. One requestAnimationFrame loop drives
   everything that follows the scroll; IntersectionObservers handle reveals.
   Everything respects prefers-reduced-motion (html.no-motion).
   ========================================================================== */
(function () {
  'use strict';

  var root = document.documentElement;
  var motion = !root.classList.contains('no-motion');
  var fine = !!(window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches);

  var EMAIL = 'uvinduseneviratne1@gmail.com';
  var CV = 'https://drive.google.com/uc?export=download&id=1WaF7xSixNe5BKxqApKfaoZRyLir_9YV_';
  var LINKEDIN = 'https://www.linkedin.com/in/uvindu-seneviratne/';
  var GITHUB = 'https://github.com/UVINDUSEN';

  function $(s, c) { return (c || document).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function whenReady(fn) {
    if (root.classList.contains('ready')) fn();
    else (window.__readyQ = window.__readyQ || []).push(fn);
  }
  function openUrl(url) { return function () { window.open(url, '_blank', 'noopener'); }; }

  var lenis = null, vel = 0, flow = null;

  /* ---------- Small helpers: keyboard label, toast, copy ---------- */
  var isMac = /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent || '');
  $$('.mod-key').forEach(function (k) { k.textContent = isMac ? '⌘' : 'Ctrl'; });

  var toastEl = $('#toast'), toastTimer = 0;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, 2600);
  }
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    return new Promise(function (resolve, reject) {
      var ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;top:-1000px;opacity:0';
      document.body.appendChild(ta); ta.select();
      try { if (document.execCommand('copy')) resolve(); else reject(); } catch (e) { reject(e); }
      document.body.removeChild(ta);
    });
  }
  function copyEmail() {
    copyText(EMAIL).then(function () { toast('Email copied · ' + EMAIL); }, function () { toast(EMAIL); });
  }
  $$('[data-copy]').forEach(function (b) {
    b.addEventListener('click', function () {
      var t = b.getAttribute('data-copy');
      copyText(t).then(function () { toast('Copied · ' + t); }, function () { toast(t); });
    });
  });

  /* ---------- Theme ---------- */
  var themeBtn = $('#theme'), metaTheme = $('meta[name="theme-color"]');
  function theme() { return root.getAttribute('data-theme') === 'light' ? 'light' : 'dark'; }
  function syncTheme() {
    var t = theme();
    themeBtn.setAttribute('aria-label', t === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
    if (metaTheme) metaTheme.setAttribute('content', t === 'dark' ? '#0b0b0d' : '#f2eee6');
    if (flow) flow.recolor();
  }
  function toggleTheme(origin) {
    var next = theme() === 'dark' ? 'light' : 'dark';
    function apply() {
      root.setAttribute('data-theme', next);
      try { localStorage.setItem('us-theme', next); } catch (e) {}
      syncTheme();
    }
    if (!motion || !document.startViewTransition) { apply(); return; }
    var x = innerWidth - 60, y = 34;
    if (origin && origin.getBoundingClientRect) {
      var r = origin.getBoundingClientRect();
      x = r.left + r.width / 2; y = r.top + r.height / 2;
    }
    var end = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    var vt = document.startViewTransition(apply);
    vt.ready.then(function () {
      root.animate(
        { clipPath: ['circle(0px at ' + x + 'px ' + y + 'px)', 'circle(' + end + 'px at ' + x + 'px ' + y + 'px)'] },
        { duration: 800, easing: 'cubic-bezier(.22,1,.36,1)', pseudoElement: '::view-transition-new(root)' }
      );
    }).catch(function () {});
  }
  themeBtn.addEventListener('click', function () { toggleTheme(themeBtn); });
  syncTheme();

  /* ---------- Colombo clock ---------- */
  var clocks = $$('.clock'), fmt = null;
  try { fmt = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Asia/Colombo' }); } catch (e) {}
  function tickClock() {
    if (!fmt) return;
    var s = fmt.format(new Date());
    clocks.forEach(function (c) { c.textContent = s; });
  }
  tickClock();
  setInterval(tickClock, 10000);

  /* ---------- Ticker content ---------- */
  var capabilities = ['Data Engineering', 'ETL / ELT Pipelines', 'Data Warehousing', 'Data Reconciliation', 'Workflow Automation', 'Business Intelligence', 'Cloud Analytics', 'Big Data Platforms'];
  var clients = ['Dialog Axiata PLC', 'SLT-Mobitel', 'Hemas Consumer Brands', "People's Bank", 'Lanka Tiles', 'Manulife Singapore', 'Ministry of Education', 'Ministry of Finance'];
  function fillTrack(el, items, mark) {
    var h = '';
    for (var r = 0; r < 4; r++) items.forEach(function (t) { h += '<span>' + esc(t) + '</span><b>' + mark + '</b>'; });
    el.innerHTML = h;
  }
  var t1 = $('#t1'), t2 = $('#t2');
  fillTrack(t1, capabilities, '✦');
  fillTrack(t2, clients, '●');

  /* ---------- Filters (projects + certifications) ---------- */
  $$('.filters').forEach(function (group) {
    var target = document.getElementById(group.getAttribute('data-target'));
    if (!target) return;
    group.addEventListener('click', function (e) {
      var btn = e.target.closest('button'); if (!btn) return;
      $$('button', group).forEach(function (x) { x.setAttribute('aria-pressed', x === btn ? 'true' : 'false'); });
      var f = btn.getAttribute('data-f'), k = 0, shown = 0;
      $$('[data-cat]', target).forEach(function (card) {
        var on = f === 'all' || card.getAttribute('data-cat') === f;
        card.hidden = !on;
        if (!on) return;
        shown++;
        card.classList.remove('pre');
        card.style.transitionDelay = '';
        if (motion) {
          card.classList.remove('pop'); void card.offsetWidth;
          card.style.animationDelay = (k++ * 0.05) + 's';
          card.classList.add('pop');
        }
      });
      if (target.id === 'certs') {
        var sum = $('#tests-sum');
        if (sum) sum.textContent = shown + ' passed';
      }
    });
  });

  /* ---------- Word splitting ---------- */
  function splitWords(el, base) {
    var nodes = Array.prototype.slice.call(el.childNodes), i = 0;
    el.textContent = '';
    nodes.forEach(function (n) {
      var cls = n.nodeType === 1 ? n.className : '';
      n.textContent.split(/(\s+)/).forEach(function (part) {
        if (!part) return;
        if (/^\s+$/.test(part)) { el.appendChild(document.createTextNode(' ')); return; }
        var w = document.createElement('span'); w.className = 'w';
        var s = document.createElement('span'); if (cls) s.className = cls;
        s.textContent = part;
        s.style.transitionDelay = (base + i++ * 0.055).toFixed(3) + 's';
        w.appendChild(s); el.appendChild(w);
      });
    });
    el.classList.add('split');
  }
  function splitScrub(el) {
    var nodes = Array.prototype.slice.call(el.childNodes), out = [];
    el.textContent = '';
    nodes.forEach(function (n) {
      var tag = n.nodeType === 1 ? n.tagName.toLowerCase() : 'span';
      n.textContent.split(/(\s+)/).forEach(function (part) {
        if (!part) return;
        if (/^\s+$/.test(part)) { el.appendChild(document.createTextNode(' ')); return; }
        var s = document.createElement(tag); s.className = 'sw'; s.textContent = part;
        el.appendChild(s); out.push(s);
      });
    });
    el.classList.add('scrub');
    return out;
  }

  /* ---------- Reveal on scroll ---------- */
  function show(el) {
    el.classList.add('in');
    if (el.classList.contains('pre')) {
      el.classList.remove('pre');
      setTimeout(function () { el.style.transitionDelay = ''; }, 1600);
    }
    if (el._onIn) { el._onIn(); el._onIn = null; }
  }
  var io = ('IntersectionObserver' in window) ? new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (en.isIntersecting) { io.unobserve(en.target); show(en.target); }
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.06 }) : null;

  var heroTitle = $('.hero-title');
  var cases = $$('.case');
  var casesWrap = $('#cases');

  if (motion && io) {
    var vh0 = innerHeight, fold = vh0 * 0.92;
    var titles = $$('.sec-title, .contact-title, .bigname, .query-intro h3');
    var revealSel = '.task, .sec-sub, .case, .mini, .res-meta, .res-title, .res-copy, .compmap, .res-card, .job, .sources, .direction, .edu-card, .tests-head, .test, .tests-sum, .vol-row, .tbl, .schema-head, .about .big, .copy p, .query-intro > p, .console, .contact-copy, .contact-actions, .contact-meta, .runlog, .more-head';
    var revs = $$(revealSel).filter(function (el) { return !el.closest('.hero'); });

    /* Read every position first (one layout), then write. */
    var titleTops = titles.map(function (t) { return t.getBoundingClientRect().top; });
    var revTops = revs.map(function (el) { return el.getBoundingClientRect().top; });
    var caseTops = cases.map(function (c) { return c.getBoundingClientRect().top; });
    var svgPlans = cases.map(function (c, ci) {
      var svg = $('.case-vis svg', c);
      if (!svg || caseTops[ci] < fold) return null;
      return { svg: svg, items: $$('path, line, rect, circle, ellipse, text', svg).filter(function (el) {
        return !(el.closest('.pkts') || el.classList.contains('pkt-solo') || el.classList.contains('ping'));
      }).map(function (el) {
        var cs = getComputedStyle(el), tag = el.tagName.toLowerCase();
        var drawable = (tag === 'path' || tag === 'line') && cs.stroke !== 'none' &&
          (!cs.strokeDasharray || cs.strokeDasharray === 'none') && (tag === 'line' || cs.fill === 'none') && !!el.getTotalLength;
        return { el: el, len: drawable ? el.getTotalLength() : 0 };
      }) };
    });

    splitWords(heroTitle, 0.15);
    whenReady(function () { requestAnimationFrame(function () { heroTitle.classList.add('in'); }); });
    titles.forEach(function (t, i) {
      splitWords(t, 0);
      if (titleTops[i] < fold) whenReady(function () { t.classList.add('in'); });
      else io.observe(t);
    });

    var topOf = new Map(), preSet = new Set();
    revs.forEach(function (el, i) { topOf.set(el, revTops[i]); });
    revs.forEach(function (el, i) {
      el.classList.add('reveal');
      var top = revTops[i];
      if (top < fold) return;
      var idx = 0, s = el.previousElementSibling;
      while (s) {
        if (preSet.has(s) && Math.abs(topOf.get(s) - top) < 260) idx++;
        s = s.previousElementSibling;
      }
      preSet.add(el);
      el.classList.add('pre');
      el.style.transitionDelay = Math.min(idx * 0.07, 0.42) + 's';
      io.observe(el);
    });

    /* Diagram draw-in for the project visuals */
    svgPlans.forEach(function (plan, ci) {
      if (!plan) return;
      plan.svg.classList.add('draw');
      plan.items.forEach(function (it, k) {
        if (it.len) {
          it.el.style.strokeDasharray = it.len; it.el.style.strokeDashoffset = it.len;
          it.el.classList.add('dr'); it.el.style.transitionDelay = (0.25 + k * 0.06).toFixed(2) + 's';
        } else {
          it.el.classList.add('fx'); it.el.style.transitionDelay = (0.1 + k * 0.035).toFixed(2) + 's';
        }
      });
      cases[ci]._onIn = function () { setTimeout(function () { plan.svg.classList.add('go'); }, 160); };
    });
  }

  /* Stagger indexes for tags, bullets and chips */
  $$('.case .tags, .case .rowf ul, .res-card .tags, .edu-card .tags, .tbl .chips, .job .tags').forEach(function (g) {
    g.classList.add('stg');
    Array.prototype.forEach.call(g.children, function (ch, i) { ch.style.setProperty('--k', i); });
  });

  /* Pause SVG animations off screen (or entirely, for reduced motion) */
  var svgs = $$('.case-vis svg');
  if (!motion) {
    svgs.forEach(function (s) { if (s.pauseAnimations) { s.pauseAnimations(); if (s.setCurrentTime) s.setCurrentTime(0.8); } });
  } else if ('IntersectionObserver' in window) {
    var svgIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        var s = en.target; if (!s.pauseAnimations) return;
        if (en.isIntersecting) s.unpauseAnimations(); else s.pauseAnimations();
      });
    }, { rootMargin: '120px' });
    svgs.forEach(function (s) { svgIO.observe(s); });
  }

  /* ---------- Counters ---------- */
  var nums = $$('.num [data-to]');
  if (motion && io) {
    nums.forEach(function (el) {
      var to = +el.getAttribute('data-to');
      el.textContent = '0';
      el._count = function () {
        var start = null, dur = 1500;
        function tick(ts) {
          if (!start) start = ts;
          var p = Math.min(1, (ts - start) / dur);
          el.textContent = Math.round(to * (1 - Math.pow(1 - p, 4)));
          if (p < 1) requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
      };
    });
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        cio.unobserve(en.target);
        whenReady(function () { setTimeout(en.target._count, 900); });
      });
    }, { threshold: 0.4 });
    nums.forEach(function (n) { cio.observe(n); });
  }

  /* ---------- Scroll-scrubbed statement ---------- */
  var scrubEl = $('.about .big'), scrubWords = [];
  if (motion && scrubEl) scrubWords = splitScrub(scrubEl);
  function scrub() {
    if (!scrubWords.length) return;
    var r = scrubEl.getBoundingClientRect();
    var p = clamp((innerHeight * 0.86 - r.top) / (r.height + innerHeight * 0.3), 0, 1);
    var n = Math.round(p * scrubWords.length * 1.05);
    for (var i = 0; i < scrubWords.length; i++) {
      var on = i < n, w = scrubWords[i];
      if (w._on !== on) { w._on = on; w.classList.toggle('lit', on); }
    }
  }

  /* ---------- Pipeline tasks: queued → running → success ---------- */
  var stepSecs = $$('[data-step]').sort(function (a, b) { return a.getAttribute('data-step') - b.getAttribute('data-step'); });
  var stepState = stepSecs.map(function () { return ''; });
  var dag = $('#dag'), dagLinks = $$('.dag a'), dagFill = $('.dag-fill');
  var runlog = $('#runlog'), runlogText = $('#runlog-text'), lastDone = -1;
  function setStep(i, st) {
    stepState[i] = st;
    var chip = $('.task-state', stepSecs[i]);
    if (chip) { chip.setAttribute('data-state', st); chip.textContent = st === 'success' ? 'success ✓' : st; }
    var a = dagLinks[i];
    if (a) {
      a.classList.toggle('done', st === 'success');
      a.classList.toggle('run', st === 'running');
      if (st === 'running') a.setAttribute('aria-current', 'step'); else a.removeAttribute('aria-current');
    }
  }
  function updateDagFill() {
    if (!dag || !dagFill || !dagLinks.length || !dag.offsetWidth) return;
    var last = -1;
    stepState.forEach(function (s, i) { if (s === 'success' || s === 'running') last = i; });
    var dr = dag.getBoundingClientRect(), f = dagLinks[0].getBoundingClientRect();
    var y0 = f.top + f.height / 2 - dr.top;
    dagFill.style.top = y0 + 'px';
    if (last < 0) { dagFill.style.height = '0px'; return; }
    var l = dagLinks[last].getBoundingClientRect();
    dagFill.style.height = Math.max(0, l.top + l.height / 2 - dr.top - y0) + 'px';
  }
  function updateSteps(y) {
    var vh = innerHeight, mid = vh * 0.5, changed = false;
    var atEnd = y >= document.documentElement.scrollHeight - vh - 6;
    for (var i = 0; i < stepSecs.length; i++) {
      var r = stepSecs[i].getBoundingClientRect(), st;
      if (atEnd || r.bottom <= mid) st = 'success';
      else if (r.top <= mid) st = 'running';
      else st = 'queued';
      if (st !== stepState[i]) { setStep(i, st); changed = true; }
    }
    if (changed) {
      updateDagFill();
      var done = stepState.filter(function (s) { return s === 'success'; }).length, n = stepSecs.length;
      if (done !== lastDone && runlog) {
        lastDone = done;
        if (done === n) {
          runlog.classList.add('done');
          runlogText.textContent = 'Pipeline complete · ' + n + ' of ' + n + ' tasks succeeded · thanks for reading';
        } else {
          runlog.classList.remove('done');
          runlogText.textContent = 'Pipeline running · ' + done + ' of ' + n + ' tasks complete';
        }
      }
    }
  }

  /* ---------- Stacking project cards ---------- */
  var stackMQ = window.matchMedia ? matchMedia('(min-width: 900px) and (min-height: 820px)') : null;
  if (motion && casesWrap) {
    casesWrap.classList.add('stack');
    cases.forEach(function (c, i) { c.style.setProperty('--i', i); });
  }
  var stackedOn = false;
  function stack() {
    if (!motion || !stackMQ) return;
    if (!stackMQ.matches) {
      if (stackedOn) { cases.forEach(function (c) { c.style.scale = ''; c.style.setProperty('--dim', 0); }); stackedOn = false; }
      return;
    }
    stackedOn = true;
    var hs = [], tops = [], i;
    for (i = 0; i < cases.length; i++) { hs.push(cases[i].offsetHeight); tops.push(cases[i].getBoundingClientRect().top); }
    for (i = 0; i < cases.length - 1; i++) {
      var h = hs[i], top = 96 + i * 16;
      var p = clamp((top + h - tops[i + 1]) / (h - 16), 0, 1);
      cases[i].style.scale = (1 - p * 0.06).toFixed(4);
      cases[i].style.setProperty('--dim', p.toFixed(3));
    }
  }

  /* ---------- Horizontal gallery for "More projects" ---------- */
  var more = $('#more'), builds = $('#builds'), moreHead = $('.more-head'), hsTick = null;
  if (motion && more && builds && moreHead && window.matchMedia) {
    var hsMQ = matchMedia('(min-width: 1000px) and (min-height: 700px)');
    var sticky = document.createElement('div'); sticky.className = 'hs-sticky';
    var hsBar = document.createElement('div'); hsBar.className = 'hs-bar'; hsBar.innerHTML = '<i></i>';
    var hsHint = $('.hs-hint', moreHead);
    more.insertBefore(sticky, moreHead);
    sticky.appendChild(moreHead); sticky.appendChild(builds); sticky.appendChild(hsBar);
    more.classList.add('hscroll');
    var barI = hsBar.firstChild, wasOn = false;
    hsTick = function () {
      if (!hsMQ.matches) {
        if (wasOn) { more.style.height = ''; builds.style.transform = ''; root.classList.remove('hs-on'); wasOn = false; }
        return;
      }
      wasOn = true;
      var cs = getComputedStyle(sticky);
      var avail = sticky.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      var dist = Math.max(0, builds.scrollWidth - avail);
      var h = Math.round(innerHeight + dist);
      if (Math.abs(more.offsetHeight - h) > 2) more.style.height = h + 'px';
      var mr = more.getBoundingClientRect();
      var p = dist ? clamp(-mr.top / dist, 0, 1) : 0;
      root.classList.toggle('hs-on', mr.top < innerHeight * 0.25 && mr.bottom > innerHeight * 0.75);
      builds.style.transform = 'translate3d(' + (-p * dist).toFixed(1) + 'px,0,0)';
      barI.style.transform = 'scaleX(' + p.toFixed(4) + ')';
      if (hsHint) hsHint.style.opacity = p > 0.92 ? 0 : 1;
    };
  }

  /* ---------- Nav: hide on scroll down, active link ---------- */
  var nav = $('#nav'), navLinks = $$('.links a'), navEl = $('.links');
  var ind = document.createElement('span'); ind.className = 'nav-ind'; navEl.appendChild(ind);
  var navTargets = navLinks.map(function (a) { return document.querySelector(a.getAttribute('href')); });
  var navCur = -2, lastY = window.scrollY;
  function navUpdate(y) {
    nav.classList.toggle('scrolled', y > 10);
    if (!root.classList.contains('menu-open')) {
      if (y > 200 && y > lastY + 3) nav.classList.add('hide');
      else if (y < lastY - 3 || y <= 200) nav.classList.remove('hide');
    }
    lastY = y;
    var cur = -1, line = innerHeight * 0.4;
    navTargets.forEach(function (t, i) { if (t && t.getBoundingClientRect().top < line) cur = i; });
    if (y >= document.documentElement.scrollHeight - innerHeight - 4) cur = navLinks.length - 1;
    if (cur !== navCur) {
      navCur = cur;
      navLinks.forEach(function (a, i) {
        a.classList.toggle('active', i === cur);
        if (i === cur) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
      });
      if (cur < 0) ind.style.opacity = 0;
      else {
        var a = navLinks[cur];
        ind.style.opacity = 1; ind.style.width = a.offsetWidth + 'px';
        ind.style.transform = 'translateX(' + a.offsetLeft + 'px)';
      }
    }
  }

  /* ---------- Progress bar + back to top ---------- */
  var bar = $('#progress');
  var totop = document.createElement('button');
  totop.id = 'totop'; totop.type = 'button'; totop.setAttribute('aria-label', 'Back to top');
  totop.innerHTML = '<svg class="ring" viewBox="0 0 54 54" aria-hidden="true"><circle class="trk" cx="27" cy="27" r="24"/><circle class="prg" cx="27" cy="27" r="24"/></svg>' +
    '<svg class="up" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 13V3M3.5 7.5L8 3l4.5 4.5"/></svg>';
  document.body.appendChild(totop);
  var prg = $('.prg', totop);

  /* ---------- Smooth scrolling ---------- */
  $$('.console-out, .cmdk-list, .menu').forEach(function (el) { el.setAttribute('data-lenis-prevent', ''); });
  if (motion && window.Lenis) {
    try {
      lenis = new window.Lenis({ lerp: 0.09, smoothWheel: true, wheelMultiplier: 1 });
      lenis.on('scroll', function (e) { vel = e.velocity || 0; });
      if (root.classList.contains('loading')) lenis.stop();
      whenReady(function () { lenis.start(); });
    } catch (e) { lenis = null; }
  }
  function scrollToTarget(t) {
    /* Lenis already honours the CSS scroll-padding-top, so no extra offset here */
    if (lenis) lenis.scrollTo(t, { duration: 1.4 });
    else if (t === 0) window.scrollTo({ top: 0, behavior: motion ? 'smooth' : 'auto' });
    else t.scrollIntoView({ behavior: motion ? 'smooth' : 'auto', block: 'start' });
  }
  function go(hash) {
    var t = hash === '#top' ? 0 : document.querySelector(hash);
    if (t === null) return;
    scrollToTarget(t);
    if (t !== 0) {
      if (!t.hasAttribute('tabindex')) t.setAttribute('tabindex', '-1');
      try { t.focus({ preventScroll: true }); } catch (e) {}
    }
    try { history.replaceState(null, '', hash === '#top' ? location.pathname + location.search : hash); } catch (e) {}
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href^="#"]'); if (!a) return;
    var id = a.getAttribute('href'); if (id.length < 2) return;
    if (id !== '#top' && !document.querySelector(id)) return;
    e.preventDefault();
    closeMenu(true);
    go(id);
  });
  totop.addEventListener('click', function () { go('#top'); });

  /* ---------- Mobile menu ---------- */
  var menu = $('#menu'), menuBtn = $('#menu-btn'), menuLast = null;
  $$('.menu-links a').forEach(function (a, i) { a.style.setProperty('--k', i); });
  function lockScroll(on) {
    document.body.style.overflow = on ? 'hidden' : '';
    if (lenis) { if (on) lenis.stop(); else lenis.start(); }
  }
  function openMenu() {
    if (!menu.hidden) return;
    menuLast = document.activeElement;
    menu.hidden = false; void menu.offsetWidth; menu.classList.add('open');
    root.classList.add('menu-open');
    menuBtn.setAttribute('aria-expanded', 'true'); menuBtn.setAttribute('aria-label', 'Close menu');
    lockScroll(true);
  }
  function closeMenu(silent) {
    if (menu.hidden) return;
    menu.classList.remove('open'); menu.hidden = true;
    root.classList.remove('menu-open');
    menuBtn.setAttribute('aria-expanded', 'false'); menuBtn.setAttribute('aria-label', 'Open menu');
    lockScroll(false);
    if (!silent && menuLast && menuLast.focus) menuLast.focus({ preventScroll: true });
  }
  menuBtn.addEventListener('click', function () { if (menu.hidden) openMenu(); else closeMenu(); });
  if (window.matchMedia) {
    var wideMQ = matchMedia('(min-width: 1001px)');
    var onWide = function (e) { if (e.matches) closeMenu(true); };
    if (wideMQ.addEventListener) wideMQ.addEventListener('change', onWide); else if (wideMQ.addListener) wideMQ.addListener(onWide);
  }
  menu.addEventListener('keydown', trapTab);
  nav.addEventListener('keydown', function (e) { if (!menu.hidden) trapTab(e); });
  function trapTab(e) {
    if (e.key !== 'Tab' || menu.hidden) return;
    var f = $$('.nav a, .nav button, .menu a').filter(function (el) { return el.offsetParent !== null; });
    if (!f.length) return;
    var i = f.indexOf(document.activeElement);
    if (e.shiftKey && (i <= 0)) { e.preventDefault(); f[f.length - 1].focus(); }
    else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
  }

  /* ---------- Command menu (Ctrl/Cmd + K) ---------- */
  var cmdk = $('#cmdk'), cmdkInput = $('#cmdk-input'), cmdkList = $('#cmdk-list'), cmdkLast = null;
  var commands = [
    { g: 'Jump to', label: 'About', hint: '01 · extract', ic: '01', run: function () { go('#about'); } },
    { g: 'Jump to', label: 'Experience', hint: '02 · transform', ic: '02', keys: 'job millenniumit clients', run: function () { go('#experience'); } },
    { g: 'Jump to', label: 'Selected work', hint: '03 · load', ic: '03', keys: 'projects case studies', run: function () { go('#work'); } },
    { g: 'Jump to', label: 'Research', hint: '04 · model', ic: '04', keys: 'ai rag thesis', run: function () { go('#research'); } },
    { g: 'Jump to', label: 'Education & certifications', hint: '05 · validate', ic: '05', keys: 'degree sliit certs', run: function () { go('#education'); } },
    { g: 'Jump to', label: 'Volunteering', hint: '06 · enrich', ic: '06', keys: 'aiesec ieee', run: function () { go('#volunteering'); } },
    { g: 'Jump to', label: 'Contact', hint: '07 · serve', ic: '07', keys: 'hire talk', run: function () { go('#contact'); } },
    { g: 'Jump to', label: 'SQL console', hint: 'query my profile', ic: '>_', keys: 'sql query database select', run: function () { go('#query'); setTimeout(function () { consoleInput.focus({ preventScroll: true }); }, 1000); } },
    { g: 'Actions', label: 'Copy email address', hint: EMAIL, ic: '@', keys: 'mail contact', run: copyEmail },
    { g: 'Actions', label: 'Write an email', hint: 'opens your mail app', ic: '✉', keys: 'mail contact', run: function () { location.href = 'mailto:' + EMAIL; } },
    { g: 'Actions', label: 'Download CV', hint: 'resume', ic: '↓', keys: 'resume cv pdf', run: openUrl(CV) },
    { g: 'Actions', label: 'Call +94 76 884 2002', hint: 'phone', ic: '☏', keys: 'phone telephone mobile', run: function () { location.href = 'tel:+94768842002'; } },
    { g: 'Actions', label: 'Switch theme', hint: 'light / dark', ic: '◐', keys: 'dark light mode colour color', run: function () { toggleTheme(); } },
    { g: 'Elsewhere', label: 'LinkedIn', hint: 'profile', ic: 'in', run: openUrl(LINKEDIN) },
    { g: 'Elsewhere', label: 'GitHub', hint: '@UVINDUSEN', ic: 'gh', keys: 'code repositories', run: openUrl(GITHUB) },
    { g: 'Elsewhere', label: 'Research repository · R26-DS-012', hint: 'github', ic: 'gh', keys: 'research code', run: openUrl('https://github.com/UVINDUSEN/R26-DS-012') },
    { g: 'Elsewhere', label: 'CARE-AnxRAG repository', hint: 'github', ic: 'gh', keys: 'research rag code', run: openUrl('https://github.com/UVINDUSEN/Care-AnxRAG') }
  ];
  var cmdkItems = [], cmdkSel = 0;
  function cmdkRender(q) {
    q = (q || '').trim().toLowerCase();
    var words = q ? q.split(/\s+/) : [];
    var list = commands.filter(function (c) {
      var hay = (c.label + ' ' + (c.hint || '') + ' ' + (c.keys || '')).toLowerCase().split(/[^a-z0-9>_]+/);
      return words.every(function (w) { return hay.some(function (h) { return h.indexOf(w) === 0; }); });
    });
    var html = '', g = null;
    list.forEach(function (c, i) {
      if (c.g !== g) { g = c.g; html += '<li class="cmdk-group" role="presentation">' + esc(g) + '</li>'; }
      html += '<li class="cmdk-item" role="option" id="cmdk-opt-' + i + '" data-i="' + i + '" aria-selected="false">' +
        '<span class="ic" aria-hidden="true">' + esc(c.ic) + '</span><span>' + esc(c.label) + '</span><span class="hint">' + esc(c.hint || '') + '</span></li>';
    });
    if (!list.length) html = '<li class="cmdk-empty" role="presentation">Nothing matches “' + esc(q) + '”. Try “email”, “cv” or “work”.</li>';
    cmdkList.innerHTML = html;
    cmdkItems = list;
    cmdkSelect(0, true);
  }
  function cmdkSelect(i, scroll) {
    var opts = $$('.cmdk-item', cmdkList);
    if (!opts.length) { cmdkInput.removeAttribute('aria-activedescendant'); return; }
    cmdkSel = (i + opts.length) % opts.length;
    opts.forEach(function (o, k) { o.setAttribute('aria-selected', k === cmdkSel ? 'true' : 'false'); });
    cmdkInput.setAttribute('aria-activedescendant', opts[cmdkSel].id);
    if (scroll) opts[cmdkSel].scrollIntoView({ block: 'nearest' });
  }
  function cmdkRun(i) {
    var c = cmdkItems[i]; if (!c) return;
    closeCmdk(true);
    setTimeout(c.run, 40);
  }
  function openCmdk() {
    if (!cmdk.hidden) return;
    cmdkLast = document.activeElement;
    closeMenu(true);
    cmdk.hidden = false;
    cmdkInput.value = '';
    cmdkRender('');
    lockScroll(true);
    cmdkInput.focus();
  }
  function closeCmdk(skipFocus) {
    if (cmdk.hidden) return;
    cmdk.hidden = true;
    lockScroll(false);
    if (!skipFocus && cmdkLast && cmdkLast.focus) cmdkLast.focus({ preventScroll: true });
  }
  cmdkInput.addEventListener('input', function () { cmdkRender(cmdkInput.value); });
  cmdkInput.addEventListener('keydown', function (e) {
    var n = $$('.cmdk-item', cmdkList).length;
    if (e.key === 'ArrowDown') { e.preventDefault(); cmdkSelect(cmdkSel + 1, true); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); cmdkSelect(cmdkSel - 1, true); }
    else if (e.key === 'Home' && n) { e.preventDefault(); cmdkSelect(0, true); }
    else if (e.key === 'End' && n) { e.preventDefault(); cmdkSelect(n - 1, true); }
    else if (e.key === 'Enter') {
      e.preventDefault();
      var opt = $$('.cmdk-item', cmdkList)[cmdkSel];
      if (opt) cmdkRun(+opt.getAttribute('data-i'));
    }
    else if (e.key === 'Escape') { e.preventDefault(); closeCmdk(); }
    else if (e.key === 'Tab') { e.preventDefault(); }
  });
  cmdkList.addEventListener('click', function (e) {
    var o = e.target.closest('.cmdk-item');
    if (o) cmdkRun(+o.getAttribute('data-i'));
  });
  cmdkList.addEventListener('pointermove', function (e) {
    var o = e.target.closest('.cmdk-item'); if (!o) return;
    var k = $$('.cmdk-item', cmdkList).indexOf(o);
    if (k !== cmdkSel) cmdkSelect(k, false);
  });
  cmdk.addEventListener('click', function (e) { if (e.target.hasAttribute('data-close')) closeCmdk(); });
  $('#cmdk-open').addEventListener('click', openCmdk);
  document.addEventListener('keydown', function (e) {
    if ((e.metaKey || e.ctrlKey) && !e.altKey && (e.key === 'k' || e.key === 'K')) {
      e.preventDefault();
      if (cmdk.hidden) openCmdk(); else closeCmdk();
    } else if (e.key === 'Escape') {
      if (!cmdk.hidden) closeCmdk();
      else if (!menu.hidden) closeMenu();
    }
  });

  /* ---------- Hero: raw → modelled data streams ---------- */
  var heroEl = $('.hero'), heroIn = $('.hero-in'), cardEl = $('#record'), flowCanvas = $('#flow');
  function Flow(cv, host, card) {
    var ctx = cv.getContext('2d');
    var api = {}, W = 1, H = 1, parts = [], LANES = 7, t = 0, dark = true;
    var raw = '241,237,228', cols = [];
    var g = { x0: 0, x1: 1, top: 0, bot: 1, lt: 0, lb: 1, card: null };
    var lens = null;
    function rgb(hex) {
      hex = (hex || '').trim().replace('#', '');
      if (hex.length === 3) hex = hex.replace(/./g, '$&$&');
      var n = parseInt(hex, 16);
      if (isNaN(n)) return '255,255,255';
      return ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255);
    }
    function spawn(x) {
      return {
        x: x, lane: (Math.random() * LANES) | 0, base: Math.random(), seed: Math.random() * 1000,
        sp: 30 + Math.random() * 78, len: 6 + Math.random() * 16,
        f1: 0.0035 + Math.random() * 0.008, f2: 0.01 + Math.random() * 0.018,
        w1: 0.3 + Math.random() * 0.8, w2: 0.5 + Math.random() * 1.1, amp: 14 + Math.random() * 56
      };
    }
    function order(x) { var u = clamp((x - g.x0) / (g.x1 - g.x0), 0, 1); return u * u * (3 - 2 * u); }
    function yAt(p, x, k, calm) {
      var by = g.top + p.base * (g.bot - g.top);
      var wob = Math.sin(x * p.f1 + t * p.w1 + p.seed) * p.amp + Math.sin(x * p.f2 - t * p.w2 + p.seed * 1.7) * p.amp * 0.45;
      var cy = by + wob * (1 - calm);
      var ly = g.lt + (p.lane + 0.5) * (g.lb - g.lt) / LANES;
      return cy + (ly - cy) * k;
    }
    api.recolor = function () {
      var cs = getComputedStyle(root);
      dark = theme() === 'dark';
      raw = cs.getPropertyValue('--field').trim() || raw;
      cols = ['--accent', '--cobalt', '--amber', '--signal', '--sage', '--accent-2', '--cobalt'].map(function (n) { return rgb(cs.getPropertyValue(n)); });
      if (!motion) api.draw();
    };
    api.resize = function () {
      var hr = host.getBoundingClientRect();
      W = Math.max(1, hr.width); H = Math.max(1, hr.height);
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var cr = card ? card.getBoundingClientRect() : null;
      if (cr && cr.width && (cr.left - hr.left) > W * 0.45) {
        var cl = cr.left - hr.left, ct = cr.top - hr.top;
        g.card = { l: cl, r: cl + cr.width };
        g.lt = ct + cr.height * 0.18; g.lb = ct + cr.height * 0.74;
        g.x1 = cl - Math.min(70, W * 0.05); g.x0 = Math.max(W * 0.28, g.x1 - W * 0.36);
        g.top = H * 0.14; g.bot = H * 0.8;
      } else {
        g.card = null;
        g.top = H * 0.08; g.bot = H * 0.7; g.lt = H * 0.36; g.lb = H * 0.6;
        g.x0 = W * 0.04; g.x1 = W * 0.82;
      }
      var n = Math.round(clamp(W * H / (fine ? 1500 : 2900), 110, 900));
      if (parts.length !== n) {
        parts = [];
        for (var i = 0; i < n; i++) parts.push(spawn(Math.random() * (W + 200) - 100));
      }
      if (!motion) api.draw();
    };
    api.pointer = function (x, y) { lens = x === null ? null : { x: x, y: y }; };
    api.step = function (dt, boost) {
      t += dt;
      for (var i = 0; i < parts.length; i++) {
        var p = parts[i];
        p.x += p.sp * dt * boost;
        if (p.x - p.len > W + 10) parts[i] = spawn(-20 - Math.random() * 140);
      }
      api.draw();
    };
    api.draw = function () {
      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = dark ? 'lighter' : 'source-over';
      ctx.lineCap = 'round';
      var l, ly;
      /* the modelled lanes, faintly */
      ctx.lineWidth = 1;
      for (l = 0; l < LANES; l++) {
        ly = g.lt + (l + 0.5) * (g.lb - g.lt) / LANES;
        ctx.strokeStyle = 'rgba(' + cols[l] + ',' + (dark ? 0.08 : 0.1) + ')';
        ctx.beginPath(); ctx.moveTo(g.x1 - 40, ly); ctx.lineTo(g.card ? g.card.l : W, ly); ctx.stroke();
      }
      /* the transform gate where raw becomes modelled (wide layouts only) */
      if (g.card) {
        var gx = g.x1 - 40, gt = g.lt - 26, gb = g.lb + 26;
        ctx.strokeStyle = 'rgba(' + raw + ',' + (dark ? 0.14 : 0.18) + ')';
        ctx.setLineDash([3, 5]);
        ctx.beginPath(); ctx.moveTo(gx, gt); ctx.lineTo(gx, gb); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = 'rgba(' + raw + ',' + (dark ? 0.32 : 0.45) + ')';
        ctx.font = '500 9.5px "Geist Mono", ui-monospace, monospace';
        ctx.fillText('TRANSFORM', gx - 26, gt - 10);
      }
      /* records */
      var rawPath = new Path2D(), mid = [], hi = [];
      for (l = 0; l < LANES; l++) { mid.push(new Path2D()); hi.push(new Path2D()); }
      var R2 = 160 * 160;
      for (var i = 0; i < parts.length; i++) {
        var p = parts[i];
        if (g.card && p.x > g.card.l + 6 && p.x - p.len < g.card.r) continue;
        var k = order(p.x), calm = 0;
        if (lens) {
          var dx = p.x - lens.x, dy = (g.top + p.base * (g.bot - g.top)) - lens.y, d2 = dx * dx + dy * dy;
          if (d2 < R2) calm = 1 - d2 / R2;
        }
        var xs = p.x - p.len * (0.6 + k * 0.9);
        var y1 = yAt(p, p.x, k, calm), y0 = yAt(p, xs, order(xs), calm);
        var path = k < 0.35 ? rawPath : (k < 0.8 ? mid[p.lane] : hi[p.lane]);
        path.moveTo(xs, y0); path.lineTo(p.x, y1);
      }
      ctx.lineWidth = 1;
      ctx.strokeStyle = 'rgba(' + raw + ',' + (dark ? 0.2 : 0.24) + ')';
      ctx.stroke(rawPath);
      for (l = 0; l < LANES; l++) {
        ctx.lineWidth = 1.2; ctx.strokeStyle = 'rgba(' + cols[l] + ',' + (dark ? 0.4 : 0.5) + ')'; ctx.stroke(mid[l]);
        ctx.lineWidth = 1.6; ctx.strokeStyle = 'rgba(' + cols[l] + ',' + (dark ? 0.9 : 0.85) + ')'; ctx.stroke(hi[l]);
      }
      ctx.globalCompositeOperation = 'source-over';
    };
    api.recolor();
    api.resize();
    return api;
  }
  var heroVisible = true;
  if (flowCanvas && flowCanvas.getContext) {
    try { flow = Flow(flowCanvas, heroEl, cardEl); } catch (e) { flow = null; }
    if (flow && 'IntersectionObserver' in window) {
      new IntersectionObserver(function (en) { heroVisible = en[0].isIntersecting; }).observe(heroEl);
    }
    if (flow && document.fonts && document.fonts.ready) document.fonts.ready.then(function () { flow.resize(); });
    whenReady(function () { setTimeout(function () { if (flow) flow.resize(); }, 1700); });
  }
  var resizeT = 0, lastW = innerWidth;
  addEventListener('resize', function () {
    clearTimeout(resizeT);
    resizeT = setTimeout(function () {
      if (flow && (innerWidth !== lastW || !fine)) flow.resize();
      else if (flow) flow.resize();
      lastW = innerWidth;
      navCur = -2;
      updateDagFill();
    }, 160);
  });

  /* ---------- Pointer effects (mouse only) ---------- */
  var tilt = { x: 0, y: 0, tx: 0, ty: 0 };
  var cursor = null, cur = { x: -100, y: -100, tx: -100, ty: -100 };
  if (motion && fine) {
    heroEl.addEventListener('pointermove', function (e) {
      var hr = heroEl.getBoundingClientRect();
      if (flow) flow.pointer(e.clientX - hr.left, e.clientY - hr.top);
      if (!cardEl) return;
      var r = cardEl.getBoundingClientRect();
      var nx = (e.clientX - (r.left + r.width / 2)) / (innerWidth / 2);
      var ny = (e.clientY - (r.top + r.height / 2)) / (innerHeight / 2);
      tilt.ty = clamp(nx * 9, -9, 9); tilt.tx = clamp(-ny * 7, -7, 7);
      cardEl.style.setProperty('--gx', ((e.clientX - r.left) / r.width * 100).toFixed(1) + '%');
      cardEl.style.setProperty('--gy', ((e.clientY - r.top) / r.height * 100).toFixed(1) + '%');
    });
    heroEl.addEventListener('pointerleave', function () { tilt.tx = 0; tilt.ty = 0; if (flow) flow.pointer(null); });

    $$('.btn, .pill-btn, .cv-btn, .icon-btn, .kbd-btn, #totop').forEach(function (el) {
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        var dx = (e.clientX - (r.left + r.width / 2)) * 0.3, dy = (e.clientY - (r.top + r.height / 2)) * 0.4;
        el.style.translate = clamp(dx, -10, 10).toFixed(1) + 'px ' + clamp(dy, -8, 8).toFixed(1) + 'px';
      });
      el.addEventListener('pointerleave', function () { el.style.translate = ''; });
    });

    $$('.mini, .res-card, .edu-card, .job, .sources, .case-body, .schema').forEach(function (el) {
      el.classList.add('spot');
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        el.style.setProperty('--mx', (e.clientX - r.left) + 'px');
        el.style.setProperty('--my', (e.clientY - r.top) + 'px');
      });
      el.addEventListener('pointerleave', function () { el.style.setProperty('--mx', '-600px'); el.style.setProperty('--my', '-600px'); });
    });

    var cc = $('.contact-card');
    cc.addEventListener('pointermove', function (e) {
      var r = cc.getBoundingClientRect();
      cc.style.setProperty('--gx', (e.clientX - r.left) + 'px');
      cc.style.setProperty('--gy', (e.clientY - r.top) + 'px');
    });

    cursor = document.createElement('div'); cursor.id = 'cursor'; cursor.setAttribute('aria-hidden', 'true');
    document.body.appendChild(cursor);
    addEventListener('pointermove', function (e) {
      cur.tx = e.clientX; cur.ty = e.clientY;
      if (cur.x < -50) { cur.x = cur.tx; cur.y = cur.ty; }
      cursor.classList.add('on');
    });
    document.addEventListener('pointerover', function (e) {
      cursor.classList.toggle('link', !!e.target.closest('a, button, input, .mini, .test, .cmdk-item'));
    });
    document.addEventListener('pointerleave', function () { cursor.classList.remove('on'); });
    addEventListener('pointerdown', function () { cursor.classList.add('down'); });
    addEventListener('pointerup', function () { cursor.classList.remove('down'); });
  }

  /* ---------- Certifications run like a test suite ---------- */
  var testsList = $('#certs'), sumEl = $('#tests-sum');
  if (motion && testsList && sumEl && 'IntersectionObserver' in window) {
    var tests = $$('.test', testsList), finalSum = sumEl.textContent;
    tests.forEach(function (li) { li.setAttribute('data-run', 'pending'); });
    sumEl.textContent = 'running…';
    var tio = new IntersectionObserver(function (en) {
      if (!en[0].isIntersecting) return;
      tio.disconnect();
      var i = 0;
      (function next() {
        if (i > 0) tests[i - 1].removeAttribute('data-run');
        if (i >= tests.length) {
          if (sumEl.textContent === 'running…') sumEl.textContent = finalSum;
          return;
        }
        tests[i].setAttribute('data-run', 'running');
        i++;
        setTimeout(next, 190);
      })();
    }, { threshold: 0.2 });
    tio.observe(testsList);
  }

  /* ==========================================================================
     SQL console: a tiny read-only SQL engine over the portfolio data.
     Supports SELECT [DISTINCT] … FROM … WHERE … GROUP BY … ORDER BY … LIMIT,
     COUNT(*), LIKE / ILIKE / IN / IS NULL, plus \dt, \d table, \? and clear.
     ========================================================================== */
  var consoleOut = $('#console-out'), consoleForm = $('#console-form'), consoleInput = $('#console-input'), consoleStatus = $('#console-status');

  function buildDB() {
    var db = {};
    db.me = { cols: ['name', 'role', 'company', 'city', 'status', 'email'], rows: [
      ['Uvindu Seneviratne', 'Data Engineer', 'MillenniumIT ESP', 'Colombo, Sri Lanka', 'open_to_work', EMAIL]
    ] };
    db.projects = { cols: ['id', 'client', 'project', 'sector', 'kind', 'stack'], rows: [
      [1, 'Dialog Axiata PLC', 'Revenue Assurance & Fraud Management', 'Telecom', 'work', 'Snowflake, AWS Athena, Apache Airflow, AWS, SQL, Tableau'],
      [2, 'SLT-Mobitel', 'Big Data Platform', 'Telecom', 'work', 'Cloudera, Cloudera Manager, Apache Kafka, HDFS, Impala, Hue'],
      [3, 'Hemas Consumer Brands', 'Project Hive: Enterprise Data Lake & BI', 'Consumer goods', 'work', 'Azure Synapse Analytics, Power BI'],
      [4, 'Lanka Tiles', 'ETL Development & Support', 'Manufacturing', 'work', 'SSIS, SQL Server, SSMS, SQL'],
      [5, "People's Bank", 'Card Center Analytics Dashboards', 'Banking', 'work', 'Apache Superset, SQL'],
      [6, 'Manulife Singapore', 'Reporting Migration', 'Insurance', 'work', 'Oracle Analytics Publisher'],
      [7, 'Ministry of Education', 'Allowance Monitoring Dashboards', 'Government', 'work', 'Apache Superset'],
      [8, 'MillenniumIT ESP', 'Business Intelligence Dashboards', 'Internal', 'work', 'Power BI'],
      [9, 'Ministry of Finance', 'Data Lake POC', 'Government', 'work', 'Apache NiFi'],
      [10, 'Personal', 'InsightHub: Data Warehousing & BI', 'Data warehousing', 'personal', 'SQL Server, SSIS, SSAS, Power BI'],
      [11, 'Personal', 'Disease Risk Prediction', 'Machine learning', 'personal', 'Python, LightGBM, Flask, React'],
      [12, 'Personal', 'Multi-Agent Travel Recommender', 'Agentic AI', 'personal', 'LangGraph, FastAPI, React, MongoDB, FAISS'],
      [13, 'Personal', 'Diffusion-Based Image Generation', 'Generative AI', 'personal', 'Python, PyTorch'],
      [14, 'SLIIT', 'Clinical decision support framework', 'Research', 'research', 'Python, FastAPI, Machine Learning, Clinical NLP, Explainable AI'],
      [15, 'SLIIT', 'CARE-AnxRAG: Evidence-Aware NLP & RAG Framework', 'Research', 'research', 'Python, FastAPI, Ollama, ChromaDB, BM25, CrossEncoder']
    ] };
    db.skills = { cols: ['category', 'skill'], rows: [] };
    $$('.schema .tbl').forEach(function (tb) {
      var cat = $('.tbl-name .mono', tb).textContent.trim();
      $$('.chips li', tb).forEach(function (li) { db.skills.rows.push([cat, li.textContent.trim()]); });
    });
    db.certifications = { cols: ['issuer', 'name', 'year'], rows: [] };
    $$('#certs .test').forEach(function (li) {
      var nm = $('.tname', li).cloneNode(true), ext = $('.ext', nm);
      if (ext) nm.removeChild(ext);
      db.certifications.rows.push([$('.iss', li).textContent.trim(), nm.textContent.trim(), parseInt($('.yr', li).textContent, 10)]);
    });
    db.education = { cols: ['level', 'institution', 'qualification', 'period'], rows: [
      ['University', 'Sri Lanka Institute of Information Technology (SLIIT)', 'BSc (Hons) in Information Technology, specialising in Data Science', 'Oct 2022 – Oct 2026'],
      ['School', 'D.S. Senanayake College, Colombo 07', 'GCE A/L (2021), Science stream · GCE O/L, 9 A passes', '2018 – 2022']
    ] };
    db.volunteering = { cols: ['organisation', 'role', 'period'], rows: [] };
    $$('.vol-row').forEach(function (r) {
      db.volunteering.rows.push([$('b', r).textContent.trim(), $('.role', r).textContent.trim(), $('.yr', r).textContent.trim()]);
    });
    return db;
  }

  function SqlError(msg, hint) { this.msg = msg; this.hint = hint; }
  var KW = { SELECT: 1, DISTINCT: 1, FROM: 1, WHERE: 1, AND: 1, OR: 1, NOT: 1, LIKE: 1, ILIKE: 1, IN: 1, IS: 1, NULL: 1, ORDER: 1, BY: 1, ASC: 1, DESC: 1, LIMIT: 1, GROUP: 1, AS: 1, COUNT: 1 };

  function lex(src) {
    var out = [], i = 0, n = src.length, m, rest;
    while (i < n) {
      var c = src[i];
      if (/\s/.test(c)) { i++; continue; }
      if (c === '-' && src[i + 1] === '-') { while (i < n && src[i] !== '\n') i++; continue; }
      if (c === "'") {
        var j = i + 1, s = '';
        for (;;) {
          if (j >= n) throw new SqlError('unterminated quoted string at or near "' + src.slice(i, i + 16) + '"');
          if (src[j] === "'") { if (src[j + 1] === "'") { s += "'"; j += 2; continue; } break; }
          s += src[j++];
        }
        out.push({ t: 'str', v: s }); i = j + 1; continue;
      }
      if (c === '"') {
        var e = src.indexOf('"', i + 1);
        if (e < 0) throw new SqlError('unterminated quoted identifier');
        out.push({ t: 'id', v: src.slice(i + 1, e) }); i = e + 1; continue;
      }
      rest = src.slice(i);
      if ((m = /^\d+(\.\d+)?/.exec(rest))) { out.push({ t: 'num', v: parseFloat(m[0]) }); i += m[0].length; continue; }
      if ((m = /^[A-Za-z_][A-Za-z0-9_]*/.exec(rest))) {
        var w = m[0], u = w.toUpperCase();
        out.push(KW[u] ? { t: 'kw', v: u } : { t: 'id', v: w.toLowerCase() });
        i += w.length; continue;
      }
      if ((m = /^(<=|>=|<>|!=|=|<|>)/.exec(rest))) { out.push({ t: 'op', v: m[0] }); i += m[0].length; continue; }
      if ('(),;*'.indexOf(c) > -1) { out.push({ t: 'sym', v: c }); i++; continue; }
      throw new SqlError('syntax error at or near "' + c + '"');
    }
    return out;
  }

  function parse(toks) {
    var p = 0;
    function fail() {
      var t = toks[p];
      throw new SqlError(t ? 'syntax error at or near "' + (t.t === 'str' ? "'" + t.v + "'" : t.v) + '"' : 'syntax error at end of input');
    }
    function kw(v) { var t = toks[p]; if (t && t.t === 'kw' && t.v === v) { p++; return true; } return false; }
    function needKw(v) { if (!kw(v)) fail(); }
    function sym(v) { var t = toks[p]; if (t && t.t === 'sym' && t.v === v) { p++; return true; } return false; }
    function needSym(v) { if (!sym(v)) fail(); }
    function ident() { var t = toks[p]; if (t && t.t === 'id') { p++; return t.v; } fail(); }
    function value() {
      var t = toks[p];
      if (t && (t.t === 'str' || t.t === 'num')) { p++; return t.v; }
      if (t && t.t === 'kw' && t.v === 'NULL') { p++; return null; }
      fail();
    }
    function orExpr() { var a = andExpr(); while (kw('OR')) a = { op: 'or', a: a, b: andExpr() }; return a; }
    function andExpr() { var a = notExpr(); while (kw('AND')) a = { op: 'and', a: a, b: notExpr() }; return a; }
    function notExpr() { if (kw('NOT')) return { op: 'not', a: notExpr() }; return cmpExpr(); }
    function cmpExpr() {
      if (sym('(')) { var e = orExpr(); needSym(')'); return e; }
      var col = ident(), not = kw('NOT');
      if (kw('LIKE')) return { op: 'like', col: col, v: String(value()), not: not, ci: false };
      if (kw('ILIKE')) return { op: 'like', col: col, v: String(value()), not: not, ci: true };
      if (kw('IN')) {
        needSym('('); var vs = [value()];
        while (sym(',')) vs.push(value());
        needSym(')');
        return { op: 'in', col: col, vs: vs, not: not };
      }
      if (not) fail();
      if (kw('IS')) { var isNot = kw('NOT'); needKw('NULL'); return { op: 'null', col: col, not: isNot }; }
      var t = toks[p]; if (!t || t.t !== 'op') fail(); p++;
      return { op: 'cmp', cmp: t.v, col: col, v: value() };
    }
    needKw('SELECT');
    var q = { distinct: kw('DISTINCT'), items: [], where: null, group: null, order: [], limit: null };
    if (sym('*')) q.items.push({ star: true });
    else {
      do {
        var it;
        if (kw('COUNT')) {
          needSym('(');
          it = sym('*') ? { agg: 'count', col: null } : { agg: 'count', col: ident() };
          needSym(')'); it.name = 'count';
        } else { it = { col: ident() }; it.name = it.col; }
        if (kw('AS')) { var a = toks[p]; if (a && (a.t === 'id' || a.t === 'str')) { p++; it.name = a.v; } else fail(); }
        else if (toks[p] && toks[p].t === 'id') it.name = ident();
        q.items.push(it);
      } while (sym(','));
    }
    needKw('FROM'); q.from = ident();
    if (kw('WHERE')) q.where = orExpr();
    if (kw('GROUP')) { needKw('BY'); q.group = ident(); }
    if (kw('ORDER')) {
      needKw('BY');
      do {
        var oc;
        if (kw('COUNT')) { if (sym('(')) { if (!sym('*')) ident(); needSym(')'); } oc = 'count'; }
        else oc = ident();
        var dir = 1;
        if (kw('DESC')) dir = -1; else kw('ASC');
        q.order.push({ col: oc, dir: dir });
      } while (sym(','));
    }
    if (kw('LIMIT')) { var lt = toks[p]; if (!lt || lt.t !== 'num') fail(); p++; q.limit = Math.floor(lt.v); }
    sym(';');
    if (p < toks.length) fail();
    return q;
  }

  function sqlCmp(a, b) {
    if (typeof a === 'number' && typeof b === 'string' && b.trim() !== '' && !isNaN(+b)) b = +b;
    if (typeof b === 'number' && typeof a === 'string' && a.trim() !== '' && !isNaN(+a)) a = +a;
    if (typeof a === 'number' && typeof b === 'number') return a - b;
    a = String(a); b = String(b);
    return a < b ? -1 : a > b ? 1 : 0;
  }
  function sortCmp(a, b) {
    if (a === null || a === undefined) return (b === null || b === undefined) ? 0 : 1;
    if (b === null || b === undefined) return -1;
    if (typeof a === 'number' && typeof b === 'number') return a - b;
    return String(a).localeCompare(String(b), undefined, { sensitivity: 'base', numeric: true });
  }
  function likeRe(pat, ci) {
    var re = '^' + pat.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/%/g, '.*').replace(/_/g, '.') + '$';
    return new RegExp(re, ci ? 'i' : '');
  }

  function runQuery(q) {
    var tb = DB[q.from];
    if (!tb) throw new SqlError('relation "' + q.from + '" does not exist', 'Available tables: ' + Object.keys(DB).join(', ') + '. Try \\dt');
    var ix = {}; tb.cols.forEach(function (c, i) { ix[c] = i; });
    function ci(c) {
      if (!(c in ix)) throw new SqlError('column "' + c + '" does not exist', 'Columns in ' + q.from + ': ' + tb.cols.join(', ') + '.');
      return ix[c];
    }
    function test(e, r) {
      var v, ok;
      switch (e.op) {
        case 'or': return test(e.a, r) || test(e.b, r);
        case 'and': return test(e.a, r) && test(e.b, r);
        case 'not': return !test(e.a, r);
        case 'like': v = r[ci(e.col)]; ok = v !== null && v !== undefined && likeRe(e.v, e.ci).test(String(v)); return e.not ? !ok : ok;
        case 'in': v = r[ci(e.col)]; ok = e.vs.some(function (x) { return x !== null && v !== null && sqlCmp(v, x) === 0; }); return e.not ? !ok : ok;
        case 'null': v = r[ci(e.col)]; ok = v === null || v === undefined; return e.not ? !ok : ok;
        case 'cmp':
          v = r[ci(e.col)];
          if (v === null || v === undefined || e.v === null) return false;
          var c = sqlCmp(v, e.v);
          switch (e.cmp) {
            case '=': return c === 0;
            case '<>': case '!=': return c !== 0;
            case '<': return c < 0;
            case '>': return c > 0;
            case '<=': return c <= 0;
            case '>=': return c >= 0;
          }
      }
      return false;
    }
    /* validate referenced columns up front so typos fail fast */
    (function walk(e) {
      if (!e) return;
      if (e.a) walk(e.a);
      if (e.b) walk(e.b);
      if (e.col) ci(e.col);
    })(q.where);

    var rows = tb.rows.filter(function (r) { return !q.where || test(q.where, r); });
    var star = q.items.length === 1 && q.items[0].star;
    var hasAgg = q.items.some(function (it) { return it.agg; });
    var cols, out, grouped = false;
    if (star) {
      if (q.group) throw new SqlError('column "' + q.from + '.' + tb.cols[0] + '" must appear in the GROUP BY clause or be used in an aggregate function');
      cols = tb.cols.slice();
      out = rows.map(function (r) { return { r: r, o: r.slice() }; });
    } else if (hasAgg || q.group) {
      grouped = true;
      var gi = q.group ? ci(q.group) : -1, groups = [], map = {};
      q.items.forEach(function (it) {
        if (it.agg) { if (it.col) ci(it.col); return; }
        ci(it.col);
        if (it.col !== q.group) throw new SqlError('column "' + q.from + '.' + it.col + '" must appear in the GROUP BY clause or be used in an aggregate function');
      });
      rows.forEach(function (r) {
        var key = gi < 0 ? '' : String(r[gi]);
        if (!(key in map)) { map[key] = groups.length; groups.push([]); }
        groups[map[key]].push(r);
      });
      if (gi < 0 && !groups.length) groups.push([]);
      cols = q.items.map(function (it) { return it.name; });
      out = groups.map(function (gr) {
        return { o: q.items.map(function (it) {
          if (it.agg) return it.col ? gr.filter(function (r) { return r[ix[it.col]] !== null && r[ix[it.col]] !== undefined; }).length : gr.length;
          return gr[0] ? gr[0][gi] : null;
        }) };
      });
    } else {
      q.items.forEach(function (it) { ci(it.col); });
      cols = q.items.map(function (it) { return it.name; });
      out = rows.map(function (r) { return { r: r, o: q.items.map(function (it) { return r[ix[it.col]]; }) }; });
    }
    if (q.order.length) {
      var keys = q.order.map(function (o) {
        var oi = cols.indexOf(o.col);
        if (oi > -1) return { f: function (x) { return x.o[oi]; }, dir: o.dir };
        if (!grouped && (o.col in ix)) return { f: function (x) { return x.r[ix[o.col]]; }, dir: o.dir };
        throw new SqlError('column "' + o.col + '" does not exist');
      });
      out.sort(function (a, b) {
        for (var k = 0; k < keys.length; k++) {
          var c = sortCmp(keys[k].f(a), keys[k].f(b));
          if (c) return c * keys[k].dir;
        }
        return 0;
      });
    }
    out = out.map(function (x) { return x.o; });
    if (q.distinct) {
      var seen = {};
      out = out.filter(function (r) { var k = JSON.stringify(r); if (seen[k]) return false; seen[k] = 1; return true; });
    }
    if (q.limit !== null) out = out.slice(0, q.limit);
    return { cols: cols, rows: out };
  }

  function hl(sql) {
    return esc(sql).replace(/('(?:[^']|'')*'?)|\b(\d+(?:\.\d+)?)\b|\b(SELECT|DISTINCT|FROM|WHERE|AND|OR|NOT|LIKE|ILIKE|IN|IS|NULL|ORDER|BY|ASC|DESC|LIMIT|GROUP|AS|COUNT|SHOW|TABLES|DESCRIBE)\b/gi,
      function (m, s, n, k) {
        if (s) return '<span class="s">' + s + '</span>';
        if (n) return '<span class="n">' + n + '</span>';
        return '<span class="k">' + k + '</span>';
      });
  }
  function tableHtml(cols, rows) {
    var h = '<div class="tbl-wrap"><table><thead><tr>' + cols.map(function (c) { return '<th scope="col">' + esc(c) + '</th>'; }).join('') + '</tr></thead><tbody>';
    rows.forEach(function (r) {
      h += '<tr>' + r.map(function (v) {
        if (v === null || v === undefined) return '<td><span class="dim">NULL</span></td>';
        return '<td' + (typeof v === 'number' ? ' class="nm"' : '') + '>' + esc(v) + '</td>';
      }).join('') + '</tr>';
    });
    return h + '</tbody></table></div>';
  }
  function rowsMeta(n, ms) { return '<div class="ln meta">(' + n + ' row' + (n === 1 ? '' : 's') + ')' + (ms !== undefined ? ' · ' + ms.toFixed(1) + ' ms' : '') + '</div>'; }

  function specialCmd(src) {
    var s = src.trim().replace(/;+\s*$/, ''), m;
    if (/^(\\dt\+?|\\d|show\s+tables)$/i.test(s)) {
      var names = Object.keys(DB);
      return tableHtml(['table', 'rows', 'columns'], names.map(function (n) { return [n, DB[n].rows.length, DB[n].cols.join(', ')]; })) + rowsMeta(names.length);
    }
    if ((m = /^(?:\\d\+?|describe|desc)\s+"?([A-Za-z_]\w*)"?$/i.exec(s))) {
      var name = m[1].toLowerCase(), tb = DB[name];
      if (!tb) return '<div class="ln err">ERROR:  relation "' + esc(name) + '" does not exist</div>';
      return '<div class="ln dim">Table "public.' + esc(name) + '"</div>' + tableHtml(['column', 'type', 'example'], tb.cols.map(function (c, i) {
        var ex = tb.rows[0] ? tb.rows[0][i] : null;
        return [c, typeof ex === 'number' ? 'integer' : 'text', ex === null ? null : String(ex).slice(0, 48)];
      })) + rowsMeta(tb.cols.length);
    }
    if (/^(\\\?|\\h|help|\?)$/i.test(s)) {
      return '<div class="ln dim">Read-only SQL over this portfolio. Supported:</div>' +
        '<div class="ln">  <span class="k">SELECT</span> [<span class="k">DISTINCT</span>] cols | * | <span class="k">COUNT</span>(*) [<span class="k">AS</span> name] <span class="k">FROM</span> table</div>' +
        '<div class="ln">  [<span class="k">WHERE</span> …] [<span class="k">GROUP BY</span> col] [<span class="k">ORDER BY</span> col [<span class="k">DESC</span>]] [<span class="k">LIMIT</span> n]</div>' +
        '<div class="ln dim">  Filters: = &lt;&gt; &lt; &gt; &lt;= &gt;=, LIKE, ILIKE, IN (…), IS [NOT] NULL, AND, OR, NOT</div>' +
        '<div class="ln dim">  Meta: \\dt list tables · \\d table describe one · clear</div>';
    }
    if ((m = /^(insert|update|delete|drop|alter|create|truncate|grant|revoke|merge)\b/i.exec(s))) {
      return '<div class="ln err">ERROR:  cannot execute ' + m[1].toUpperCase() + ' in a read-only transaction</div><div class="ln hint">HINT:  This database is read-only. To change something, <a href="#contact">get in touch</a>.</div>';
    }
    if (/^(\\q|exit|quit)$/i.test(s)) return '<div class="ln dim">Session stays open. Close the tab whenever you like.</div>';
    return null;
  }

  var DB = null, hist = [], histI = 0, typing = 0, consoleTouched = false;
  function print(html) {
    var d = document.createElement('div'); d.className = 'blk'; d.innerHTML = html;
    consoleOut.appendChild(d);
    while (consoleOut.children.length > 30) consoleOut.removeChild(consoleOut.firstChild);
    consoleOut.scrollTop = consoleOut.scrollHeight;
  }
  function clearConsole() { consoleOut.innerHTML = ''; }
  function setStatus(s) { if (consoleStatus) consoleStatus.textContent = s; }
  function execute(src) {
    src = (src || '').trim();
    if (!src) return;
    if (!DB) DB = buildDB();
    hist.push(src); if (hist.length > 50) hist.shift(); histI = hist.length;
    if (/^(clear|\\! ?clear|cls)\s*;?$/i.test(src)) { clearConsole(); setStatus('Console cleared'); return; }
    var t0 = performance.now(), html = '<div class="ln cmd"><span class="p">uvindu=&gt;</span> ' + hl(src) + '</div>';
    try {
      var sp = specialCmd(src);
      if (sp !== null) { print(html + sp); setStatus('Command run'); return; }
      var q = parse(lex(src));
      var res = runQuery(q);
      html += tableHtml(res.cols, res.rows) + rowsMeta(res.rows.length, performance.now() - t0);
      if (q.from === 'me' && res.cols.indexOf('status') > -1 && res.rows.length) html += '<div class="ln good">→ status = open_to_work. <a href="#contact">Let\'s talk</a>.</div>';
      if (!res.rows.length && /=\s*'/.test(src)) html += '<div class="ln hint">HINT:  string comparisons are case-sensitive. Try ILIKE \'%text%\' for a looser match.</div>';
      print(html);
      setStatus(res.rows.length + ' row' + (res.rows.length === 1 ? '' : 's') + ' returned');
    } catch (e) {
      if (!(e instanceof SqlError)) e = new SqlError('could not run that query');
      html += '<div class="ln err">ERROR:  ' + esc(e.msg) + '</div>' + (e.hint ? '<div class="ln hint">HINT:  ' + esc(e.hint) + '</div>' : '');
      print(html);
      setStatus('Error: ' + e.msg);
    }
  }
  function typeRun(q) {
    clearTimeout(typing); typing = 0;
    if (!motion) { execute(q); return; }
    var i = 0;
    consoleInput.value = '';
    (function step() {
      i = Math.min(q.length, i + 1 + (Math.random() < 0.35 ? 1 : 0));
      consoleInput.value = q.slice(0, i);
      consoleInput.scrollLeft = consoleInput.scrollWidth;
      if (i < q.length) typing = setTimeout(step, 14 + Math.random() * 20);
      else typing = setTimeout(function () { typing = 0; consoleInput.value = ''; execute(q); }, 200);
    })();
  }
  if (consoleOut && consoleForm && consoleInput) {
    print('<div class="ln dim">Connected to <span class="good">uvindu@portfolio</span> · 6 tables · read-only</div>' +
      '<div class="ln dim">Pick an example above or type a query. <span class="k">\\?</span> shows what is supported.</div>');
    var presetBtns = $$('.console-presets button');
    $$('[data-q]').forEach(function (b) {
      b.addEventListener('click', function () {
        consoleTouched = true;
        presetBtns.forEach(function (x) { x.classList.toggle('on', x === b); });
        typeRun(b.getAttribute('data-q'));
      });
    });
    consoleForm.addEventListener('submit', function (e) {
      e.preventDefault();
      consoleTouched = true;
      if (typing) { clearTimeout(typing); typing = 0; }
      var v = consoleInput.value;
      consoleInput.value = '';
      execute(v);
    });
    consoleInput.addEventListener('focus', function () { consoleTouched = true; });
    consoleInput.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowUp') { if (histI > 0) { histI--; consoleInput.value = hist[histI]; } e.preventDefault(); }
      else if (e.key === 'ArrowDown') {
        if (histI < hist.length - 1) { histI++; consoleInput.value = hist[histI]; }
        else { histI = hist.length; consoleInput.value = ''; }
        e.preventDefault();
      }
      else if ((e.key === 'l' || e.key === 'L') && e.ctrlKey) { e.preventDefault(); clearConsole(); }
    });
    /* Run the first example the first time the console scrolls into view */
    if ('IntersectionObserver' in window && presetBtns.length) {
      var qio = new IntersectionObserver(function (en) {
        if (!en[0].isIntersecting) return;
        qio.disconnect();
        setTimeout(function () {
          if (consoleTouched) return;
          presetBtns[0].classList.add('on');
          typeRun(presetBtns[0].getAttribute('data-q'));
        }, 600);
      }, { threshold: 0.45 });
      qio.observe(consoleOut);
    }
  }

  /* ---------- Marquee state ---------- */
  var tracks = [{ el: t1, x: 0, dir: -1, speed: 40 }, { el: t2, x: null, dir: 1, speed: 32 }];
  var skew = 0;

  /* ---------- One frame loop ---------- */
  var prevT = 0, prevY = window.scrollY, frameY = -1;
  function frame(t) {
    if (lenis) lenis.raf(t);
    var dt = prevT ? Math.min((t - prevT) / 1000, 0.05) : 0.016; prevT = t;
    var y = window.scrollY;
    if (!lenis) vel = (y - prevY) / Math.max(dt * 60, 1);
    prevY = y;

    if (y !== frameY) {
      frameY = y;
      var max = document.documentElement.scrollHeight - innerHeight;
      var prog = max > 0 ? clamp(y / max, 0, 1) : 0;
      bar.style.transform = 'scaleX(' + prog.toFixed(4) + ')';
      prg.style.strokeDashoffset = (150.8 * (1 - prog)).toFixed(1);
      totop.classList.toggle('show', y > 700);
      navUpdate(y);
      updateSteps(y);
      if (motion) {
        if (y < innerHeight * 1.3) {
          if (heroEl.offsetHeight <= innerHeight * 1.2) {
            heroIn.style.translate = '0 ' + (y * 0.1).toFixed(1) + 'px';
            heroIn.style.opacity = clamp(1 - y / (innerHeight * 1.1), 0, 1).toFixed(3);
          } else if (heroIn.style.opacity) {
            heroIn.style.translate = ''; heroIn.style.opacity = '';
          }
        }
        stack();
        scrub();
        if (hsTick) hsTick();
      }
    }

    if (motion) {
      if (flow && heroVisible) flow.step(dt, 1 + Math.min(Math.abs(vel) * 0.05, 3));

      if (cardEl && fine) {
        var ox = tilt.x, oy = tilt.y;
        tilt.x += (tilt.tx - tilt.x) * 0.08; tilt.y += (tilt.ty - tilt.y) * 0.08;
        if (Math.abs(tilt.x - ox) > 0.001 || Math.abs(tilt.y - oy) > 0.001) {
          cardEl.style.transform = 'perspective(1000px) rotateX(' + tilt.x.toFixed(2) + 'deg) rotateY(' + tilt.y.toFixed(2) + 'deg)';
        }
      }

      var boost = 1 + Math.min(Math.abs(vel) * 0.12, 5);
      skew += (clamp(-vel * 0.35, -8, 8) - skew) * 0.12;
      tracks.forEach(function (tr) {
        var half = tr.el.scrollWidth / 2; if (!half) return;
        if (tr.x === null) tr.x = -half;
        tr.x += tr.dir * tr.speed * dt * boost;
        if (tr.dir < 0 && tr.x <= -half) tr.x += half;
        if (tr.dir > 0 && tr.x >= 0) tr.x -= half;
        tr.el.style.transform = 'translate3d(' + tr.x.toFixed(1) + 'px,0,0) skewX(' + skew.toFixed(2) + 'deg)';
      });

      if (cursor) {
        cur.x += (cur.tx - cur.x) * 0.2; cur.y += (cur.ty - cur.y) * 0.2;
        cursor.style.transform = 'translate3d(' + cur.x.toFixed(1) + 'px,' + cur.y.toFixed(1) + 'px,0)';
      }
    }
    requestAnimationFrame(frame);
  }
  addEventListener('resize', function () { frameY = -1; });
  requestAnimationFrame(frame);
})();
