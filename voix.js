/* Giọng đọc: cùng cách chọn và cùng khóa lưu (editoVoice) với các trang Édito và Từ vựng xuyên Canada */
window.VOIX = (() => {
  const LANGS = {fr:{tag:'fr-FR', name:'tiếng Pháp', demo:'Bonjour ! On apprend la grammaire ensemble ?'}, vi:{tag:'vi-VN', name:'tiếng Việt', demo:'Xin chào! Mình cùng học ngữ pháp nhé.'}};
  const on = 'speechSynthesis' in window;
  let voices = [], store = {voice:{}, vg:'auto'}, mixN = 0, onlist = () => {};
  try { const v = JSON.parse(localStorage.getItem('editoVoice') || 'null'); if (v) store = {voice:v.voice || {}, vg:v.vg || 'auto'}; } catch {}
  const save = () => { try { localStorage.setItem('editoVoice', JSON.stringify(store)); } catch {} };
  const load = () => { try { voices = speechSynthesis.getVoices() || []; } catch {} };
  const low = v => (v.lang || '').toLowerCase().replace('_', '-');
  /* giọng tự nhiên lên trước: Edge "Natural/Online", Chrome "Google", Apple "Premium/Enhanced/Siri" */
  const score = (v, l) => { const n = v.name; let s = low(v) === LANGS[l].tag.toLowerCase() ? 5 : 0;
    if (/natural|neural/i.test(n)) s += 40; if (/online/i.test(n)) s += 20; if (/^google/i.test(n)) s += 30; if (/premium/i.test(n)) s += 25;
    if (/enhanced|siri/i.test(n)) s += 15; if (/compact|eloquence|espeak/i.test(n)) s -= 20; if (!v.localService) s += 3; return s; };
  const list = l => voices.filter(v => low(v).startsWith(l)).sort((a, b) => score(b, l) - score(a, l));
  const bare = s => ' ' + s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z]+/g, ' ') + ' ';
  const MALE = / (thomas|henri|paul|antoine|jean|guillaume|mathieu|nicolas|remy|claude|jacques|fabrice|gerard|alain|yves|frederic|jerome|louis|pierre|olivier|felix|benoit|vincent|thierry|hugo|lucien|gabriel|maxime|maurice|sebastien|namminh|nam minh|minh|male|homme|man) /;
  const FEMALE = / (denise|amelie|audrey|marie|julie|hortense|sylvie|eloise|vivienne|viviennemultilingual|celine|brigitte|charlotte|coralie|jacqueline|josephine|yvette|ariane|chantal|lea|aurelie|virginie|alice|celeste|linh|hoaimy|hoai my|mai|lan|female|femme|woman|google) /;
  const gender = v => { const n = bare(v.name).replace(/multilingual/g, ''); return FEMALE.test(n) ? 'f' : MALE.test(n) ? 'm' : ''; };
  const pick = (l, turn) => { load(); const L = list(l);
    if (store.vg !== 'auto') { if (store.vg === 'mix' && turn) mixN++; const g = store.vg === 'mix' ? (mixN % 2 ? 'f' : 'm') : store.vg, v = L.find(v => gender(v) === g); if (v) return v; }
    return L.find(v => v.name === store.voice[l]) || L[0] || null; };
  /* giọng miền Nam: thu sẵn trong audio/vi/<nu|nam>-<0..11>.json, mỗi dòng [mã câu, mp3 base64]; '' = dùng giọng của trình duyệt */
  const SUD = {nu:'Miền Nam, giọng nữ', nam:'Miền Nam, giọng nam'}, KS = 'tuyen-ngu-phap-giong-viet';
  const RIEN = 'data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQIAAAAAAA==', paquets = {};
  let sud = 'nu', son = null, tour = 0; try { sud = localStorage.getItem(KS) ?? 'nu'; } catch {}
  const setSud = v => { sud = v; try { localStorage.setItem(KS, v); } catch {} };
  const ma = s => { let x = 2166136261; for (const c of s) x = Math.imul(x ^ c.codePointAt(0), 16777619) >>> 0; return x.toString(36); };
  const paquet = n => paquets[n] ||= fetch(`audio/vi/${n}.json`).then(r => { if (!r.ok) throw Error(r.status); return r.json(); }).then(a => new Map(a)).catch(e => { delete paquets[n]; throw e; });
  const say = (t, l = 'fr') => { const n = ++tour; son?.pause(); if (l !== 'vi' || !sud) return parle(t, l);
    if (on) speechSynthesis.cancel(); if (store.vg === 'mix') mixN++; const d = store.vg === 'm' ? 'nam' : store.vg === 'f' ? 'nu' : store.vg === 'mix' ? (mixN % 2 ? 'nu' : 'nam') : sud, h = ma(t);
    son ||= new Audio(); son.src = RIEN; son.play().catch(() => {}); /* mở khóa âm thanh ngay trong cú bấm, cần cho iPhone */
    paquet(`${d}-${[...h].reduce((a, c) => a + c.charCodeAt(0), 0) % 12}`).then(p => { if (n !== tour) return; if (!p.has(h)) throw Error('manque'); son.src = 'data:audio/mpeg;base64,' + p.get(h); return son.play(); }).catch(e => { if (n === tour && e.name !== 'AbortError') parle(t, l); }); return ''; };
  /* trả về câu báo nếu máy không có giọng phù hợp */
  const parle = (t, l) => { if (!on) return ''; try { speechSynthesis.cancel(); const v = pick(l, true);
    if (!v && voices.length) return `Máy bạn chưa có giọng đọc ${LANGS[l].name}. Hãy mở trang bằng Microsoft Edge hoặc Google Chrome, hoặc cài thêm giọng trong phần cài đặt của máy.`;
    const u = new SpeechSynthesisUtterance(t.replace(/\(.*?\)/g, '').replace(/\s*(→|=|;)\s*/g, ', ')); u.lang = v ? v.lang : LANGS[l].tag; if (v) u.voice = v; u.rate = l === 'fr' ? .9 : 1; speechSynthesis.speak(u); } catch {} return ''; };
  if (on) { load(); try { speechSynthesis.addEventListener('voiceschanged', () => { load(); onlist(); }); } catch {} }
  return {on, LANGS, SUD, get sud() { return sud; }, setSud, store, save, list, gender, pick, say, natural: l => list(l).some(v => score(v, l) >= 15), set onlist(f) { onlist = f; }};
})();
