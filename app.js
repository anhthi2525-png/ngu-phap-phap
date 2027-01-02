{
const LV = {A0:['Khởi đầu','Phát âm, chào hỏi, être và avoir','#ffe08f','#43293b','#dba52e'],A1:['Căn bản','Danh từ, mạo từ, hiện tại, đặt câu hỏi','#ffcaa6','#43293b','#e08a50'],A2:['Sơ cấp','Quá khứ, tương lai, đại từ, so sánh','#f9bccd','#43293b','#d9688a'],B1:['Trung cấp','Điều kiện, subjonctif, bị động, tường thuật','#d8c6f3','#43293b','#9a78cf'],B2:['Trung cao cấp','Lập luận, sắc thái, hòa hợp thì','#bde5c4','#43293b','#5dab74'],C1:['Cao cấp','Văn phong, giả định tinh tế, mức độ ngôn ngữ','#b5dbf3','#43293b','#5a9fcc'],C2:['Thành thạo','Tu từ, thì văn học, bẫy từ vựng','#e3cdbd','#43293b','#ae8568']};
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nb = s => esc(s).replace(/ (?=[!?;:»])/g, '\u00a0').replace(/« /g, '«\u00a0');
const md = s => nb(s).replace(/✗ \*([^*]+)\*/g, '<s lang="fr">$1</s>').replace(/\*([^*]+)\*/g, '<b lang="fr">$1</b>');
const mix = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const m = $('#m');

/* ---------- dữ liệu ---------- */
const FRX = Object.fromEntries(FR.trim().split('\n').map(l => l.split(' :: ')));
const lessons = [];
for (const [lv, txt] of RAW) {
  let L;
  for (const l of txt.split('\n')) {
    if (!l.trim()) { if (L) L.body.push(['gap']); continue; }
    if (l.startsWith('# ')) { const [id, vi, fr, sau] = l.slice(2).split(' | '), i = lessons.findIndex(x => x.id === sau); lessons.splice(i < 0 ? lessons.length : i + 1, 0, L = {id, vi, fr, lv, body:[], ex:[], q:[]}); }
    else if (l.startsWith('+ ')) { const [id, k] = l.slice(2).split(' | '); L = lessons.find(x => x.id === id); if (k) { L.lv = k; L.q.forEach(q => q.lv = k); } L.body.push(['gap']); }
    else if (l.startsWith('? ')) L.sum = l.slice(2);
    else if (l.startsWith('## ')) L.body.push(['h', l.slice(3)]);
    else if (l.startsWith('- ')) L.body.push(['li', l.slice(2)]);
    else if (l.startsWith('|')) L.body.push(['tr', l.slice(1).split('|').map(x => x.trim())]);
    else if (l.startsWith('> ')) { const i = l.indexOf(' = '); L.ex.push([l.slice(2, i), l.slice(i + 3)]); }
    else if (l.startsWith('! ')) L.err = l.slice(2);
    else if (l.startsWith('Q ')) { const [q, o, why] = l.slice(2).split(' :: '); L.q.push({q, o:o.split(' / '), why, key:L.id + ':' + L.q.length, lv:L.lv, id:L.id}); }
    else L.body.push(['p', l]);
  }
}
const ORDER = Object.keys(LV);
lessons.sort((a, b) => ORDER.indexOf(a.lv) - ORDER.indexOf(b.lv));
const byId = Object.fromEntries(lessons.map(l => [l.id, l]));
const expr = []; { let g; for (const l of EXPR.trim().split('\n')) if (l.startsWith('## ')) g = l.slice(3); else { const [fr, lit, vi, ex, exv, lv] = l.split('|').map(x => x.trim()); expr.push({fr, lit, vi, ex, exv, lv, g}); } }
const nouns = NOUNS.trim().split('\n').map(l => { const [w, g, vi, tip] = l.split('|'); return {w, g, vi, tip}; });
const verbs = parseVerbs();

/* ---------- tiến độ: số dương = có, số âm = đã bỏ, trị tuyệt đối = lúc ghi ---------- */
const KEY = 'tuyen-ngu-phap-1';
let S = {done:{}, miss:{}, best:{}};
const merge = (a, b) => { const r = {done:{}, miss:{}, best:{}};
  for (const k of ['done', 'miss']) for (const o of [a[k], b[k]]) for (const i in o || {}) if (Math.abs(o[i]) > Math.abs(r[k][i] || 0)) r[k][i] = o[i];
  for (const o of [a.best, b.best]) for (const i in o || {}) r.best[i] = Math.max(r.best[i] || 0, o[i]); return r; };
try { S = merge(S, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch {}
let doc = null, busy = false, dirty = false;
const push = async () => { if (!doc) return; dirty = true; if (busy) return; busy = true;
  try { while (dirty) { dirty = false; await doc.set({json:JSON.stringify(S)}); } } catch { $('#luu').textContent = 'Chưa đồng bộ được, tiến độ vẫn lưu trên trình duyệt này.'; }
  busy = false; };
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} push(); };
const has = (k, i) => S[k][i] > 0;
const mark = (k, i, on) => { if (has(k, i) === on || (!on && !S[k][i])) return; S[k][i] = on ? Date.now() : -Date.now(); save(); };
const missed = () => lessons.flatMap(l => l.q).filter(q => has('miss', q.key));
(async () => { try {
  const c = window.claude; if (!c?.use) return;
  const [db, user] = await Promise.all([c.use('db'), c.use('user')]); if (!db || !user) return;
  const id = await user.id(); if (!id) return;
  const d = db.doc('data/users/' + id + '/progress'), snap = await d.get();
  if (!snap.exists && snap.metadata?.fromCache) return;
  if (snap.exists) S = merge(S, JSON.parse(snap.data().json || '{}'));
  doc = d; save(); $('#luu').textContent = 'Tiến độ được lưu vào tài khoản của bạn, chỉ mình bạn thấy.';
  if (!/^#(jeu|bai-(?!hoc))/.test(location.hash) && !$('#tim').value) show();
} catch {} })();

/* ---------- đọc tiếng Pháp ---------- */
const ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9v6h4l6 5V4L7 9zm13-1.5v9a5 5 0 0 0 0-9z"/></svg>';
const son = (t, l = 'fr') => VOIX.on ? `<button class="son" data-say="${esc(t)}" data-lang="${l}" aria-label="Nghe câu ${VOIX.LANGS[l].name}">${ICON}<small>${l.toUpperCase()}</small></button>` : '<span></span>';
const say = (t, l) => { const w = VOIX.say(t, l), b = $('#avis'); b.textContent = w; b.hidden = !w; };

/* ---------- phần dùng chung ---------- */
const col = lv => `--c:${LV[lv][2]};--t:${LV[lv][3]};--d:${LV[lv][4]}`;
const train = `<svg viewBox="0 0 64 30" aria-hidden="true"><path d="M2 4h50q8 2 10 14v6H2z" fill="#fffaf7" stroke="#43293b" stroke-width="1.500"/><path d="M2 17h60v5H2z" fill="#f3a9bd"/><path d="M7 8h9v7H7zm13 0h9v7h-9zm13 0h9v7h-9zm14 0h5q4 1 5 7H47z" fill="#9fb8d6"/><circle cx="14" cy="26" r="3" fill="#43293b"/><circle cx="48" cy="26" r="3" fill="#43293b"/></svg>`;
const gares = (ls, on) => `<ol class="gares">${ls.map(l => `<li class="${has('done', l.id) ? 'x ' : ''}${l.id === on ? 'on' : ''}"><a href="#bai-${l.id}"${l.id === on ? ' aria-current="page"' : ''}><b>${esc(l.vi)}</b><span lang="fr">${esc(l.fr)}</span></a></li>`).join('')}</ol>`;
const table = rows => `<div class="scroll"><table><thead><tr>${rows[0].map(c => `<th>${md(c)}</th>`).join('')}</tr></thead><tbody>${rows.slice(1).map(r => `<tr>${r.map(c => `<td>${md(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const body = b => { let h = '', i = 0; const run = t => { const a = []; while (b[i] && b[i][0] === t) a.push(b[i++][1]); return a; };
  while (i < b.length) { const [t, v] = b[i];
    if (t === 'tr') h += table(run('tr')); else if (t === 'li') h += `<ul>${run('li').map(x => `<li>${md(x)}</li>`).join('')}</ul>`;
    else { h += t === 'h' ? `<h3>${md(v)}</h3>` : t === 'p' ? `<p>${md(v)}</p>` : ''; i++; } } return h; };
const exs = a => a.map(([f, v]) => `<div class="ex">${son(f)}<p><span lang="fr" style="color:inherit">${nb(f)}</span><br><span>${esc(v)}</span></p>${son(v, 'vi')}</div>`).join('');
/* câu hỏi trắc nghiệm; done(đúng?) */
const ask = (box, q, done) => { const d = document.createElement('div'); d.className = 'qs';
  d.innerHTML = `<p>${md(q.q)}</p><div class="opts">${mix(q.o).map(o => `<button>${esc(o)}</button>`).join('')}</div><p class="dit" role="status"></p>`; box.append(d);
  d.addEventListener('click', e => { const b = e.target.closest('.opts button'); if (!b || b.disabled) return; const ok = b.textContent === q.o[0];
    $$('.opts button', d).forEach(x => { x.disabled = true; if (x.textContent === q.o[0]) x.className = 'v'; }); if (!ok) b.className = 'f';
    $('.dit', d).innerHTML = `<span class="${ok ? 'bon' : 'mal'}">${ok ? 'Đúng.' : 'Chưa đúng.'}</span> ${md(q.why)}`; mark('miss', q.key, !ok); done(ok); }); };

/* ---------- các trang ---------- */
const AFFICHE = `<svg class="affiche" viewBox="0 0 210 250" aria-hidden="true"><rect x="3" y="3" width="204" height="244" rx="8" fill="#cfe3f8" stroke="#fffaf7" stroke-width="6"/><svg x="8" y="8" width="194" height="234" viewBox="0 0 194 234"><g opacity="0.85"><path transform="translate(8 40) scale(0.8)" d="M0 24a14 14 0 0 1 4-27 22 22 0 0 1 41-6 17 17 0 0 1 27 13 11 11 0 0 1-2 20z" fill="#fff"/></g><g opacity="0.85"><path transform="translate(128 70) scale(0.7)" d="M0 24a14 14 0 0 1 4-27 22 22 0 0 1 41-6 17 17 0 0 1 27 13 11 11 0 0 1-2 20z" fill="#fff"/></g><path d="M0 176Q97 150 194 176V234H0Z" fill="#c5e6bd"/><g transform="translate(97 188) scale(0.86)"><path d="M-58 0C-34-52-17-100-8-170L-3-180V-192H3V-180L8-170C17-100 34-52 58 0H37C30-24 15-34 0-34S-30-24-37 0Z" fill="#f3a9bd"/><path d="M-38-40L-14-66M38-40L14-66M-28-62L-10-106M28-62L10-106M-28-62L28-62M-15-108L9-150M15-108L-9-150" fill="none" stroke="#e387a0" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><rect x="-32" y="-64" width="64" height="7" fill="#e387a0" rx="2"/><rect x="-19" y="-112" width="38" height="6" fill="#e387a0" rx="2"/><rect x="-9" y="-173" width="18" height="5" fill="#e387a0" rx="2"/></g><g transform="translate(16 190) scale(0.62)"><rect x="-3" y="-34" width="6" height="34" fill="#b08a76"/><ellipse cx="0" cy="-54" rx="22" ry="22" fill="#f7bfd0"/><ellipse cx="-13" cy="-42" rx="14" ry="14" fill="#f7bfd0"/><ellipse cx="13" cy="-42" rx="14" ry="14" fill="#f7bfd0"/><ellipse cx="-6" cy="-60" rx="9" ry="9" fill="#fff8"/></g><g transform="translate(46 190) scale(0.62)"><rect x="-3" y="-34" width="6" height="34" fill="#b08a76"/><ellipse cx="0" cy="-54" rx="22" ry="22" fill="#a9d6ab"/><ellipse cx="-13" cy="-42" rx="14" ry="14" fill="#a9d6ab"/><ellipse cx="13" cy="-42" rx="14" ry="14" fill="#a9d6ab"/><ellipse cx="-6" cy="-60" rx="9" ry="9" fill="#fff8"/></g><g transform="translate(150 190) scale(0.62)"><rect x="-3" y="-34" width="6" height="34" fill="#b08a76"/><ellipse cx="0" cy="-54" rx="22" ry="22" fill="#f7bfd0"/><ellipse cx="-13" cy="-42" rx="14" ry="14" fill="#f7bfd0"/><ellipse cx="13" cy="-42" rx="14" ry="14" fill="#f7bfd0"/><ellipse cx="-6" cy="-60" rx="9" ry="9" fill="#fff8"/></g><g transform="translate(178 190) scale(0.62)"><rect x="-3" y="-34" width="6" height="34" fill="#b08a76"/><ellipse cx="0" cy="-54" rx="22" ry="22" fill="#a9d6ab"/><ellipse cx="-13" cy="-42" rx="14" ry="14" fill="#a9d6ab"/><ellipse cx="13" cy="-42" rx="14" ry="14" fill="#a9d6ab"/><ellipse cx="-6" cy="-60" rx="9" ry="9" fill="#fff8"/></g><path d="M0 204H194V234H0Z" fill="#fffaf7"/><g transform="translate(14 176) scale(.9)"><path d="M4 32C4 16 15 9 24 9S44 16 44 32C40 37 36 35 34 29 31 25 17 25 14 29 12 35 8 37 4 32Z" fill="#e9ab5f"/><path d="M15 12L17 26M24 9v16M33 12L31 26M8 20l7 9M40 20l-7 9" fill="none" stroke="#c98238" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></g><g transform="translate(74 172) scale(1)"><path d="M5 21C5 10 14 7 24 7S43 10 43 21Z" fill="#f3a9bd"/><rect x="5" y="20" width="38" height="5" fill="#e98aa5" rx="2.5"/><rect x="8" y="25" width="32" height="5" fill="#fff4dc" rx="2"/><path d="M5 31H43C43 39 34 42 24 42S5 39 5 31Z" fill="#f3a9bd"/><rect x="5" y="29" width="38" height="4" fill="#e98aa5" rx="2"/><path d="M13 15c3-3 6-4 9-4" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></g><g transform="translate(138 176) scale(.9)"><path d="M4 24H44L39 40H9Z" fill="#e9ab5f"/><path d="M12 27l2 11M20 27v11M28 27v11M36 27l-2 11" fill="none" stroke="#c98238" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><rect x="4" y="21" width="40" height="5" fill="#fff1cf" rx="2.5"/><path d="M4 13C8 8 14 8 18 13 17 20 13 25 11 25S5 20 4 13Z" fill="#e5647f"/><path d="M7 10h8l-4 4z" fill="#7cc08e"/><path d="M17 10C21 5 27 5 31 10 30 17 26 22 24 22S18 17 17 10Z" fill="#e5647f"/><path d="M20 7h8l-4 4z" fill="#7cc08e"/><path d="M30 13C34 8 40 8 44 13 43 20 39 25 37 25S31 20 30 13Z" fill="#e5647f"/><path d="M33 10h8l-4 4z" fill="#7cc08e"/></g></svg></svg>`;
const home = () => {
  const n = lessons.filter(l => has('done', l.id)).length, next = lessons.find(l => !has('done', l.id)) || lessons[0];
  const wagon = x => `<g transform="translate(${x} 0)"><rect x="4" y="14" width="372" height="96" rx="10" fill="#fffaf7"/><rect x="4" y="80" width="372" height="18" fill="#a5dccb"/><rect x="4" y="98" width="372" height="12" fill="#f3a9bd"/>${[24, 142, 260].map((w, i) => `<rect x="${w}" y="28" width="92" height="46" rx="6" fill="#8f93b8"/><path d="M${w} 34q0-6 6-6h30l-26 46h-10z" fill="#a9add0"/><circle cx="${w + 34 + i * 12}" cy="50" r="9" fill="${['#e8b48c', '#8a5a3c', '#f0c9a4'][i]}"/><path d="M${w + 20 + i * 12} 74q2-15 14-15t14 15z" fill="${['#f3a9bd', '#ffdf94', '#cdbbee'][i]}"/>`).join('')}<path d="M129 24v82M247 24v82" stroke="#e6cdd6" stroke-width="3"/><circle cx="70" cy="114" r="11" fill="#43293b"/><circle cx="310" cy="114" r="11" fill="#43293b"/></g>`;
  m.innerHTML = `<section class="quai"><div class="in"><div class="plaque"><h1>Ngữ pháp tiếng Pháp, từ A0 đến C2</h1><p>${lessons.length} ga trên 7 tuyến. Mỗi ga có giải thích Pháp – Việt, ví dụ dịch sẵn và bài tập.</p><p><a class="go" style="background:#b23a62;color:#fff;border-color:#b23a62" href="#bai-${next.id}">${n ? 'Đi tiếp' : 'Lên tàu'}: ${esc(next.vi)}</a></p></div>${AFFICHE}</div>
  <svg class="train" viewBox="0 0 1140 124" preserveAspectRatio="xMinYMax meet" aria-hidden="true">${[0, 380, 760].map(wagon).join('')}</svg><div class="bord"></div></section><div class="in">${plan()}
  <h2>Học theo tài liệu của mình</h2>${routes()}<h2>Nghỉ giữa đường</h2>${jeuxList(3)}</div>`; };
const plan = () => `<div class="plan">${ORDER.map(k => { const ls = lessons.filter(l => l.lv === k), d = ls.filter(l => has('done', l.id)).length; return `<a class="ligne" style="${col(k)}" href="#${k.toLowerCase()}"><span class="rond">${k}</span><span class="voie"><b>${LV[k][0]}: ${LV[k][1]}</b><span class="rail">${ls.map(l => `<i class="${has('done', l.id) ? 'x' : ''}"></i>`).join('')}</span></span><small>${d}/${ls.length} ga</small></a>`; }).join('')}</div>`;
const routes = () => `<div class="jeux">${LO_TRINH.map(([h, ten, ta], i) => `<a href="#${h}" style="${col(['A2', 'B1'][i])}"><b>${ten}</b><p>${ta}</p></a>`).join('')}</div>`;
const route = ([, ten, ta, ph]) => { m.innerHTML = `<section class="tete" style="${col('A2')}"><div class="in"><h1>${ten}</h1><p>${ta}</p></div></section><div class="in" style="${col('A2')};padding-bottom:40px">${ph.map(([t, ids]) => `<h2>${t}</h2>${gares(ids.split(' ').map(i => byId[i]))}`).join('')}</div>`; };
const level = k => { m.innerHTML = `<section class="tete" style="${col(k)}"><div class="in"><h1>Tuyến ${k}: ${LV[k][0]}</h1><p>${LV[k][1]}.</p></div></section><div class="in" style="${col(k)}">${gares(lessons.filter(l => l.lv === k))}<p style="padding-bottom:40px"><a class="go" href="#jeu-quiz" data-lv="${k}">Kiểm tra tuyến ${k}</a></p></div>`; };
const lesson = l => { const i = lessons.indexOf(l), p = lessons[i - 1], n = lessons[i + 1];
  m.innerHTML = `<section class="tete" style="${col(l.lv)}"><div class="in"><a href="#${l.lv.toLowerCase()}">Tuyến ${l.lv}</a><h1>${esc(l.vi)}</h1><p lang="fr">${esc(l.fr)}</p></div></section>
  <div class="in lecon" style="${col(l.lv)}"><article class="corps"><div class="deux"><div><h2>Tiếng Việt</h2><p>${md(l.sum)}</p></div><div lang="fr"><h2>En français</h2><p>${esc(FRX[l.id] || '')}</p></div></div>
  ${body(l.body)}<h2>Ví dụ</h2>${VOIX.on ? '<p><a href="#giong-doc">Đổi giọng đọc</a></p>' : ''}${exs(l.ex)}<div class="gaffe"><b>Lưu ý.</b> ${md(l.err)}</div><h2>Luyện tập</h2><div id="ex"></div>
  <p><button id="xong" class="go"></button></p><div class="suite">${p ? `<a href="#bai-${p.id}">Ga trước: ${esc(p.vi)}</a>` : '<span></span>'}${n ? `<a href="#bai-${n.id}">Ga sau: ${esc(n.vi)}</a>` : ''}</div></article>
  <aside class="cote" aria-label="Các bài cùng tuyến">${gares(lessons.filter(x => x.lv === l.lv), l.id)}</aside></div>`;
  const b = $('#xong'), txt = () => b.textContent = has('done', l.id) ? 'Đã học xong. Bấm để bỏ đánh dấu' : 'Đánh dấu đã học xong'; txt();
  b.onclick = () => { mark('done', l.id, !has('done', l.id)); txt(); };
  let c = 0; l.q.forEach(q => ask($('#ex'), q, () => { if (++c === l.q.length) { mark('done', l.id, true); txt(); } })); };

const JEUX = {quiz:['Soát vé','Mười câu trắc nghiệm. Mỗi câu đúng đưa tàu đi thêm một ga.','A2'],paires:['Nối toa','Ghép thành ngữ Pháp với nghĩa tiếng Việt.','B1'],ordre:['Xếp câu','Sắp các từ bị xáo thành câu tiếng Pháp đúng.','B2'],conj:['Chia động từ','Gõ đúng dạng động từ theo ngôi và thì.','C1'],lela:['Le hay la?','Sáu mươi giây đoán giống của danh từ.','A1'],ecoute:['Nghe và gõ','Nghe một câu tiếng Pháp rồi gõ lại cho đúng.','B1'],trou:['Từ còn thiếu','Điền từ bị che trong câu, có nghĩa tiếng Việt gợi ý.','A2'],temps:['Thì gì đây?','Nhìn dạng động từ, đoán tên thì.','B2'],memoire:['Lật thẻ','Tìm cặp danh từ Pháp và nghĩa Việt.','A1'],pendu:['Kịp tàu','Đoán từng chữ cái trước khi tàu rời ga.','C1'],vraifaux:['Thật hay bịa?','Nghĩa của thành ngữ là thật hay bịa? Sai ba lần là dừng.','B1'],erreurs:['Ôn câu sai','Làm lại những câu bạn từng trả lời sai.','C2']};
const jeuxList = n => `<div class="jeux">${Object.entries(JEUX).slice(0, n).map(([k, [t, d, c]]) => `<a href="#jeu-${k}" style="${col(c)}"><b>${t}</b><p>${d}</p><small>${k === 'erreurs' ? missed().length + ' câu đang chờ' : S.best[k] ? 'Kỷ lục: ' + S.best[k] : 'Chưa chơi'}</small></a>`).join('')}</div>`;

let lvSel = 'A1', stop = () => {};
const chips = (opts, cur) => `<div class="bar" role="group" aria-label="Chọn trình độ">${opts.map(o => `<button data-l="${o}" aria-pressed="${o === cur}">${o}</button>`).join('')}</div>`;
const game = k => { const [t, d] = JEUX[k]; const lv = k === 'paires' || k === 'vraifaux' ? ORDER.slice(1) : k === 'temps' ? ['A2', 'B1', 'B2'] : k === 'conj' ? ['A1', 'A2', 'B1', 'B2'] : ['quiz', 'ordre', 'ecoute', 'trou'].includes(k) ? ORDER : null;
  let cur = lv && (lv.includes(lvSel) ? lvSel : ORDER.indexOf(lvSel) > ORDER.indexOf(lv[lv.length - 1]) ? lv[lv.length - 1] : lv[0]);
  m.innerHTML = `<div class="in jeu"><p style="margin:22px 0 6px"><a href="#tro-choi">Tất cả trò chơi</a></p><h1>${t}</h1><p>${d}</p><div id="lv"></div><div id="g"></div></div>`;
  const go = () => { stop(); stop = () => {}; if (lv) $('#lv').innerHTML = chips(lv, cur); PLAY[k]($('#g'), cur, go); };
  $('#lv').onclick = e => { const b = e.target.closest('[data-l]'); if (b) { cur = lvSel = b.dataset.l; go(); $(`#lv [data-l="${cur}"]`).focus(); } }; go(); };
/* vòng chơi nhiều lượt có tàu chạy */
const rounds = (g, k, items, turn, again) => { let i = 0; const N = items.length, P = [], R = [];
  g.innerHTML = `<div class="info"><span id="no"></span><span id="sc"></span></div><div class="parc">${train}</div><div id="t"></div><p class="bar"><button id="pv">← Câu trước</button><button id="nx"></button></p>`;
  const T = $('#t', g), nx = $('#nx', g), pv = $('#pv', g), good = () => R.filter(Boolean).length;
  const info = () => { const ok = good(), fait = R[i] !== undefined; $('#no', g).textContent = `Câu ${i + 1}/${N}`; $('#sc', g).textContent = `${ok} đúng`; $('.parc svg', g).style.left = `calc((100% - 64px) * ${ok / N})`; pv.disabled = !i; nx.className = fait ? 'go' : ''; nx.textContent = i + 1 === N ? 'Xem kết quả' : fait ? 'Câu tiếp →' : 'Bỏ qua →'; };
  const step = () => { if (i >= N) return end(g, k, good(), N, again); const j = i; info(); if (P[j]) { T.replaceChildren(P[j]); return; }
    P[j] = document.createElement('div'); T.replaceChildren(P[j]); turn(P[j], items[j], r => { R[j] = r; info(); nx.focus({preventScroll:true}); }); };
  nx.onclick = () => { i++; step(); }; pv.onclick = () => { if (i) { i--; step(); } }; step(); };
const end = (g, k, ok, N, again, extra = '') => { const rec = k !== 'erreurs' && ok > (S.best[k] || 0); if (rec) { S.best[k] = ok; save(); }
  g.innerHTML = `<p class="fin">${ok}${N ? '/' + N : ''}</p><p>${rec ? 'Kỷ lục mới của bạn!' : N && ok === N ? 'Không sai câu nào.' : N && ok < N / 2 ? 'Xem lại bài rồi thử lần nữa nhé.' : 'Khá lắm, thử thêm lượt nữa nhé.'}</p>${extra}<p class="bar"><button class="go" id="ag">Chơi lại</button>${missed().length && k !== 'erreurs' ? '<a href="#jeu-erreurs">Ôn câu sai</a>' : ''}</p>`; $('#ag', g).onclick = again; };
const PLAY = {
  quiz: (g, lv, again) => rounds(g, 'quiz', mix(lessons.filter(l => l.lv === lv).flatMap(l => l.q)).slice(0, 10), quizTurn, again),
  erreurs: (g, lv, again) => { const a = mix(missed()).slice(0, 10); if (!a.length) { g.innerHTML = '<p class="enj">Chưa có câu sai nào để ôn.</p><p><a class="go" href="#jeu-quiz">Chơi Soát vé</a></p>'; return; } rounds(g, 'erreurs', a, quizTurn, again); },
  ordre: (g, lv, again) => { const a = mix(lessons.filter(l => l.lv === lv).flatMap(l => l.ex)).filter(([f]) => { const n = f.split(' ').filter(w => /\p{L}/u.test(w)).length; return n > 3 && n < 12; }).slice(0, 8);
    rounds(g, 'ordre', a, (T, [f, v], done) => { const goal = f.split(' ').reduce((r, w) => { if (/\p{L}|\d/u.test(w)) r.push(w); else r[r.length - 1] += ' ' + w; return r; }, []); let bank; do bank = mix(goal.map((w, i) => ({w, i}))); while (bank.every((x, i) => x.w === goal[i])); let put = [];
      T.innerHTML = `<p class="enj">${esc(v)}</p><div class="zone" aria-label="Câu của bạn"></div><div class="opts"></div><p class="bar"><button class="go" id="ck">Kiểm tra</button><button id="rs">Xếp lại</button></p><p class="dit" role="status"></p>`;
      const draw = () => { const B = (a, on) => a.map(x => `<button lang="fr" data-i="${x.i}">${esc(x.w)}</button>`).join(''); $('.zone', T).innerHTML = B(put); $('.opts', T).innerHTML = B(bank.filter(x => !put.includes(x))); }; draw();
      const tap = e => { const b = e.target.closest('[data-i]'); if (!b || $('#ck', T).disabled) return; const x = bank.find(x => x.i == b.dataset.i); put = put.includes(x) ? put.filter(y => y !== x) : [...put, x]; draw(); };
      $('.zone', T).onclick = $('.opts', T).onclick = tap; $('#rs', T).onclick = () => { put = []; draw(); };
      $('#ck', T).onclick = () => { if (put.length < bank.length) { $('.dit', T).textContent = 'Còn từ chưa dùng.'; return; } const ok = put.map(x => x.w).join(' ') === goal.join(' '); $('#ck', T).disabled = $('#rs', T).disabled = true;
        $('.dit', T).innerHTML = `<span class="${ok ? 'bon' : 'mal'}">${ok ? 'Đúng.' : 'Chưa khớp câu mẫu.'}</span> <span lang="fr">${esc(f)}</span>`; say(f); done(ok); }; }, again); },
  conj: (g, lv, again) => { const ts = TENSES.filter(t => t.lv === lv), items = Array.from({length:10}, () => ({v:mix(verbs)[0], t:mix(ts)[0], i:Math.random() * 6 | 0}));
    rounds(g, 'conj', items, (T, {v, t, i}, done) => { const form = conj(v, t.k)[i], s = subj(i, form, t.k);
      T.innerHTML = `<p style="margin:0">${t.n}</p><p class="enj"><span lang="fr">${esc(s)}</span>… <span lang="fr">(${v.inf})</span></p><form class="bar"><input id="rep" lang="fr" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Dạng động từ"><button class="go">Kiểm tra</button></form><div class="bar touches">${[...'éèêëàâçîïôûù'].map(c => `<button type="button" data-c="${c}">${c}</button>`).join('')}</div><p class="dit" role="status">${v.inf}: ${v.vi}.</p>`;
      const inp = $('#rep', T); inp.focus({preventScroll:true}); $('.touches', T).onclick = e => { const c = e.target.dataset.c; if (c && !inp.disabled) { inp.setRangeText(c, inp.selectionStart, inp.selectionEnd, 'end'); inp.focus(); } };
      $('form', T).onsubmit = e => { e.preventDefault(); if (inp.disabled) return; const r = inp.value.trim().toLowerCase().replace(/’/g, "'").replace(/\s+/g, ' ').replace(/^(que |qu')/, '').replace(/^(je |j'|tu |il |nous (?=\S)|vous (?=\S)|ils )/, ''); if (!r) return;
        const re = new RegExp('^' + form.replace(/\((\w)\)/g, '$1?') + '$'), bare = x => x.normalize('NFD').replace(/\p{M}/gu, ''), ok = re.test(r), near = !ok && new RegExp('^' + bare(form).replace(/\((\w)\)/g, '$1?') + '$').test(bare(r));
        inp.disabled = true; $('.bar button', T).disabled = true; $('.dit', T).innerHTML = `<span class="${ok ? 'bon' : 'mal'}">${ok ? 'Đúng.' : near ? 'Sai dấu.' : 'Chưa đúng.'}</span> <b lang="fr">${esc(s + form)}</b>`; done(ok); }; }, again); },
  paires: (g, lv, again) => { const a = mix(expr.filter(e => e.lv === lv)).slice(0, 6); let pick = null, left = a.length, bad = 0; const t0 = Date.now();
    g.innerHTML = `<p class="info"><span>Chọn một ô bên trái rồi một ô bên phải.</span><span id="er">0 lần nhầm</span></p><div class="paires"><div>${mix(a).map(e => `<button lang="fr" data-s="f" data-i="${a.indexOf(e)}">${esc(e.fr)}</button>`).join('')}</div><div>${mix(a).map(e => `<button data-s="v" data-i="${a.indexOf(e)}">${esc(e.vi)}</button>`).join('')}</div></div><div id="res" role="status"></div>`;
    $('.paires', g).onclick = e => { const b = e.target.closest('button'); if (!b || b.disabled) return; $$('.f', g).forEach(x => x.classList.remove('f'));
      if (!pick || pick.dataset.s === b.dataset.s) { pick?.setAttribute('aria-pressed', false); pick = pick === b ? null : b; pick?.setAttribute('aria-pressed', true); return; }
      pick.setAttribute('aria-pressed', false); if (pick.dataset.i === b.dataset.i) { [pick, b].forEach(x => { x.className = 'v'; x.disabled = true; }); left--; } else { [pick, b].forEach(x => x.classList.add('f')); $('#er', g).textContent = ++bad + ' lần nhầm'; } pick = null;
      if (!left) { const pts = Math.max(0, a.length * 10 - bad * 5); if (pts > (S.best.paires || 0)) { S.best.paires = pts; save(); } $('#res', g).innerHTML = `<p class="enj">${pts} điểm, ${Math.round((Date.now() - t0) / 1000)} giây.</p>${a.map(locution).join('')}<p><button class="go" id="ag">Bộ khác</button></p>`; $('#ag', g).onclick = again; } }; },
  lela: (g, lv, again) => { g.innerHTML = '<p>Bấm le hoặc la. Trên máy tính, dùng phím mũi tên trái và phải.</p><p><button class="go" id="st">Bắt đầu 60 giây</button></p>';
    $('#st', g).onclick = () => { let q = mix(nouns), ok = 0, n = 0, wrong = []; const t1 = Date.now() + 60000;
      g.innerHTML = '<p class="info"><span id="ti">60 giây</span><span id="sc">0 đúng</span></p><p class="enj" id="w"></p><div class="lela"><button data-g="m">le</button><button data-g="f">la</button></div><p class="dit" role="status"></p>';
      const next = () => { if (!q.length) q = mix(nouns); $('#w', g).innerHTML = `<span lang="fr">… ${esc(q[0].w)}</span> <span style="font-weight:400;font-size:17px;color:var(--dim)">${esc(q[0].vi)}</span>`; };
      const ans = x => { const w = q.shift(), r = x === w.g; n++; if (r) ok++; else wrong.push(w); const art = /^[aeiouéèêh]/.test(w.w) ? (w.g === 'm' ? 'un ' : 'une ') : w.g === 'm' ? 'le ' : 'la '; $('.dit', g).innerHTML = `<span class="${r ? 'bon' : 'mal'}">${r ? 'Đúng' : 'Sai'}: <span lang="fr">${esc(art + w.w)}</span>.</span> ${esc(w.tip)}`; $('#sc', g).textContent = ok + ' đúng'; next(); };
      const key = e => { if (e.target.matches('input')) return; if (e.key === 'ArrowLeft') ans('m'); if (e.key === 'ArrowRight') ans('f'); };
      const iv = setInterval(() => { const s = Math.ceil((t1 - Date.now()) / 1000); if (s > 0) { $('#ti', g).textContent = s + ' giây'; return; } stop(); stop = () => {}; end(g, 'lela', ok, 0, again, `<p>${ok}/${n} câu đúng.</p>${wrong.length ? '<h3>Từ cần nhớ lại</h3><ul>' + wrong.map(w => `<li><b lang="fr">${w.g === 'm' ? 'un' : 'une'} ${esc(w.w)}</b>: ${esc(w.vi)}. ${esc(w.tip)}</li>`).join('') + '</ul>' : ''}`); }, 250);
      addEventListener('keydown', key); stop = () => { clearInterval(iv); removeEventListener('keydown', key); };
      $('.lela', g).onclick = e => { const b = e.target.closest('button'); if (b) ans(b.dataset.g); }; next(); }; }
};
const best = (k, n) => { if (n > (S.best[k] || 0)) { S.best[k] = n; save(); } };
Object.assign(PLAY, JEUX_PLUS({$, $$, esc, mix, son, say, rounds, end, lessons, expr, nouns, verbs, best, train}));
function quizTurn(T, q, done) { ask(T, q, ok => { if (!ok) $('.dit', T).insertAdjacentHTML('beforeend', ` <a href="#bai-${q.id}">Xem bài</a>`); done(ok); }); $('.qs>p', T).className = 'enj'; }

function locution(e) { return `<div class="loc">${son(e.fr)}<div><h3 lang="fr">${esc(e.fr)}</h3><p><strong>${esc(e.vi)}</strong></p>${e.lit ? `<p><small>Nghĩa đen: ${esc(e.lit)}</small></p>` : ''}<p><b lang="fr">${esc(e.ex)}</b><br>${esc(e.exv)}</p><small>${e.lv}</small></div><div class="sons">${son(e.ex)}${son(e.exv, 'vi')}</div></div>`; }
let xl = 'Tất cả';
const expressions = () => { m.innerHTML = `<div class="in" style="padding-bottom:48px"><h1 style="margin-top:28px">Thành ngữ và cách nói</h1><p>${expr.length} cụm từ, có nghĩa đen, nghĩa thật và câu ví dụ dịch sẵn.</p><div id="lx"></div><div id="le"></div></div>`;
  const draw = () => { $('#lx').innerHTML = chips(['Tất cả', ...ORDER.slice(1)], xl); let g; $('#le').innerHTML = expr.filter(e => xl === 'Tất cả' || e.lv === xl).map(e => (e.g !== g ? `<h2>${g = e.g}</h2>` : '') + locution(e)).join(''); }; draw();
  $('#lx').onclick = e => { const b = e.target.closest('[data-l]'); if (b) { xl = b.dataset.l; draw(); $(`#lx [data-l="${xl}"]`).focus(); } }; };
let vb = 'être';
const conjPage = () => { m.innerHTML = `<div class="in"><h1 style="margin-top:28px">Bảng chia động từ</h1><p>${verbs.length} động từ thông dụng ở ${TENSES.length} thì. Phần trong ngoặc thêm khi chủ ngữ là giống cái hoặc số nhiều.</p><p class="bar"><label for="vb">Động từ</label><select id="vb">${verbs.map(v => `<option value="${v.inf}">${v.inf} (${v.vi})</option>`).join('')}</select><a href="#jeu-conj">Luyện chia động từ</a></p><div class="conj" lang="fr"></div></div>`;
  const s = $('#vb'), draw = () => { const v = verbs.find(v => v.inf === vb); $('.conj').innerHTML = TENSES.map(t => `<section><h3>${t.n}</h3>${conj(v, t.k).map((f, i) => `<p>${esc(subj(i, f, t.k))}<b lang="fr">${esc(f)}</b></p>`).join('')}</section>`).join(''); }; s.value = vb; s.onchange = () => { vb = s.value; draw(); }; draw(); };
const voix = () => { const S = VOIX.store;
  m.innerHTML = `<div class="in jeu"><h1 style="margin-top:28px">Giọng đọc</h1><p>Tiếng Việt dùng giọng miền Nam có sẵn trong trang, máy nào cũng nghe được. Tiếng Pháp dùng giọng tự nhiên nhất trong trình duyệt của bạn. Bạn có thể đổi cả hai.</p>
  <p class="bar"><label for="vGen">Giọng nam hay nữ</label><select id="vGen"><option value="auto">Tự chọn giọng hay nhất</option><option value="f">Giọng nữ</option><option value="m">Giọng nam</option><option value="mix">Xen kẽ nam và nữ</option></select></p>
  ${['fr', 'vi'].map(l => `<p class="bar"><label for="v-${l}">Giọng ${VOIX.LANGS[l].name}</label><select id="v-${l}"></select><button data-say="${esc(VOIX.LANGS[l].demo)}" data-lang="${l}">Nghe thử</button></p>`).join('')}<p id="vTip" role="status"></p></div>`;
  const draw = () => { if (!$('#vGen')) return; $('#vGen').value = S.vg;
    for (const l of ['fr', 'vi']) { const L = VOIX.list(l), c = VOIX.pick(l), el = $('#v-' + l); sud = l === 'vi' ? Object.entries(VOIX.SUD).map(([k, n]) => `<option value="@${k}"${VOIX.sud === k ? ' selected' : ''}>${n}</option>`).join('') : ''; el.disabled = !L.length && !sud; el.innerHTML = sud + (L.length ? L.map(v => `<option value="${esc(v.name)}"${v === c && !(sud && VOIX.sud) ? ' selected' : ''}>${esc(v.name)}${{m:' (nam)', f:' (nữ)'}[VOIX.gender(v)] || ''}</option>`).join('') : sud ? '' : `<option>Chưa có giọng ${VOIX.LANGS[l].name}</option>`); }
    const miss = {m:['m'], f:['f'], mix:['m', 'f']}[S.vg]?.filter(g => !VOIX.list('fr').some(v => VOIX.gender(v) === g)) || [];
    $('#vTip').textContent = [miss.length ? `Trình duyệt này chưa có giọng Pháp ${miss.map(g => g === 'm' ? 'nam' : 'nữ').join(' và ')}, trang dùng giọng khác thay thế.` : '', VOIX.natural('fr') ? '' : 'Giọng tự nhiên nhất có sẵn trong Microsoft Edge (giọng “Natural”) và Google Chrome (giọng “Google français”). Trên iPhone và Mac, tải giọng “Nâng cao” trong Cài đặt, Trợ năng, Nội dung được đọc, Giọng nói.'].join(' ').trim(); };
  VOIX.onlist = draw; draw();
  $('#vGen').onchange = e => { S.vg = e.target.value; VOIX.save(); draw(); say(VOIX.LANGS.fr.demo, 'fr'); };
  for (const l of ['fr', 'vi']) $('#v-' + l).onchange = e => { const x = e.target.value; if (l === 'vi') VOIX.setSud(x[0] === '@' ? x.slice(1) : ''); if (x[0] !== '@') S.voice[l] = x; S.vg = 'auto'; VOIX.save(); draw(); say(VOIX.LANGS[l].demo, l); }; };
const fold = s => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd').replace(/œ/g, 'oe').replace(/’/g, "'");
const search = q => { const f = fold(q), ls = lessons.map(l => [l, fold(l.vi + ' ' + l.fr).includes(f) ? 2 : fold(l.sum + JSON.stringify(l.body)).includes(f) ? 1 : 0]).filter(x => x[1]).sort((a, b) => b[1] - a[1]).map(x => x[0]).slice(0, 30), es = expr.filter(e => fold(e.fr + ' ' + e.vi).includes(f)).slice(0, 30);
  m.innerHTML = `<div class="in" style="min-height:60vh;padding-bottom:40px"><h1 style="margin-top:28px">Kết quả cho “${esc(q)}”</h1>${ls.length ? '<h2>Bài học</h2>' + gares(ls) : ''}${es.length ? '<h2>Thành ngữ</h2>' + es.map(locution).join('') : ''}${ls.length + es.length ? '' : '<p>Không tìm thấy. Thử một từ ngắn hơn, ví dụ “mạo từ” hoặc “imparfait”.</p>'}</div>`; };

/* ---------- điều hướng ---------- */
function show() { stop(); stop = () => {}; const h = decodeURIComponent(location.hash.slice(1)) || 'home', L = byId[h.replace(/^bai-/, '')], J = h.replace(/^jeu-/, '');
  if (h.startsWith('jeu-') && JEUX[J]) game(J); else if (h.startsWith('bai-') && L) lesson(L); else if (LV[h.toUpperCase()]) level(h.toUpperCase());
  else if (h === 'tro-choi') m.innerHTML = `<div class="in"><h1 style="margin-top:28px">Trò chơi luyện tập</h1>${jeuxList(99)}</div>`;
  else if (h === 'bai-hoc') m.innerHTML = `<div class="in"><h1 style="margin-top:28px">Bảy tuyến bài học</h1>${plan()}<h2>Học theo tài liệu của mình</h2><div style="padding-bottom:40px">${routes()}</div></div>`;
  else if (LO_TRINH.some(x => x[0] === h)) route(LO_TRINH.find(x => x[0] === h));
  else if (h === 'thanh-ngu') expressions(); else if (h === 'dong-tu') conjPage(); else if (h === 'giong-doc') voix(); else home();
  const cur = h.startsWith('jeu-') ? 'tro-choi' : h.startsWith('bai-') || LV[h.toUpperCase()] || LO_TRINH.some(x => x[0] === h) ? 'bai-hoc' : h; $$('nav a').forEach(a => a.hash === '#' + cur ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); }
/* Quay về / Chuyển tiếp: tự nhớ đường đi; chưa có đường đi thì về trang cha hoặc sang bài, trò kế tiếp */
const here = () => decodeURIComponent(location.hash.slice(1)) || 'home';
const voie = [here()]; let pos = 0;
const parent = h => h.startsWith('jeu-') ? 'tro-choi' : h.startsWith('bai-') && byId[h.slice(4)] ? byId[h.slice(4)].lv.toLowerCase() : LV[h.toUpperCase()] || LO_TRINH.some(x => x[0] === h) ? 'bai-hoc' : h === 'home' ? '' : 'home';
const suivant = h => { const in_ = (a, x, p) => { const n = a[a.indexOf(x) + 1]; return n ? p + n : ''; };
  return h === 'home' ? 'bai-hoc' : h === 'bai-hoc' ? 'a0' : h === 'tro-choi' ? 'jeu-quiz' : h.startsWith('jeu-') ? in_(Object.keys(JEUX), h.slice(4), 'jeu-') : h.startsWith('bai-') && byId[h.slice(4)] ? in_(lessons.map(l => l.id), h.slice(4), 'bai-') : LV[h.toUpperCase()] ? 'bai-' + lessons.find(l => l.lv === h.toUpperCase()).id : ''; };
const cibles = () => [pos ? voie[pos - 1] : parent(voie[pos]), voie[pos + 1] || suivant(voie[pos])];
const boutons = () => { const [a, b] = cibles(); $('#ve').disabled = !a && !$('#tim').value; $('#tiep').disabled = !b; };
$('#ve').onclick = () => { if ($('#tim').value) { $('#tim').value = ''; show(); boutons(); return; } const a = cibles()[0]; if (!a) return; if (!pos) { voie.unshift(a); pos = 1; } pos--; location.hash = a; };
$('#tiep').onclick = () => { const b = cibles()[1]; if (!b) return; if (!voie[pos + 1]) voie.push(b); pos++; location.hash = b; };
addEventListener('hashchange', () => { const h = here(); if (h !== voie[pos]) { if (h === voie[pos - 1]) pos--; else if (h === voie[pos + 1]) pos++; else { voie.splice(pos + 1); voie.push(h); pos++; } }
  $('#tim').value = ''; $('#avis').hidden = true; show(); boutons(); scrollTo(0, 0); });
$('#tim').addEventListener('input', e => { const q = e.target.value.trim(); stop(); stop = () => {}; q.length > 1 ? search(q) : show(); boutons(); });
document.addEventListener('click', e => { const b = e.target.closest('[data-say]'); if (b) say(b.dataset.say, b.dataset.lang); const l = e.target.closest('a[data-lv]'); if (l) lvSel = l.dataset.lv;
  const a = e.target.closest('a[href^="#"]'); if (a && a.hash === location.hash && $('#tim').value) { $('#tim').value = ''; show(); } });
show(); boutons();
window.APP = {lessons, expr, nouns, verbs, FRX};
}
