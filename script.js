/* =========================================================
   PORTFOLIO YOUSSOUPH WADE : interactions et animations

    1. Réglages et outils        9. Apparitions et compteurs
    2. Défilement fluide (Lenis) 10. Animations au scroll (GSAP)
    3. Navigation                11. Projets horizontaux
    4. Curseur personnalisé      12. Fiches projet
    5. Boutons magnétiques       13. Vidéos
    6. Bordures lumineuses       14. Contact WhatsApp
    7. Badge suspendu            15. Préchargeur et démarrage
    8. Texte tapé

   Règle d'or : on n'anime que transform et opacity (et un peu de
   filter sur les titres). Ce sont les propriétés que le navigateur
   anime sans recalculer la mise en page.
   ========================================================= */
(function () {
  'use strict';

  /* ---------- 1. RÉGLAGES ET OUTILS ---------- */
  var root = document.documentElement;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var hasGsap = !!(window.gsap && window.ScrollTrigger);

  if (hasGsap) {
    gsap.registerPlugin(ScrollTrigger);
    ScrollTrigger.config({ ignoreMobileResize: true });
  }

  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }
  function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }
  function escapeHtml(s) {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  /* ---------- 2. DÉFILEMENT FLUIDE (LENIS) ---------- */
  // Uniquement à la souris : sur téléphone, le défilement natif est déjà fluide.
  var lenis = null;
  if (hasGsap && window.Lenis && finePointer && !reduceMotion) {
    lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 1 });
    lenis.on('scroll', ScrollTrigger.update);           // ScrollTrigger suit Lenis
    gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
    gsap.ticker.lagSmoothing(0);
  }

  function scrollToSection(id) {
    var target = id === 'hero' ? 0 : document.getElementById(id);
    if (target === null) return;
    if (lenis) {
      lenis.scrollTo(target, { duration: 1.4 });
    } else if (target === 0) {
      window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    } else {
      target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
    }
  }

  function setPageLocked(locked) {
    if (lenis) { if (locked) lenis.stop(); else lenis.start(); }
    document.body.style.overflow = locked ? 'hidden' : '';
  }

  /* ---------- 3. NAVIGATION ---------- */
  var navLinks = $$('.nav-links a');
  var navUl = $('#nav-links');
  var indicator = $('#nav-indicator');
  var activeLink = null;

  // La pastille glisse sous le lien actif
  function moveIndicator(link) {
    activeLink = link;
    navLinks.forEach(function (a) { a.classList.toggle('is-active', a === link); });
    if (!indicator) return;
    if (!link) { indicator.style.opacity = '0'; return; }
    indicator.style.width = link.offsetWidth + 'px';
    indicator.style.transform = 'translateX(' + (navUl.offsetLeft + link.offsetLeft) + 'px)';
    indicator.style.opacity = '1';
  }

  // La section qui traverse le milieu de l'écran devient la section active
  if ('IntersectionObserver' in window) {
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var id = entry.target.id;
        moveIndicator(navLinks.filter(function (a) { return a.getAttribute('data-nav') === id; })[0] || null);
      });
    }, { rootMargin: '-48% 0px -48% 0px' });
    $$('[data-section]').forEach(function (s) { spy.observe(s); });
  }
  window.addEventListener('resize', function () { if (activeLink) moveIndicator(activeLink); });

  // Menu mobile
  var navToggle = $('#nav-toggle');
  var mobileMenu = $('#mobile-menu');

  function setMenu(open) {
    navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    navToggle.setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu');
    if (open) {
      mobileMenu.hidden = false;
      requestAnimationFrame(function () { mobileMenu.classList.add('is-open'); });
    } else {
      mobileMenu.classList.remove('is-open');
      setTimeout(function () {
        if (navToggle.getAttribute('aria-expanded') === 'false') mobileMenu.hidden = true;
      }, 350);
    }
    setPageLocked(open);
  }
  navToggle.addEventListener('click', function () {
    setMenu(navToggle.getAttribute('aria-expanded') !== 'true');
  });

  // Tous les liens internes passent par ici : défilement fluide, sans changer l'adresse.
  // Les liens #projet-... ouvrent une fiche (voir partie 12).
  document.addEventListener('click', function (e) {
    var link = e.target.closest('a[href^="#"]');
    if (!link) return;
    var hash = link.getAttribute('href');
    if (/^#projet-/.test(hash)) { openedByClick = !link.closest('.pv'); return; }
    var id = hash.slice(1);
    if (!id || !document.getElementById(id)) return;
    e.preventDefault();
    if (navToggle.getAttribute('aria-expanded') === 'true') setMenu(false);
    scrollToSection(id);
  });

  /* ---------- 4. CURSEUR PERSONNALISÉ ---------- */
  // Seulement avec une vraie souris. Il affiche un mot (Voir, Lire, Lancer)
  // au-dessus des éléments qui portent un attribut data-cursor.
  if (finePointer && !reduceMotion) {
    root.classList.add('has-cursor');
    var dot = $('#cursor');
    var ring = $('#cursor-ring');
    var ringLabel = $('#cursor-label');
    var mx = -100, my = -100, rx = -100, ry = -100, scale = 1, targetScale = 1;

    document.addEventListener('mousemove', function (e) { mx = e.clientX; my = e.clientY; });

    document.addEventListener('mouseover', function (e) {
      var el = e.target.closest('[data-cursor], a, button, input, textarea, .tile, .stat');
      var labelled = el && el.hasAttribute('data-cursor') && !el.closest('.is-playing');
      if (labelled) {
        ringLabel.textContent = el.getAttribute('data-cursor');
        ring.classList.add('has-label');
        dot.classList.add('is-hidden');
      } else {
        ring.classList.remove('has-label');
        dot.classList.remove('is-hidden');
      }
      targetScale = !el ? 1 : el.matches('input, textarea') ? 0.6 : 1.5;
    });

    // Interpolation linéaire : l'anneau parcourt 16 % de la distance à chaque image
    (function follow() {
      rx += (mx - rx) * 0.16;
      ry += (my - ry) * 0.16;
      scale += (targetScale - scale) * 0.18;
      var s = ring.classList.contains('has-label') ? 1 : scale;
      dot.style.transform = 'translate3d(' + mx + 'px,' + my + 'px,0)';
      ring.style.transform = 'translate3d(' + rx + 'px,' + ry + 'px,0) scale(' + s + ')';
      requestAnimationFrame(follow);
    })();
  }

  /* ---------- 5. BOUTONS MAGNÉTIQUES ---------- */
  // Le bouton est attiré par la souris, puis revient avec un léger rebond.
  if (finePointer && !reduceMotion && hasGsap) {
    $$('.magnetic').forEach(function (el) {
      var rect = null;
      var strength = el.classList.contains('footer-top') ? 0.45 : 0.28;
      var xTo = gsap.quickTo(el, 'x', { duration: 0.4, ease: 'power3.out' });
      var yTo = gsap.quickTo(el, 'y', { duration: 0.4, ease: 'power3.out' });
      el.addEventListener('mouseenter', function () { rect = el.getBoundingClientRect(); });
      el.addEventListener('mousemove', function (e) {
        if (!rect) rect = el.getBoundingClientRect();
        xTo((e.clientX - (rect.left + rect.width / 2)) * strength);
        yTo((e.clientY - (rect.top + rect.height / 2)) * strength);
      });
      el.addEventListener('mouseleave', function () {
        rect = null;
        gsap.to(el, { x: 0, y: 0, duration: 0.8, ease: 'elastic.out(1, 0.4)' });
      });
    });
  }

  /* ---------- 6. BORDURES LUMINEUSES ---------- */
  // On transmet la position de la souris au CSS (variables --mx et --my)
  if (finePointer) {
    $$('.spot').forEach(function (el) {
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        el.style.setProperty('--mx', (e.clientX - r.left) + 'px');
        el.style.setProperty('--my', (e.clientY - r.top) + 'px');
      });
    });
  }

  /* ---------- 7. BADGE SUSPENDU ---------- */
  // Un pendule amorti : l'angle est ramené vers 0 par un ressort (K)
  // et freiné par un frottement (C). On peut l'attraper à la souris ;
  // au doigt, un tap le fait simplement balancer.
  var badge = (function () {
    var lanyard = $('#lanyard');
    var card = $('#badge');
    var inner = card && $('.badge-inner', card);
    var stage = $('.badge-stage');
    if (!lanyard || !inner) return { drop: function () {}, push: function () {} };

    var K = 24, C = 1.4;
    var theta = 0, omega = 0;
    var running = false, dragging = false, last = 0, lastMove = 0;
    var anchorX = 0, anchorY = 0, grabOffset = 0;

    function render() {
      var twist = clamp(omega * 13, -38, 38);
      lanyard.style.transform = 'rotate(' + theta + 'rad)';
      inner.style.transform = 'rotateY(' + twist + 'deg) rotateX(' + clamp(-omega * 3, -8, 8) + 'deg)';
      inner.style.setProperty('--glare', (30 + twist * 1.4) + '%');
    }

    function loop(now) {
      var dt = Math.min((now - last) / 1000, 1 / 30);
      last = now;
      if (dragging) {
        omega *= 0.85;
      } else {
        omega += (-K * Math.sin(theta) - C * omega) * dt;
        theta += omega * dt;
      }
      render();
      if (dragging || Math.abs(omega) > 0.003 || Math.abs(theta) > 0.003) {
        requestAnimationFrame(loop);
      } else {
        running = false; theta = 0; omega = 0; render();   // au repos, la boucle s'arrête
      }
    }

    function wake() {
      if (running || reduceMotion) return;
      running = true; last = performance.now();
      requestAnimationFrame(loop);
    }

    function push(v) {
      if (reduceMotion) return;
      omega = clamp(omega + v, -10, 10);
      wake();
    }

    function pointerAngle(e) {
      return -Math.atan2(e.clientX - anchorX, e.clientY - anchorY);
    }

    card.addEventListener('pointerdown', function (e) {
      if (reduceMotion) return;
      if (e.pointerType !== 'mouse') { push(theta > 0 ? -2.4 : 2.4); return; }
      e.preventDefault();
      var r = stage.getBoundingClientRect();
      anchorX = r.left + r.width / 2;
      anchorY = r.top + lanyard.offsetTop;
      grabOffset = theta - pointerAngle(e);
      dragging = true; lastMove = performance.now();
      card.setPointerCapture(e.pointerId);
      card.classList.add('is-dragging');
      wake();
    });
    card.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      var now = performance.now();
      var next = clamp(pointerAngle(e) + grabOffset, -1.25, 1.25);
      var dt = Math.max((now - lastMove) / 1000, 0.008);
      omega = omega * 0.6 + ((next - theta) / dt) * 0.4;   // vitesse lissée, gardée au lâcher
      theta = next; lastMove = now;
    });
    function release() {
      if (!dragging) return;
      dragging = false;
      omega = clamp(omega, -10, 10);
      card.classList.remove('is-dragging');
    }
    card.addEventListener('pointerup', release);
    card.addEventListener('pointercancel', release);

    // Un peu de vent : les mouvements rapides de la souris dans le hero font bouger le badge
    if (finePointer) {
      $('#hero').addEventListener('mousemove', function (e) {
        if (!dragging && Math.abs(e.movementX) > 3 && Math.abs(omega) < 1) push(e.movementX * 0.006);
      });
    }

    function drop() {
      if (reduceMotion) return;
      if (hasGsap) {
        gsap.from(stage, { y: -window.innerHeight * 0.9, duration: 1.3, ease: 'back.out(1.15)' });
        gsap.delayedCall(0.75, function () { push(1.8); });
      } else {
        push(1.8);
      }
    }

    return { drop: drop, push: push };
  })();

  /* ---------- 8. TEXTE TAPÉ ---------- */
  var typedEl = $('#typed');
  var roles = ['développeur web', "designer d'interface", 'motion designer'];

  function startTyping() {
    if (!typedEl) return;
    if (reduceMotion) { typedEl.textContent = 'développeur web, designer et motion designer'; return; }
    var r = 0, i = roles[0].length, deleting = true;
    function step() {
      var word = roles[r];
      if (deleting) {
        i--;
        typedEl.textContent = word.slice(0, i);
        if (i === 0) { deleting = false; r = (r + 1) % roles.length; setTimeout(step, 380); return; }
        setTimeout(step, 32);
      } else {
        i++;
        typedEl.textContent = word.slice(0, i);
        if (i === word.length) { deleting = true; setTimeout(step, 2300); return; }
        setTimeout(step, 70);
      }
    }
    setTimeout(step, 2300);
  }

  /* ---------- 9. APPARITIONS ET COMPTEURS ---------- */
  // Dans un bloc .stagger, chaque élément .reveal part 80 ms après le précédent
  $$('.stagger').forEach(function (group) {
    $$('.reveal', group).forEach(function (el, i) { el.style.setProperty('--d', (i * 0.08) + 's'); });
  });

  var revealEls = $$('.reveal');
  if ('IntersectionObserver' in window && !reduceMotion) {
    var revealObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('visible');
        revealObs.unobserve(entry.target);          // une seule fois
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    revealEls.forEach(function (el) { revealObs.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('visible'); });
  }

  // Compteurs : de 0 au chiffre réel, avec un ralenti en fin de course
  var counters = $$('[data-count]');
  if ('IntersectionObserver' in window && !reduceMotion) {
    counters.forEach(function (c) { c.textContent = '0'; });
    var countObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        countObs.unobserve(entry.target);
        var el = entry.target, end = parseInt(el.getAttribute('data-count'), 10), t0 = performance.now();
        (function tick(now) {
          var p = Math.min((now - t0) / 1400, 1);
          el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3)));
          if (p < 1) requestAnimationFrame(tick);
        })(t0);
      });
    }, { threshold: 0.6 });
    counters.forEach(function (c) { countObs.observe(c); });
  }

  /* ---------- 10. ANIMATIONS AU SCROLL (GSAP) ---------- */
  var progressBar = $('#scroll-progress');

  if (hasGsap) {
    ScrollTrigger.create({
      start: 0, end: 'max',
      onUpdate: function (self) { progressBar.style.transform = 'scaleX(' + self.progress + ')'; }
    });
  } else {
    window.addEventListener('scroll', function () {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      progressBar.style.transform = 'scaleX(' + (max > 0 ? window.scrollY / max : 0) + ')';
    }, { passive: true });
  }

  if (hasGsap && !reduceMotion) {
    var mm = gsap.matchMedia();

    // Titres de section : du flou au net, lié au défilement (ordinateur)
    mm.add('(min-width: 900px)', function () {
      $$('.blur-title').forEach(function (title) {
        gsap.fromTo(title,
          { opacity: 0.12, y: 80, filter: 'blur(14px)' },
          { opacity: 1, y: 0, filter: 'blur(0px)', ease: 'none',
            scrollTrigger: { trigger: title, start: 'top 95%', end: 'top 58%', scrub: 0.6 } });
      });

      // Le contenu du hero s'éloigne doucement quand on descend
      gsap.to('.hero-text', {
        y: -70, opacity: 0.25, ease: 'none',
        scrollTrigger: { trigger: '#hero', start: 'top top', end: 'bottom top', scrub: true }
      });
      gsap.to('#hero-grid', {
        yPercent: 10, ease: 'none',
        scrollTrigger: { trigger: '#hero', start: 'top top', end: 'bottom top', scrub: true }
      });
    });

    // Sur mobile : même effet, mais joué une seule fois
    mm.add('(max-width: 899px)', function () {
      $$('.blur-title').forEach(function (title) {
        gsap.from(title, {
          opacity: 0, y: 40, filter: 'blur(10px)', duration: 1, ease: 'power3.out',
          scrollTrigger: { trigger: title, start: 'top 88%', once: true }
        });
      });
    });

    // Texte « À propos » qui s'allume mot par mot
    var statement = $('#statement');
    if (statement) {
      statement.innerHTML = statement.textContent.trim().split(/\s+/).map(function (w) {
        return '<span class="w">' + escapeHtml(w) + '</span>';
      }).join(' ');
      gsap.fromTo($$('.w', statement), { opacity: 0.16 }, {
        opacity: 1, stagger: 0.1, ease: 'none',
        scrollTrigger: { trigger: statement, start: 'top 82%', end: 'bottom 50%', scrub: true }
      });
    }

    // Halo du hero qui suit la souris avec retard
    if (finePointer) {
      var glow = $('#hero-glow');
      var hero = $('#hero');
      gsap.set(glow, { x: window.innerWidth * 0.68, y: window.innerHeight * 0.45 });
      var gx = gsap.quickTo(glow, 'x', { duration: 1.4, ease: 'power3.out' });
      var gy = gsap.quickTo(glow, 'y', { duration: 1.4, ease: 'power3.out' });
      hero.addEventListener('mousemove', function (e) {
        var r = hero.getBoundingClientRect();
        gx(e.clientX - r.left);
        gy(e.clientY - r.top);
      });
    }
  }

  /* ---------- 11. PROJETS HORIZONTAUX ---------- */
  // Sur grand écran, la section s'épingle et les projets défilent de côté.
  // Ailleurs, ils restent en liste verticale (aucune classe ajoutée).
  if (hasGsap && !reduceMotion) {
    mm.add('(min-width: 1024px)', function () {
      var hs = $('#hs');
      var track = $('#hs-track');
      var bar = $('#hs-progress');
      var current = $('#hs-current');
      var cards = $$('.pcard', track);
      hs.classList.add('is-horizontal');

      function distance() { return Math.max(0, track.scrollWidth - window.innerWidth); }

      var tween = gsap.to(track, {
        x: function () { return -distance(); },
        ease: 'none',
        scrollTrigger: {
          trigger: hs,
          start: 'top top',
          end: function () { return '+=' + distance(); },
          pin: true,
          scrub: 0.8,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onUpdate: function (self) {
            bar.style.transform = 'scaleX(' + self.progress + ')';
            // Le compteur indique la carte la plus proche du centre de l'écran
            var x = gsap.getProperty(track, 'x'), center = window.innerWidth / 2, best = 0, bestD = Infinity;
            cards.forEach(function (c, i) {
              var d = Math.abs(c.offsetLeft + c.offsetWidth / 2 + x - center);
              if (d < bestD) { bestD = d; best = i; }
            });
            current.textContent = '0' + (best + 1);
          }
        }
      });

      // Navigation au clavier : si un lien caché à droite reçoit le focus, on y défile
      function onFocus(e) {
        var item = e.target.closest('.pcard, .hs-end');
        var st = tween.scrollTrigger;
        if (!item || !st) return;
        hs.scrollLeft = 0;
        var ratio = clamp((item.offsetLeft - window.innerWidth * 0.1) / (distance() || 1), 0, 1);
        var y = st.start + ratio * (st.end - st.start);
        if (lenis) lenis.scrollTo(y, { immediate: true }); else window.scrollTo(0, y);
      }
      track.addEventListener('focusin', onFocus);

      return function () {
        track.removeEventListener('focusin', onFocus);
        hs.classList.remove('is-horizontal');
      };
    });
  }

  /* ---------- 12. FICHES PROJET ---------- */
  // Chaque fiche a une adresse (#projet-nom) : on peut la partager et
  // le bouton Retour du navigateur la referme.
  var pv = $('#pv');
  var curtain = $('#curtain');
  var pvClose = $('#pv-close');
  var crumb = $('#pv-crumb');
  var articles = $$('.pv-article', pv);
  var outside = [$('#main'), $('#nav'), $('.footer')];
  var currentProject = null, lastFocus = null, openedByClick = false, busy = false;
  var pending = false, savedScroll = 0;

  function projectFromHash() {
    var m = location.hash.match(/^#projet-([a-z0-9-]+)$/);
    return m ? m[1] : null;
  }
  function findArticle(id) {
    return articles.filter(function (a) { return a.getAttribute('data-project') === id; })[0] || null;
  }

  function showArticle(art) {
    articles.forEach(function (a) { a.hidden = a !== art; });
    var title = $('.pv-title', art);
    crumb.textContent = title.textContent;
    pv.setAttribute('aria-labelledby', title.id);
    pv.scrollTop = 0;
    currentProject = art.getAttribute('data-project');
  }

  function animateArticle(art) {
    if (!hasGsap || reduceMotion) return;
    gsap.from($$('.pv-head > *, .pv-media, .pv-facts > div', art), {
      y: 50, opacity: 0, duration: 1, stagger: 0.07, ease: 'power3.out', delay: 0.15, clearProps: 'transform,opacity'
    });
  }

  // Le rideau monte, on change le contenu derrière, puis il se retire
  function curtainSwap(swap, after) {
    if (!hasGsap || reduceMotion) { swap(); if (after) after(); return; }
    busy = true;
    gsap.timeline({
      onComplete: function () {
        busy = false;
        if (after) after();
        // Si l'adresse a changé pendant la transition, on se recale dessus
        if (pending) { pending = false; route(); }
      }
    })
      .set(curtain, { transformOrigin: '50% 100%' })
      .to(curtain, { scaleY: 1, duration: 0.55, ease: 'power4.inOut' })
      .add(swap)
      .set(curtain, { transformOrigin: '50% 0%' })
      .to(curtain, { scaleY: 0, duration: 0.65, ease: 'power4.inOut' }, '+=0.05');
  }

  function setOutsideInert(on) {
    outside.forEach(function (el) { if (el) el.inert = on; });
  }

  function openProject(id) {
    var art = findArticle(id);
    if (!art) return;
    if (busy) { pending = true; return; }
    if (!pv.hidden) {
      if (currentProject !== id) curtainSwap(function () { showArticle(art); animateArticle(art); });
      return;
    }
    lastFocus = document.activeElement;
    savedScroll = window.scrollY;
    curtainSwap(function () {
      pv.hidden = false;
      showArticle(art);
      setPageLocked(true);
      setOutsideInert(true);
      animateArticle(art);
    }, function () { pvClose.focus({ preventScroll: true }); });
  }

  function closeProject() {
    if (busy) { pending = true; return; }
    if (pv.hidden) return;
    curtainSwap(function () {
      pv.hidden = true;
      articles.forEach(function (a) { a.hidden = true; });
      currentProject = null;
      setOutsideInert(false);
      setPageLocked(false);
      // On revient exactement là où on était
      if (lenis) lenis.scrollTo(savedScroll, { immediate: true, force: true });
      else window.scrollTo(0, savedScroll);
    }, function () {
      if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
    });
  }

  function clearHash() {
    try { history.replaceState(null, '', location.pathname + location.search); }
    catch (err) { location.hash = ''; }
  }

  function route() {
    var id = projectFromHash();
    if (id) openProject(id); else closeProject();
  }
  window.addEventListener('hashchange', route);

  pvClose.addEventListener('click', function () {
    if (openedByClick) { openedByClick = false; history.back(); }
    else { clearHash(); closeProject(); }
  });

  // « Projet suivant » remplace la fiche sans empiler l'historique
  $$('.pv-next', pv).forEach(function (link) {
    link.addEventListener('click', function (e) {
      e.preventDefault();
      var hash = link.getAttribute('href');
      try { history.replaceState(null, '', hash); openProject(hash.replace('#projet-', '')); }
      catch (err) { location.replace(hash); }
    });
  });

  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (!pv.hidden) pvClose.click();
    else if (navToggle.getAttribute('aria-expanded') === 'true') setMenu(false);
  });

  /* ---------- 13. VIDÉOS ---------- */
  // Chargées seulement au clic (preload="none"). À la souris, un aperçu muet
  // se lance au survol ; le clic relance la vidéo depuis le début avec le son.
  var cardsVideo = $$('.motion-card');

  function resetCard(card) {
    var video = $('video', card);
    card.classList.remove('is-playing', 'is-preview');
    video.pause();
    video.controls = false;
    video.loop = false;
    video.load();                                    // réaffiche la miniature
  }

  cardsVideo.forEach(function (card) {
    var video = $('video', card);
    var button = $('.motion-play', card);
    var player = $('.motion-player', card);

    button.addEventListener('click', function () {
      cardsVideo.forEach(function (other) {
        if (other !== card && (other.classList.contains('is-playing') || other.classList.contains('is-preview'))) resetCard(other);
      });
      var wasPreview = card.classList.contains('is-preview');
      card.classList.remove('is-preview');
      card.classList.add('is-playing');
      video.loop = false;
      video.muted = false;
      video.controls = true;
      if (wasPreview) video.currentTime = 0;
      var p = video.play();
      if (p && p.catch) p.catch(function () {});
      video.focus();
    });

    video.addEventListener('ended', function () { if (!video.loop) resetCard(card); });

    if (finePointer && !reduceMotion) {
      player.addEventListener('mouseenter', function () {
        if (card.classList.contains('is-playing')) return;
        card.classList.add('is-preview');
        video.muted = true;
        video.loop = true;
        var p = video.play();
        if (p && p.catch) p.catch(function () {});
      });
      player.addEventListener('mouseleave', function () {
        if (!card.classList.contains('is-preview')) return;
        card.classList.remove('is-preview');
        video.pause();
        video.currentTime = 0;
      });
    }
  });

  /* ---------- 14. CONTACT WHATSAPP ---------- */
  // Le lien se met à jour à chaque frappe : un clic ouvre WhatsApp avec le message prêt.
  var waName = $('#wa-name');
  var waMsg = $('#wa-msg');
  var waSend = $('#wa-send');
  function updateWhatsApp() {
    var name = waName.value.trim();
    var msg = waMsg.value.trim();
    var text = '';
    if (name || msg) {
      text = (msg || 'Bonjour Youssouph, je vous contacte depuis votre portfolio.') + (name ? '\n\n' + name : '');
    }
    waSend.href = 'https://wa.me/221783507838' + (text ? '?text=' + encodeURIComponent(text) : '');
  }
  if (waName && waMsg && waSend) {
    waName.addEventListener('input', updateWhatsApp);
    waMsg.addEventListener('input', updateWhatsApp);
  }

  /* ---------- 15. PRÉCHARGEUR ET DÉMARRAGE ---------- */
  var introStarted = false;

  function startIntro() {
    if (introStarted) return;
    introStarted = true;

    $$('.hero-in').forEach(function (el, i) { el.style.setProperty('--d', (i * 0.12) + 's'); });
    var letters = $$('.name-letter');

    if (reduceMotion) {
      letters.forEach(function (l) { l.classList.add('visible'); });
      document.body.classList.add('is-intro-done');
    } else {
      // Le nom s'écrit lettre par lettre, puis le reste du hero arrive
      letters.forEach(function (l, i) {
        setTimeout(function () { l.classList.add('visible'); }, 80 + i * 55);
      });
      setTimeout(function () { document.body.classList.add('is-intro-done'); }, 80 + letters.length * 55 + 120);
      badge.drop();
    }
    startTyping();
    if (projectFromHash()) route();
  }

  var loader = $('#loader');
  var seen = false;
  try { seen = sessionStorage.getItem('yw-seen') === '1'; } catch (err) {}

  if (!loader || seen || reduceMotion || !hasGsap) {
    if (loader) loader.classList.add('is-done');
    startIntro();
  } else {
    try { sessionStorage.setItem('yw-seen', '1'); } catch (err) {}
    setPageLocked(true);

    // Le compteur suit le vrai chargement (photo et polices), avec une durée minimale
    var num = $('#loader-num');
    var lbar = $('#loader-bar');
    var heroImgs = $$('#hero img');
    var total = heroImgs.length + 1, done = 0, shown = 0, t0 = performance.now();
    function oneDone() { done = Math.min(total, done + 1); }
    heroImgs.forEach(function (img) {
      if (img.complete) oneDone();
      else { img.addEventListener('load', oneDone, { once: true }); img.addEventListener('error', oneDone, { once: true }); }
    });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(oneDone, oneDone); else oneDone();
    setTimeout(function () { done = total; }, 4000);           // jamais plus de 4 secondes

    var loaderTick = function () {
      var target = Math.min(done / total, Math.min(1, (performance.now() - t0) / 1500)) * 100;
      shown += (target - shown) * 0.1;
      if (target === 100 && shown > 99.4) shown = 100;
      num.textContent = Math.round(shown);
      lbar.style.transform = 'scaleX(' + (shown / 100) + ')';
      if (shown === 100) {
        gsap.ticker.remove(loaderTick);
        gsap.timeline({ onComplete: function () { loader.classList.add('is-done'); setPageLocked(false); } })
          .to('.loader-inner', { y: -30, opacity: 0, duration: 0.45, ease: 'power2.in' }, 0.15)
          .to(loader, { yPercent: -100, duration: 0.9, ease: 'power4.inOut' }, 0.45)
          .add(startIntro, 0.8);
      }
    };
    gsap.ticker.add(loaderTick);
  }

  // Les positions sont recalculées une fois tout chargé (images, polices)
  window.addEventListener('load', function () {
    if (hasGsap) ScrollTrigger.refresh();
    if (activeLink) moveIndicator(activeLink);
  });
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () {
      if (hasGsap) ScrollTrigger.refresh();
      if (activeLink) moveIndicator(activeLink);
    });
  }
})();
