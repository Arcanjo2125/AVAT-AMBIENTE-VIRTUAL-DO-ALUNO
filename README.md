# AVAT — Ambiente Virtual do Aluno Técnico

Protótipo de portal acadêmico para alunos e professores de cursos técnicos, feito com HTML, CSS e JavaScript puros (sem frameworks).

## Telas

- **Login**: acesso de aluno (CPF) ou professor (matrícula)
- **Home**: mural de novidades, próximos eventos, avisos e acesso rápido
- **Disciplinas**: matérias do período e conteúdo por módulo
- **Notas**, **Frequência**, **Desempenho**
- **Horários**, **Calendário acadêmico**
- **Biblioteca**, **Documentos**, **Carteira estudantil**
- **Perfil**, **Notificações**
- **Área do Professor**: turmas, lançamento de notas com média automática e chamada

Inclui tema claro/escuro, que fica salvo no navegador.

## Como executar

Basta abrir o `index.html` no navegador. Para testar como num servidor real:

```bash
python3 -m http.server 8000
```

Depois acesse `http://localhost:8000`.

**Login de teste:** use um CPF válido (ex.: `529.982.247-25`) e qualquer senha com 8 ou mais caracteres. Para professor, use uma matrícula no formato `MAT-2025-001`.

## Segurança

- **Content-Security-Policy**: só executa scripts do próprio site (sem scripts inline nem `eval`), o que bloqueia ataques XSS.
- **Sem `innerHTML` com dados**: o conteúdo dinâmico é criado com `textContent`.
- **Subresource Integrity (SRI)**: a biblioteca de ícones tem versão fixa e verificação de hash.
- **Anti-clickjacking**: o site não pode ser carregado dentro de `<iframe>` de outro domínio.
- **Validação de entradas**: CPF com dígitos verificadores, formato da matrícula, notas entre 0 e 10.
- **Login**: mensagem de erro genérica e bloqueio temporário após 5 tentativas.
- **LGPD**: o CPF aparece mascarado na tela de perfil.
- **Cabeçalhos HTTP** (HSTS, X-Frame-Options, nosniff, Permissions-Policy, entre outros):
  - `.htaccess` para servidores Apache
  - `_headers` para Netlify e Cloudflare Pages

> ⚠️ Este é um protótipo apenas de front-end. Num sistema real, a autenticação, o limite de tentativas e a proteção dos dados precisam ser feitos também no servidor (back-end).

## Estrutura

```
├── index.html   # todas as telas
├── style.css    # estilos e temas claro/escuro
├── script.js    # navegação, login, notas e tema
├── .htaccess    # cabeçalhos de segurança (Apache)
└── _headers     # cabeçalhos de segurança (Netlify / Cloudflare Pages)
```
