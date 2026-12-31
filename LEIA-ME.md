# Site engalimentos.com.br (clone do Wix, 31/12/2026)

- `conteudo/` — o miolo de cada página. É aqui que se edita.
- `montar.js` — modelo (topo, menu, rodapé). `node montar.js` gera `docs/`, que o GitHub Pages publica.
- `docs/_files/ugd/` — PDFs e documentos no mesmo caminho do Wix, para os links antigos continuarem valendo.
- `docs/blocos/` — agendas dos laboratórios e lista de programas (a lista vem de estudar-ia.github.io/programas.json).
- Domínio: www.engalimentos.com.br (docs/CNAME). DNS no painel do Wix: A de @ = 185.199.108.153, .109, .110 e .111; CNAME de www = estudar-ia.github.io. Antes (Wix): A 185.230.63.171, .186, .107; CNAME cdn3.wixdns.net.
- Senhas nunca entram aqui. O quiz é a página estudar-ia.github.io/quiz.html, no repositório da plataforma; a gestão usa a conta de lá.
