// node servidor-agenda/teste.js — testa as regras com uma agenda inventada
const fs = require('fs'), vm = require('vm'), assert = require('assert'), path = require('path');
const DIA = 86400000, z = n => ('0' + n).slice(-2);
const f = (d, m) => { const x = new Date(d.getTime() - 3 * 3600000), p = { yyyy: x.getUTCFullYear(), MM: z(x.getUTCMonth() + 1), dd: z(x.getUTCDate()), HH: z(x.getUTCHours()), mm: z(x.getUTCMinutes()) }; return m.replace(/'([^']*)'|yyyy|MM|dd|HH|mm/g, (t, q) => q !== undefined ? q : p[t]); };
let bd, papel, falha, cache, seq = 0;
const expande = v => { if (!v.recurrence) return [v]; const n = +v.recurrence[0].match(/COUNT=(\d+)/)[1], ex = (v.recurrence[1] || ''), r = []; for (let i = 0; i < n; i++) { const mv = s => f(new Date(new Date(s + '-03:00').getTime() + i * 7 * DIA), "yyyy-MM-dd'T'HH:mm") + ':00', a = mv(v.start.dateTime); if (!ex.includes(a.replace(/[-:]/g, ''))) r.push({ ...v, recurrence: undefined, id: v.id + '_' + i, recurringEventId: v.id, start: { dateTime: a }, end: { dateTime: mv(v.end.dateTime) } }); } return r; };
const tz = v => v.start.date ? v : { ...v, start: { dateTime: v.start.dateTime.slice(0, 19) + '-03:00' }, end: { dateTime: v.end.dateTime.slice(0, 19) + '-03:00' } };
const todos = () => [].concat(...bd.map(expande)).map(tz);
const Calendar = { Events: {
  list: (ag, o) => ({ accessRole: papel, items: /holiday/.test(ag) ? [] : todos().filter(v => new Date(v.end.dateTime || v.end.date) > new Date(o.timeMin) && new Date(v.start.dateTime || v.start.date) < new Date(o.timeMax)) }),
  insert: v => { if (falha && bd.length >= falha) throw new Error('caiu'); const x = { ...v, id: 'e' + (++seq), status: 'confirmed' }; bd.push(x); return x; },
  get: (ag, id) => { const v = todos().concat(bd).find(v => v.id === id); if (!v) throw new Error('404'); return v; },
  remove: (ag, id) => { bd = bd.filter(v => v.id !== id && !(id.startsWith(v.id + '_') && !v.recurrence)); }
} };
const prop = {};
const c = { PropertiesService: { getScriptProperties: () => ({ getProperty: k => prop[k] || null, setProperty: (k, v) => { prop[k] = v; } }) }, Calendar, console: { error() {}, log() {} }, Utilities: { formatDate: (d, t, m) => f(d, m) }, CacheService: { getScriptCache: () => ({ get: k => cache[k], put: (k, v) => { cache[k] = v; } }) }, LockService: { getScriptLock: () => ({ waitLock() {}, tryLock: () => true, releaseLock() {} }) }, ContentService: { MimeType: {}, createTextOutput: t => ({ setMimeType: () => JSON.parse(t) }) } };
vm.createContext(c); vm.runInContext(fs.readFileSync(path.join(__dirname, 'Codigo.js'), 'utf8'), c);
const dia = n => f(new Date(Date.now() + n * DIA), 'yyyy-MM-dd'), h = (n, a, b) => ({ a: dia(n) + 'T' + a, b: dia(n) + 'T' + b });
const base = { acao: 'reservar', lab: 'animal', nome: 'Maria', email: 'Maria@x.com', fim: 'pH', prof: 'Miguel', n: 2 };
const post = o => c.doPost({ postData: { contents: JSON.stringify(o) } }), res = (hs, o) => post({ ...base, horarios: hs, ...o }), ver = () => c.doGet({ parameter: { lab: 'animal', de: dia(0) } });
const T = []; const t = (n, g) => T.push([n, g]);
t('reserva e aparece sem e-mail', () => { const r = res([h(3, '08:30', '10:00')]); assert(r.ok, r.erro); const v = ver(); assert.equal(v.resultado.blocos[0].t, 'Maria'); assert.equal(v.resultado.blocos[0].f, 'pH'); assert.equal(v.resultado.blocos[0].a.slice(11), '08:30'); assert(!JSON.stringify(v).includes('@')); assert(!bd[0].description.includes('@')); });
t('não deixa dois no mesmo horário', () => { res([h(3, '08:00', '10:00')]); const r = res([h(3, '09:30', '11:00')]); assert(!r.ok && /ocupado/.test(r.erro)); assert.equal(bd.length, 1); assert(res([h(3, '10:00', '11:00')]).ok); });
t('escolhas que se cruzam são recusadas', () => { assert(!res([h(3, '08:00', '10:00'), h(3, '09:00', '11:00')]).ok); assert.equal(bd.length, 0); });
t('repetir pula a semana ocupada', () => { res([h(10, '14:00', '15:00')]); const r = res([h(3, '14:00', '16:00')], { vezes: 4 }); assert.equal(r.resultado.total, 3); assert.equal(r.resultado.fora[0], dia(10) + 'T14:00'); assert.equal(todos().length, 4); });
t('fora do expediente, passado e longe demais', () => { [h(3, '06:00', '08:00'), h(3, '21:00', '22:30'), h(-1, '08:00', '09:00'), h(260, '08:00', '09:00'), h(3, '08:10', '09:10'), h(3, '10:00', '09:00'), { a: 'x', b: 'y' }].forEach(x => assert(!res([x]).ok, JSON.stringify(x))); assert.equal(bd.length, 0); });
t('fim de semana vale e termina às 22h', () => { for (let i = 1; i < 8; i++) assert(res([h(i, '20:00', '22:00')]).ok); });
t('dados obrigatórios', () => { [{ nome: '' }, { email: 'a' }, { email: 'a@b.c,d@e.f' }, { fim: '' }, { prof: '' }, { n: 0 }, { lab: 'quimica' }, { lab: 'constructor' }].forEach(o => assert(!res([h(3, '08:00', '09:00')], o).ok, JSON.stringify(o))); });
t('só leitura não grava', () => { papel = 'reader'; const r = res([h(3, '08:00', '09:00')]); assert(!r.ok && /liberado/.test(r.erro)); assert.equal(ver().resultado.grava, false); });
t('falha no meio desfaz tudo', () => { falha = 1; assert(!res([h(3, '08:00', '09:00'), h(4, '08:00', '09:00')]).ok); assert.equal(bd.length, 0); });
t('dia inteiro ocupado bloqueia; livre só avisa', () => { bd.push({ id: 'x', summary: 'Fechado', start: { date: dia(3) }, end: { date: dia(4) } }); assert(!res([h(3, '08:00', '09:00')]).ok); bd[0].transparency = 'transparent'; assert(res([h(3, '08:00', '09:00')]).ok); assert.equal(ver().resultado.notas[0].t, 'Fechado'); });
t('cancela só com o e-mail certo', () => { res([h(3, '08:00', '09:00')]); const id = bd[0].id, k = o => post({ acao: 'cancelar', lab: 'animal', id, ...o }); assert(!k({ email: 'outra@x.com' }).ok); assert(!k({ email: '' }).ok); assert.equal(bd.length, 1); assert(k({ email: ' maria@X.com ' }).ok); assert.equal(bd.length, 0); });
t('cancelar devolve o projeto e o horário', () => { res([h(3, '08:00', '09:00')]); bd[0].extendedProperties = { private: { projeto: 'PJ1' } }; const r = post({ acao: 'cancelar', lab: 'animal', id: bd[0].id, email: 'maria@x.com' }).resultado; assert.equal(r.projeto, 'PJ1'); assert.equal(r.fim - r.ini, 3600000); });
t('cancelar todas as semanas', () => { res([h(3, '08:00', '09:00')], { vezes: 3 }); assert(post({ acao: 'cancelar', lab: 'animal', id: bd[0].id + '_1', email: 'maria@x.com', todas: true }).ok); assert.equal(bd.length, 0); });
t('aula posta à mão não sai pelo site', () => { bd.push({ id: 'aula', summary: 'Aula embalagens', start: { dateTime: h(3, '09:00').a + ':00' }, end: { dateTime: dia(3) + 'T11:00:00' }, attendees: [{ email: 'a@b.c' }] }); assert(!post({ acao: 'cancelar', lab: 'animal', id: 'aula', email: 'a@b.c' }).ok); assert.equal(ver().resultado.blocos[0].aula, true); });
t('chute de e-mail tem limite', () => { res([h(3, '08:00', '09:00')]); let r; for (let i = 0; i < 7; i++) r = post({ acao: 'cancelar', lab: 'animal', id: bd[0].id, email: i + '@x.com' }); assert(/Muitas/.test(r.erro)); });
t('plataforma: só com o segredo; projeto e e-mail certos', () => {
  const S = 'a'.repeat(64), pede = o => post({ acao: 'daplataforma', segredo: S, de: dia(0), ate: dia(60), ...o });
  assert(!pede({ email: 'maria@x.com' }).ok, 'antes de ligar, recusa'); assert(!post({ acao: 'parear', segredo: 'curto' }).ok); assert(post({ acao: 'parear', segredo: S }).ok); assert(post({ acao: 'parear', segredo: S }).ok); assert(!post({ acao: 'parear', segredo: 'b'.repeat(64) }).ok, 'ninguém troca o segredo');
  res([h(3, '08:00', '09:00')], { segredo: S, projeto: 'PJ1' }); res([h(4, '08:00', '09:00')], { email: 'joao@x.com', segredo: 'errado', projeto: 'PJ1' });
  const m = pede({ email: 'MARIA@x.com' }).resultado; assert.equal(m.filter(x => x.lab === 'animal').length, 1); assert.equal(m[0].projeto, 'PJ1'); assert.equal(m[0].meu, true); assert(!/@/.test(JSON.stringify(m)), 'sem e-mail');
  const p = pede({ email: 'z@x.com', projetos: ['PJ1'] }).resultado.filter(x => x.lab === 'animal'); assert.equal(p.length, 1, 'projeto sem o segredo certo não vale'); assert.equal(p[0].meu, false);
  assert.equal(pede({ todas: true }).resultado.filter(x => x.lab === 'animal' && x.email).length, 2); assert(!pede({}).ok); assert(!pede({ email: 'maria@x.com', segredo: 'x' }).ok); assert(!pede({ todas: true, segredo: undefined }).ok);
});
let ruim = 0; T.forEach(([n, g]) => { bd = []; papel = 'owner'; falha = 0; cache = {}; try { g(); console.log('ok   ' + n); } catch (e) { ruim++; console.log('ERRO ' + n + ': ' + e.message); } });
console.log((T.length - ruim) + ' de ' + T.length); process.exit(ruim ? 1 : 0);
