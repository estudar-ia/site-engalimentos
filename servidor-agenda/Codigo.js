// Agendamento dos laboratórios: lê e grava direto na agenda Google de cada laboratório.
// Sem conta nem senha para quem agenda. Nunca devolve e-mail de ninguém.
const LABS = {
  animal: { nome: 'Lab. Origem Animal', agenda: 'engalimentoscefetrj@gmail.com', pagina: 'agendaanimal' },
  vegetal: { nome: 'Lab. Origem Vegetal', agenda: 'laborigemvegetal@gmail.com', pagina: 'agendavegetal' }
};
const FERIADOS = 'pt.brazilian#holiday@group.v.calendar.google.com';
const TZ = 'America/Sao_Paulo', FUSO = '-03:00', ABRE = 420, FECHA = 1320, MIN = 60000, DIA = 86400000;
const SITES = ['https://www.engalimentos.com.br/', 'https://engalimentos.com.br/'];

function doGet(e) { return responder_(function () { return ver_(e.parameter || {}); }); }
function doPost(e) {
  return responder_(function () {
    const d = JSON.parse(e.postData.contents);
    if (d.acao === 'reservar') return reservar_(d);
    if (d.acao === 'cancelar') return cancelar_(d);
    if (d.acao === 'parear') return parear_(d);
    if (d.acao === 'daplataforma') { plataforma_(d); return daPlataforma_(d); }
    throw new Error('Ação desconhecida.');
  });
}
function responder_(f) {
  let r; try { r = { ok: true, resultado: f() }; } catch (err) { console.error(err); r = { ok: false, erro: err.aviso ? err.message : 'Não deu para falar com a agenda agora. Tente de novo em instantes.' }; }
  return ContentService.createTextOutput(JSON.stringify(r)).setMimeType(ContentService.MimeType.JSON);
}
function aviso_(t) { const e = new Error(t); e.aviso = true; return e; }
function lab_(k) { if (!Object.prototype.hasOwnProperty.call(LABS, k)) throw aviso_('Laboratório não encontrado.'); return LABS[k]; }
function txt_(v, n) { return String(v == null ? '' : v).replace(/[\u0000-\u001f<>]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n); }
function local_(ms) { return Utilities.formatDate(new Date(ms), TZ, "yyyy-MM-dd'T'HH:mm"); }
function ms_(s) { if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(s)) throw aviso_('Horário inválido.'); const t = new Date(s + ':00' + FUSO).getTime(); if (isNaN(t) || local_(t) !== s) throw aviso_('Horário inválido.'); return t; }

function eventos_(agenda, de, ate) {
  let l = [], pg, r; do { r = Calendar.Events.list(agenda, { timeMin: new Date(de).toISOString(), timeMax: new Date(ate).toISOString(), singleEvents: true, maxResults: 2500, pageToken: pg }); l = l.concat(r.items || []); pg = r.nextPageToken; } while (pg);
  l = l.filter(function (v) { return v.status !== 'cancelled'; }); l.papel = r.accessRole; return l;
}
// dia inteiro só fecha o laboratório quando está marcado como "Ocupado" na agenda; senão vira só um lembrete no topo do dia
function trecho_(v) {
  const di = !!(v.start && v.start.date);
  return { a: di ? ms_(v.start.date + 'T00:00') : new Date(v.start.dateTime).getTime(), b: di ? ms_(v.end.date + 'T00:00') : new Date(v.end.dateTime).getTime(), diaTodo: di, nota: di && v.transparency === 'transparent' };
}
function finalidade_(v) { const m = String(v.description || '').replace(/<[^>]+>/g, '\n').match(/Finalidade:[ \t]*([^\n]*)/); return m ? txt_(m[1], 120).replace(/^—$/, '').replace(/\S+@\S+/g, '') : ''; }
function doSite_(v) { return (v.attendees || []).length === 1 && /Responsável:/.test(String(v.description || '')); }

function ver_(p) {
  const lab = lab_(p.lab), de = ms_(txt_(p.de, 10) + 'T00:00'), ate = de + 35 * DIA;
  if (de < Date.now() - 45 * DIA || de > Date.now() + 400 * DIA) throw aviso_('Data fora do período.');
  const l = eventos_(lab.agenda, de, ate), blocos = [], notas = [];
  l.forEach(function (v) {
    const t = trecho_(v), nome = txt_(String(v.summary || 'Reservado').replace(/^[^\p{L}\p{N}]+/u, '').replace(/\S+@\S+/g, ''), 80);
    if (t.nota) notas.push({ d: local_(t.a).slice(0, 10), t: nome });
    else blocos.push({ id: v.id, a: local_(t.a), b: local_(t.b), t: nome, f: finalidade_(v), aula: /\baula/i.test(nome + ' ' + finalidade_(v)), meu: doSite_(v), rep: !!v.recurringEventId });
  });
  try { eventos_(FERIADOS, de, ate).forEach(function (v) { if (v.start.date) notas.push({ d: v.start.date, t: txt_(v.summary, 60) }); }); } catch (e) { /* sem feriados, a agenda funciona igual */ }
  return { blocos: blocos, notas: notas, grava: l.papel === 'owner' || l.papel === 'writer' };
}

// O Aula por IA fala com este programa de servidor para servidor, com um segredo que os dois guardam nas propriedades
// (nunca no código). O primeiro pedido define o segredo; depois disso ninguém troca por aqui.
function parear_(d) {
  const s = String(d.segredo || ''), p = PropertiesService.getScriptProperties(); if (!/^[0-9a-f]{64}$/.test(s)) throw aviso_('Pedido inválido.');
  const trava = LockService.getScriptLock(); trava.waitLock(10000);
  try { const ja = p.getProperty('PLATAFORMA'); if (ja && ja !== s) throw aviso_('Já está ligado a outra chave.'); if (!ja) p.setProperty('PLATAFORMA', s); return { ligado: true }; } finally { trava.releaseLock(); }
}
function ehPlataforma_(d) { const s = PropertiesService.getScriptProperties().getProperty('PLATAFORMA'); return !!s && String(d.segredo || '') === s; }
function plataforma_(d) { if (!ehPlataforma_(d)) throw aviso_('Pedido inválido.'); }
// reservas feitas pelo site ou pela plataforma, nos dois laboratórios: de quem tem o e-mail, dos projetos pedidos ou (todas) do período
function daPlataforma_(d) {
  const de = ms_(txt_(d.de, 10) + 'T00:00'), ate = ms_(txt_(d.ate, 10) + 'T00:00'), email = txt_(d.email, 120).toLowerCase(), pj = (Array.isArray(d.projetos) ? d.projetos : []).map(String), out = [];
  if (!(ate > de && ate - de <= 400 * DIA) || (!email && !pj.length && d.todas !== true)) throw aviso_('Pedido inválido.');
  Object.keys(LABS).forEach(function (k) {
    eventos_(LABS[k].agenda, de, ate).forEach(function (v) {
      if (!doSite_(v)) return; const t = trecho_(v), dono = String(v.attendees[0].email).toLowerCase(), p = String(((v.extendedProperties || {}).private || {}).projeto || ''), meu = !!email && dono === email;
      if (!d.todas && !meu && !(p && pj.indexOf(p) >= 0)) return;
      const o = { lab: k, nomeLab: LABS[k].nome, id: v.id, ini: t.a, fim: t.b, quem: txt_(String(v.summary || '').replace(/^[^\p{L}\p{N}]+/u, ''), 80), atividade: finalidade_(v), rep: !!v.recurringEventId, projeto: p, meu: meu };
      if (d.todas) o.email = dono; out.push(o);
    });
  });
  return out.sort(function (a, b) { return a.ini - b.ini; });
}

function limite_(chave, max, seg) { const c = CacheService.getScriptCache(), n = Number(c.get(chave) || 0) + 1; if (n > max) throw aviso_('Muitas tentativas seguidas. Espere um pouco e tente de novo.'); c.put(chave, String(n), seg); }

function reservar_(d) {
  const lab = lab_(d.lab), nome = txt_(d.nome, 80), email = txt_(d.email, 120).toLowerCase(), fim = txt_(d.fim, 200), prof = txt_(d.prof, 80), n = Math.floor(Number(d.n)), vezes = Math.max(1, Math.min(8, Math.floor(Number(d.vezes) || 1)));
  if (d.site2) throw aviso_('Não deu para reservar.');
  if (!nome || !fim || !prof) throw aviso_('Preencha nome, professor responsável e o que vai fazer.');
  if (!/^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(email)) throw aviso_('Confira o seu e-mail.');
  if (!(n >= 1 && n <= 60)) throw aviso_('Confira o número de pessoas.');
  if (!Array.isArray(d.horarios) || !d.horarios.length || d.horarios.length > 12) throw aviso_('Escolha de 1 a 12 horários.');
  const agora = Date.now(), hs = d.horarios.map(function (h) {
    const a = ms_(h.a), b = ms_(h.b), ma = Number(h.a.slice(11, 13)) * 60 + Number(h.a.slice(14)), dur = (b - a) / MIN;
    if (dur < 30 || dur % 30 || ma % 30 || ma < ABRE || ma + dur > FECHA) throw aviso_('O laboratório é agendado das 7h às 22h, de meia em meia hora.');
    if (a < agora) throw aviso_('Um dos horários já passou.');
    if (a > agora + 200 * DIA) throw aviso_('Só dá para agendar até 6 meses à frente.');
    return { a: a, b: b, fora: [] };
  });
  limite_('dia', 150, 21600); limite_('e:' + email.slice(0, 100), 15, 3600);
  const trava = LockService.getScriptLock(); if (!trava.tryLock(20000)) throw aviso_('Outra pessoa está reservando agora. Tente de novo em instantes.');
  try {
    const de = Math.min.apply(null, hs.map(function (h) { return h.a; })) - DIA, ate = Math.max.apply(null, hs.map(function (h) { return h.b; })) + (vezes - 1) * 7 * DIA + DIA, l = eventos_(lab.agenda, de, ate);
    if (l.papel !== 'owner' && l.papel !== 'writer') throw aviso_('Este laboratório ainda não está liberado para agendar por aqui.');
    const cheio = l.map(trecho_).filter(function (t) { return !t.nota; }), bate = function (a, b) { return cheio.some(function (t) { return a < t.b && b > t.a; }); };
    hs.forEach(function (h) { if (bate(h.a, h.b)) throw aviso_('O horário de ' + Utilities.formatDate(new Date(h.a), TZ, "dd/MM 'às' HH:mm") + ' acabou de ser ocupado. Escolha outro.'); cheio.push(h); });
    hs.forEach(function (h) { for (let i = 1; i < vezes; i++) { const a = h.a + i * 7 * DIA, b = h.b + i * 7 * DIA; if (bate(a, b)) h.fora.push(a); else cheio.push({ a: a, b: b }); } });
    const base = SITES.indexOf(d.base) >= 0 ? d.base : SITES[0], feitos = [];
    try {
      hs.forEach(function (h) {
        const ev = {
          summary: '🔬 ' + nome, description: 'Responsável: ' + nome + '\nProfessor: ' + prof + '\nPessoas: ' + n + '\nFinalidade: ' + fim + '\n\nPara cancelar, abra ' + base + lab.pagina + ' e clique na sua reserva.', location: lab.nome,
          start: { dateTime: local_(h.a) + ':00', timeZone: TZ }, end: { dateTime: local_(h.b) + ':00', timeZone: TZ }, attendees: [{ email: email }], guestsCanInviteOthers: false, guestsCanSeeOtherGuests: false
        };
        if (/^\w{3,40}$/.test(String(d.projeto || '')) && ehPlataforma_(d)) ev.extendedProperties = { private: { projeto: String(d.projeto) } };
        if (vezes > 1) { ev.recurrence = ['RRULE:FREQ=WEEKLY;COUNT=' + vezes]; if (h.fora.length) ev.recurrence.push('EXDATE;TZID=' + TZ + ':' + h.fora.map(function (a) { return local_(a).replace(/[-:]/g, '') + '00'; }).join(',')); }
        feitos.push(Calendar.Events.insert(ev, lab.agenda, { sendUpdates: 'all' }).id);
      });
    } catch (e) { feitos.forEach(function (id) { try { Calendar.Events.remove(lab.agenda, id, { sendUpdates: 'all' }); } catch (x) { console.error(x); } }); throw e; }
    return { feitos: feitos.length, total: hs.reduce(function (s, h) { return s + vezes - h.fora.length; }, 0), fora: hs.reduce(function (s, h) { return s.concat(h.fora.map(local_)); }, []) };
  } finally { trava.releaseLock(); }
}

// quem reservou prova que é ele pelo e-mail que usou; aulas e eventos postos à mão na agenda não saem por aqui
function cancelar_(d) {
  const lab = lab_(d.lab), id = txt_(d.id, 200), email = txt_(d.email, 120).toLowerCase(); if (!id || !email) throw aviso_('Escreva o e-mail usado na reserva.');
  limite_('c:' + id.slice(0, 200), 6, 3600);
  let v; try { v = Calendar.Events.get(lab.agenda, id); } catch (e) { throw aviso_('Essa reserva não existe mais.'); }
  if (v.status === 'cancelled') throw aviso_('Essa reserva já foi cancelada.');
  if (!doSite_(v)) throw aviso_('Este horário só pode ser mudado pelo responsável do laboratório.');
  if (String(v.attendees[0].email).toLowerCase() !== email) throw aviso_('Este não é o e-mail usado na reserva.');
  if (trecho_(v).b < Date.now()) throw aviso_('Essa reserva já passou.');
  Calendar.Events.remove(lab.agenda, d.todas && v.recurringEventId ? v.recurringEventId : id, { sendUpdates: 'all' });
  const x = trecho_(v), pj = ((v.extendedProperties || {}).private || {}).projeto || '';   // a plataforma anota no diário do projeto
  return { cancelada: true, projeto: String(pj), ini: x.a, fim: x.b, todas: !!(d.todas && v.recurringEventId) };
}

// Rodar uma vez no editor: abre o pedido de autorização e mostra em quais agendas dá para gravar.
function autorizar() { Object.keys(LABS).forEach(function (k) { const l = eventos_(LABS[k].agenda, Date.now(), Date.now() + DIA); console.log(LABS[k].nome + ': ' + (l.papel === 'owner' || l.papel === 'writer' ? 'pode agendar' : 'só consegue ver, falta compartilhar a agenda')); }); }
