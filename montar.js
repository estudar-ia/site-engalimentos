// Monta o site: conteudo/*.html + este modelo → docs/ (o que o GitHub Pages publica). Rodar: node montar.js
const fs = require('fs'), path = require('path');
const PROVISORIO = false;   // true = endereço provisório: pede ao Google para não listar. Virar false quando o domínio apontar para cá.
const AREA_IA = 'https://estudar-ia.github.io/';
const QUIZ = 'quiz';
const MENU = [['Início', './'],
  ['Graduação', 'graduacao-em-engenharia-de-alimento'],
  ['Lab./Pesquisas', 'laboratorio', [['Laboratório', 'laboratorio'], ['Projeto Final (TCC)', 'projeto-final-tcc'], ['Iniciação científica', 'iniciacao-cientifica'], ['Projeto de extensão', 'projeto-de-extensao']]],
  ['Alunos', 'horario-de-aulas', [['Horário de aulas', 'horario-de-aulas'], ['Calendário', 'calendario-valenca'], ['Grade Curricular (Graduação)', 'grade-curricular-graduacao'], ['Quiz Eng Alimentos', QUIZ], ['📱 Instalar o Aula por IA', 'https://estudar-ia.github.io/instalar.html'], ['Extensão: registro de horas', 'https://estudar-ia.github.io/extensao.html'], ['Projeto Final (TCC)', 'projeto-final-tcc'], ['Estágio', 'estagio'], ['Projeto pedagógico (graduação)', 'projeto-pedagogico-graduacao'], ['Prova ENADE Eng. Alimentos', 'prova-enade-eng-alimentos'], ['Manual do Aluno', 'http://www.cefet-rj.br/index.php/2015-06-12-17-56-40']]],
  ['Material didático', 'material-didatico'], ['Software/ downloads', 'programas'], ['Empresa júnior', 'empresa-junior'], ['Contato', 'contato']];
const C = path.join(__dirname, 'conteudo'), D = path.join(__dirname, 'docs');
const fora = function (u) { return /^http/.test(u); };
const a = function (t, u, raiz, atual) { return '<a href="' + (fora(u) ? u : raiz + '/' + u) + '"' + (fora(u) ? ' target="_blank" rel="noopener"' : '') + (u === atual ? ' aria-current="page"' : '') + '>' + t + '</a>'; };
function menu(raiz, atual) {
  return MENU.map(function (m) {
    const sub = m[2], on = m[1] === atual || (sub || []).some(function (s) { return s[1] === atual; });
    return '<li' + (on ? ' class="ativo"' : '') + '>' + (sub ? '<button type="button" aria-expanded="false">' + m[0] + '</button><ul>' + sub.map(function (s) { return '<li>' + a(s[0], s[1], raiz, atual) + '</li>'; }).join('') + '</ul>' : a(m[0], m[1], raiz, atual)) + '</li>';
  }).join('\n      ');
}
function pagina(nome, titulo, desc, corpo, raiz) {
  raiz = raiz || '.'; const atual = nome === 'index' ? './' : nome;
  return '<!DOCTYPE html>\n<html lang="pt-BR">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>' + (nome === 'index' ? titulo : titulo + ' | Engenharia de Alimentos') + '</title>\n' + (desc ? '<meta name="description" content="' + desc + '">\n' : '') + (PROVISORIO ? '<meta name="robots" content="noindex">\n' : nome === '404' ? '' : '<link rel="canonical" href="https://www.engalimentos.com.br/' + (nome === 'index' ? '' : encodeURI(nome)) + '">\n') +
'<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Signika:wght@400;700&display=swap">\n<link rel="stylesheet" href="' + raiz + '/estilo.css?v=6">\n</head>\n<body>\n<a class="pular" href="#conteudo">Ir para o conteúdo</a>\n' +
'<header class="topo"><div class="larg">\n  <a class="marca" href="' + raiz + '/./">Engenharia de Alimentos</a>\n  <div class="lado">\n    <div class="acess"><a href="http://www.cefet-rj.br/index.php/acessibilidade" target="_blank" rel="noopener">Acessibilidade</a><button type="button" id="contraste">Contraste</button><a href="' + raiz + '/mapa">Mapa do site</a></div>\n    <form class="busca" action="' + raiz + '/busca"><input type="search" name="q" placeholder="Buscar no site" aria-label="Buscar no site"><button type="submit" aria-label="Buscar">🔍</button></form>\n    <a class="area" href="' + AREA_IA + '" target="_blank" rel="noopener">Área de estudo logada (IA)</a>\n  </div>\n</div></header>\n' +
'<nav class="menu" aria-label="Menu principal"><div class="larg">\n    <button type="button" id="abreMenu" aria-expanded="false">☰ Menu</button>\n    <ul id="itens">\n      ' + menu(raiz, atual) + '\n    </ul>\n</div></nav>\n<main id="conteudo" class="larg">\n' + corpo.split('RAIZ/').join(raiz + '/') + '\n</main>\n' +
'<footer><div class="larg">Nota: Este site é particular e criado para facilitar a comunicação entre docentes e alunos de Engenharia de Alimentos, incentivando a pesquisa, extensão e empregabilidade nas respectivas áreas de interesse.</div></footer>\n<script src="' + raiz + '/site.js?v=3"></script>\n</body>\n</html>\n';
}
const le = function (f) { const s = fs.readFileSync(path.join(C, f), 'utf8'); const m = function (k) { return ((s.match(new RegExp('<!-- ' + k + ': (.*?) -->')) || [])[1] || '').trim(); }; return { titulo: m('titulo'), desc: m('descricao'), end: m('endereco'), corpo: s.replace(/<!-- (titulo|descricao|endereco): .*? -->\n?/g, '') }; };
const indice = [], limpa = function (h) { return h.replace(/<[^>]+>/g, ' ').replace(/&[a-z]+;/g, ' ').replace(/\s+/g, ' ').trim(); };
fs.readdirSync(C).filter(function (f) { return /\.html$/.test(f); }).forEach(function (f) {
  const p = le(f), nome = p.end || (f === 'inicio.html' ? 'index' : f.replace('.html', '')), raiz = nome.indexOf('/') > 0 ? '..' : '.';
  const arq = path.join(D, nome + '.html'); fs.mkdirSync(path.dirname(arq), { recursive: true }); fs.writeFileSync(arq, pagina(nome, p.titulo, p.desc, p.corpo, raiz));
  if (nome !== '404' && nome !== 'busca') indice.push({ u: nome === 'index' ? './' : nome, t: nome === 'index' ? 'Início' : p.titulo, x: limpa(p.corpo).slice(0, 6000) });
});
indice.sort(function (x, y) { return x.t.localeCompare(y.t, 'pt'); });
fs.writeFileSync(path.join(D, 'mapa.html'), pagina('mapa', 'Mapa do site', '', '<div class="faixa"><h1>Mapa do site</h1></div>\n<ul class="mapa">' + indice.map(function (i) { return '<li><a href="RAIZ/' + i.u + '">' + i.t + '</a></li>'; }).join('') + '</ul>'));
fs.writeFileSync(path.join(D, 'indice.json'), JSON.stringify(indice));
// endereço antigo que virou outra página
['extensão-horas', 'extensao-horas'].forEach(function (n) { fs.writeFileSync(path.join(D, n + '.html'), '<!DOCTYPE html><meta charset="utf-8"><title>Extensão: registro de horas</title><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0; url=https://estudar-ia.github.io/extensao.html"><a href="https://estudar-ia.github.io/extensao.html">Abrir o registro de horas de extensão</a>'); });
['copia-profa-diana', 'copia-prof-miguel', 'eng-alimentos', 'copia-prof-miguel-gradu'].forEach(function (n) { fs.writeFileSync(path.join(D, n + '.html'), '<!DOCTYPE html><meta charset="utf-8"><title>Material didático</title><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0; url=https://estudar-ia.github.io/material.html"><a href="https://estudar-ia.github.io/material.html">Abrir o material didático</a>'); });
// cursos encerrados (31/12/2026): o endereço antigo leva à graduação
// página tirada em 31/12/2026: o endereço antigo leva para o início
fs.writeFileSync(path.join(D, 'cadastro-de-alunos.html'), '<!DOCTYPE html><meta charset="utf-8"><title>Engenharia de Alimentos</title><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0; url=/"><a href="/">Engenharia de Alimentos</a>');
['tecnico-em-alimentos', 'copia-graduacao-em-engenharia-de-al'].forEach(function (n) { fs.writeFileSync(path.join(D, n + '.html'), '<!DOCTYPE html><meta charset="utf-8"><title>Graduação em Engenharia de Alimentos</title><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0; url=graduacao-em-engenharia-de-alimento"><a href="graduacao-em-engenharia-de-alimento">Graduação em Engenharia de Alimentos</a>'); });
// domínio do site e o mapa para os buscadores
const DOM = 'www.engalimentos.com.br';
fs.writeFileSync(path.join(D, 'CNAME'), DOM + '\n');
fs.writeFileSync(path.join(D, 'robots.txt'), 'User-agent: *\nAllow: /\nSitemap: https://' + DOM + '/sitemap.xml\n');
fs.writeFileSync(path.join(D, 'sitemap.xml'), '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + indice.map(function (i) { return '<url><loc>https://' + DOM + '/' + (i.u === './' ? '' : encodeURI(i.u)) + '</loc></url>'; }).join('\n') + '\n</urlset>\n');
fs.writeFileSync(path.join(D, '.nojekyll'), '');
console.log(indice.length + ' páginas montadas' + (PROVISORIO ? ' (endereço provisório)' : ''));
