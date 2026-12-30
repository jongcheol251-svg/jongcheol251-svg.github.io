'use strict';
const $ = id => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const make = (tag, set = {}, ...inside) => { const e = Object.assign(document.createElement(tag), set); e.append(...inside); return e; };

/* 모험가 */
const strips = [];
function sprite(hero, back) {
  const dot = make('i'), [w, h] = hero.cell;
  strips.push({ dot, w, frames: hero.frames, y: back ? h : 0, h, shift: strips.length * 0.37 });
  dot.style.backgroundImage = `url(img/dot/${hero.id}.png)`;
  return dot;
}
function sizeStrips() {
  // 도트가 뭉개지지 않게 정수 배로만 키운다
  const many = innerWidth < 1100 ? 1 : 2;
  for (const s of strips) {
    s.many = many;
    s.dot.style.width = s.w * many + 'px'; s.dot.style.height = s.h * many + 'px';
    s.dot.style.backgroundSize = `${s.w * s.frames * many}px ${s.h * 2 * many}px`;
    s.last = -1;
  }
}
function stepStrips(time) {
  for (const s of strips) {
    const i = calm ? 0 : Math.floor(time * 2.6 + s.shift) % s.frames;
    if (i !== s.last) { s.last = i; s.dot.style.backgroundPosition = `${-i * s.w * s.many}px ${-s.y * s.many}px`; }
  }
}
function showHero(id, move) {
  const hero = HEROES.find(h => h.id === id) || HEROES[0], stage = $('stage');
  stage.style.setProperty('--tone', hero.color);
  const art = $('hero-art'); art.src = `img/hero/${hero.id}.webp`; art.alt = `${hero.name}, ${hero.title}`;
  stage.classList.remove('turn'); void stage.offsetWidth; stage.classList.add('turn');
  const [name, ...rest] = hero.timing.split(': ');
  $('sheet').replaceChildren(
    make('p', { className: 'called', textContent: hero.title }), make('h3', { textContent: hero.name }),
    make('p', { className: 'line', textContent: `${hero.line}입니다. 다루기는 ${hero.level === '쉬움' ? '쉬운' : hero.level === '보통' ? '보통인' : '어려운'} 편입니다.` }),
    make('ul', { className: 'skills' }, ...hero.skills.map(([key, press, title, text]) => make('li', {},
      make('img', { src: `img/skill/${hero.id}_${key}.png`, alt: '', width: 52, height: 52 }),
      make('div', {}, make('b', { textContent: title }), make('kbd', { textContent: press }), make('br'), text)))),
    make('p', { className: 'timing' }, make('b', { textContent: name }), '  ' + rest.join(': ')));
  for (const b of $('faces').children) {
    const on = b.dataset.id === hero.id; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1;
    if (on && move) { b.focus({ preventScroll: true }); $('faces').scrollTo({ left: b.offsetLeft - innerWidth / 2 + 38, behavior: 'smooth' }); }
  }
}
for (const hero of HEROES) {
  const go = make('a', { href: '#heroes' }, make('span', { textContent: hero.name }), sprite(hero, true));
  go.addEventListener('click', () => showHero(hero.id)); $('crew').append(make('li', {}, go));
  const face = make('button', { type: 'button' }, make('img', { src: `img/face/${hero.id}.webp`, alt: '', width: 192, height: 192 }), make('span', { textContent: hero.name }));
  face.setAttribute('role', 'tab'); face.setAttribute('aria-controls', 'sheet'); face.dataset.id = hero.id; face.style.setProperty('--c', hero.color);
  face.addEventListener('click', () => showHero(hero.id, true)); $('faces').append(face);
}
$('faces').addEventListener('keydown', e => {
  const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!step) return;
  e.preventDefault(); const at = HEROES.findIndex(h => h.id === document.activeElement.dataset.id);
  showHero(HEROES[(at + step + HEROES.length) % HEROES.length].id, true);
});
showHero('lisha');

/* 하늘: 게임의 이야기 화면(scripts/ui/vista.gd)과 같은 색. 내려갈수록 먼 빛이 커진다 */
const SKY = {
  starfall: [[4, 8, 26], [13, 31, 66], [43, 77, 117]], ohsone: [[3, 8, 23], [5, 33, 61], [31, 107, 128]], mutulus: [[3, 13, 13], [10, 43, 33], [72, 108, 56]],
  akitsu: [[15, 8, 36], [77, 28, 69], [190, 92, 70]], outer: [[3, 3, 13], [15, 10, 51], [51, 31, 107]], ship: [[3, 4, 15], [8, 13, 41], [20, 31, 77]],
  light: [[31, 20, 71], [107, 77, 140], [235, 190, 150]] };
const canvas = $('sky'), pen = canvas.getContext('2d'), marks = [...document.querySelectorAll('[data-sky]')];
let wide = 0, tall = 0, colors = SKY.outer.flat(), far = 1.1, stars = [], stones = [];
const rand = (s => () => (s = Math.imul(s ^ s >>> 15, 2246822519) + 0x9e3779b9 | 0, (s >>> 0) / 4294967296))(20261230);
stars = Array.from({ length: 170 }, () => [rand(), rand(), rand() < .12 ? 2 : 1, rand() * 6, .3 + rand() * .7]);
stones = Array.from({ length: 7 }, (_, i) => [.42 + i / 9 + rand() * .06, .12 + rand() * .55, .35 + rand() * .65, rand() * .7 - .35, rand() * 6]);
function resize() { wide = canvas.width = innerWidth; tall = canvas.height = innerHeight; sizeStrips(); }
const lerp = (a, b, t) => a + (b - a) * t, css = (i, a = 1) => `rgba(${colors.slice(i * 3, i * 3 + 3).map(Math.round)},${a})`;
function paint(time, step) {
  let here = marks[0], best = 1e9;
  for (const m of marks) { const r = m.getBoundingClientRect(), d = r.top < tall * .6 && r.bottom > tall * .4 ? (r.height > tall * 3 ? 1 : 0) : Math.min(Math.abs(r.top - tall / 2), Math.abs(r.bottom - tall / 2)); if (d < best) { best = d; here = m; } }
  for (const m of marks) if (m.tagName === 'LI') m.classList.toggle('near', m === here);
  const t = Math.min(1, step * 2.2), want = SKY[here.dataset.sky].flat();
  colors = colors.map((c, i) => lerp(c, want[i], t)); far = lerp(far, +here.dataset.far, t);
  const g = pen.createLinearGradient(0, 0, 0, tall); g.addColorStop(0, css(0)); g.addColorStop(.55, css(1)); g.addColorStop(1, css(2));
  pen.globalCompositeOperation = 'source-over'; pen.fillStyle = g; pen.fillRect(0, 0, wide, tall);
  pen.globalCompositeOperation = 'lighter';
  const cloud = (x, y, r, i, a) => { const c = pen.createRadialGradient(x, y, 0, x, y, r); c.addColorStop(0, css(i, a)); c.addColorStop(1, css(i, 0)); pen.fillStyle = c; pen.fillRect(x - r, y - r, r * 2, r * 2); };
  cloud(wide * .2, tall * .3, wide * .4, 2, .4); cloud(wide * .85, tall * .75, wide * .45, 2, .35); cloud(wide * .5, tall * .1, wide * .3, 1, .5);
  for (const [x, y, s, p, a] of stars) { pen.fillStyle = `rgba(255,250,235,${a * (.65 + .35 * Math.sin(time * 1.3 + p))})`; pen.fillRect(((x - scrollY * .00003 * s + 9) % 1) * wide, y * tall * .92, s, s); }
  // 먼 빛
  const narrow = wide < 700, fx = wide * (narrow ? .76 : .8), fy = tall * (narrow ? .13 : .34 - .18 * Math.max(0, Math.min(1, (far - 2.4) / 1.8))), size = far * (narrow ? .6 : 1) * (1 + .03 * Math.sin(time * .9)), r = 110 * size + 40;
  const c = pen.createRadialGradient(fx, fy, 0, fx, fy, r * 1.9);
  c.addColorStop(0, 'rgba(255,248,224,.95)'); c.addColorStop(.06, 'rgba(255,240,205,.6)'); c.addColorStop(.3, 'rgba(255,225,180,.2)'); c.addColorStop(1, 'rgba(255,220,180,0)');
  pen.fillStyle = c; pen.fillRect(fx - r * 2, fy - r * 2, r * 4, r * 4);
  for (const [dx, dy, l] of [[1, 0, 2.5], [0, 1, 1.9]]) {
    const len = r * l, s = pen.createLinearGradient(fx - dx * len, fy - dy * len, fx + dx * len, fy + dy * len);
    s.addColorStop(0, 'rgba(255,240,205,0)'); s.addColorStop(.5, 'rgba(255,246,222,.95)'); s.addColorStop(1, 'rgba(255,240,205,0)');
    const thick = 1.5 + size; pen.fillStyle = s; pen.beginPath(); pen.moveTo(fx - dx * len, fy - dy * len); pen.lineTo(fx + dy * thick, fy + dx * thick); pen.lineTo(fx + dx * len, fy + dy * len); pen.lineTo(fx - dy * thick, fy - dx * thick); pen.fill();
  }
  pen.globalCompositeOperation = 'source-over';
  // 떠도는 신전의 기둥
  for (const [x, y, s, turn, p] of stones) {
    const px = (x + Math.sin(time * .02 + p) * .03) * wide, py = (y - scrollY / tall * .035 * s) * tall + Math.sin(time * .4 + p) * 6, h = tall * .3 * s, w = h * .13;
    if (py < -h || narrow && s > .6) continue;
    pen.save(); pen.translate(px, py); pen.rotate(turn + Math.sin(time * .1 + p) * .05); pen.fillStyle = css(0, .8); pen.fillRect(-w / 2, -h / 2, w, h); pen.fillRect(-w * .8, -h / 2 - w * .5, w * 1.6, w * .6);
    pen.fillStyle = `rgba(255,240,215,${.1 + .16 * s})`; pen.fillRect(px < fx ? w / 2 - 1.5 : -w / 2, -h / 2, 1.5, h); pen.restore();
  }
  // 첫 화면의 땅
  const ground = tall * (narrow ? .945 : .93) - scrollY;
  if (ground > -40 && innerWidth) {
    const edge = $('home').getBoundingClientRect().bottom, top = edge - (narrow ? 250 : 128);
    pen.fillStyle = 'rgb(5,5,18)'; pen.beginPath(); pen.moveTo(0, edge + 4);
    for (let x = 0; x <= wide + 24; x += 24) pen.lineTo(x, top + Math.sin(x * .006) * 5 + Math.sin(x * .021) * 2.5);
    pen.lineTo(wide, edge + 4); pen.fill();
    const fade = pen.createLinearGradient(0, edge, 0, edge + 160); fade.addColorStop(0, 'rgb(5,5,18)'); fade.addColorStop(1, 'rgba(5,5,18,0)'); pen.fillStyle = fade; pen.fillRect(0, edge, wide, 160);
  }
}
let before = 0;
function frame(now) {
  if (now - before > 30) { const step = Math.min(.1, (now - before) / 1000); before = now; paint(calm ? 0 : now / 1000, calm ? 1 : step); stepStrips(now / 1000); bars(); }
  requestAnimationFrame(frame);
}
addEventListener('resize', resize);

/* 메인 OST. 게임의 음악 파일(QOA)을 그대로 풀어 끊김 없이 되풀이한다. 형식 설명: qoaformat.org */
function readQoa(buffer, ctx) {
  const v = new DataView(buffer), total = v.getUint32(4), GAIN = [1, 7, 21, 45, 84, 138, 211, 304, 421, 562, 731, 928, 1157, 1419, 1715, 2048], UNIT = [.75, -.75, 2.5, -2.5, 4.5, -4.5, 7, -7];
  const DEQ = GAIN.map(s => UNIT.map(u => Math.sign(u) * Math.round(Math.abs(u) * s)));
  let p = 8, at = 0, song = null; const lanes = v.getUint8(8), W = Array.from({ length: lanes }, () => [0, 0, 0, 0]), H = Array.from({ length: lanes }, () => [0, 0, 0, 0]);
  while (at < total && p + 8 <= v.byteLength) {
    const rate = v.getUint32(p) & 0xffffff, many = v.getUint16(p + 4); p += 8; song ||= ctx.createBuffer(lanes, total, rate);
    for (let c = 0; c < lanes; c++) { for (let i = 0; i < 4; i++) { H[c][i] = v.getInt16(p + i * 2); W[c][i] = v.getInt16(p + 8 + i * 2); } p += 16; }
    for (let s = 0; s < many; s += 20) for (let c = 0; c < lanes; c++) {
      const hi = v.getUint32(p), lo = v.getUint32(p + 4), table = DEQ[hi >>> 28], out = song.getChannelData(c), h = H[c], w = W[c]; p += 8;
      for (let i = 0; i < 20; i++) {
        const shift = 57 - i * 3, q = shift >= 32 ? hi >>> shift - 32 & 7 : shift > 29 ? (hi << 32 - shift | lo >>> shift) & 7 : lo >>> shift & 7;
        if (s + i >= many) continue;
        const guess = (h[0] * w[0] + h[1] * w[1] + h[2] * w[2] + h[3] * w[3]) >> 13, r = table[q], x = Math.max(-32768, Math.min(32767, guess + r)), d = r >> 4;
        for (let k = 0; k < 4; k++) w[k] += h[k] < 0 ? -d : d;
        h[0] = h[1]; h[1] = h[2]; h[2] = h[3]; h[3] = x; out[at + s + i] = x / 32768;
      }
    }
    at += many;
  }
  return song;
}
const box = $('player'), say = $('music-state'), sticks = [...box.querySelectorAll('i')];
let ctx, gain, ear, wanted = localStorage.getItem('music') !== 'off', loading = null, spectrum;
$('volume').value = localStorage.getItem('volume') ?? 55;
const loud = () => ($('volume').value / 100) ** 1.6 * .9;
function tell(state, text) { box.dataset.state = state; say.textContent = text; $('music').setAttribute('aria-pressed', state === 'on'); }
async function load() {
  ctx = new (window.AudioContext || window.webkitAudioContext)(); gain = ctx.createGain(); gain.gain.value = 0; ear = ctx.createAnalyser(); ear.fftSize = 64; spectrum = new Uint8Array(32);
  const got = await fetch('audio/ship.qoa'); if (!got.ok) throw new Error(got.status);
  const from = ctx.createBufferSource(); from.buffer = readQoa(await got.arrayBuffer(), ctx); from.loop = true; from.connect(gain); gain.connect(ear); ear.connect(ctx.destination); from.start();
}
async function play() {
  try {
    if (!loading) { tell('load', '음악을 불러오는 중입니다'); loading = load(); if (ctx) ctx.resume().catch(() => {}); }
    await loading;
    // 브라우저는 사람이 화면을 한 번 누르기 전에는 소리를 막는다. 막혔으면 기다린다
    await Promise.race([ctx.resume(), new Promise(r => setTimeout(r, 250))]);
    if (!wanted) return;
    if (ctx.state !== 'running') return tell('wait', '화면을 누르면 음악이 나옵니다');
    gain.gain.setTargetAtTime(loud(), ctx.currentTime, .5); tell('on', '재생 중, 누르면 끕니다');
  } catch { loading = null; tell('off', '음악을 불러오지 못했습니다'); }
}
function stop() { gain?.gain.setTargetAtTime(0, ctx.currentTime, .1); setTimeout(() => wanted || ctx?.suspend(), 500); tell('off', '꺼짐, 누르면 켭니다'); }
$('music').addEventListener('click', () => { wanted = box.dataset.state !== 'on'; localStorage.setItem('music', wanted ? 'on' : 'off'); wanted ? play() : stop(); });
$('volume').addEventListener('input', () => { localStorage.setItem('volume', $('volume').value); gain?.gain.setTargetAtTime(loud(), ctx.currentTime, .05); });
for (const kind of ['pointerup', 'keydown', 'touchend']) addEventListener(kind, e => { if (wanted && box.dataset.state === 'wait' && !box.contains(e.target)) { ctx?.resume(); play(); } }, { passive: true });
document.addEventListener('visibilitychange', () => { if (!ctx || !wanted) return; document.hidden ? ctx.suspend() : play(); });
function bars() {
  if (box.dataset.state !== 'on' || !ear) return; ear.getByteFrequencyData(spectrum);
  sticks.forEach((s, i) => s.style.transform = `scaleY(${.15 + spectrum[[1, 3, 6, 10][i]] / 300})`);
}
addEventListener('load', () => wanted ? play() : tell('off', '꺼짐, 누르면 켭니다'));

/* 최신 판의 번호와 바뀐 점. 못 읽어도 페이지는 그대로 쓸 수 있다 */
fetch('https://api.github.com/repos/jongcheol251-svg/akasha-far-light/releases/latest').then(r => r.ok ? r.json() : Promise.reject()).then(data => {
  const number = /(\d+)$/.exec(data.tag_name)?.[1]; if (!number) return;
  const day = new Date(data.published_at).toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' });
  for (const e of document.querySelectorAll('[data-latest]')) e.textContent = `최신 판은 ${number}번째 판(${day})입니다.`;
  const notes = (data.body.split('[이번에 바뀐 것]')[1] || '').split(/\r?\n/).slice(1).join('\n').split(/\n- |^- /).map(s => s.replace(/\s+/g, ' ').trim()).filter(Boolean);
  if (!notes.length) return;
  $('news-title').textContent = `${number}번째 판에서 바뀐 것`; $('news-list').replaceChildren(...notes.map(s => make('li', { textContent: s }))); $('news').hidden = false;
}).catch(() => {});

resize(); requestAnimationFrame(frame);
