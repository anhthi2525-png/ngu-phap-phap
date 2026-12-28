/* nguyên thể | nghĩa | présent (6) | phân từ | trợ động từ | gốc futur | passé simple: loại+gốc | subjonctif riêng (6, nếu có) */
window.VERBS = String.raw`
être|là, ở|suis,es,est,sommes,êtes,sont|été|A|ser|u:f|sois,sois,soit,soyons,soyez,soient
avoir|có|ai,as,a,avons,avez,ont|eu|A|aur|u:e|aie,aies,ait,ayons,ayez,aient
aller|đi|vais,vas,va,allons,allez,vont|allé|E|ir|a:all|aille,ailles,aille,allions,alliez,aillent
faire|làm|fais,fais,fait,faisons,faites,font|fait|A|fer|i:f|fasse,fasses,fasse,fassions,fassiez,fassent
parler|nói|parle,parles,parle,parlons,parlez,parlent|parlé|A|parler|a:parl|
aimer|yêu, thích|aime,aimes,aime,aimons,aimez,aiment|aimé|A|aimer|a:aim|
manger|ăn|mange,manges,mange,mangeons,mangez,mangent|mangé|A|manger|a:mange|
commencer|bắt đầu|commence,commences,commence,commençons,commencez,commencent|commencé|A|commencer|a:commenç|
acheter|mua|achète,achètes,achète,achetons,achetez,achètent|acheté|A|achèter|a:achet|
appeler|gọi|appelle,appelles,appelle,appelons,appelez,appellent|appelé|A|appeller|a:appel|
finir|kết thúc|finis,finis,finit,finissons,finissez,finissent|fini|A|finir|i:fin|
choisir|chọn|choisis,choisis,choisit,choisissons,choisissez,choisissent|choisi|A|choisir|i:chois|
partir|rời đi|pars,pars,part,partons,partez,partent|parti|E|partir|i:part|
sortir|đi ra|sors,sors,sort,sortons,sortez,sortent|sorti|E|sortir|i:sort|
venir|đến|viens,viens,vient,venons,venez,viennent|venu|E|viendr|n:v|
prendre|lấy|prends,prends,prend,prenons,prenez,prennent|pris|A|prendr|i:pr|
mettre|đặt, mặc|mets,mets,met,mettons,mettez,mettent|mis|A|mettr|i:m|
attendre|chờ|attends,attends,attend,attendons,attendez,attendent|attendu|A|attendr|i:attend|
dire|nói, bảo|dis,dis,dit,disons,dites,disent|dit|A|dir|i:d|
lire|đọc|lis,lis,lit,lisons,lisez,lisent|lu|A|lir|u:l|
écrire|viết|écris,écris,écrit,écrivons,écrivez,écrivent|écrit|A|écrir|i:écriv|
voir|thấy|vois,vois,voit,voyons,voyez,voient|vu|A|verr|i:v|
croire|tin|crois,crois,croit,croyons,croyez,croient|cru|A|croir|u:cr|
savoir|biết|sais,sais,sait,savons,savez,savent|su|A|saur|u:s|sache,saches,sache,sachions,sachiez,sachent
connaître|quen biết|connais,connais,connaît,connaissons,connaissez,connaissent|connu|A|connaîtr|u:conn|
pouvoir|có thể|peux,peux,peut,pouvons,pouvez,peuvent|pu|A|pourr|u:p|puisse,puisses,puisse,puissions,puissiez,puissent
vouloir|muốn|veux,veux,veut,voulons,voulez,veulent|voulu|A|voudr|u:voul|veuille,veuilles,veuille,voulions,vouliez,veuillent
devoir|phải|dois,dois,doit,devons,devez,doivent|dû|A|devr|u:d|
boire|uống|bois,bois,boit,buvons,buvez,boivent|bu|A|boir|u:b|
recevoir|nhận|reçois,reçois,reçoit,recevons,recevez,reçoivent|reçu|A|recevr|u:reç|
vivre|sống|vis,vis,vit,vivons,vivez,vivent|vécu|A|vivr|u:véc|
ouvrir|mở|ouvre,ouvres,ouvre,ouvrons,ouvrez,ouvrent|ouvert|A|ouvrir|i:ouvr|
`;
window.TENSES = [
 {k:'present', n:'Présent', lv:'A1'}, {k:'pc', n:'Passé composé', lv:'A2'}, {k:'imparfait', n:'Imparfait', lv:'A2'},
 {k:'futur', n:'Futur simple', lv:'A2'}, {k:'pqp', n:'Plus-que-parfait', lv:'B1'}, {k:'cond', n:'Conditionnel présent', lv:'B1'},
 {k:'subj', n:'Subjonctif présent', lv:'B1'}, {k:'condp', n:'Conditionnel passé', lv:'B2'}, {k:'fa', n:'Futur antérieur', lv:'B2'},
 {k:'ps', n:'Passé simple', lv:'B2'}];
window.parseVerbs = () => VERBS.trim().split('\n').map(l => {
  const [inf, vi, p, pp, aux, fut, ps, sj] = l.split('|'); return {inf, vi, p:p.split(','), pp, aux, fut, ps, sj:sj ? sj.split(',') : null};
});
/* Trả về 6 dạng, chữ trong ngoặc là phần hợp giống số, ví dụ allé(e) */
window.conj = (v, k) => {
  const IMP = ['ais','ais','ait','ions','iez','aient'], FUT = ['ai','as','a','ons','ez','ont'];
  const join = (s, e) => /^[iè]/.test(e) && /[gç]e?$/.test(s) ? (s.endsWith('ge') ? s.slice(0,-1) : s.replace(/ç$/, 'c')) + e : s + e;
  const st = v.inf === 'être' ? 'ét' : v.p[3].replace(/ons$/, '');
  const agr = v.aux === 'E' ? ['(e)','(e)','','(e)s','(e)(s)','s'] : ['','','','','',''];
  const comp = a => a.map((x, i) => x + ' ' + v.pp + agr[i]);
  const A = {
    present:[['ai','as','a','avons','avez','ont'],['suis','es','est','sommes','êtes','sont']],
    imp:[IMP.map(e => 'av'+e), IMP.map(e => 'ét'+e)], fut:[FUT.map(e => 'aur'+e), FUT.map(e => 'ser'+e)],
    cond:[IMP.map(e => 'aur'+e), IMP.map(e => 'ser'+e)]};
  const ax = t => A[t][v.aux === 'E' ? 1 : 0];
  if (k === 'present') return v.p;
  if (k === 'imparfait') return IMP.map(e => join(st, e));
  if (k === 'futur') return FUT.map(e => v.fut + e);
  if (k === 'cond') return IMP.map(e => v.fut + e);
  if (k === 'pc') return comp(ax('present'));
  if (k === 'pqp') return comp(ax('imp'));
  if (k === 'fa') return comp(ax('fut'));
  if (k === 'condp') return comp(ax('cond'));
  if (k === 'subj') { if (v.sj) return v.sj; const b = v.p[5].replace(/ent$/, ''); return [b+'e', b+'es', b+'e', join(st,'ions'), join(st,'iez'), v.p[5]]; }
  const [t, s] = v.ps.split(':');
  const E = {a:['ai','as','a','âmes','âtes','èrent'], i:['is','is','it','îmes','îtes','irent'], u:['us','us','ut','ûmes','ûtes','urent'], n:['ins','ins','int','înmes','întes','inrent']}[t];
  return E.map(e => join(s, e));
};
window.subj = (i, form, k) => {
  const q = k === 'subj', v = /^[aeiouyéèêàâîôûh]/i.test(form);
  const s = [v ? "j'" : 'je ', 'tu ', 'il ', 'nous ', 'vous ', 'ils '][i];
  return (q ? (i === 2 || i === 5 ? "qu'" : 'que ') : '') + s;
};
