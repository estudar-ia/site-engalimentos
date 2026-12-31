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
  // formulários: a mensagem vai para o e-mail do administrador do site, pelo servidor do Aula por IA (ação siteMensagem)
  var SERVIDOR = 'https://script.google.com/macros/s/AKfycbyK-YXssnq1iBhqVAPMl4BlccH7eI1-0U9EqqOKV7vgK0qJSe9rgo51XZKxK45V2gOj/exec';
  d.querySelectorAll('form.contato').forEach(function (f) {
    var b = f.querySelector('button'), ret = f.querySelector('.retorno'), isca = d.createElement('input');
    isca.name = 'site'; isca.tabIndex = -1; isca.autocomplete = 'off'; isca.className = 'isca'; isca.setAttribute('aria-hidden', 'true'); f.append(isca);
    f.onsubmit = function (e) {
      e.preventDefault(); if (b.disabled) return;
      var v = function (n) { var c = f.elements[n]; return c ? c.value : ''; };
      b.disabled = true; ret.className = 'retorno'; ret.textContent = 'Enviando…';
      fetch(SERVIDOR, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ acao: 'siteMensagem', dados: { formulario: f.dataset.formulario, nome: v('Nome'), email: v('Email') || v('E-mail'), telefone: v('Telefone'), endereco: v('Endereço'), assunto: v('Assunto'), mensagem: v('Mensagem'), site: isca.value } }) })
        .then(function (x) { return x.json(); })
        .then(function (x) { if (!x.ok) { ret.classList.add('erro'); ret.textContent = x.erro === 'OCUPADO' ? 'O servidor está ocupado. Tente de novo em instantes.' : x.erro; return; } f.reset(); ret.textContent = '✓ Mensagem enviada. Obrigado! A resposta chega no seu e-mail.'; })
        .catch(function () { ret.classList.add('erro'); ret.textContent = 'Não consegui confirmar o envio. Verifique a internet e tente de novo.'; })
        .then(function () { b.disabled = false; });
    };
  });
  var r = $('resultado'); if (!r) return;
  var q = new URLSearchParams(location.search).get('q') || '', sem = function (s) { return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); };
  d.querySelector('.busca input').value = q; if (!q.trim()) { r.textContent = 'Escreva o que procura no campo de busca, no alto da página.'; return; }
  fetch('indice.json').then(function (x) { return x.json(); }).then(function (l) {
    var ps = sem(q).split(/\s+/).filter(Boolean), ok = l.filter(function (i) { var t = sem(i.t + ' ' + i.x); return ps.every(function (p) { return t.indexOf(p) >= 0; }); });
    r.textContent = ok.length ? ok.length + ' página(s) com "' + q + '":' : 'Nada encontrado para "' + q + '".';
    var ul = d.createElement('ul'); ok.forEach(function (i) { var li = d.createElement('li'), a = d.createElement('a'), p = d.createElement('p'), k = Math.max(0, sem(i.x).indexOf(ps[0]) - 60); a.href = i.u; a.textContent = i.t; p.textContent = '…' + i.x.slice(k, k + 170) + '…'; li.append(a, p); ul.append(li); }); r.after(ul);
  }).catch(function () { r.textContent = 'Não consegui buscar agora. Tente de novo.'; });
})();
// lembrete das horas de extensão: uma vez por visita, em qualquer página
(function () {
  try { if (sessionStorage.getItem('lembreteExtensao')) return; } catch (e) { return; }
  var img = new Image(), base = (document.currentScript || {}).src || '';
  img.alt = 'Lembre-se! Registre sua carga horária de extensão. Apenas para alunos com matrícula posterior a 2024. Enviar certificados de extensão.';
  img.onload = function () {
    var d = document.createElement('div'), a = document.createElement('a'), x = document.createElement('button'), antes = document.activeElement;
    d.className = 'lembrete'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', 'Lembrete: horas de extensão');
    a.href = 'https://estudar-ia.github.io/extensao.html'; a.target = '_blank'; a.rel = 'noopener'; a.appendChild(img);
    x.type = 'button'; x.textContent = '✕'; x.setAttribute('aria-label', 'Fechar o lembrete');
    var q = document.createElement('div'); q.appendChild(x); q.appendChild(a); d.appendChild(q);
    function fecha() { d.remove(); document.removeEventListener('keydown', tecla); if (antes && antes.focus) antes.focus(); }
    function tecla(e) { if (e.key === 'Escape') fecha(); if (e.key === 'Tab') { e.preventDefault(); (document.activeElement === x ? a : x).focus(); } }
    x.onclick = fecha; a.addEventListener('click', function () { setTimeout(fecha, 0); }); d.addEventListener('click', function (e) { if (e.target === d) fecha(); }); document.addEventListener('keydown', tecla);
    document.body.appendChild(d); x.focus(); try { sessionStorage.setItem('lembreteExtensao', '1'); } catch (e) {}
  };
  img.src = base.replace(/site\.js.*$/, 'img/mascote-extensao.jpg');
})();
