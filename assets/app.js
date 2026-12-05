/* uMarz — анимации и вход */
(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
$('#yr').textContent = new Date().getFullYear();

/* ---------- навигация и появление ---------- */
const nav = $('#nav');
const onScroll = () => nav.classList.toggle('solid', scrollY > 20);
addEventListener('scroll', onScroll, { passive: true }); onScroll();

const io = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
}), { threshold: .12, rootMargin: '0px 0px -40px 0px' });
$$('.rv').forEach(el => io.observe(el));

$$('.card').forEach(c => c.addEventListener('pointermove', e => {
  const r = c.getBoundingClientRect();
  c.style.setProperty('--mx', (e.clientX - r.left) + 'px');
  c.style.setProperty('--my', (e.clientY - r.top) + 'px');
}));

/* видимость блока — чтобы не крутить анимации вне экрана */
const visible = new WeakMap();
const vio = new IntersectionObserver(es => es.forEach(e => visible.set(e.target, e.isIntersecting)));
const watch = el => { visible.set(el, false); vio.observe(el); return () => visible.get(el) && !document.hidden; };

/* ---------- uBur: таймлайн ---------- */
(() => {
  const tracks = $('#vTracks'); if (!tracks) return;
  const lanes = $$('.v-lane', tracks).slice(0, 3);
  const cams = $$('.v-mon .cam');
  // раскладка склеек: [камера, длина]
  const plan = [[0,9],[1,6],[0,5],[2,7],[1,10],[0,6],[2,5],[1,8],[0,7],[2,6],[1,7],[0,9],[1,5]];
  const total = plan.reduce((a, p) => a + p[1], 0);
  let x = 0; const cuts = [];
  plan.forEach(([cam, len]) => {
    const b = document.createElement('b');
    b.style.left = (x / total * 100) + '%'; b.style.width = `calc(${len / total * 100}% - 2px)`;
    lanes[cam].appendChild(b); cuts.push([x, x + len, cam]); x += len;
  });
  // звуковая дорожка
  const svg = $('#vAudio'); let d = 'M0 11 ';
  for (let i = 0; i <= 400; i += 2) {
    const a = (Math.sin(i * .21) * .5 + Math.sin(i * .053) * .9 + Math.random() * .8) * 4 + 1.5;
    d += `L${i} ${11 - a} `;
  }
  for (let i = 400; i >= 0; i -= 2) d += `L${i} ${11 + (Math.random() * 3 + 2) * (Math.abs(Math.sin(i * .053)) + .4)} `;
  svg.innerHTML = `<path d="${d}Z" fill="rgba(242,78,12,.55)"/>`;
  const ph = $('#vPh'), tc = $('#vTc');
  const lane0 = lanes[0];
  const alive = watch(tracks);
  let t = 0, last = performance.now(), frame = 0;
  const loop = now => {
    const dt = Math.min(64, now - last); last = now;
    if (alive() && !reduce) {
      t = (t + dt * .0042) % total;
      const lr = lane0.getBoundingClientRect(), tr = tracks.getBoundingClientRect();
      ph.style.left = (lr.left - tr.left + lr.width * t / total) + 'px';
      const cur = cuts.find(c => t >= c[0] && t < c[1]);
      cams.forEach((c, i) => c.classList.toggle('on', cur && i === cur[2]));
      if (++frame % 3 === 0) {
        const s = 724 + t * 3.1, ff = Math.floor((s % 1) * 25);
        const p = n => String(Math.floor(n)).padStart(2, '0');
        tc.textContent = `00:${p(s / 60)}:${p(s % 60)}:${p(ff)}`;
      }
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
})();

/* ---------- uKilk: печать ---------- */
(() => {
  const txt = $('#qTxt'), flag = $('#qFlag'); if (!txt) return;
  const alive = watch(txt.closest('.viz'));
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const waitAlive = async () => { while (!alive()) await sleep(400); };
  const setFlag = (f, hit) => { flag.textContent = f; flag.classList.toggle('sw', !!hit); if (hit) setTimeout(() => flag.classList.remove('sw'), 700); };
  const type = async (s, base = '') => { for (const ch of s) { await waitAlive(); base += ch; txt.textContent = base; await sleep(95 + Math.random() * 70); } return base; };
  const scenes = [
    async () => { setFlag('EN'); const w = await type('ghbdtn'); await sleep(350);
      txt.innerHTML = `<span class="bad">${w}</span>`; await sleep(420); setFlag('RU', 1); txt.textContent = 'привет '; await sleep(1500); },
    async () => { setFlag('RU'); const w = await type('хамчун'); await sleep(350);
      txt.innerHTML = `<span class="bad">${w}</span>`; await sleep(420); setFlag('TJ', 1); txt.textContent = 'ҳамчун '; await sleep(1500); },
    async () => { setFlag('RU'); const w = await type('точикистон'); await sleep(350);
      txt.innerHTML = `<span class="bad">${w}</span>`; await sleep(420); setFlag('TJ', 1); txt.textContent = 'тоҷикистон '; await sleep(1500); },
    async () => { setFlag('RU'); const w = await type('может пок'); txt.innerHTML = `${w}<span class="ghost">ажешь</span>`;
      await sleep(1100); txt.textContent = 'может покажешь '; await sleep(1600); },
  ];
  if (reduce) { setFlag('TJ'); txt.textContent = 'ҳамчун'; return; }
  (async () => { for (let i = 0; ; i = (i + 1) % scenes.length) { await waitAlive(); await scenes[i](); txt.textContent = ''; await sleep(300); } })();
})();

/* ---------- uRub: шторка до/после ---------- */
(() => {
  const box = $('#jBox'); if (!box) return;
  const alive = watch(box);
  let drag = false, user = 0, ph = 0, last = performance.now();
  const set = v => box.style.setProperty('--x', Math.max(4, Math.min(96, v)) + '%');
  const fromEv = e => { const r = box.getBoundingClientRect(); set((e.clientX - r.left) / r.width * 100); };
  box.addEventListener('pointerdown', e => { drag = true; user = performance.now(); box.setPointerCapture(e.pointerId); fromEv(e); });
  box.addEventListener('pointermove', e => { if (drag) { user = performance.now(); fromEv(e); } });
  box.addEventListener('pointerup', () => drag = false);
  box.addEventListener('pointercancel', () => drag = false);
  const loop = now => {
    const dt = now - last; last = now;
    if (!drag && alive() && !reduce && now - user > 2500) { ph += dt * .0007; set(50 + Math.sin(ph) * 30); }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
})();

/* ---------- uVoz: волна ---------- */
(() => {
  const wave = $('#oWave'); if (!wave) return;
  const N = 72, sel = $('#oSel'), tm = $('#oTime'), pill = $('#oPill');
  const bars = [];
  const pauses = [[14, 18], [31, 34], [47, 50], [60, 63]];
  for (let i = 0; i < N; i++) {
    const b = document.createElement('i');
    const inPause = pauses.some(([a, z]) => i >= a && i < z);
    const h = inPause ? 4 + Math.random() * 6 : 18 + Math.abs(Math.sin(i * .37)) * 70 + Math.random() * 26;
    b.style.height = Math.min(100, h) + '%'; b.dataset.p = inPause ? 1 : '';
    wave.appendChild(b); bars.push(b);
  }
  const fmt = s => `${String(Math.floor(s / 60)).padStart(2, '0')}:${(s % 60).toFixed(1).padStart(4, '0')}`;
  const alive = watch(wave);
  const ranges = [[3, 13], [19, 30], [35, 46], [51, 59], [8, 40]];
  let k = 0, mode = 0;
  const step = () => {
    if (alive() && !reduce) {
      if (mode === 0) {
        const [a, z] = ranges[k++ % ranges.length];
        sel.style.left = (a / N * 100) + '%'; sel.style.width = ((z - a) / N * 100) + '%'; sel.style.opacity = 1;
        bars.forEach((b, i) => { b.classList.toggle('sel', i >= a && i < z); b.classList.remove('cut'); });
        tm.textContent = `${fmt(a * .42)} — ${fmt(z * .42)}`;
        pill.textContent = 'Паузы: 4 · −3,2 с';
        if (k % ranges.length === 0) mode = 1;
      } else {
        sel.style.opacity = 0;
        bars.forEach(b => { b.classList.remove('sel'); b.classList.toggle('cut', !!b.dataset.p); });
        tm.textContent = 'Паузы убраны · R';
        pill.textContent = 'Готово · −3,2 с';
        mode = 0;
      }
    }
  };
  step(); setInterval(step, 2000);
})();

/* ---------- uRuz: карточка ближайшей съёмки ---------- */
(() => {
  const box = $('.a-dm'); if (!box) return;
  const alive = watch(box);
  const list = [
    { d: 5, sum: '<span data-k="fmt">Репортаж</span> о новом парке. Снимаем <span data-k="t">в субботу в 11:00</span>, <span data-k="ad">проспект Рудаки</span>, контакт — пресс-служба', t: '11:00', day: 'Шб', fmt: 'Репортаж', ad: 'проспект Рудаки' },
    { d: 1, sum: '<span data-k="fmt">Интервью</span> для подкаста. <span data-k="t">Вторник, 09:30</span>, <span data-k="ad">наша студия</span>, гость подтвердил', t: '09:30', day: 'Сш', fmt: 'Интервью', ad: 'Наша студия' },
    { d: 3, sum: '<span data-k="fmt">Спецрепортаж</span> с производства. <span data-k="t">Четверг, 15:00</span>, <span data-k="ad">промзона, цех №2</span>, нужен дрон', t: '15:00', day: 'Пш', fmt: 'Спецрепортаж', ad: 'Промзона, цех №2' },
  ];
  const sum = $('#aSum'), ph = $('#aPh'), days = $$('.a-day', box), fields = $$('.a-f', box);
  const order = ['fmt', 't', 'ad'];
  let i = 0, step = 0;
  const place = d => { const el = days[d]; ph.style.left = (el.offsetLeft + el.offsetWidth / 2 - 1) + 'px'; days.forEach((x, k) => x.classList.toggle('on', k === d)); };
  const load = v => {
    sum.innerHTML = v.sum; $('#aTime').textContent = v.t; $('#aDay').textContent = v.day; $('#aFmt').textContent = v.fmt; $('#aAd').textContent = v.ad;
    fields.forEach(f => f.classList.remove('on')); place(v.d);
  };
  load(list[0]);
  addEventListener('resize', () => place(list[i % list.length].d));
  setInterval(() => {
    if (!alive() || reduce) return;
    if (step < order.length) {
      const k = order[step++];
      $$('span', sum).forEach(s => s.classList.toggle('on', s.dataset.k === k));
      fields.forEach(f => { if (f.dataset.k === k) f.classList.add('on'); });
    } else if (step++ > order.length + 1) {
      step = 0; load(list[++i % list.length]);
    } else $$('span', sum).forEach(s => s.classList.remove('on'));
  }, 900);
  if (reduce) fields.forEach(f => f.classList.add('on'));
})();

/* ---------- uZer: текст режется на субтитры ---------- */
(() => {
  const box = $('.u-dm'); if (!box) return;
  const alive = watch(box);
  const sets = [
    ['Сегодня мы покажем,', 'как работает новый цех —', 'от сырья до упаковки.'],
    ['Каждое утро здесь', 'начинается с проверки станков', 'и короткой планёрки.'],
    ['За смену бригада', 'выпускает тысячу изделий', 'и каждое проверяют вручную.'],
  ];
  const tcs = [['00:00:01,200', '00:00:03,100'], ['00:00:03,100', '00:00:05,400'], ['00:00:05,400', '00:00:07,800']];
  const pos = [[4, 30], [31, 62], [63, 96]];
  const txt = $('#uTxt'), items = $$('.u-it', box), segs = $$('.u-segs b', box), ph = $('#uPh'), tc = $('#uTc');
  // волна
  let d = 'M0 20'; for (let x = 0; x <= 400; x += 4) { const a = (Math.sin(x * .11) * .5 + Math.sin(x * .037) * .5 + 1) * 8 + 3 * ((x * 7919) % 5) / 5; d += `L${x} ${20 - a}`; }
  for (let x = 400; x >= 0; x -= 4) { const a = (Math.sin(x * .11) * .5 + Math.sin(x * .037) * .5 + 1) * 8 + 3 * ((x * 7919) % 5) / 5; d += `L${x} ${20 + a}`; }
  $('#uWave').setAttribute('d', d + 'Z');
  let set = 0, step = 0;
  const load = () => {
    const p = sets[set % sets.length];
    txt.innerHTML = p.map((t, k) => `<span data-i="${k}">${t}</span>`).join(' ');
    items.forEach((it, k) => { it.querySelector('b').textContent = p[k]; it.classList.remove('in', 'cur'); });
    segs.forEach(s => s.classList.remove('on')); ph.style.transition = 'none'; ph.style.left = '4%'; ph.offsetWidth; ph.style.transition = '';
  };
  load();
  if (reduce) { items.forEach(i => i.classList.add('in')); return; }
  setInterval(() => {
    if (!alive()) return;
    if (step < 3) {
      const k = step++;
      $$('span', txt).forEach(s => s.classList.toggle('on', +s.dataset.i === k));
      items.forEach((it, n) => { if (n === k) it.classList.add('in'); it.classList.toggle('cur', n === k); });
      segs.forEach((s, n) => s.classList.toggle('on', n === k));
      ph.style.left = pos[k][1] + '%'; tc.textContent = tcs[k][1];
    } else if (step++ > 4) { step = 0; set++; load(); }
  }, 1100);
})();

/* ---------- uShumor: новые траты ---------- */
(() => {
  const rows = $('#hRows'), sum = $('#hSum'); if (!rows) return;
  const alive = watch(rows);
  const items = [['💧','Вода',3],['🍞','Хлеб',4],['🚕','Такси',15],['☕','Кофе',12],['🥩','Мясо',85],['⛽','Бензин',120],['🍎','Фрукты',22],['📱','Интернет',60]];
  let total = 1284, i = 0;
  setInterval(() => {
    if (!alive() || reduce) return;
    const [e, n, v] = items[i++ % items.length];
    const r = document.createElement('div'); r.className = 'h-row new';
    r.innerHTML = `<span><em>${e}</em>${n}</span><b>−${v}</b>`;
    rows.prepend(r); while (rows.children.length > 3) rows.lastElementChild.remove();
    total += v; sum.firstChild.textContent = total.toLocaleString('ru-RU').replace(/ /g, ' ');
  }, 2600);
})();

/* =================================================================
   Вход: раздел загрузок зашифрован (AES-GCM). У каждого человека свой
   логин и пароль; пароль открывает общий ключ, ключ открывает ссылки.
   ================================================================= */
const VAULT_URL = 'data/vault.json';
const SKEY = 'umarz.session';
const te = new TextEncoder(), td = new TextDecoder();
const b64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const tob64 = u => btoa(String.fromCharCode(...new Uint8Array(u)));
const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
let vaultCache = null;

async function getVault() {
  if (vaultCache) return vaultCache;
  const r = await fetch(VAULT_URL + '?t=' + Date.now(), { cache: 'no-store' });
  if (!r.ok) throw new Error('vault');
  return (vaultCache = await r.json());
}
async function userId(login) {
  return hex(await crypto.subtle.digest('SHA-256', te.encode('umarz|' + login.trim().toLowerCase())));
}
async function unwrap(vault, login, pass) {
  const u = vault.users[await userId(login)];
  if (!u) return null;
  const base = await crypto.subtle.importKey('raw', te.encode(pass), 'PBKDF2', false, ['deriveKey']);
  const kek = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: b64(u.s), iterations: vault.iter, hash: 'SHA-256' },
    base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
  try { return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64(u.i) }, kek, b64(u.k))); }
  catch { return null; }
}
async function openPayload(vault, raw) {
  const key = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['decrypt']);
  const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64(vault.p.i) }, key, b64(vault.p.c));
  return JSON.parse(td.decode(pt));
}
const store = {
  get() { try { return JSON.parse(localStorage.getItem(SKEY) || sessionStorage.getItem(SKEY) || 'null'); } catch { return null; } },
  set(v, remember) { try { (remember ? localStorage : sessionStorage).setItem(SKEY, JSON.stringify(v)); } catch {} },
  clear() { try { localStorage.removeItem(SKEY); sessionStorage.removeItem(SKEY); } catch {} },
};

/* --- окно входа --- */
const modal = $('#modal'), form = $('#loginForm'), err = $('#lgErr'), btn = $('#lgBtn');
const openModal = () => { modal.classList.add('open'); modal.setAttribute('aria-hidden', 'false'); err.textContent = ''; setTimeout(() => $('#lgUser').focus(), 80); };
const closeModal = () => { modal.classList.remove('open'); modal.setAttribute('aria-hidden', 'true'); };
$$('[data-login]').forEach(b => b.addEventListener('click', openModal));
$$('[data-close]').forEach(b => b.addEventListener('click', closeModal));
modal.addEventListener('click', e => { if (e.target === modal) closeModal(); });
addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });

form.addEventListener('submit', async e => {
  e.preventDefault();
  const login = $('#lgUser').value.trim(), pass = $('#lgPass').value;
  if (!login || !pass) return;
  if (!crypto.subtle) { err.textContent = 'Браузер не поддерживает вход. Откройте сайт по https.'; return; }
  btn.classList.add('busy'); btn.disabled = true; err.textContent = '';
  try {
    const vault = await getVault();
    const raw = await unwrap(vault, login, pass);
    if (!raw) throw new Error('bad');
    const data = await openPayload(vault, raw);
    store.set({ u: login, k: tob64(raw), rev: vault.rev }, $('#lgRemember').checked);
    $('#lgPass').value = '';
    closeModal(); unlock(login, data); toast('Добро пожаловать, ' + login);
  } catch (x) {
    err.textContent = x.message === 'vault' ? 'Не удалось связаться с сайтом. Проверьте интернет.' : 'Неверный логин или пароль';
    form.classList.remove('shake'); void form.offsetWidth; form.classList.add('shake');
  } finally { btn.classList.remove('busy'); btn.disabled = false; }
});

$('#logout').addEventListener('click', () => {
  store.clear(); document.body.classList.remove('unlocked');
  $$('.dl').forEach(d => d.innerHTML = ''); toast('Вы вышли');
});

function toast(msg) {
  const t = $('#toast'); t.querySelector('span').textContent = msg;
  t.classList.add('show'); clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), 2600);
}

/* --- кнопки скачивания --- */
const OS = (() => {
  const ua = navigator.userAgent, p = (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || '';
  if (/iPhone|iPad|iPod/.test(ua)) return 'ios';
  if (/Android/.test(ua)) return 'android';
  if (/Mac/i.test(p) || /Macintosh/.test(ua)) return 'mac';
  if (/Win/i.test(p) || /Windows/.test(ua)) return 'win';
  return 'other';
})();
const ICON_DL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>';
const ICON_GO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17L17 7M9 7h8v8"/></svg>';
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const mb = n => n ? (n / 1048576).toFixed(0) + ' МБ' : '';

function classify(name) {
  const n = name.toLowerCase();
  if (n.endsWith('.exe')) return { os: 'win', label: 'Windows', sub: 'установщик', rank: 0 };
  if (n.includes('windows') && n.endsWith('.zip')) return { os: 'win', label: 'Windows', sub: 'без установки .zip', rank: 1 };
  if (n.includes('applesilicon') || n.includes('arm64')) return { os: 'mac', label: 'Mac M1–M4', sub: '.dmg', rank: 0 };
  if (n.includes('intel') || n.includes('x64') && n.endsWith('.dmg')) return { os: 'mac', label: 'Mac Intel', sub: '.dmg', rank: 1 };
  if (n.endsWith('.dmg')) return { os: 'mac', label: 'Mac', sub: '.dmg', rank: 0 };
  return null;
}
function renderButtons(el, version, files, extra = '') {
  // в релизах uKilk лежит копия Qalam-Setup-*.exe — она только для встроенного обновления старых версий
  const hasNew = files.some(f => /^ukilk-setup/i.test(f.name));
  const list = files.filter(f => !(hasNew && /^qalam-setup/i.test(f.name)))
    .map(f => ({ ...f, c: classify(f.name) })).filter(f => f.c)
    .sort((a, b) => (a.c.os === OS ? -1 : 0) - (b.c.os === OS ? -1 : 0) || a.c.os.localeCompare(b.c.os) || a.c.rank - b.c.rank);
  const mainIdx = list.findIndex(f => f.c.os === OS && f.c.rank === 0);
  el.innerHTML = `<div class="dl-row">${list.map((f, i) =>
    `<a class="${i === mainIdx ? 'main' : ''}" href="${esc(f.url)}" rel="noopener">${ICON_DL}${f.c.label}<small>${f.c.sub}${f.size ? ' · ' + mb(f.size) : ''}</small></a>`).join('')}</div>
    <div class="dl-meta">Версия <b>${esc(version || '—')}</b>${extra}</div>`;
}
async function ghLatest(repo) {
  const r = await fetch(`https://api.github.com/repos/${repo}/releases/latest`, { headers: { Accept: 'application/vnd.github+json' } });
  if (!r.ok) throw 0;
  const j = await r.json();
  return { version: j.tag_name.replace(/^v/, ''), files: j.assets.map(a => ({ name: a.name, size: a.size, url: a.browser_download_url })) };
}

// Программы, ссылки которых берутся из их собственного файла версий на этом сайте (без пересборки vault)
const LOCAL = {
  ugard: { manifest: 'ugard/latest.json', names: ['uGard_Setup.exe', 'uGard_AppleSilicon.dmg'] },
};

function unlock(login, data) {
  document.body.classList.add('unlocked');
  $('#whoName').textContent = login;
  const P = data.products;
  for (const card of $$('[data-p]')) {
    const id = card.dataset.p, p = P[id] || LOCAL[id], el = card.querySelector('.dl');
    if (!p || !el) continue;
    if (p.repo) {
      renderButtons(el, p.fallback.version, p.fallback.files);
      ghLatest(p.repo).then(r => renderButtons(el, r.version, r.files)).catch(() => {});
    } else if (p.manifest) {
      const nm = p.names || ['uBur_Setup.exe', 'uBur.dmg'];
      const show = m => renderButtons(el, m.version, [
        m.setup && { name: nm[0], url: m.setup }, m.dmg && { name: nm[1], url: m.dmg }].filter(Boolean),
        ' · обновления приходят прямо в панель Premiere');
      if (p.fallback) show(p.fallback); else el.innerHTML = '<div class="dl-soon">Загружаю ссылки…</div>';
      fetch(p.manifest + '?t=' + Date.now()).then(r => r.ok ? r.json() : Promise.reject()).then(show).catch(() => {});
    } else if (p.html) {
      el.innerHTML = `<div class="dl-row"><button class="main" data-oddi="open">${ICON_GO}Открыть uVoz</button>
        <button data-oddi="save">${ICON_DL}Скачать uVoz.html</button></div>
        <div class="dl-meta">Работает в браузере на Windows и Mac. Файлы никуда не загружаются.</div>`;
      const blob = () => URL.createObjectURL(new Blob([p.html], { type: 'text/html' }));
      el.querySelector('[data-oddi=open]').onclick = () => window.open(blob(), '_blank');
      el.querySelector('[data-oddi=save]').onclick = () => { const a = document.createElement('a'); a.href = blob(); a.download = 'uVoz.html'; a.click(); };
    } else if (p.url) {
      el.innerHTML = `<div class="dl-row"><a class="main" href="${esc(p.url)}" target="_blank" rel="noopener">${ICON_GO}Открыть uShumor</a></div>
        <div class="dl-note">${OS === 'ios' ? 'Откройте в Safari → «Поделиться» → «На экран „Домой“».' : 'uShumor сделан для iPhone: откройте ссылку в Safari на телефоне → «Поделиться» → «На экран „Домой“».'}</div>`;
    }
  }
}

/* --- автовход --- */
(async () => {
  const s = store.get(); if (!s || !s.k) return;
  try {
    const vault = await getVault();
    const data = await openPayload(vault, b64(s.k));
    unlock(s.u, data);
  } catch { store.clear(); }
})();
})();
