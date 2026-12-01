/* =========================================================
   AVAT — Ambiente Virtual do Aluno Técnico
   Script principal: navegação entre telas, lançamento de notas,
   alternância de tema claro/escuro e botão "voltar ao topo".

   Medidas de segurança aplicadas neste arquivo:
   - Modo estrito e escopo isolado (IIFE): nada fica exposto no `window`.
   - Nenhum handler inline (onclick/oninput): eventos são ligados aqui,
     o que permite uma Content-Security-Policy sem 'unsafe-inline'.
   - Nada de innerHTML com dados: o DOM é montado com createElement /
     textContent, eliminando o risco de XSS.
   - Validação de entradas (notas entre 0 e 10, CPF com dígito verificador,
     valores de tema/telas em lista permitida).
   - Proteção contra clickjacking (o site não roda dentro de <iframe>).
   ========================================================= */
(function () {
  'use strict';

  // ---------- ANTI-CLICKJACKING ----------
  // Complementa o cabeçalho X-Frame-Options / frame-ancestors do servidor.
  if (window.top !== window.self) {
    try { window.top.location = window.self.location; }
    catch (e) { document.documentElement.style.display = 'none'; }
  }

  // ---------- LISTAS PERMITIDAS ----------
  const TELAS = new Set([
    'login', 'home', 'disciplinas', 'notas', 'frequencia', 'horarios',
    'biblioteca', 'docs', 'calendario', 'desempenho', 'perfil',
    'carteira', 'notificacoes', 'professor'
  ]);
  const TEMAS = new Set(['light', 'dark']);

  // ---------- DADOS DE EXEMPLO (lançamento de notas do professor) ----------
  const alunos = [
    { nome: 'Lucas Gonçalves', av1: '', av2: '', av3: '' },
    { nome: 'Ingrid Torres', av1: '', av2: '', av3: '' },
    { nome: 'Yvin Gabriel', av1: '', av2: '', av3: '' },
    { nome: 'Gustavo Lisboa', av1: '', av2: '', av3: '' },
    { nome: 'Maria Júlia', av1: '', av2: '', av3: '' },
  ];
  const CAMPOS_NOTA = ['av1', 'av2', 'av3'];

  // Aceita só números de 0 a 10 com até 1 casa decimal; senão devolve ''
  function sanitizeNota(valor) {
    const txt = String(valor).trim().replace(',', '.');
    if (txt === '' || !/^\d{1,2}(\.\d)?$/.test(txt)) return '';
    const n = Number(txt);
    return n >= 0 && n <= 10 ? txt : '';
  }

  // Calcula a média considerando apenas os campos preenchidos
  function calcMedia(vals) {
    const filled = vals.filter(v => v !== '');
    if (!filled.length) return '—';
    const sum = filled.map(Number).reduce((a, b) => a + b, 0);
    return (sum / filled.length).toFixed(1);
  }

  function classeMedia(med) {
    if (med === '—') return '';
    const n = parseFloat(med);
    return n >= 7 ? 'nota-ok' : n >= 5 ? 'nota-warn' : 'nota-danger';
  }

  function atualizarMedia(i, badge) {
    const a = alunos[i];
    const med = calcMedia(CAMPOS_NOTA.map(c => a[c]));
    badge.textContent = med;
    badge.className = 'nota-badge ' + classeMedia(med);
  }

  // Monta a tabela de lançamento de notas com DOM seguro (sem innerHTML)
  function renderNotasTable() {
    const tbody = document.getElementById('notas-tbody');
    if (!tbody) return;
    tbody.replaceChildren();

    alunos.forEach((a, i) => {
      const tr = document.createElement('tr');

      const tdNome = document.createElement('td');
      tdNome.textContent = a.nome;
      tr.appendChild(tdNome);

      const badge = document.createElement('span');

      CAMPOS_NOTA.forEach(campo => {
        const td = document.createElement('td');
        const input = document.createElement('input');
        input.type = 'number';
        input.min = '0';
        input.max = '10';
        input.step = '0.1';
        input.inputMode = 'decimal';
        input.className = 'nota-input';
        input.value = a[campo];
        input.setAttribute('aria-label', `${campo.toUpperCase()} de ${a.nome}`);

        input.addEventListener('input', () => {
          a[campo] = sanitizeNota(input.value);
          input.classList.toggle('invalid', input.value !== '' && a[campo] === '');
          atualizarMedia(i, badge);
        });

        td.appendChild(input);
        tr.appendChild(td);
      });

      const tdMedia = document.createElement('td');
      tdMedia.appendChild(badge);
      tr.appendChild(tdMedia);
      atualizarMedia(i, badge);

      tbody.appendChild(tr);
    });
  }

  // ---------- NAVEGAÇÃO ENTRE TELAS ----------
  function show(id) {
    if (!TELAS.has(id)) return; // ignora valores inesperados

    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    document.querySelectorAll('.avat-nav button').forEach(b => b.classList.remove('active'));

    const screen = document.getElementById('screen-' + id);
    const navBtn = document.getElementById('nav-' + id);
    if (screen) screen.classList.add('active');
    if (navBtn) navBtn.classList.add('active');

    window.scrollTo({ top: 0, behavior: 'smooth' });

    if (id === 'professor') renderNotasTable();
  }

  // ---------- LOGIN ----------
  let perfilAtual = 'aluno';

  function selectRole(role, btn) {
    if (role !== 'aluno' && role !== 'professor') return;
    perfilAtual = role;

    document.querySelectorAll('.role-btn').forEach(b => b.classList.remove('selected'));
    btn.classList.add('selected');

    const label = document.getElementById('campo1-label');
    const input = document.getElementById('campo1');
    input.value = '';
    mostrarErro('');

    if (role === 'aluno') {
      label.textContent = 'CPF';
      input.placeholder = '000.000.000-00';
      input.inputMode = 'numeric';
      input.maxLength = 14;
    } else {
      label.textContent = 'Matrícula';
      input.placeholder = 'MAT-2025-001';
      input.inputMode = 'text';
      input.maxLength = 12;
    }
  }

  // Valida CPF pelos dígitos verificadores
  function cpfValido(cpf) {
    const d = cpf.replace(/\D/g, '');
    if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
    for (let t = 9; t < 11; t++) {
      let soma = 0;
      for (let i = 0; i < t; i++) soma += Number(d[i]) * (t + 1 - i);
      const dv = ((soma * 10) % 11) % 10;
      if (dv !== Number(d[t])) return false;
    }
    return true;
  }

  function mascararCPF(valor) {
    const d = valor.replace(/\D/g, '').slice(0, 11);
    return d
      .replace(/^(\d{3})(\d)/, '$1.$2')
      .replace(/^(\d{3})\.(\d{3})(\d)/, '$1.$2.$3')
      .replace(/\.(\d{3})(\d{1,2})$/, '.$1-$2');
  }

  function mostrarErro(msg) {
    const el = document.getElementById('login-error');
    if (el) el.textContent = msg; // textContent: nunca interpreta HTML
  }

  // Limite simples de tentativas no navegador (a proteção real contra
  // força bruta precisa existir também no servidor).
  const MAX_TENTATIVAS = 5;
  const BLOQUEIO_MS = 60 * 1000;
  let tentativas = 0;
  let bloqueadoAte = 0;

  function handleLogin(ev) {
    ev.preventDefault();
    const usuario = document.getElementById('campo1');
    const senha = document.getElementById('senha');

    if (Date.now() < bloqueadoAte) {
      const seg = Math.ceil((bloqueadoAte - Date.now()) / 1000);
      mostrarErro(`Muitas tentativas. Aguarde ${seg}s e tente novamente.`);
      return;
    }

    const idOk = perfilAtual === 'aluno'
      ? cpfValido(usuario.value)
      : /^MAT-\d{4}-\d{3}$/i.test(usuario.value.trim());
    const senhaOk = senha.value.length >= 8 && senha.value.length <= 128;

    if (!idOk || !senhaOk) {
      tentativas++;
      if (tentativas >= MAX_TENTATIVAS) {
        bloqueadoAte = Date.now() + BLOQUEIO_MS;
        tentativas = 0;
      }
      // Mensagem genérica: não revela qual campo está errado
      mostrarErro('Usuário ou senha inválidos.');
      senha.value = '';
      return;
    }

    tentativas = 0;
    mostrarErro('');
    senha.value = ''; // não mantém a senha em memória na página
    show(perfilAtual === 'professor' ? 'professor' : 'home');
  }

  // ---------- TEMA CLARO / ESCURO ----------
  const THEME_KEY = 'avat-theme';

  function applyTheme(theme) {
    if (!TEMAS.has(theme)) theme = 'light';
    document.documentElement.setAttribute('data-theme', theme);
    document.querySelectorAll('.theme-toggle i').forEach(icon => {
      icon.className = theme === 'dark' ? 'ti ti-sun' : 'ti ti-moon';
    });
  }

  function toggleTheme(btn) {
    const current = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    const next = current === 'dark' ? 'light' : 'dark';
    applyTheme(next);

    if (btn) {
      btn.classList.add('spin');
      setTimeout(() => btn.classList.remove('spin'), 300);
    }

    try { localStorage.setItem(THEME_KEY, next); } catch (e) { /* indisponível */ }
  }

  function initTheme() {
    let saved = null;
    try { saved = localStorage.getItem(THEME_KEY); } catch (e) { saved = null; }

    if (TEMAS.has(saved)) {
      applyTheme(saved);
    } else {
      const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
      applyTheme(prefersDark ? 'dark' : 'light');
    }
  }

  // ---------- BOTÃO "VOLTAR AO TOPO" ----------
  function initBackToTop() {
    const btn = document.getElementById('back-top');
    if (!btn) return;
    window.addEventListener('scroll', () => {
      const visivel = window.scrollY > 200;
      btn.style.opacity = visivel ? '1' : '0';
      btn.style.pointerEvents = visivel ? 'auto' : 'none';
    }, { passive: true });
  }

  // ---------- EVENTOS (delegação, sem handlers inline) ----------
  function initEventos() {
    document.addEventListener('click', ev => {
      const alvo = ev.target.closest('[data-show], [data-role], [data-action]');
      if (!alvo) return;

      if (alvo.dataset.show) {
        ev.preventDefault();
        show(alvo.dataset.show);
      } else if (alvo.dataset.role) {
        selectRole(alvo.dataset.role, alvo);
      } else if (alvo.dataset.action === 'toggle-theme') {
        toggleTheme(alvo);
      } else if (alvo.dataset.action === 'back-top') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    });

    const form = document.getElementById('login-form');
    if (form) form.addEventListener('submit', handleLogin);

    const campo1 = document.getElementById('campo1');
    if (campo1) {
      campo1.addEventListener('input', () => {
        if (perfilAtual === 'aluno') campo1.value = mascararCPF(campo1.value);
        else campo1.value = campo1.value.toUpperCase().replace(/[^A-Z0-9-]/g, '');
      });
    }
  }

  // ---------- INICIALIZAÇÃO ----------
  document.addEventListener('DOMContentLoaded', () => {
    initTheme();
    initBackToTop();
    initEventos();
  });
})();
