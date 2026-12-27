// Guide page: reading progress, contents highlight, and steps that stack like cards.
import gsap from 'gsap';
import Draggable from 'gsap/Draggable';
import ScrollTrigger from 'gsap/ScrollTrigger';
gsap.registerPlugin(Draggable, ScrollTrigger);

const page = document.querySelector('.guide-page'), $$ = (s, el = page) => [...el.querySelectorAll(s)];
const moves = !matchMedia('(prefers-reduced-motion:reduce)').matches;

const bar = document.querySelector('.progress'), heads = $$('[data-guide-heading]'), links = $$('.toc a');
function spy() {
  const max = document.documentElement.scrollHeight - innerHeight;
  bar.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
  const at = Math.max(0, heads.findLastIndex(h => h.getBoundingClientRect().top < innerHeight * .35));
  links.forEach((a, i) => a.classList.toggle('on', i === at));
}
addEventListener('scroll', spy, {passive: true}); spy();

if (moves) {
  const lists = $$('.steps'), items = ol => $$(':scope > li', ol), s = document.dir === 'rtl' ? -1 : 1;
  lists.forEach(ol => items(ol).forEach((li, i) => li.style.setProperty('--i', i)));
  // a step taller than the space under the header must scroll normally, or its end could not be read
  const fit = () => lists.forEach(ol => ol.classList.toggle('stacked', items(ol).every((li, i) => li.offsetHeight < innerHeight - 160 - i * 12)));
  const sizes = new ResizeObserver(fit); lists.forEach(ol => sizes.observe(ol)); fit(); addEventListener('resize', fit);

  const solo = page.querySelector('.solo');
  gsap.from(solo, {y: -innerHeight * .8, rotation: s * 50, duration: 1.2, ease: 'elastic.out(1,.75)'});
  gsap.to('.g-card', {yPercent: 34, rotation: s * 14, ease: 'none', scrollTrigger: {trigger: '.g-head', start: 'top top', end: 'bottom top', scrub: .6}});
  lists.forEach(ol => items(ol).forEach((el, i, li) => {
    gsap.fromTo(el, {rotation: s * (i % 2 ? -5 : 5)}, {rotation: 0, ease: 'none', scrollTrigger: {trigger: el, start: 'top bottom', end: 'top 45%', scrub: .5}});
    if (li[i + 1]) gsap.fromTo(el, {scale: 1}, {scale: .93, ease: 'none', immediateRender: false, scrollTrigger: {trigger: li[i + 1], start: 'top 70%', end: 'top 15%', scrub: .5}});
  }));
  $$('.infographic').forEach(figure => { const li = $$('li', figure); gsap.from(li, {x: i => (li.length / 2 - i) * 46 * s, y: 70, rotation: i => (i - li.length / 2) * 7 * s, duration: .9, stagger: .06, ease: 'back.out(1.5)', scrollTrigger: {trigger: figure, start: 'top 82%'}}); });
  $$('.prompt,.callout:not(.summary),.g-body .guide').forEach((el, i) => gsap.from(el, {y: 46, rotation: i % 2 ? 2.5 : -2.5, duration: .8, ease: 'back.out(1.8)', clearProps: 'transform', scrollTrigger: {trigger: el, start: 'top 90%'}}));
  Draggable.create(solo, {type: matchMedia('(pointer:fine)').matches ? 'x,y' : 'x', onDrag() { gsap.set(solo, {rotation: this.x * .06}); }, onDragEnd() { gsap.to(solo, {x: 0, y: 0, rotation: 0, duration: 1.1, ease: 'elastic.out(1,.5)'}); }});
  document.fonts.ready.then(() => ScrollTrigger.refresh());
}
