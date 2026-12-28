/* Sáu trò chơi thêm. app.js gọi JEUX_PLUS(công cụ dùng chung) và nhận về các trò. */
window.JEUX_PLUS = ({$, $$, esc, mix, son, say, rounds, end, lessons, expr, nouns, verbs, best, train}) => {
  const bare = s => s.normalize('NFD').replace(/\p{M}/gu, '').replace(/œ/g, 'oe');
  const plain = s => s.toLowerCase().replace(/’/g, "'").replace(/[^\p{L}\p{N}']+/gu, ' ').trim();
  const words = f => f.split(' ').filter(w => /\p{L}/u.test(w)).length;
  const exOf = (lv, a, b) => mix(lessons.filter(l => l.lv === lv).flatMap(l => l.ex)).filter(([f]) => { const n = words(f); return n >= a && n <= b && !/[()\/→✗]/.test(f); });
  const keys = '<div class="bar touches">' + [...'éèêëàâçîïôûùœ'].map(c => `<button type="button" data-c="${c}">${c}</button>`).join('') + '</div>';
  /* ô gõ có phím dấu; check(chữ) trả về 'ok' | 'dau' | 'sai' */
  const typing = (T, check, answer, done) => { const inp = $('input', T); inp.focus({preventScroll:true});
    $('.touches', T).onclick = e => { const c = e.target.dataset.c; if (c && !inp.disabled) { inp.setRangeText(c, inp.selectionStart, inp.selectionEnd, 'end'); inp.focus(); } };
    $('form', T).onsubmit = e => { e.preventDefault(); if (inp.disabled || !inp.value.trim()) return; const r = check(inp.value); inp.disabled = true; $('form button', T).disabled = true;
      $('.dit', T).innerHTML = `<span class="${r === 'ok' ? 'bon' : 'mal'}">${{ok:'Đúng.', dau:'Sai dấu.', sai:'Chưa đúng.'}[r]}</span> <b lang="fr">${esc(answer)}</b>`; done(r === 'ok'); }; };
  const compare = goal => v => plain(v) === plain(goal) ? 'ok' : bare(plain(v)) === bare(plain(goal)) ? 'dau' : 'sai';
  const form = label => `<form class="bar"><input lang="fr" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="${label}"><button class="go">Kiểm tra</button></form>${keys}<p class="dit" role="status"></p>`;

  return {
    ecoute: (g, lv, again) => { if (!VOIX.on) { g.innerHTML = '<p class="enj">Trình duyệt này không có giọng đọc nên chưa chơi được trò này.</p>'; return; }
      rounds(g, 'ecoute', exOf(lv, 2, 9).slice(0, 8), (T, [f, v], done) => {
        T.innerHTML = `<p class="bar"><button class="go" id="lire">Nghe câu</button><button id="goi">Gợi ý nghĩa</button></p><p id="nghia"></p>${form('Câu bạn nghe được')}`;
        $('#lire', T).onclick = () => { say(f); $('input', T).focus(); }; $('#goi', T).onclick = () => $('#nghia', T).textContent = v;
        typing(T, compare(f), f, r => { $('#nghia', T).textContent = v; done(r); }); }, again); },

    trou: (g, lv, again) => rounds(g, 'trou', exOf(lv, 4, 14).slice(0, 10), (T, [f, v], done) => {
      const W = [...f.matchAll(/\p{L}+/gu)].filter(x => x[0].length > 2 && x[0] === x[0].toLowerCase()), x = mix(W.length ? W : [...f.matchAll(/\p{L}{2,}/gu)])[0], w = x[0];
      T.innerHTML = `<p class="enj" lang="fr">${esc(f.slice(0, x.index))}<span class="trou">${esc(w[0])}${' _'.repeat(w.length - 1)}</span>${esc(f.slice(x.index + w.length))}</p><p>${esc(v)}</p>${form('Từ còn thiếu, ' + w.length + ' chữ cái')}`;
      typing(T, compare(w), f, r => { say(f); done(r); }); }, again),

    temps: (g, lv, again) => { const pool = TENSES.filter(t => t.lv === lv || ['A1', 'A2'].includes(t.lv) || (lv === 'B2' && t.lv === 'B1')), own = TENSES.filter(t => t.lv === lv);
      const full = (v, t, i) => { const s = conj(v, t.k)[i]; return subj(i, s, t.k) + s; };
      const items = []; for (let n = 0; items.length < 10 && n < 500; n++) { const v = mix(verbs)[0], t = mix(own)[0], i = Math.random() * 6 | 0, s = full(v, t, i), o = mix(pool.filter(x => x !== t && full(v, x, i) !== s)).slice(0, 3); if (o.length === 3 && !mix(pool.filter(x => x !== t)).some(x => full(v, x, i) === s) && !items.some(y => y.s === s)) items.push({v, t, s, o}); }
      rounds(g, 'temps', items, (T, {v, t, s, o}, done) => { T.innerHTML = `<p class="enj" lang="fr">${esc(s)}</p><p>${esc(v.inf)}: ${esc(v.vi)}</p><div class="opts">${mix([t, ...o]).map(x => `<button data-k="${x.k}">${x.n}</button>`).join('')}</div><p class="dit" role="status"></p>`;
        $('.opts', T).onclick = e => { const b = e.target.closest('button'); if (!b || b.disabled) return; const ok = b.dataset.k === t.k; $$('.opts button', T).forEach(x => { x.disabled = true; if (x.dataset.k === t.k) x.className = 'v'; }); if (!ok) b.className = 'f';
          $('.dit', T).innerHTML = `<span class="${ok ? 'bon' : 'mal'}">${ok ? 'Đúng.' : 'Chưa đúng.'}</span> Đây là ${t.n}.`; done(ok); }; }, again); },

    memoire: (g, lv, again) => { const a = mix(nouns).slice(0, 8), art = w => (w.g === 'm' ? 'un ' : 'une ') + w.w, cards = mix(a.flatMap((w, i) => [{i, t:art(w), fr:1}, {i, t:w.vi}])); let open = [], left = 8, n = 0, wait = 0;
      g.innerHTML = `<p class="info"><span>Lật hai thẻ cùng nghĩa.</span><span id="lat">0 lượt</span></p><div class="memo">${cards.map((c, k) => `<button data-k="${k}" aria-label="Thẻ ${k + 1}, đang úp"></button>`).join('')}</div><div id="res" role="status"></div>`;
      const B = $$('.memo button', g), hide = () => { clearTimeout(wait); wait = 0; open.forEach(k => { B[k].textContent = ''; B[k].className = ''; B[k].setAttribute('aria-label', `Thẻ ${k + 1}, đang úp`); }); open = []; };
      $('.memo', g).onclick = e => { const b = e.target.closest('button'); if (!b || b.disabled) return; if (wait) hide(); const k = +b.dataset.k; if (open.includes(k)) return;
        const c = cards[k]; b.textContent = c.t; b.className = 'on'; b.setAttribute('aria-label', c.t); if (c.fr) { b.lang = 'fr'; say(c.t); } open.push(k); if (open.length < 2) return; $('#lat', g).textContent = ++n + ' lượt';
        if (cards[open[0]].i === cards[open[1]].i) { open.forEach(k => { B[k].className = 'v'; B[k].disabled = true; }); open = []; if (!--left) { const p = Math.max(10, 100 - Math.max(0, n - 8) * 4); best('memoire', p); $('#res', g).innerHTML = `<p class="enj">${p} điểm, ${n} lượt lật.</p><p><button class="go" id="ag">Bộ khác</button></p>`; $('#ag', g).onclick = again; } }
        else wait = setTimeout(hide, 1300); }; },

    pendu: (g, lv, again) => rounds(g, 'pendu', mix(nouns.filter(w => /^\p{L}{4,}$/u.test(w.w))).slice(0, 6), (T, w, done) => { const L = [...bare(w.w)], got = new Set(); let bad = 0, fin = false;
      T.innerHTML = `<p>${esc(w.vi)}</p><p class="mot" lang="fr" role="status"></p><div class="parc fuite">${train}</div><p id="con"></p><div class="opts lettres">${[...'abcdefghijklmnopqrstuvwxyz'].map(c => `<button data-c="${c}">${c}</button>`).join('')}</div><p class="dit" role="status"></p>`;
      const draw = () => { $('.mot', T).textContent = [...w.w.replace(/œ/g, 'oe')].map((c, i) => got.has(L[i]) || fin ? c : '_').join(' '); $('#con', T).textContent = `Còn ${6 - bad} lần sai trước khi tàu rời ga.`; $('.fuite svg', T).style.left = `calc((100% - 64px) * ${bad / 6})`; }; draw();
      $('.lettres', T).onclick = e => { const b = e.target.closest('button'); if (!b || b.disabled || fin) return; const c = b.dataset.c; b.disabled = true; if (L.includes(c)) { got.add(c); b.className = 'v'; } else { bad++; b.className = 'f'; }
        const win = L.every(c => got.has(c)); if (win || bad === 6) { fin = true; $$('.lettres button', T).forEach(x => x.disabled = true); } draw();
        if (fin) { const s = (w.g === 'm' ? 'un ' : 'une ') + w.w; $('.dit', T).innerHTML = `<span class="${win ? 'bon' : 'mal'}">${win ? 'Kịp tàu!' : 'Tàu đã chạy.'}</span> <b lang="fr">${esc(s)}</b>: ${esc(w.vi)}. ${esc(w.tip)}`; say(s); done(win); } }; }, again),

    vraifaux: (g, lv, again) => { let q = mix(expr.filter(e => e.lv === lv)), vies = 3, ok = 0, wrong = [];
      g.innerHTML = '<p class="info"><span id="vie"></span><span id="sc">0 đúng</span></p><div id="t"></div>';
      const next = () => { if (!q.length || !vies) return end(g, 'vraifaux', ok, 0, again, `<p>${vies ? 'Bạn đã đi hết bộ thẻ.' : 'Hết ba lượt sai.'}</p>${wrong.length ? '<h3>Cụm cần nhớ lại</h3><ul>' + wrong.map(e => `<li><b lang="fr">${esc(e.fr)}</b>: ${esc(e.vi)}</li>`).join('') + '</ul>' : ''}`);
        const e = q.pop(), real = Math.random() < .5, x = real ? e : mix(expr.filter(y => y.g !== e.g && y.vi !== e.vi))[0]; $('#vie', g).textContent = `Còn ${vies} lượt sai`;
        $('#t', g).innerHTML = `<div class="bar">${son(e.fr)}<b lang="fr" class="enj" style="margin:0">${esc(e.fr)}</b></div><p>nghĩa là</p><p class="enj">${esc(x.vi)}</p><div class="opts"><button data-r="1">Đúng nghĩa</button><button data-r="0">Bịa</button></div><p class="dit" role="status"></p><p><button class="go" id="nx" hidden>Câu tiếp</button></p>`;
        $('.opts', g).onclick = ev => { const b = ev.target.closest('button'); if (!b || b.disabled) return; const r = (b.dataset.r === '1') === real; $$('.opts button', g).forEach(x => x.disabled = true); b.className = r ? 'v' : 'f'; if (r) ok++; else { vies--; wrong.push(e); }
          $('#sc', g).textContent = ok + ' đúng'; $('#vie', g).textContent = `Còn ${vies} lượt sai`; $('.dit', g).innerHTML = `<span class="${r ? 'bon' : 'mal'}">${r ? 'Đúng.' : 'Chưa đúng.'}</span> <b lang="fr">${esc(e.fr)}</b>: ${esc(e.vi)}.`; const n = $('#nx', g); n.hidden = false; n.focus({preventScroll:true}); n.onclick = next; }; }; next(); }
  };
};
