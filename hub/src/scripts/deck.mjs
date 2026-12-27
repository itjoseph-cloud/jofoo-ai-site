// The hub deck: throw, flip, shuffle by topic, or lay every card out.
import gsap from 'gsap';
import Draggable from 'gsap/Draggable';
import InertiaPlugin from 'gsap/InertiaPlugin';
gsap.registerPlugin(Draggable, InertiaPlugin);
gsap.ticker.lagSmoothing(0); // slow phones finish the deal on time instead of stretching it

export function mountDeck(root) {
  const $ = (s, el = root) => el.querySelector(s);
  const moves = !matchMedia('(prefers-reduced-motion:reduce)').matches, fine = matchMedia('(pointer:fine)').matches;
  const table = $('.table'), zone = $('.deck-zone'), stage = $('.deck'), live = $('[data-live]'), open = $('[data-open]'), spreader = $('.spreader');
  const all = [...stage.querySelectorAll('.pc')], drags = new Map(), rtl = document.dir === 'rtl', side = rtl ? 1 : -1;
  const tilt = new Map(all.map((el, i) => [el, i * 5 % 7 - 3]));
  let order = [...all], spread = !moves, first = true, dragged = 0, before = new Set(all), nudge, riffle;
  const shown = () => order.filter(el => !el.hidden);

  const turn = (el, yes, focus) => {
    const front = $('.front', el), back = $('.back', el);
    el.classList.toggle('flipped', yes); front.setAttribute('aria-expanded', yes); front.inert = yes; back.inert = !yes;
    if (focus) (yes ? $('.btn', back) : front).focus({preventScroll: true});
  };
  const flip = (el, focus) => turn(el, !el.classList.contains('flipped'), focus);
  function pose(i, n) {
    const el = shown()[i], cw = el.offsetWidth, ch = el.offsetHeight, phone = innerWidth < 640;
    if (spread) {
      const gap = phone ? 12 : 30, cols = Math.max(1, Math.floor((stage.clientWidth + gap) / (cw + gap) + .03));
      return {x: (i % cols - (Math.min(cols, n) - 1) / 2) * (cw + gap) * -side, y: Math.floor(i / cols) * (ch + gap), rotation: tilt.get(el) * (phone ? .4 : 1), scale: 1};
    }
    const R = cw * 2.263, k = Math.ceil(i / 2), s = i % 2 ? 1 : -1;
    const reach = Math.asin(Math.min(.9, Math.max(.1, (stage.clientWidth / 2 + 10 - cw * .5) / (R + cw * .73)))) * 57.3 - 1.5;
    const step = phone ? 2 : Math.min(9, Math.min(21, reach) / Math.max(1, Math.ceil((n - 1) / 2))), a = k * s * step * Math.PI / 180;
    return {x: R * Math.sin(a), y: R * (1 - Math.cos(a)) + k * 1.5, rotation: k * s * step, scale: 1 - k * .012};
  }
  function dress() { // state that must be right at once, whatever the animation is doing
    const v = shown();
    zone.hidden = !v.length;
    v.forEach((el, i) => {
      const top = !i && !spread;
      el.classList.toggle('top', top); el.inert = !spread && !top;
      if (!spread && !top) turn(el, false);
      if (!el._fly) el.style.zIndex = spread ? 1 : 100 - i;
      el.style.setProperty('--s', spread ? 0 : (i % 2 ? 1 : -1) * Math.ceil(i / 2));
      drags.get(el)?.[top ? 'enable' : 'disable']();
    });
    if (v[0]) open.href = $('.btn', v[0]).href;
  }
  function layout({now = !moves, stagger = 0} = {}) {
    dress();
    const v = shown(), rows = spread && v.length ? pose(v.length - 1, v.length).y + v[0].offsetHeight + 30 : 0;
    stage.style.height = rows ? rows + 'px' : '';
    v.forEach((el, i) => { if (!el._fly) gsap.to(el, {...pose(i, v.length), duration: now ? 0 : .85, delay: now ? 0 : stagger * i, ease: i ? 'back.out(1.5)' : 'elastic.out(1,.62)', overwrite: true}); });
  }
  const say = () => { live.textContent = $('strong', shown()[0]).textContent; };
  const ground = el => { if (el._fly) { gsap.killTweensOf(el); el._fly = false; } };
  const calm = () => { nudge?.kill(); nudge = null; };
  const tuck = el => {
    el._fly = false;
    const v = shown(), i = v.indexOf(el); if (i < 0) return;
    el.style.zIndex = spread ? 1 : 100 - i;
    gsap.to(el, {...pose(i, v.length), duration: .6, ease: 'back.out(1.3)', overwrite: true});
  };
  function next(vel) {
    const v = shown(); if (v.length < 2) return layout(); // a dragged lone card must go back
    const el = v[0], x = gsap.getProperty(el, 'x'), dir = vel ? Math.sign(x + vel.x * .12) || side : side;
    ground(el); turn(el, false);
    order.splice(order.indexOf(el), 1); order.push(el);
    if (!moves) return layout();
    el._fly = true; el.style.zIndex = 200;
    layout();
    const speed = vel ? Math.abs(vel.x) : 0, far = dir * Math.max(el.offsetWidth * 1.12, Math.min(innerWidth * .62, Math.abs(x) + speed * .22)), done = {onComplete: tuck, onCompleteParams: [el], overwrite: true};
    if (vel) gsap.to(el, {inertia: {duration: {min: .22, max: .55}, x: {velocity: vel.x, end: far}, y: {velocity: vel.y}, rotation: {velocity: vel.x * .05, end: dir * Math.min(46, 14 + speed * .012)}}, ...done});
    else gsap.to(el, {x: far, y: -30, rotation: dir * 16, duration: .3, ease: 'power3.out', ...done});
  }
  function prev() {
    const v = shown(); if (v.length < 2) return;
    const el = v.at(-1); ground(el); order.splice(order.indexOf(el), 1); order.unshift(el);
    if (!moves) return layout();
    el._fly = true; el.style.zIndex = 0; layout();
    gsap.to(el, {x: -side * el.offsetWidth * 1.12, y: -20, rotation: -side * 14, scale: 1, duration: .24, ease: 'power2.out', overwrite: true, onComplete() { el._fly = false; layout(); }});
  }
  const label = () => { root.classList.toggle('spread', spread); spreader.setAttribute('aria-pressed', spread); spreader.textContent = spread ? spreader.dataset.stack : spreader.dataset.spread; };

  root.classList.add('live'); label();
  all.forEach(el => {
    // Without this script the card front is a plain link to the guide; here it flips the card.
    $('.front', el).setAttribute('role', 'button'); turn(el, false);
    if (!moves) return;
    InertiaPlugin.track(el, 'x,y');
    drags.set(el, Draggable.create(el, {
      type: fine ? 'x,y' : 'x', dragClickables: true, zIndexBoost: false, minimumMovement: 6, cursor: 'grab', activeCursor: 'grabbing',
      onPress() { calm(); ground(el); gsap.killTweensOf(el); },
      onDrag() { dragged = performance.now(); gsap.set(el, {rotation: this.x * .055, scale: 1.03}); },
      onRelease() { if (!dragged || performance.now() - dragged > 400) layout(); },
      onDragEnd() {
        dragged = performance.now();
        const vel = {x: InertiaPlugin.getVelocity(el, 'x'), y: InertiaPlugin.getVelocity(el, 'y')};
        if (Math.abs(this.x) > el.offsetWidth * .34 || Math.abs(vel.x) > 550) { next(vel); say(); } else layout();
      }
    })[0]);
  });

  // a drag that starts on a link must not follow it
  stage.addEventListener('click', e => { if (performance.now() - dragged < 250) { e.preventDefault(); e.stopPropagation(); } }, true);
  stage.addEventListener('dragstart', e => e.preventDefault());
  stage.addEventListener('click', e => {
    const el = e.target.closest('.pc');
    if (!el || e.target.closest('.btn') || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault(); flip(el, !e.detail);
  });
  stage.addEventListener('keydown', e => { if (e.key === ' ' && e.target.matches('.front')) { e.preventDefault(); flip(e.target.closest('.pc'), true); } });
  root.addEventListener('click', e => {
    const action = e.target.closest('[data-deck]')?.dataset.deck; if (!action) return;
    calm();
    if (action === 'next') { next(); say(); }
    if (action === 'prev') { prev(); say(); }
    if (action === 'flip') flip(shown()[0]);
    if (action === 'spread') {
      const was = stage.getBoundingClientRect();
      spread = !spread; all.forEach(el => { ground(el); turn(el, false); }); label();
      const now = stage.getBoundingClientRect();
      if (moves) gsap.set(all, {x: `+=${was.left + was.width / 2 - now.left - now.width / 2}`, y: `+=${was.top - now.top}`});
      layout({stagger: .03});
      (spread ? $('.suits') : root).scrollIntoView({behavior: moves ? 'smooth' : 'auto', block: 'start'});
    }
  });
  zone.addEventListener('keydown', e => {
    if (spread || !/^Arrow(Left|Right)$/.test(e.key)) return;
    e.preventDefault(); calm();
    const inCard = stage.contains(document.activeElement);
    (e.key === 'ArrowRight') !== rtl ? next() : prev(); say();
    if (inCard) $('.front', shown()[0]).focus({preventScroll: true});
  });
  let width = innerWidth;
  addEventListener('resize', () => { if (innerWidth !== width || spread) { width = innerWidth; layout({now: true}); } });
  new IntersectionObserver(([e]) => table.classList.toggle('off', !e.isIntersecting)).observe(table);

  if (moves && fine) { // the deck leans after the pointer
    const rx = gsap.quickTo(stage, 'rotationX', {duration: .7, ease: 'power3'}), ry = gsap.quickTo(stage, 'rotationY', {duration: .7, ease: 'power3'});
    gsap.set(stage, {transformPerspective: 1100});
    table.addEventListener('pointermove', e => { const on = spread ? 0 : 1; ry((e.clientX / innerWidth - .5) * 16 * on); rx((.5 - e.clientY / innerHeight) * 10 * on); });
  }

  return {
    // Call after the topic filter changes which cards are hidden.
    refresh() {
      const v = shown(), gone = all.filter(el => el.hidden && before.has(el)), fresh = v.filter(el => !before.has(el));
      before = new Set(v); all.forEach(el => turn(el, false)); calm();
      if (!moves) return layout();
      if (first) { // the opening deal
        first = false; dress();
        v.forEach((el, i) => {
          const s = i % 2 ? 1 : -1;
          gsap.fromTo(el, {x: s * innerWidth * .12, y: innerHeight * .95, rotation: s * 150, scale: .9}, {...pose(i, v.length), duration: i ? .75 : 1.1, delay: .1 + (v.length - 1 - i) * .065, ease: i ? 'back.out(1.25)' : 'elastic.out(1,.7)'});
        });
        if (v[0]) nudge = gsap.timeline({delay: 3.4, repeat: 2, repeatDelay: 5}).to(v[0], {x: side * 46, rotation: side * 6, duration: .35, ease: 'power2.out'}).to(v[0], {x: 0, rotation: 0, duration: .9, ease: 'elastic.out(1,.45)'});
        return;
      }
      all.forEach(ground);
      gone.forEach((el, i) => { // the cards are hidden at once; ghosts carry the exit
        const ghost = el.cloneNode(true), s = i % 2 ? 1 : -1;
        ghost.hidden = false; ghost.removeAttribute('data-guide-card'); ghost.setAttribute('aria-hidden', 'true'); ghost.inert = true; ghost.className = 'pc ghost'; stage.append(ghost);
        gsap.to(ghost, {x: `+=${s * innerWidth * .5}`, y: `+=${innerHeight * .5}`, rotation: s * 120, duration: .6, delay: i * .015, ease: 'power2.in', onComplete: () => ghost.remove()});
      });
      dress();
      fresh.forEach((el, i) => { const s = i % 2 ? 1 : -1; gsap.set(el, {x: s * el.offsetWidth * 1.6, y: innerHeight * .6, rotation: s * 90, scale: 1}); });
      clearTimeout(riffle);
      if (spread) return layout({stagger: .035});
      // riffle: split left and right, then snap into the new fan
      v.forEach((el, i) => { const s = i % 2 ? 1 : -1; gsap.to(el, {x: s * el.offsetWidth * .56, y: i * -3, rotation: s * 7, duration: .26, delay: i * .012, ease: 'power3.out', overwrite: true}); });
      riffle = setTimeout(() => layout({stagger: .035}), 330);
    },
    // Bring the cards a search found to the front; an empty list clears the search.
    find(found) {
      all.forEach(el => el.classList.toggle('miss', found.length > 0 && !found.includes(el)));
      if (!found.length) return;
      const rank = el => found.indexOf(el) + 1 || Infinity;
      calm(); order.sort((a, b) => Math.sign(rank(a) - rank(b)) || 0); layout({stagger: .02}); // || 0: Infinity - Infinity is NaN
    }
  };
}
