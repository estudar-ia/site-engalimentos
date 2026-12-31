(function () {
  var d = document, h = d.documentElement, $ = function (i) { return d.getElementById(i); };
  try { if (localStorage.getItem('contraste') === '1') h.classList.add('contraste'); } catch (e) {}
  $('contraste').onclick = function () { var on = h.classList.toggle('contraste'); try { localStorage.setItem('contraste', on ? '1' : '0'); } catch (e) {} };
  $('abreMenu').onclick = function () { this.setAttribute('aria-expanded', String($('itens').classList.toggle('aberto'))); };
  var pais = d.querySelectorAll('#itens > li'), fecha = function (menos) { pais.forEach(function (l) { if (l !== menos) { l.classList.remove('aberto'); var b = l.querySelector('button'); if (b) b.setAttribute('aria-expanded', 'false'); } }); };
  pais.forEach(function (l) {
    var b = l.querySelector('button'); if (!b) return;
    var mouse = window.matchMedia('(hover:hover) and (min-width:861px)');
    b.onclick = function () { fecha(l); var on = mouse.matches ? true : !l.classList.contains('aberto'); l.classList.toggle('aberto', on); b.setAttribute('aria-expanded', String(on)); };
    l.onmouseenter = function () { if (mouse.matches) { fecha(l); l.classList.add('aberto'); } };
    l.onmouseleave = function () { if (mouse.matches) l.classList.remove('aberto'); };
  });
  d.addEventListener('click', function (e) { if (!e.target.closest('#itens')) fecha(); });
  d.addEventListener('keydown', function (e) { if (e.key === 'Escape') fecha(); });
  // formulários: ainda sem destino no endereço provisório (nada é enviado nem guardado)
  d.querySelectorAll('form.contato').forEach(function (f) { f.onsubmit = function (e) { e.preventDefault(); f.querySelector('.retorno').textContent = 'Este é o endereço provisório do site: o envio de mensagens ainda não está ligado.'; }; });
  var r = $('resultado'); if (!r) return;
  var q = new URLSearchParams(location.search).get('q') || '', sem = function (s) { return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); };
  d.querySelector('.busca input').value = q; if (!q.trim()) { r.textContent = 'Escreva o que procura no campo de busca, no alto da página.'; return; }
  fetch('indice.json').then(function (x) { return x.json(); }).then(function (l) {
    var ps = sem(q).split(/\s+/).filter(Boolean), ok = l.filter(function (i) { var t = sem(i.t + ' ' + i.x); return ps.every(function (p) { return t.indexOf(p) >= 0; }); });
    r.textContent = ok.length ? ok.length + ' página(s) com "' + q + '":' : 'Nada encontrado para "' + q + '".';
    var ul = d.createElement('ul'); ok.forEach(function (i) { var li = d.createElement('li'), a = d.createElement('a'), p = d.createElement('p'), k = Math.max(0, sem(i.x).indexOf(ps[0]) - 60); a.href = i.u; a.textContent = i.t; p.textContent = '…' + i.x.slice(k, k + 170) + '…'; li.append(a, p); ul.append(li); }); r.after(ul);
  }).catch(function () { r.textContent = 'Não consegui buscar agora. Tente de novo.'; });
})();
