// Generative ocean artwork: the pillar picks the motif, the guide slug seeds the composition.
import type {pillars} from './pillars';
type Random = (from?:number, to?:number) => number;
const seeded = (text:string):Random => {
  let h = 2166136261;
  for (const char of text) h = Math.imul(h ^ char.charCodeAt(0), 16777619);
  return (a = 0, b = 1) => { h = Math.imul(h ^ h >>> 15, 2246822507) + 0x9e3779b9 | 0; return a + ((h ^ h >>> 13) >>> 0) / 4294967296 * (b - a); };
};
const c = (token:string) => `var(--${token})`, f = (n:number) => n.toFixed(1);
const wave = (y:number, amp:number, len:number, fill:string, dur:number) => `<path class="m-tide" style="--len:${-len}px;--d:${dur}s" fill="${c(fill)}" d="M-20 ${f(y)}q${len / 4} ${-amp} ${len / 2} 0${`t${len / 2} 0`.repeat(Math.ceil(700 / len) * 2)}V320H-20z"/>`;
const motifs:Record<keyof typeof pillars, (r:Random) => string> = {
  // a pack is a shoal
  'prompt-packs'(r) {
    let out = ''; const odd = Math.floor(r(3, 8));
    for (let i = 0; i < 12; i++) {
      const s = i === odd ? 2.1 : r(.8, 1.35), x = 40 + (i % 4) * 72 + r(-14, 14) + (Math.floor(i / 4) % 2) * 22, y = 48 + Math.floor(i / 4) * 78 + r(-14, 14);
      out += `<g transform="translate(${f(x)} ${f(y)}) scale(${f(s)}) rotate(${f(r(-10, 10))})"><g class="m-swim" style="--w:${f(-r(0, 3))}s" fill="${c(i === odd ? 'white' : r() > .5 ? 'ocean-900' : 'ocean-700')}"><path d="M-26 0Q-4-19 18 0Q-4 19-26 0z"/><path d="M12 0l16-12q-5 12 0 24z"/><circle cx="-14" cy="-3" r="2.4" fill="${c(i === odd ? 'navy-950' : 'white')}"/></g></g>`;
    }
    return out;
  },
  // a problem going round in circles
  'fix-it'(r) {
    const x = f(r(110, 190)), y = f(r(105, 165)); let out = '';
    for (let i = 0; i < 7; i++) {
      const R = 26 + i * 25, C = 6.283 * R, gap = r(.12, .4);
      out += `<g transform="translate(${x} ${y})"><circle class="m-spin" style="--d:${f(r(7, 13) + i * 2)}s;--dir:${i % 2 ? 'reverse' : 'normal'};--a:${f(r(0, 360))}deg" r="${R}" fill="none" stroke="${c(['ocean-400', 'ocean-500', 'white', 'ocean-600'][Math.floor(r(0, 4))])}" stroke-width="${f(r(7, 15))}" stroke-linecap="round" stroke-dasharray="${f(C * (1 - gap))} ${f(C * gap)}"/></g>`;
    }
    return out + `<circle cx="${x}" cy="${y}" r="9" fill="${c('white')}"/>`;
  },
  // time and tide
  'save-time'(r) {
    const x = f(r(90, 210)), R = r(48, 64);
    return `<circle class="m-pulse" cx="${x}" cy="104" r="${f(R + 34)}" fill="${c('ocean-400')}"/><circle cx="${x}" cy="104" r="${f(R)}" fill="${c('white')}"/>` + wave(r(150, 168), 26, 200, 'ocean-600', 9) + wave(r(188, 202), 22, 160, 'ocean-700', 7) + wave(226, 18, 140, 'navy-900', 5);
  },
  // a reef: many branches, pick one
  tools(r) {
    const branch = (x:number, y:number, a:number, len:number, depth:number):string => {
      const nx = x + Math.sin(a) * len, ny = y - Math.cos(a) * len;
      let p = `M${f(x)} ${f(y)}L${f(nx)} ${f(ny)}`;
      if (depth) for (const k of [-1, 1]) p += branch(nx, ny, a + k * r(.25, .62), len * r(.68, .85), depth - 1);
      return p;
    };
    return ([[52, 'ocean-500', 60], [248, 'ocean-600', 62], [150, 'ocean-900', 78]] as const).map(([x, col, len], i) => `<g class="m-sway" style="--w:${-i * 1.3}s"><path fill="none" stroke="${c(col)}" stroke-width="${i === 2 ? 13 : 10}" stroke-linecap="round" stroke-linejoin="round" d="${branch(x + r(-10, 10), 280, r(-.1, .1), len, 4)}"/></g>`).join('');
  },
  // quick ideas, rising
  'in-a-minute'(r) {
    let out = '';
    for (let i = 0; i < 17; i++) {
      const R = i < 3 ? r(34, 56) : r(6, 24), x = r(10, 290), y = r(20, 260), col = c(['white', 'ocean-300', 'ocean-500', 'ocean-400'][i % 4]);
      out += `<g transform="translate(${f(x)} ${f(y)})"><g class="m-rise" style="--w:${f(-r(0, 6))}s;--d:${f(r(4, 8))}s"><circle r="${f(R)}" fill="${i % 3 ? col : 'none'}" stroke="${col}" stroke-width="6"/><path d="M${f(-R * .5)} ${f(-R * .1)}A${f(R * .5)} ${f(R * .5)} 0 0 1 ${f(-R * .05)} ${f(-R * .5)}" fill="none" stroke="${c(i % 3 ? 'ocean-700' : 'white')}" stroke-width="${f(Math.max(2, R * .1))}" stroke-linecap="round"/></g></g>`;
    }
    return out;
  },
  // something new taking shape
  create(r) {
    const jelly = (x:number, y:number, s:number, col:string, w:number) => {
      let t = '';
      for (let i = 0; i < 6; i++) { const l = r(16, 24); t += `<path d="M${-40 + i * 16} 0q${f(r(8, 16))} ${f(l)} 0 ${f(l * 2)}t0 ${f(l * 2)}"/>`; }
      return `<g transform="translate(${f(x)} ${f(y)}) scale(${s})"><g class="m-float" style="--w:${w}s"><g class="m-sway hang" fill="none" stroke="${c(col === 'ocean-400' ? 'ocean-600' : 'ocean-300')}" stroke-width="6" stroke-linecap="round">${t}</g><path d="M-54 6C-54-78 54-78 54 6Q40-8 27 6T0 6T-27 6T-54 6z" fill="${c(col)}"/><path d="M-32-20Q-26-42-8-48" fill="none" stroke="${c('white')}" stroke-width="7" stroke-linecap="round"/></g></g>`;
    };
    const side = r() > .5; let dots = '';
    for (let i = 0; i < 14; i++) dots += `<circle cx="${f(r(0, 300))}" cy="${f(r(0, 270))}" r="${f(r(1.5, 4))}" fill="${c('ocean-300')}"/>`;
    return dots + jelly(side ? 226 : 74, r(84, 110), .72, 'ocean-700', -2) + jelly(side ? 112 : 188, r(112, 130), 1.45, 'ocean-400', 0);
  },
  // a light to steer by
  safety(r) {
    const flip = r() > .5; let stars = '';
    for (let i = 0; i < 16; i++) stars += `<circle cx="${f(r(0, 300))}" cy="${f(r(0, 130))}" r="${f(r(1.4, 3.4))}" fill="${c('ocean-200')}"/>`;
    return `${stars}<g ${flip ? 'transform="translate(300 0) scale(-1 1)"' : ''}><g class="m-beam" style="transform-origin:84px 74px"><path d="M84 74L420 -10V170z" fill="${c('ocean-200')}"/><path d="M84 74L-240 24V124z" fill="${c('ocean-600')}"/></g><path d="M62 250L70 92h28l8 158z" fill="${c('white')}"/><path d="M68.5 122h31l1.6 32H66.9zM65.2 186h37.5l1.8 34h-41z" fill="${c('navy-700')}"/><path d="M62 92h44v-8H62zM70 84h28V62H70zM66 62h36L84 42z" fill="${c('navy-950')}"/><circle cx="84" cy="73" r="8" fill="${c('white')}"/></g>` + wave(r(206, 216), 18, 160, 'ocean-600', 8) + wave(236, 16, 140, 'ocean-500', 6);
  }
};
export const art = (pillar:keyof typeof pillars, slug:string) => motifs[pillar](seeded(slug));
