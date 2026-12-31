# Site engalimentos.com.br (clone do Wix, 31/12/2026)

- `conteudo/` — o miolo de cada página. É aqui que se edita.
- `montar.js` — modelo (topo, menu, rodapé). `node montar.js` gera `docs/`, que o GitHub Pages publica.
- `docs/_files/ugd/` — PDFs e documentos no mesmo caminho do Wix, para os links antigos continuarem valendo.
- `docs/blocos/` — quiz, agendas dos laboratórios e lista de programas (a lista vem de estudar-ia.github.io/programas.json).
- `PROVISORIO` em `montar.js`: passar para `false` quando o domínio apontar para cá.
- Senhas nunca entram aqui. No quiz, a senha do professor é digitada e conferida pelo servidor.
