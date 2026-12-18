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

  const conf = C.confirmacao || {};
  const numeroWhats = String(conf.whatsapp || '').replace(/\D/g, '');
  const urlPlanilha = String(conf.planilha || '').trim();
  const form = $('#formConfirmar');
  const respostas = form.elements;
  const campoComo = $('#campoComo');
  const campoAcompanhante = $('#campoAcompanhante');
  const erro = $('#formErro');
  const botaoEnviar = $('#enviarConfirmacao');
  const textoBotao = $('.botao-texto', botaoEnviar);
  const fimForm = $('#formFim');

  if (conf.prazo) {
    $('#textoConfirmar').textContent = `Ficaremos muito felizes em saber que você vai celebrar com a gente. Por favor, confirme até ${conf.prazo}.`;
  }

  if (conf.formulario) {
    form.hidden = true;
    const link = $('#linkFormulario');
    link.href = conf.formulario;
    link.hidden = false;
  } else if (!urlPlanilha && !numeroWhats) {
    botaoEnviar.disabled = true;
    $('#formAviso').hidden = false;
  }

  // Pergunta 3 só para quem vai; pergunta 4 só para quem vai acompanhado.
  const mostrarPerguntas = () => {
    const vai = respostas.presenca.value === 'sim';
    campoComo.hidden = !vai;
    campoAcompanhante.hidden = !(vai && respostas.como.value === 'acompanhado');
  };
  form.addEventListener('change', mostrarPerguntas);

  const limpo = (v) => String(v || '').trim().replace(/\s+/g, ' ');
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

  $('#outraResposta').addEventListener('click', () => {
    form.reset();
    mostrarPerguntas();
    fimForm.hidden = true;
    form.hidden = false;
    $('#rsvpNome').focus();
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (botaoEnviar.disabled) return;
    const nome = limpo(respostas.nome.value);
    const presenca = respostas.presenca.value;
    const vai = presenca === 'sim';
    const como = vai ? respostas.como.value : '';
    const acompanhante = como === 'acompanhado' ? limpo(respostas.acompanhante.value) : '';

    if (!nome) return mostrarErro('Por favor, escreva o seu nome completo.', $('#rsvpNome'));
    if (!presenca) return mostrarErro('Por favor, diga se confirma a sua presença.', $('input[name="presenca"]', form));
    if (vai && !como) return mostrarErro('Por favor, diga se irá sozinho(a) ou acompanhado(a).', $('input[name="como"]', form));
    if (como === 'acompanhado' && !acompanhante) {
      return mostrarErro('Por favor, escreva o nome do seu acompanhante.', $('#rsvpAcompanhante'));
    }
    erro.hidden = true;

    const agradecimento = vai
      ? 'Presença confirmada! Mal podemos esperar para celebrar com você.'
      : 'Obrigado por avisar! Sentiremos a sua falta.';

    // Com a planilha configurada, a resposta vai direto para ela (planilha/LEIA-ME.md).
    if (urlPlanilha) {
      if (respostas.site.value) return concluir(agradecimento);
      botaoEnviar.disabled = true;
      textoBotao.textContent = 'Enviando...';
      try {
        await fetch(urlPlanilha, {
          method: 'POST',
          mode: 'no-cors',
          body: new URLSearchParams({ nome, presenca, como, acompanhante }),
        });
        concluir(agradecimento);
      } catch {
        mostrarErro('Não foi possível enviar agora. Confira a sua internet e tente de novo.');
      } finally {
        botaoEnviar.disabled = false;
        textoBotao.textContent = 'Enviar confirmação';
      }
      return;
    }

    // Sem planilha: a resposta sai como mensagem de WhatsApp para os noivos.
    if (!numeroWhats) return;
    const dataTexto = `${partes.day}/${partes.month}/${partes.year}`;
    const msg = vai
      ? `Olá! Aqui é ${nome}. Confirmo presença no casamento de ${nome1} & ${nome2} (${dataTexto}). ` +
        (acompanhante ? `Irei acompanhado(a) de ${acompanhante}.` : 'Irei sozinho(a).')
      : `Olá! Aqui é ${nome}. Infelizmente, não poderei comparecer ao casamento de ${nome1} & ${nome2} (${dataTexto}).`;
    window.open(`https://wa.me/${numeroWhats}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener');
    concluir(`${agradecimento} Agora é só enviar a mensagem no WhatsApp.`);
  });

  /* ---------------- Música ---------------- */

  const botoesMusica = $$('[data-musica]');
  const marcarTocando = (tocando) => {
    corpo.classList.toggle('tocando', tocando);
    botoesMusica.forEach((b) => {
      b.setAttribute('aria-pressed', String(tocando));
      b.setAttribute('aria-label', tocando ? 'Pausar a música' : 'Tocar a música');
    });
  };

  const musica = (() => {
    const cfg = C.musica || {};

    if (cfg.arquivo) {
      const audio = new Audio(cfg.arquivo);
      audio.loop = true;
      audio.preload = 'auto';
      audio.addEventListener('play', () => marcarTocando(true));
      audio.addEventListener('pause', () => marcarTocando(false));
      const tocar = () => audio.play().catch(() => marcarTocando(false));
      return {
        aoAbrir: () => cfg.tocarAoAbrir !== false && tocar(),
        preparar: () => {},
        alternar: () => (audio.paused ? tocar() : audio.pause()),
      };
    }

    if (cfg.spotify) {
      const barra = $('#playerSpotify');
      let controle = null;
      let pronto = false;
      let tocarQuandoPronto = false;
      let carregou = false;

      const mostrarBarra = (visivel) => {
        corpo.classList.toggle('player-visivel', visivel);
        barra.setAttribute('aria-hidden', String(!visivel));
      };

      const carregar = () => {
        if (carregou) return;
        carregou = true;
        window.onSpotifyIframeApiReady = (api) => {
          api.createController(
            $('#spotifyEmbed'),
            { uri: `spotify:track:${cfg.spotify}`, width: '100%', height: 80 },
            (c) => {
              controle = c;
              c.addListener('ready', () => {
                pronto = true;
                if (tocarQuandoPronto) {
                  tocarQuandoPronto = false;
                  c.play();
                }
              });
              c.addListener('playback_update', (e) => marcarTocando(!e.data.isPaused));
            },
          );
        };
        const script = document.createElement('script');
        script.src = 'https://open.spotify.com/embed/iframe-api/v1';
        script.async = true;
        document.body.appendChild(script);
      };

      $('#fecharPlayer').addEventListener('click', () => {
        if (controle) controle.pause();
        mostrarBarra(false);
      });

      return {
        aoAbrir: () => {},
        preparar: carregar,
        alternar: () => {
          carregar();
          mostrarBarra(true);
          if (!controle || !pronto) {
            tocarQuandoPronto = true;
            return;
          }
          if (corpo.classList.contains('tocando')) controle.pause();
          else controle.togglePlay();
        },
      };
    }

    botoesMusica.forEach((b) => (b.hidden = true));
    return { aoAbrir: () => {}, preparar: () => {}, alternar: () => {} };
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
    musica.preparar();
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
