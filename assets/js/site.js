/* Gentle Harbor Home Care — mobile navigation toggle.
   Progressive enhancement: nav is visible by default at >=60rem via CSS,
   and this only manages the collapsed state on small screens. */
(function () {
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('site-nav');
  if (!toggle || !nav) return;

  toggle.hidden = false;
  toggle.setAttribute('aria-expanded', 'false');

  toggle.addEventListener('click', function () {
    var open = nav.getAttribute('data-open') === 'true';
    nav.setAttribute('data-open', open ? 'false' : 'true');
    toggle.setAttribute('aria-expanded', open ? 'false' : 'true');
  });
})();

/* Gentle Harbor Home Care — four-question check on the get-paid page.

   Everything happens in the visitor's browser. Answers are never submitted,
   transmitted, or persisted: there is no fetch, no form action, and no use of
   localStorage, sessionStorage, or cookies anywhere in this block. Reloading the
   page discards the answers entirely.

   The nav buttons ship hidden and are revealed here, so they can never appear
   without the code that drives them. With JavaScript off, a <noscript> rule on the
   page hides the card entirely and offers the phone number instead. */
(function () {
  var root = document.querySelector('[data-quiz]');
  if (!root) return;

  var toArray = function (list) { return Array.prototype.slice.call(list); };

  var steps = toArray(root.querySelectorAll('[data-step]'));
  var dots = toArray(root.querySelectorAll('[data-dot]'));
  var variants = toArray(root.querySelectorAll('[data-variant]'));
  var count = root.querySelector('[data-count]');
  var hint = root.querySelector('[data-hint]');
  var nav = root.querySelector('[data-nav]');
  var prev = root.querySelector('[data-prev]');
  var next = root.querySelector('[data-next]');
  var result = root.querySelector('[data-result]');
  var ctaBoth = root.querySelector('[data-cta-both]');
  var ctaEmail = root.querySelector('[data-cta-email]');
  var restart = root.querySelector('[data-restart]');

  if (!steps.length || !count || !hint || !nav || !prev || !next || !result) return;

  var total = steps.length;
  var at = 0;
  var advanceTimer = null;
  var swapTimer = null;

  /* Step transition timing.

     The question leaving starts PRE_ROLL after the tap — inside the old advance
     window rather than after it — so the step still turns over at PRE_ROLL +
     STEP_OUT = 300ms, exactly as it did before this was added. The only time
     added to the interaction is the arriving question. */
  var STEP_OUT = 200;
  var STEP_IN = 250;
  var PRE_ROLL = 100;
  var ADVANCE_DELAY = PRE_ROLL + STEP_OUT; // 300ms, unchanged

  var quietMotion = !!(window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  nav.hidden = false;

  function cancelAdvance() {
    if (advanceTimer !== null) {
      window.clearTimeout(advanceTimer);
      advanceTimer = null;
    }
  }

  function cancelSwap() {
    if (swapTimer !== null) {
      window.clearTimeout(swapTimer);
      swapTimer = null;
    }
  }

  /* Hold the card at its current height while one question is replaced by
     another, so nothing below it moves during the swap. */
  function lockHeight() { root.style.minHeight = root.offsetHeight + 'px'; }
  function releaseHeight() { root.style.minHeight = ''; }

  function focusStep(i) {
    var box = steps[i].querySelector('.quiz-fieldset');
    if (box) box.focus();
  }

  var MOVING = ['is-leaving', 'is-leaving-back', 'is-entering', 'is-entering-back'];
  function clearMotion() {
    steps.forEach(function (step) {
      MOVING.forEach(function (c) { step.classList.remove(c); });
    });
  }

  /* The current question slides out, then `done` runs. */
  function leave(back, done) {
    if (quietMotion) { done(); return; }
    var from = steps[at];
    lockHeight();
    from.classList.add(back ? 'is-leaving-back' : 'is-leaving');
    swapTimer = window.setTimeout(function () {
      swapTimer = null;
      from.classList.remove('is-leaving', 'is-leaving-back');
      done();
    }, STEP_OUT);
  }

  /* The new question slides in. Focus follows only once it is in place. */
  function enter(i, back, moveFocus) {
    if (quietMotion) {
      releaseHeight();
      if (moveFocus) focusStep(i);
      return;
    }
    var to = steps[i];
    to.classList.add(back ? 'is-entering-back' : 'is-entering');
    swapTimer = window.setTimeout(function () {
      swapTimer = null;
      to.classList.remove('is-entering', 'is-entering-back');
      releaseHeight();
      if (moveFocus) focusStep(i);
    }, STEP_IN);
  }

  function transitionTo(i, back, moveFocus) {
    cancelSwap();
    leave(back, function () {
      showStep(i, false);
      enter(i, back, moveFocus);
    });
  }

  function answerAt(i) {
    var picked = steps[i].querySelector('input:checked');
    return picked ? picked.value : null;
  }

  function answers() {
    return steps.map(function (_, i) { return answerAt(i); });
  }

  /* Order matters: the most limiting answer wins, so someone outside the service
     area is told that rather than being told they may qualify. */
  function verdict(a) {
    if (a[3] === 'no') return 'county';
    if (a[1] === 'no') return 'facility';
    if (a[0] === 'no') return 'noneed';
    if (a[2] === 'no') return 'medicaid';
    if (a.indexOf('unsure') !== -1) return 'unsure';
    return 'yes';
  }

  function showStep(i, moveFocus) {
    cancelAdvance();
    clearMotion();
    at = i;
    result.hidden = true;
    hint.hidden = true;

    steps.forEach(function (step, n) { step.hidden = n !== i; });
    dots.forEach(function (dot, n) {
      dot.setAttribute('data-state', n === i ? 'current' : (n < i ? 'done' : 'todo'));
    });

    count.textContent = 'Question ' + (i + 1) + ' of ' + total;
    prev.hidden = i === 0;
    next.hidden = false;
    next.textContent = i === total - 1 ? 'See what this means' : 'Next';

    if (moveFocus) focusStep(i);
  }

  function showResult() {
    cancelAdvance();
    var name = verdict(answers());

    variants.forEach(function (v) {
      v.hidden = v.getAttribute('data-variant') !== name;
    });
    if (ctaBoth) ctaBoth.hidden = name === 'county';
    if (ctaEmail) ctaEmail.hidden = name !== 'county';

    steps.forEach(function (step) { step.hidden = true; });
    dots.forEach(function (dot) { dot.setAttribute('data-state', 'done'); });
    count.textContent = 'What this suggests';
    hint.hidden = true;
    next.hidden = true;
    prev.hidden = false;
    result.hidden = false;

    var heading = result.querySelector('[data-variant]:not([hidden]) h3');
    if (heading) heading.focus();
  }

  function advance() {
    cancelAdvance();
    if (!answerAt(at)) {
      hint.hidden = false;
      var box = steps[at].querySelector('.quiz-fieldset');
      if (box) box.focus();
      return;
    }
    if (at === total - 1) {
      // the last question leaves, then the result card plays its own entrance
      cancelSwap();
      leave(false, function () { showResult(); releaseHeight(); });
    } else {
      transitionTo(at + 1, false, true);
    }
  }

  next.addEventListener('click', advance);

  prev.addEventListener('click', function () {
    cancelAdvance();
    cancelSwap();
    releaseHeight();
    if (!result.hidden) {
      // coming back from the result there is no question to slide out
      showStep(total - 1, false);
      enter(total - 1, true, true);
    } else if (at > 0) {
      transitionTo(at - 1, true, true);
    }
  });

  /* Auto-advance, but only when the answer was chosen with a pointer.

     Arrow keys move through a radio group and fire `change` on every stop, so
     auto-advancing on `change` alone would skip a keyboard user past the options
     they were still reading. Tracking the pointer gesture keeps the two apart:
     tap or click advances itself, arrow keys only select, and Enter advances
     deliberately. */
  var pickedByPointer = false;

  function notePointer(event) {
    pickedByPointer = !!(event.target && event.target.closest &&
                         event.target.closest('.quiz-option'));
  }
  root.addEventListener('mousedown', notePointer);
  root.addEventListener('touchstart', notePointer, { passive: true });

  root.addEventListener('keydown', function (event) {
    pickedByPointer = false;
    if (event.key !== 'Enter' || !event.target || event.target.type !== 'radio') return;
    event.preventDefault(); // no form to submit; Enter means "go on"
    advance();
  });

  root.addEventListener('change', function (event) {
    if (!event.target || event.target.type !== 'radio') return;
    hint.hidden = true;
    if (!pickedByPointer) return;
    pickedByPointer = false;
    cancelAdvance();
    advanceTimer = window.setTimeout(function () {
      advanceTimer = null;
      advance();
    }, PRE_ROLL);
  });

  if (restart) {
    restart.addEventListener('click', function () {
      cancelAdvance();
      cancelSwap();
      releaseHeight();
      toArray(root.querySelectorAll('input[type="radio"]')).forEach(function (input) {
        input.checked = false;
      });
      pickedByPointer = false;
      showStep(0, true);
    });
  }

  showStep(0, false);
})();

/* Gentle Harbor Home Care — scroll reveal.

   The page ships visible. This only hides anything after it has confirmed it can
   put it back: IntersectionObserver present, and the visitor has not asked for
   reduced motion. If either check fails, nothing is touched and the page behaves
   exactly as it did before.

   Anything already on screen when the script runs is marked revealed before the
   hiding rule is switched on, so the hero and anything else above the fold never
   animates and never flashes.

   Motion is opacity and transform only — neither affects layout, so nothing
   shifts as elements appear. Each element reveals once and is then unobserved,
   so scrolling back up does not replay it. */
(function () {
  var root = document.documentElement;

  if (!('IntersectionObserver' in window)) return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var main = document.getElementById('main');
  if (!main) return;

  var toArray = function (list) { return Array.prototype.slice.call(list); };

  var STAGGER = 70;    // ms between neighbours in the same group
  var MAX_STEPS = 5;   // beyond this the later ones stop waiting longer

  var targets = [];
  toArray(main.querySelectorAll(':scope > section')).forEach(function (section) {
    // The hero is above the fold on every page; it is never part of this.
    if (section.classList.contains('hero')) return;

    toArray(section.querySelectorAll(':scope > .wrap > *')).forEach(function (block) {
      // A grid of cards comes in card by card; anything else arrives as one piece.
      var group = block.matches('.card-grid, .steps, .media-row')
        ? toArray(block.children)
        : [block];

      group.forEach(function (el, i) {
        el.setAttribute('data-reveal', '');
        if (group.length > 1) {
          el.style.setProperty('--reveal-delay', Math.min(i, MAX_STEPS) * STAGGER + 'ms');
        }
        targets.push(el);
      });
    });
  });

  if (!targets.length) return;

  var viewport = window.innerHeight || root.clientHeight;
  targets.forEach(function (el) {
    if (el.getBoundingClientRect().top < viewport) el.classList.add('is-revealed');
  });

  root.classList.add('js-reveal');

  var observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-revealed');
      observer.unobserve(entry.target);
    });
  }, { rootMargin: '0px 0px -60px 0px', threshold: 0 });

  targets.forEach(function (el) {
    if (!el.classList.contains('is-revealed')) observer.observe(el);
  });
})();
