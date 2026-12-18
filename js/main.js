(() => {
  'use strict';

  const C = window.CONVITE;
  const $ = (seletor, el = document) => el.querySelector(seletor);
  const $$ = (seletor, el = document) => [...el.querySelectorAll(seletor)];
  const movimentoReduzido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const corpo = document.body;

  const esc = (s) =>
    String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

  /* ---------------- Dados do convite ---------------- */

  const [nome1, nome2] = C.nomes;
  const dataEvento = new Date(C.data);
  const partes = Object.fromEntries(
    new Intl.DateTimeFormat('pt-BR', {
      timeZone: 'America/Sao_Paulo',
      weekday: 'long',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(dataEvento)
      .map((p) => [p.type, p.value]),
  );
  const maiuscula = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const diaSemana = maiuscula(partes.weekday.replace('-feira', ''));
  const hora = partes.minute === '00' ? `${Number(partes.hour)} Horas` : `${Number(partes.hour)}h${partes.minute}`;

  const campos = {
    nome1,
    nome2,
    nomes: `${nome1} & ${nome2}`,
    tipoEvento: C.tipoEvento,
    diaSemana,
    dia: partes.day,
    mes: partes.month,
    ano: partes.year,
    hora,
    dataCurta: `${partes.day} . ${partes.month} . ${partes.year}`,
    botaoPresentes: C.presentes.botao,
    rodape: C.rodape,
  };

  $$('[data-campo]').forEach((el) => {
    const valor = campos[el.dataset.campo];
    if (valor != null) el.textContent = valor;
  });

  const iniciais = (C.monograma || `${nome1[0]}${nome2[0]}`).toUpperCase();
  $('#monograma .m1').textContent = iniciais[0] || '';
  $('#monograma .m2').textContent = iniciais[1] || '';

  $('#texto').innerHTML = C.texto.map((p) => `<p>${esc(p)}</p>`).join('');

  /* ---------------- Locais ---------------- */

  const mapa = (busca) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(busca)}`;
  const waze = (busca) => `https://waze.com/ul?q=${encodeURIComponent(busca)}&navigate=yes`;

  const cartaoLocal = (local, icone) => `
    <article class="local">
      <svg class="local-ico" aria-hidden="true"><use href="#${icone}"/></svg>
      <p class="rotulo">${esc(local.titulo)}</p>
      <h3>${esc(local.nome)}</h3>
      <p class="local-endereco">${esc(local.endereco)}</p>
      <p class="local-horario">${esc(local.horario)}</p>
      <div class="local-botoes">
        <a class="botao botao-pequeno" href="${esc(mapa(local.busca))}" target="_blank" rel="noopener">
          <svg aria-hidden="true"><use href="#i-local"/></svg>Google Maps
        </a>
        <a class="botao botao-pequeno" href="${esc(waze(local.busca))}" target="_blank" rel="noopener">
          <svg aria-hidden="true"><use href="#i-local"/></svg>Waze
        </a>
      </div>
    </article>`;

  $('#listaLocais').innerHTML = cartaoLocal(C.cerimonia, 'i-igreja') + cartaoLocal(C.recepcao, 'i-tacas');

  /* ---------------- Presentes ---------------- */

  $('#textoPresentes').innerHTML = C.presentes.texto.map((p) => `<p>${esc(p)}</p>`).join('');
  $('#linkPresentes').href = C.presentes.link;

  /* ---------------- Salvar na agenda ---------------- */

  const fim = new Date(dataEvento.getTime() + (C.duracaoHoras || 6) * 3600 * 1000);
  const formatoAgenda = (d) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const tituloAgenda = `Casamento ${nome1} & ${nome2}`;
  const localAgenda = `${C.cerimonia.nome}, ${C.cerimonia.endereco}`;
  const detalhesAgenda =
    `Cerimônia: ${C.cerimonia.nome}, ${C.cerimonia.endereco} (${C.cerimonia.horario})\n` +
    `Recepção: ${C.recepcao.nome}, ${C.recepcao.endereco}`;

  $('#agenda').addEventListener('click', (e) => {
    e.preventDefault();
    const appleOuIos = /iPad|iPhone|iPod|Macintosh/.test(navigator.userAgent);
    if (appleOuIos) {
      const escIcs = (s) => s.replace(/([,;\\])/g, '\\$1').replace(/\n/g, '\\n');
      const ics = [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'PRODID:-//Convite//PT-BR',
        'BEGIN:VEVENT',
        `UID:${formatoAgenda(dataEvento)}-convite@casamento`,
        `DTSTAMP:${formatoAgenda(new Date())}`,
        `DTSTART:${formatoAgenda(dataEvento)}`,
        `DTEND:${formatoAgenda(fim)}`,
        `SUMMARY:${escIcs(tituloAgenda)}`,
        `LOCATION:${escIcs(localAgenda)}`,
        `DESCRIPTION:${escIcs(detalhesAgenda)}`,
        'END:VEVENT',
        'END:VCALENDAR',
      ].join('\r\n');
      const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }));
      const a = Object.assign(document.createElement('a'), { href: url, download: 'casamento.ics' });
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
    } else {
      const params = new URLSearchParams({
        action: 'TEMPLATE',
        text: tituloAgenda,
        dates: `${formatoAgenda(dataEvento)}/${formatoAgenda(fim)}`,
        details: detalhesAgenda,
        location: localAgenda,
      });
      window.open(`https://calendar.google.com/calendar/render?${params}`, '_blank', 'noopener');
    }
  });

  /* ---------------- Confirmação de presença ---------------- */
  // Todos recebem o mesmo link. A pessoa procura o próprio nome na lista de convidados (planilha),
  // escolhe quem da lista vai com ela e confirma todos de uma vez. Quem já respondeu não aparece na busca.

  const conf = C.confirmacao || {};
  const numeroWhats = String(conf.whatsapp || '').replace(/\D/g, '');
  const urlPlanilha = String(conf.planilha || '').trim();
  const form = $('#formConfirmar');
  const respostas = form.elements;
  const campoAcompanhantes = $('#campoAcompanhantes');
  const erro = $('#formErro');
  const botaoEnviar = $('#enviarConfirmacao');
  const textoBotao = $('.botao-texto', botaoEnviar);
  const fimForm = $('#formFim');
  const linkWhats = (texto) => `https://wa.me/${numeroWhats}?text=${encodeURIComponent(texto)}`;

  if (conf.prazo) {
    $('#textoConfirmar').textContent = `Ficaremos muito felizes em saber que você vai celebrar com a gente. Por favor, confirme até ${conf.prazo}.`;
  }

  // Sem planilha não há lista para procurar: o botão leva a um formulário externo ou ao WhatsApp.
  const destinoExterno = conf.formulario ||
    (!urlPlanilha && numeroWhats ? linkWhats(`Olá! Quero confirmar minha presença no casamento de ${nome1} & ${nome2}.`) : '');
  if (destinoExterno) {
    form.hidden = true;
    const link = $('#linkFormulario');
    link.href = destinoExterno;
    link.hidden = false;
  } else if (!urlPlanilha) {
    $$('input, button', form).forEach((el) => (el.disabled = true));
    $('#formAviso').hidden = false;
  }

  const juntarNomes = (nomes) => new Intl.ListFormat('pt-BR', { type: 'conjunction' }).format(nomes);
  const normalizar = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  // Mesma regra da planilha: cada pedaço digitado é o começo de uma palavra do nome.
  const nomeBate = (nome, partes) => {
    const palavras = normalizar(nome).split(' ');
    return partes.every((q) => palavras.some((w) => w.startsWith(q)));
  };

  let principal = null; // { nome, codigo, dica }
  let acompanhantes = [];
  const escolhidos = () => new Set([principal, ...acompanhantes].filter(Boolean).map((p) => p.codigo));

  // Respostas da planilha guardadas por busca. Se uma busca mais curta já trouxe todos os nomes,
  // a mais longa é filtrada aqui mesmo, sem esperar a internet.
  const cache = new Map();
  const consultar = async (texto) => {
    const chave = normalizar(texto);
    if (cache.has(chave)) return cache.get(chave);
    for (const [k, v] of cache) {
      if (!v.mais && chave.startsWith(k)) {
        const partes = chave.split(' ');
        return { nomes: v.nomes.filter((n) => nomeBate(n.nome, partes)), mais: false };
      }
    }
    const url = `${urlPlanilha}${urlPlanilha.includes('?') ? '&' : '?'}busca=${encodeURIComponent(chave)}`;
    const resposta = await fetch(url);
    const dados = await resposta.json();
    if (!dados || !dados.ok || !Array.isArray(dados.nomes)) throw new Error('resposta inesperada');
    const limpo = { nomes: dados.nomes, mais: Boolean(dados.mais) };
    cache.set(chave, limpo);
    return limpo;
  };

  // Campo de busca com a lista de nomes que aparece embaixo (serve para o nome e para os acompanhantes).
  const criarBusca = (caixa, { aoEscolher, semResultado }) => {
    const input = $('input', caixa);
    const lista = $('.sugestoes', caixa);
    const aviso = $('.busca-aviso', caixa);
    let opcoes = [];
    let ativa = -1;
    let pedido = 0;
    let espera;

    const avisar = (texto, html = false) => {
      aviso.hidden = !texto;
      if (html) aviso.innerHTML = texto;
      else aviso.textContent = texto || '';
    };
    const fechar = () => {
      lista.hidden = true;
      lista.replaceChildren();
      input.setAttribute('aria-expanded', 'false');
      input.removeAttribute('aria-activedescendant');
      opcoes = [];
      ativa = -1;
    };
    const marcar = (i) => {
      ativa = i;
      [...lista.children].forEach((li, k) => li.setAttribute('aria-selected', String(k === i)));
      if (i >= 0) {
        input.setAttribute('aria-activedescendant', lista.children[i].id);
        lista.children[i].scrollIntoView({ block: 'nearest' });
      } else {
        input.removeAttribute('aria-activedescendant');
      }
    };
    const escolher = (i) => {
      const item = opcoes[i];
      if (!item) return;
      fechar();
      avisar('');
      input.value = '';
      aoEscolher(item);
    };
    const mostrar = (itens, mais) => {
      fechar();
      opcoes = itens;
      itens.forEach((item, i) => {
        const li = document.createElement('li');
        li.id = `${lista.id}-${i}`;
        li.setAttribute('role', 'option');
        li.setAttribute('aria-selected', 'false');
        const nome = document.createElement('span');
        nome.textContent = item.nome;
        li.append(nome);
        if (item.dica) {
          const dica = document.createElement('span');
          dica.className = 'sugestao-dica';
          dica.textContent = item.dica;
          li.append(dica);
        }
        // pointerdown + preventDefault: o campo não perde o foco antes do toque contar.
        li.addEventListener('pointerdown', (e) => e.preventDefault());
        li.addEventListener('click', () => escolher(i));
        lista.append(li);
      });
      lista.hidden = !itens.length;
      input.setAttribute('aria-expanded', String(Boolean(itens.length)));
      if (!itens.length) avisar(semResultado(), true);
      else avisar(mais ? 'Continue digitando para encontrar outros nomes.' : '');
    };

    const buscar = async () => {
      const texto = input.value;
      const tamanho = normalizar(texto).replace(/ /g, '').length;
      if (!tamanho) { fechar(); avisar(''); return; }
      if (tamanho < 3) { fechar(); avisar('Digite pelo menos 3 letras.'); return; }
      const meu = ++pedido;
      avisar('Procurando...');
      try {
        const { nomes, mais } = await consultar(texto);
        if (meu !== pedido) return; // chegou depois de uma busca mais nova
        const ja = escolhidos();
        mostrar(nomes.filter((n) => !ja.has(n.codigo)), mais);
      } catch {
        if (meu !== pedido) return;
        fechar();
        avisar('Não foi possível procurar agora. Confira a sua internet e tente de novo.');
      }
    };

    input.addEventListener('input', () => {
      clearTimeout(espera);
      espera = setTimeout(buscar, 300);
    });
    input.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown' && opcoes.length) { e.preventDefault(); marcar((ativa + 1) % opcoes.length); }
      else if (e.key === 'ArrowUp' && opcoes.length) { e.preventDefault(); marcar((ativa - 1 + opcoes.length) % opcoes.length); }
      else if (e.key === 'Enter' && opcoes.length) { e.preventDefault(); escolher(ativa >= 0 ? ativa : 0); }
      else if (e.key === 'Escape') fechar();
    });
    input.addEventListener('blur', () => setTimeout(fechar, 150));

    return {
      input,
      limpar() { clearTimeout(espera); pedido++; input.value = ''; fechar(); avisar(''); },
      focar() { input.focus(); },
    };
  };

  const textoFaleComAGente = (inicio) => numeroWhats
    ? `${inicio} <a href="${linkWhats(`Olá! Não encontrei meu nome na lista do convite de ${nome1} & ${nome2}.`)}" target="_blank" rel="noopener">fale com a gente no WhatsApp</a>.`
    : `${inicio} fale com a gente.`;

  const caixaNome = $('#buscaNome');
  const nomeEscolhido = $('#nomeEscolhido');
  const listaAcompanhantes = $('#acompanhantesEscolhidos');

  const buscaNome = criarBusca(caixaNome, {
    aoEscolher: (item) => {
      principal = item;
      acompanhantes = acompanhantes.filter((a) => a.codigo !== item.codigo);
      desenharAcompanhantes();
      $('.escolhido-nome', nomeEscolhido).textContent = item.dica ? `${item.nome} · ${item.dica}` : item.nome;
      caixaNome.hidden = true;
      nomeEscolhido.hidden = false;
      erro.hidden = true;
      $('input[name="presenca"]', form).focus();
    },
    semResultado: () => textoFaleComAGente('Não encontramos esse nome entre quem ainda não respondeu. Confira como está escrito ou'),
  });

  const buscaAcompanhante = criarBusca($('#buscaAcompanhante'), {
    aoEscolher: (item) => {
      acompanhantes.push(item);
      desenharAcompanhantes();
      erro.hidden = true;
      buscaAcompanhante.focar();
    },
    semResultado: () => 'Não encontramos esse nome na lista. Quem já respondeu não aparece aqui.',
  });

  function desenharAcompanhantes() {
    listaAcompanhantes.replaceChildren(...acompanhantes.map((a) => {
      const li = document.createElement('li');
      li.textContent = a.dica ? `${a.nome} · ${a.dica}` : a.nome;
      const tirar = document.createElement('button');
      tirar.type = 'button';
      tirar.textContent = '×';
      tirar.setAttribute('aria-label', `Tirar ${a.nome}`);
      tirar.addEventListener('click', () => {
        acompanhantes = acompanhantes.filter((x) => x !== a);
        desenharAcompanhantes();
        buscaAcompanhante.focar();
      });
      li.append(tirar);
      return li;
    }));
  }

  $('#trocarNome').addEventListener('click', () => {
    principal = null;
    nomeEscolhido.hidden = true;
    caixaNome.hidden = false;
    buscaNome.limpar();
    buscaNome.focar();
  });

  // Quem vai com você: só para quem confirma.
  const mostrarPerguntas = () => {
    campoAcompanhantes.hidden = respostas.presenca.value !== 'sim';
  };
  form.addEventListener('change', mostrarPerguntas);

  const mostrarErro = (texto, campo) => {
    erro.textContent = texto;
    erro.hidden = false;
    if (campo) campo.focus();
  };
  const concluir = (texto) => {
    $('#formObrigado').textContent = texto;
    form.hidden = true;
    fimForm.hidden = false;
  };
  const recomecar = () => {
    principal = null;
    acompanhantes = [];
    cache.clear(); // quem acabou de responder não pode aparecer de novo
    form.reset();
    desenharAcompanhantes();
    buscaNome.limpar();
    buscaAcompanhante.limpar();
    nomeEscolhido.hidden = true;
    caixaNome.hidden = false;
    erro.hidden = true;
    mostrarPerguntas();
  };

  $('#outraResposta').addEventListener('click', () => {
    recomecar();
    fimForm.hidden = true;
    form.hidden = false;
    buscaNome.focar();
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (botaoEnviar.disabled) return;
    const presenca = respostas.presenca.value;
    const vai = presenca === 'sim';

    if (!principal) {
      return mostrarErro(buscaNome.input.value.trim()
        ? 'Toque no seu nome na lista que aparece embaixo do campo.'
        : 'Por favor, procure o seu nome na lista.', buscaNome.input);
    }
    if (!presenca) return mostrarErro('Por favor, diga se confirma a sua presença.', $('input[name="presenca"]', form));
    if (vai && buscaAcompanhante.input.value.trim()) {
      return mostrarErro('Para incluir quem vai com você, toque no nome na lista (ou apague o que foi digitado).', buscaAcompanhante.input);
    }
    erro.hidden = true;

    const grupo = vai ? [principal, ...acompanhantes] : [principal];
    const primeiroNome = principal.nome.split(' ')[0];
    const agradecer = (nomes) => concluir(vai
      ? `Presença confirmada para ${juntarNomes(nomes)}! Mal podemos esperar para celebrar com ${nomes.length > 1 ? 'vocês' : 'você'}.`
      : `Obrigado por avisar, ${primeiroNome}! Sentiremos a sua falta.`);

    if (respostas.site.value) return agradecer(grupo.map((p) => p.nome)); // robô: finge que enviou

    botaoEnviar.disabled = true;
    textoBotao.textContent = 'Enviando...';
    const dados = new URLSearchParams({
      codigo: principal.codigo,
      presenca,
      acompanhantes: vai ? acompanhantes.map((a) => a.codigo).join(',') : '',
    });
    try {
      let resultado = null;
      try {
        resultado = await (await fetch(urlPlanilha, { method: 'POST', body: dados })).json();
      } catch {
        // Sem poder ler a resposta, envia de novo sem lê-la. É seguro: a planilha atualiza
        // a mesma linha de cada pessoa em vez de criar outra.
        await fetch(urlPlanilha, { method: 'POST', mode: 'no-cors', body: dados });
      }
      if (resultado && !resultado.ok) {
        mostrarErro(resultado.erro || 'Não foi possível confirmar agora. Tente de novo.');
        return;
      }
      agradecer(resultado && Array.isArray(resultado.nomes) ? resultado.nomes : grupo.map((p) => p.nome));
      cache.clear();
    } catch {
      mostrarErro('Não foi possível enviar agora. Confira a sua internet e tente de novo.');
    } finally {
      botaoEnviar.disabled = false;
      textoBotao.textContent = 'Enviar confirmação';
    }
  });

  /* ---------------- Música ---------------- */
  // Começa sozinha, baixinho, quando o convidado toca no laço para abrir o convite
  // (os navegadores só deixam tocar som depois de um toque). O ícone desliga e liga de novo.

  const botoesMusica = $$('[data-musica]');
  const marcarTocando = (tocando) => {
    corpo.classList.toggle('tocando', tocando);
    botoesMusica.forEach((b) => {
      b.setAttribute('aria-pressed', String(tocando));
      b.setAttribute('aria-label', tocando ? 'Desligar a música' : 'Ligar a música');
    });
  };

  const musica = (() => {
    const cfg = C.musica || {};
    if (!cfg.arquivo) {
      botoesMusica.forEach((b) => (b.hidden = true));
      return { aoAbrir: () => {}, alternar: () => {} };
    }

    // O volume baixo já vem do próprio arquivo: no iPhone o site não consegue mudar o volume.
    const audio = new Audio(cfg.arquivo);
    audio.loop = true;
    audio.preload = 'auto';
    audio.addEventListener('play', () => marcarTocando(true));
    audio.addEventListener('pause', () => marcarTocando(false));
    const tocar = () => audio.play().catch(() => marcarTocando(false));

    // Quem desligou continua sem música se recarregar a página.
    const CHAVE = 'convite-musica-desligada';
    let desligada = false;
    try { desligada = sessionStorage.getItem(CHAVE) === '1'; } catch (e) { /* navegação privada */ }
    const definirDesligada = (valor) => {
      desligada = valor;
      corpo.classList.toggle('musica-desligada', valor);
      try { sessionStorage.setItem(CHAVE, valor ? '1' : '0'); } catch (e) { /* navegação privada */ }
    };
    corpo.classList.toggle('musica-desligada', desligada);

    // Se o navegador segurou o som, o próximo toque na página liga a música.
    const tentarDeNovo = (e) => {
      if (desligada || !audio.paused || !corpo.classList.contains('aberto')) return;
      if (e.target.closest && e.target.closest('[data-musica]')) return;
      tocar();
    };
    ['click', 'touchend', 'keydown'].forEach((tipo) =>
      document.addEventListener(tipo, tentarDeNovo, { capture: true, passive: true }),
    );

    // Pausa quando o convidado sai da página (outro app, outra aba) e volta a tocar quando ele volta.
    let pausadaAoSair = false;
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        if (!audio.paused) {
          pausadaAoSair = true;
          audio.pause();
        }
      } else if (pausadaAoSair) {
        pausadaAoSair = false;
        if (!desligada) tocar();
      }
    });

    return {
      aoAbrir: () => {
        if (!desligada) tocar();
      },
      alternar: () => {
        if (audio.paused) {
          definirDesligada(false);
          tocar();
        } else {
          definirDesligada(true);
          audio.pause();
        }
      },
    };
  })();

  botoesMusica.forEach((b) => b.addEventListener('click', () => musica.alternar()));

  /* ---------------- Contagem regressiva ---------------- */

  const contagem = $('#contagem');
  if (C.contagemRegressiva === false) {
    contagem.hidden = true;
  } else {
    const nums = Object.fromEntries($$('[data-unidade]', contagem).map((el) => [el.dataset.unidade, el]));
    const atualizar = () => {
      const falta = dataEvento.getTime() - Date.now();
      if (falta <= 0) {
        contagem.innerHTML = '<p class="contagem-fim">Chegou o grande dia!</p>';
        return false;
      }
      const s = Math.floor(falta / 1000);
      const valores = {
        dias: Math.floor(s / 86400),
        horas: Math.floor((s % 86400) / 3600),
        minutos: Math.floor((s % 3600) / 60),
        segundos: s % 60,
      };
      for (const [unidade, el] of Object.entries(nums)) {
        const texto = unidade === 'dias' ? String(valores[unidade]) : String(valores[unidade]).padStart(2, '0');
        if (el.textContent !== texto) {
          el.textContent = texto;
          if (!movimentoReduzido) {
            el.classList.remove('troca');
            void el.offsetWidth;
            el.classList.add('troca');
          }
        }
      }
      return true;
    };
    if (atualizar()) {
      const relogio = setInterval(() => {
        if (!atualizar()) clearInterval(relogio);
      }, 1000);
    }
  }

  /* ---------------- Efeitos: poeira, brilhos e folhas ---------------- */

  const sortear = (min, max) => min + Math.random() * (max - min);

  const criarPoeira = () => {
    if (movimentoReduzido) return;
    const poeira = $('#poeira');
    const frag = document.createDocumentFragment();
    for (let i = 0; i < 22; i++) {
      const p = document.createElement('i');
      const d = sortear(9, 18);
      p.style.cssText =
        `--x:${sortear(0, 100)}%;--t:${sortear(3, 7)}px;--d:${d}s;--a:${-sortear(0, d)}s;` +
        `--dx:${sortear(-60, 60)}px;--o:${sortear(0.35, 0.9)}`;
      frag.appendChild(p);
    }
    poeira.appendChild(frag);
  };

  const estourarBrilhos = () => {
    if (movimentoReduzido) return;
    const brilhos = $('#brilhos');
    const frag = document.createDocumentFragment();
    for (let i = 0; i < 34; i++) {
      const b = document.createElement('i');
      const angulo = sortear(0, Math.PI * 2);
      const raio = sortear(90, 260);
      if (i % 3 === 0) b.className = 'estrela';
      b.style.cssText =
        `--t:${i % 3 === 0 ? sortear(9, 16) : sortear(3, 7)}px;--d:${sortear(0.9, 1.6)}s;--a:${sortear(0, 0.25)}s;` +
        `--dx:${Math.cos(angulo) * raio}px;--dy:${Math.sin(angulo) * raio}px;--r:${sortear(-180, 180)}deg`;
      frag.appendChild(b);
    }
    brilhos.appendChild(frag);
  };

  const criarFolhas = () => {
    if (movimentoReduzido) return;
    const folhas = $('#folhas');
    if (folhas.childElementCount) return;
    const imagens = ['assets/folha.svg', 'assets/folha.svg', 'assets/folha-clara.svg', 'assets/flor.svg'];
    const frag = document.createDocumentFragment();
    for (let i = 0; i < 9; i++) {
      const caixa = document.createElement('span');
      const img = document.createElement('img');
      const src = imagens[i % imagens.length];
      const ehFlor = src.includes('flor');
      img.src = src;
      img.alt = '';
      caixa.className = 'folha-cai';
      caixa.style.cssText =
        `--x:${sortear(2, 92)}%;--d:${sortear(14, 24)}s;--a:${i * 2.2 + sortear(0, 2)}s;--dx:${sortear(-70, 70)}px;` +
        `--t:${ehFlor ? sortear(12, 16) : sortear(11, 17)}px;--g:${sortear(2.5, 4.5)}s;` +
        `--r1:${sortear(-50, 10)}deg;--r2:${sortear(20, 90)}deg`;
      caixa.appendChild(img);
      frag.appendChild(caixa);
    }
    folhas.appendChild(frag);
  };

  criarPoeira();

  /* ---------------- Animação ao rolar ---------------- */

  const iniciarRevelacao = () => {
    const itens = $$('.revelar, .revelar-filhos');
    if (movimentoReduzido || !('IntersectionObserver' in window)) {
      itens.forEach((el) => el.classList.add('visivel'));
      return;
    }
    const obs = new IntersectionObserver(
      (entradas) =>
        entradas.forEach((en) => {
          if (en.isIntersecting) {
            en.target.classList.add('visivel');
            obs.unobserve(en.target);
          }
        }),
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' },
    );
    itens.forEach((el) => obs.observe(el));
  };

  /* ---------------- Abrir o convite ---------------- */

  const capa = $('#capa');
  const convite = $('#convite');

  // Tempos da abertura, em milissegundos (iguais aos do CSS: --t-convite).
  const T_REVELAR = movimentoReduzido ? 0 : 2400;
  const T_LIBERAR = movimentoReduzido ? 50 : 3300;

  const revelar = () => {
    corpo.classList.add('revelado');
    criarFolhas();
  };

  const liberarConvite = () => {
    revelar();
    corpo.classList.add('aberto');
    corpo.classList.remove('trancado', 'abrindo');
    capa.hidden = true;
    convite.removeAttribute('aria-hidden');
    convite.inert = false;
    iniciarRevelacao();
  };

  const abrir = () => {
    if (corpo.classList.contains('abrindo') || corpo.classList.contains('aberto')) return;
    corpo.classList.add('abrindo');
    estourarBrilhos();
    musica.aoAbrir();
    setTimeout(revelar, T_REVELAR);
    setTimeout(() => {
      liberarConvite();
      $('#titulo').focus({ preventScroll: true });
    }, T_LIBERAR);
  };

  $('#abrir').addEventListener('click', abrir);

  // Link direto para uma seção (ex.: .../#presentes) pula a capa.
  const alvo = location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1)));
  if (alvo && convite.contains(alvo)) {
    corpo.classList.add('direto');
    liberarConvite();
    requestAnimationFrame(() => alvo.scrollIntoView({ behavior: 'instant', block: 'start' }));
  }
})();
