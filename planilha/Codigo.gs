/**
 * Planilha de convidados · Casamento de Luan & Theresa (20/02/2027)
 *
 * Todos recebem o mesmo link do convite. No site, a pessoa procura o próprio nome na lista,
 * escolhe quem da lista vai com ela, e todos são confirmados de uma vez.
 * A planilha fica organizada em três abas:
 *   Resumo      números que se atualizam sozinhos
 *   Convidados  a lista de vocês: um nome por linha; a situação aparece sozinha
 *   Respostas   uma linha por pessoa que respondeu (ou foi confirmada por quem respondeu)
 *
 * Quem já respondeu não aparece mais na busca do site.
 * Instalação: siga o passo a passo em planilha/LEIA-ME.md, no projeto do site.
 */

const ABA_RESUMO = 'Resumo';
const ABA_CONVIDADOS = 'Convidados';
const ABA_RESPOSTAS = 'Respostas';

const CABECALHO_RESPOSTAS = ['Respondido em', 'Nome', 'Presença', 'Como vai', 'Vai com', 'Pessoas', 'Vezes que respondeu', 'Está na lista?', 'Código do convidado'];
const CABECALHO_CONVIDADOS = ['Convidado', 'Lado', 'Situação', 'Detalhe', 'Respondido em', 'Observações', 'Código'];

// Quem está numa destas situações já respondeu e some da busca do site.
const SITUACOES_RESPONDIDAS = ['Confirmado', 'Não vai'];
const MINIMO_BUSCA = 3; // letras
const LIMITE_BUSCA = 8; // nomes por busca
const LIMITE_ACOMPANHANTES = 20;

// Código interno de cada convidado. Sem letras e números que se confundem (I, L, O, 0, 1)
// e sem E (o Sheets leria "2E5" como número).
const LETRAS_CODIGO = 'ABCDFGHJKMNPQRSTUVWXYZ23456789';
const TAMANHO_CODIGO = 6;

const OLIVA = '#5a622d';
const FORMATO_DATA = 'dd/MM/yyyy HH:mm';
const PALAVRAS_DE_LIGACAO = ['de', 'da', 'do', 'das', 'dos', 'e'];
const TAMANHO_MAXIMO = 100;

/* ===================== Site do convite ===================== */

// Sem parâmetros, mostra uma frase: serve para testar se está no ar.
// Com ?busca=..., devolve até 8 nomes da lista que ainda não responderam (só nome e código).
function doGet(e) {
  const p = (e && e.parameter) || {};
  if (p.busca !== undefined) return json_(buscar_(p.busca));
  return ContentService.createTextOutput('A planilha de convidados está funcionando.');
}

function doPost(e) {
  const p = (e && e.parameter) || {};
  if (p.site) return json_({ ok: true }); // campo-armadilha preenchido: é robô, ignora

  const presenca = p.presenca === 'sim' ? 'Sim' : p.presenca === 'nao' ? 'Não' : '';
  const codigo = codigo_(p.codigo);
  if (codigo) return responderPelaLista_(codigo, presenca, p.acompanhantes);

  // Nome escrito à mão (versão antiga do site): cada envio vira uma linha nova.
  const nome = textoLimpo_(p.nome);
  if (!nome || !presenca) return json_({ ok: false, erro: 'Resposta incompleta.' });
  const acompanhado = presenca === 'Sim' && p.como === 'acompanhado';
  return comTrava_(function () {
    registrarRespostas_([{
      nome: nome,
      presenca: presenca,
      como: presenca === 'Sim' ? (acompanhado ? 'Acompanhado(a)' : 'Sozinho(a)') : '',
      acompanhante: acompanhado ? textoLimpo_(p.acompanhante) : '',
      pessoas: presenca === 'Sim' ? (acompanhado ? 2 : 1) : 0,
      codigo: '',
    }], new Date());
    atualizarConvidados();
    return json_({ ok: true });
  });
}

// A pessoa escolheu o próprio nome na lista e, se vai, quem da lista vai com ela.
// Cada um ganha uma linha em Respostas; se a mesma pessoa for enviada de novo, a linha dela é atualizada.
function responderPelaLista_(codigo, presenca, acompanhantes) {
  if (!presenca) return json_({ ok: false, erro: 'Resposta incompleta.' });
  return comTrava_(function () {
    const porCodigo = {};
    lerConvidados_().forEach(function (c) { if (c.codigo) porCodigo[c.codigo] = c; });
    const quem = porCodigo[codigo];
    if (!quem) return json_({ ok: false, erro: 'Não encontramos esse nome na lista. Atualize a página e tente de novo.' });

    const outros = [];
    if (presenca === 'Sim') {
      String(acompanhantes || '').split(',').forEach(function (v) {
        const c = codigo_(v);
        const pessoa = porCodigo[c];
        if (pessoa && c !== codigo && outros.indexOf(pessoa) < 0 && outros.length < LIMITE_ACOMPANHANTES) outros.push(pessoa);
      });
    }

    const itens = [{
      codigo: quem.codigo,
      nome: quem.nome,
      presenca: presenca,
      como: presenca === 'Sim' ? (outros.length ? 'Acompanhado(a)' : 'Sozinho(a)') : '',
      acompanhante: outros.map(function (o) { return o.nome; }).join(', '),
      pessoas: presenca === 'Sim' ? 1 : 0,
    }].concat(outros.map(function (o) {
      return { codigo: o.codigo, nome: o.nome, presenca: 'Sim', como: 'Acompanhante', acompanhante: quem.nome, pessoas: 1 };
    }));

    registrarRespostas_(itens, new Date());
    atualizarConvidados();
    return json_({ ok: true, nomes: itens.map(function (i) { return i.nome; }) });
  });
}

// Busca do site: cada pedaço digitado tem de ser o começo de uma palavra do nome,
// sem diferenciar acentos e maiúsculas ("mar sil" acha "Maria da Silva").
function buscar_(texto) {
  const partes = normalizar_(texto).split(' ').filter(Boolean);
  if (partes.join('').length < MINIMO_BUSCA) return { ok: true, nomes: [], mais: false };

  const todos = lerConvidados_().filter(function (c) { return c.nome; });
  const repetidos = {};
  todos.forEach(function (c) { const k = normalizar_(c.nome); repetidos[k] = (repetidos[k] || 0) + 1; });

  const inteiro = partes.join(' ');
  const achados = todos
    .filter(function (c) { return c.codigo && SITUACOES_RESPONDIDAS.indexOf(c.situacao) < 0 && nomeBate_(c.nome, partes); })
    .sort(function (a, b) {
      const pa = normalizar_(a.nome).indexOf(inteiro) === 0 ? 0 : 1;
      const pb = normalizar_(b.nome).indexOf(inteiro) === 0 ? 0 : 1;
      return pa - pb || a.nome.localeCompare(b.nome, 'pt-BR');
    });

  return {
    ok: true,
    mais: achados.length > LIMITE_BUSCA,
    nomes: achados.slice(0, LIMITE_BUSCA).map(function (c) {
      const item = { nome: c.nome, codigo: c.codigo };
      // Dois convidados com o mesmo nome: uma dica curta para cada um saber qual é o seu.
      if (repetidos[normalizar_(c.nome)] > 1) item.dica = dicaDe_(c);
      return item;
    }),
  };
}

function nomeBate_(nome, partes) {
  const palavras = normalizar_(nome).split(' ');
  return partes.every(function (q) { return palavras.some(function (w) { return w.indexOf(q) === 0; }); });
}

function dicaDe_(c) {
  const grupo = String(c.observacoes || '').replace(/\([^)]*\)/g, '').replace(/\s+/g, ' ').trim();
  if (grupo) return grupo;
  return { Noiva: 'Lado da noiva', Noivo: 'Lado do noivo', Ambos: 'Dos noivos' }[c.lado] || '';
}

function lerConvidados_() {
  const aba = prepararAbas_().convidados;
  const n = aba.getLastRow() - 1;
  if (n < 1) return [];
  return aba.getRange(2, 1, n, 7).getValues().map(function (v) {
    return {
      nome: String(v[0] || '').trim(), lado: String(v[1] || ''), situacao: String(v[2] || ''),
      observacoes: String(v[5] || ''), codigo: codigoDaCelula_(v[6]),
    };
  });
}

// Quem tem código e já tem linha em Respostas tem a linha atualizada (vezes + 1); os outros ganham uma linha nova.
function registrarRespostas_(itens, quando) {
  const aba = prepararAbas_().respostas;
  let ultima = aba.getLastRow();
  const codigos = ultima >= 2
    ? aba.getRange(2, 9, ultima - 1, 1).getValues().map(function (c) { return codigo_(c[0]); })
    : [];
  itens.forEach(function (r) {
    let linha;
    let vezes = 0;
    const i = r.codigo ? codigos.indexOf(r.codigo) : -1;
    if (i >= 0) {
      linha = i + 2;
      vezes = Number(aba.getRange(linha, 7).getValue()) || 1;
    } else {
      ultima += 1;
      linha = ultima;
      codigos.push(r.codigo || '');
    }
    aba.getRange(linha, 1, 1, 7).setValues([[
      quando, seguro_(r.nome), r.presenca, r.como, seguro_(r.acompanhante), r.pessoas, vezes + 1,
    ]]);
    aba.getRange(linha, 9, 1, 1).setValues([[r.codigo ? "'" + r.codigo : '']]);
    aba.getRange(linha, 1).setNumberFormat(FORMATO_DATA);
  });
}

/* ===================== Lista de convidados ===================== */

// Dá um código a cada nome da lista e preenche Situação, Detalhe e Respondido em.
// Roda sozinha a cada resposta e quando vocês mexem nos nomes da aba Convidados.
function atualizarConvidados() {
  const abas = prepararAbas_();
  const convidados = abas.convidados;
  const respostas = abas.respostas;

  const nR = respostas.getLastRow() - 1;
  const lista = nR > 0
    ? respostas.getRange(2, 1, nR, 9).getValues()
      .map(function (v, i) {
        return {
          quando: v[0], nome: String(v[1] || ''), presenca: v[2], como: v[3],
          acompanhante: String(v[4] || ''), codigo: codigo_(v[8]), i: i,
        };
      })
      .filter(function (r) { return r.nome.trim(); })
    : [];

  const nC = Math.max(0, convidados.getLastRow() - 1);
  const linhas = nC > 0 ? convidados.getRange(2, 1, nC, 7).getValues() : [];
  const nomes = linhas.map(function (v) { return String(v[0] || '').trim(); });

  // 1. Cada nome ganha um código só dele, que nunca se repete. Linha sem nome perde o código,
  //    para ele não passar para outra pessoa.
  const usados = {};
  lista.forEach(function (r) { if (r.codigo) usados[r.codigo] = true; });
  linhas.forEach(function (v) { const c = codigoDaCelula_(v[6]); if (c) usados[c] = true; });
  const vistos = {};
  const codigos = linhas.map(function (v, k) {
    if (!nomes[k]) return '';
    let c = codigoDaCelula_(v[6]);
    if (!c || vistos[c]) c = novoCodigo_(usados); // sem código, ou linha copiada com o código de outra pessoa
    vistos[c] = true;
    return c;
  });

  // 2. A resposta de cada convidado: pelo código (respostas do site atual); sem isso, pelo nome.
  const porCodigo = {};
  lista.forEach(function (r) { if (r.codigo) porCodigo[r.codigo] = r; });
  // Pelo nome só entram respostas sem código (ou de um código que saiu da lista).
  const semDono = lista.filter(function (r) { return !r.codigo || !vistos[r.codigo]; });

  const achados = nomes.map(function (nome, k) {
    if (!nome) return null;
    const r = porCodigo[codigos[k]];
    if (r) return { resposta: r, peloCodigo: true };
    return encontrar_(nome, semDono);
  });

  // Uma resposta achada só pelo nome não pode valer para dois convidados com o mesmo nome.
  const chaveDe = function (a) { return a.resposta.i + (a.comoAcompanhante ? 'a' : 'n'); };
  const quantos = {};
  achados.forEach(function (a) {
    if (a && a.resposta && !a.peloCodigo) quantos[chaveDe(a)] = (quantos[chaveDe(a)] || 0) + 1;
  });

  const naLista = {};
  const saida = achados.map(function (a, k) {
    if (!nomes[k]) return ['', '', ''];
    if (!a) return ['Aguardando', '', ''];
    if (a.varias) return ['Verificar', 'Respostas parecidas: ' + a.varias.join(', '), ''];
    const r = a.resposta;
    if (!a.peloCodigo && quantos[chaveDe(a)] > 1) {
      return ['Verificar', a.comoAcompanhante
        ? 'Outro convidado tem o mesmo nome: confira quem vai com ' + r.nome
        : 'Outro convidado tem o mesmo nome: confira de quem é a resposta de ' + r.nome, ''];
    }
    if (a.comoAcompanhante) return ['Confirmado', 'Vai como acompanhante de ' + r.nome, r.quando];
    (a.mesmas || [r]).forEach(function (x) { naLista[x.i] = true; });
    if (r.presenca === 'Não') return ['Não vai', '', r.quando];
    if (r.como === 'Acompanhante') return ['Confirmado', 'Confirmado por ' + r.acompanhante, r.quando];
    return ['Confirmado', r.acompanhante ? 'Vai com ' + r.acompanhante : 'Vai sozinho(a)', r.quando];
  });

  if (nC > 0) {
    convidados.getRange(2, 3, nC, 3).setValues(saida);
    convidados.getRange(2, 5, nC, 1).setNumberFormat(FORMATO_DATA);
    convidados.getRange(2, 7, nC, 1).setNumberFormat('@').setValues(codigos.map(function (c) { return [c]; }));
  }
  if (nR > 0) {
    const temLista = nomes.some(Boolean);
    const coluna = [];
    for (let i = 0; i < nR; i++) coluna.push([!temLista ? '' : naLista[i] ? 'Sim' : 'Não']);
    respostas.getRange(2, 8, nR, 1).setValues(coluna);
  }
}

// Acha a resposta (sem código) de um convidado: primeiro o nome igual, depois nomes que contêm
// um ao outro ("Ana Souza" na lista e "Ana Paula Souza" no site), e por fim quem foi como acompanhante.
function encontrar_(nome, lista) {
  const chave = normalizar_(nome);
  const iguais = lista.filter(function (r) { return normalizar_(r.nome) === chave; });
  if (iguais.length) return { resposta: iguais[iguais.length - 1], mesmas: iguais };

  const parecidas = lista.filter(function (r) { return nomesBatem_(nome, r.nome); });
  if (parecidas.length === 1) return { resposta: parecidas[0] };
  if (parecidas.length > 1) return { varias: parecidas.map(function (r) { return r.nome; }) };

  const acompanhantes = lista.filter(function (r) {
    return r.presenca === 'Sim' && r.acompanhante &&
      (normalizar_(r.acompanhante) === chave || nomesBatem_(nome, r.acompanhante));
  });
  if (acompanhantes.length === 1) return { resposta: acompanhantes[0], comoAcompanhante: true };
  if (acompanhantes.length > 1) return { varias: acompanhantes.map(function (r) { return r.nome; }) };
  return null;
}

function nomesBatem_(daLista, doSite) {
  const a = partesDoNome_(daLista);
  const b = partesDoNome_(doSite);
  if (!a.length || !b.length) return false;
  const contem = function (x, y) { return x.every(function (p) { return y.indexOf(p) >= 0; }); };
  return contem(a, b) || (b.length >= 2 && contem(b, a));
}

function partesDoNome_(nome) {
  return normalizar_(nome).split(' ').filter(function (p) { return p && PALAVRAS_DE_LIGACAO.indexOf(p) < 0; });
}

// Sem acentos, minúsculas e espaços simples: "  José  da Silva" vira "jose da silva".
function normalizar_(texto) {
  return String(texto || '')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

/* ===================== Códigos dos convidados ===================== */

function codigo_(v) {
  const c = String(v || '').trim().toUpperCase();
  return /^[A-Z0-9]{4,12}$/.test(c) ? c : '';
}

// Aceita o código sozinho ou o link antigo (...?c=CÓDIGO).
function codigoDaCelula_(v) {
  const texto = String(v || '').trim();
  const m = texto.match(/[?&]c=([A-Za-z0-9]+)/);
  return codigo_(m ? m[1] : texto);
}

function novoCodigo_(usados) {
  let c;
  do {
    c = '';
    for (let i = 0; i < TAMANHO_CODIGO; i++) c += LETRAS_CODIGO.charAt(Math.floor(Math.random() * LETRAS_CODIGO.length));
  } while (usados[c]);
  usados[c] = true;
  return c;
}

/* ===================== Menu e gatilhos ===================== */

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Casamento')
    .addItem('Preparar a planilha', 'configurar')
    .addItem('Atualizar a lista de convidados', 'atualizarConvidados')
    .addToUi();
}

// Quando vocês escrevem ou mudam nomes na aba Convidados, os códigos e a situação são recalculados.
function onEdit(e) {
  if (!e || !e.range) return;
  const aba = e.range.getSheet();
  if (aba.getName() === ABA_CONVIDADOS && e.range.getColumn() === 1 && e.range.getRow() + e.range.getNumRows() > 2) {
    atualizarConvidados();
  }
}

/* ===================== Preparação (rodar uma vez) ===================== */

function configurar() {
  const planilha = SpreadsheetApp.getActiveSpreadsheet();
  planilha.setSpreadsheetTimeZone('America/Sao_Paulo');
  const abas = prepararAbas_();
  const resumo = planilha.getSheetByName(ABA_RESUMO) || planilha.insertSheet(ABA_RESUMO);

  // Ordem das abas e remoção da aba vazia que vem com toda planilha nova.
  [resumo, abas.convidados, abas.respostas].forEach(function (aba, i) {
    planilha.setActiveSheet(aba);
    planilha.moveActiveSheet(i + 1);
  });
  planilha.getSheets().forEach(function (aba) {
    const nossa = [ABA_RESUMO, ABA_CONVIDADOS, ABA_RESPOSTAS].indexOf(aba.getName()) >= 0;
    if (!nossa && aba.getLastRow() === 0 && aba.getLastColumn() === 0) planilha.deleteSheet(aba);
  });

  formatarCabecalho_(abas.respostas, CABECALHO_RESPOSTAS, [140, 240, 90, 130, 260, 70, 130, 110, 140]);
  abas.respostas.getRange('A2:A').setNumberFormat(FORMATO_DATA);
  abas.respostas.getRange('F2:G').setNumberFormat('0');
  abas.respostas.getRange('I2:I').setNumberFormat('@');
  abas.respostas.setConditionalFormatRules([
    regraTexto_(abas.respostas, 'C2:C', 'Sim', '#e3ead0', '#3f4a12'),
    regraTexto_(abas.respostas, 'C2:C', 'Não', '#f4ded8', '#8a3b2a'),
    regraTexto_(abas.respostas, 'H2:H', 'Não', '#f7edd2', '#7a5a12'),
  ]);

  formatarCabecalho_(abas.convidados, CABECALHO_CONVIDADOS, [240, 90, 120, 300, 140, 260, 100]);
  abas.convidados.getRange('E2:E').setNumberFormat(FORMATO_DATA);
  abas.convidados.getRange('G2:G').setNumberFormat('@');
  abas.convidados.getRange('B2:B').setDataValidation(
    SpreadsheetApp.newDataValidation().requireValueInList(['Noiva', 'Noivo', 'Ambos'], true).setAllowInvalid(true).build()
  );
  abas.convidados.setConditionalFormatRules([
    regraTexto_(abas.convidados, 'C2:C', 'Confirmado', '#e3ead0', '#3f4a12'),
    regraTexto_(abas.convidados, 'C2:C', 'Não vai', '#f4ded8', '#8a3b2a'),
    regraTexto_(abas.convidados, 'C2:C', 'Aguardando', '#f7edd2', '#7a5a12'),
    regraTexto_(abas.convidados, 'C2:C', 'Verificar', '#e8e2f2', '#4b3a75'),
  ]);

  montarResumo_(resumo);
  atualizarConvidados();
  planilha.setActiveSheet(resumo);
  planilha.toast('Pronto! Agora é só publicar como app da Web (veja o LEIA-ME).', 'Planilha de convidados', 8);
}

function prepararAbas_() {
  const planilha = SpreadsheetApp.getActiveSpreadsheet();
  const pegar = function (nome, cabecalho) {
    let aba = planilha.getSheetByName(nome);
    if (!aba) {
      aba = planilha.insertSheet(nome);
      aba.setFrozenRows(1);
    }
    // Cria o cabeçalho (ou atualiza, se a planilha veio de uma versão anterior).
    if (aba.getRange(1, cabecalho.length).getValue() !== cabecalho[cabecalho.length - 1]) {
      aba.getRange(1, 1, 1, cabecalho.length).setValues([cabecalho]);
    }
    return aba;
  };
  return {
    convidados: pegar(ABA_CONVIDADOS, CABECALHO_CONVIDADOS),
    respostas: pegar(ABA_RESPOSTAS, CABECALHO_RESPOSTAS),
  };
}

function montarResumo_(aba) {
  const linhas = [
    ['Casamento de Luan & Theresa · 20/02/2027', ''],
    ['', ''],
    ['Respostas pelo site', ''],
    ['Pessoas na aba Respostas', '=COUNTA(Respostas!B2:B)'],
    ['Confirmaram presença', '=SUMPRODUCT(--(Respostas!C2:C="Sim"))'],
    ['Não poderão ir', '=SUMPRODUCT(--(Respostas!C2:C="Não"))'],
    ['Responderam por mais alguém', '=SUMPRODUCT(--(Respostas!D2:D="Acompanhado(a)"))'],
    ['Total de pessoas confirmadas', '=SUM(Respostas!F2:F)'],
    ['Última resposta', '=IFERROR(MAX(Respostas!A2:A)/(COUNTA(Respostas!A2:A)>0))'],
    ['', ''],
    ['Lista de convidados', ''],
    ['Nomes na lista', '=COUNTA(Convidados!A2:A)'],
    ['Confirmados', '=SUMPRODUCT(--(Convidados!C2:C="Confirmado"))'],
    ['Não vão', '=SUMPRODUCT(--(Convidados!C2:C="Não vai"))'],
    ['Ainda não responderam', '=SUMPRODUCT(--(Convidados!C2:C="Aguardando"))'],
    ['Para conferir (nomes parecidos)', '=SUMPRODUCT(--(Convidados!C2:C="Verificar"))'],
    ['Responderam, mas não estão na lista', '=SUMPRODUCT(--(Respostas!H2:H="Não"))'],
  ];
  aba.clear();
  aba.getRange(1, 1, linhas.length, 1).setValues(linhas.map(function (l) { return [l[0]]; }));
  // Fórmulas só com funções de um argumento: assim não dependem do separador (vírgula ou ponto e vírgula) do idioma da planilha.
  linhas.forEach(function (l, i) { if (l[1]) aba.getRange(i + 1, 2).setFormula(l[1]); });
  aba.setColumnWidth(1, 300);
  aba.setColumnWidth(2, 140);
  aba.getRange('A1:B1').merge().setFontSize(15).setFontWeight('bold').setFontColor(OLIVA);
  aba.setRowHeight(1, 34);
  ['A3:B3', 'A11:B11'].forEach(function (a1) {
    aba.getRange(a1).setFontWeight('bold').setFontColor('#ffffff').setBackground(OLIVA);
  });
  aba.getRangeList(['A4:A9', 'A12:A17']).setFontColor('#333333');
  aba.getRange('B4:B17').setFontWeight('bold').setHorizontalAlignment('right').setNumberFormat('0');
  aba.getRange('B9').setNumberFormat(FORMATO_DATA);
  aba.getRange('A8:B8').setBackground('#e3ead0');
  aba.setFrozenRows(1);
}

/* ===================== Ajudantes ===================== */

function comTrava_(fazer) {
  const trava = LockService.getScriptLock();
  trava.waitLock(30000);
  try {
    return fazer();
  } finally {
    trava.releaseLock();
  }
}

function formatarCabecalho_(aba, cabecalho, larguras) {
  aba.getRange(1, 1, 1, cabecalho.length).setValues([cabecalho])
    .setFontWeight('bold').setFontColor('#ffffff').setBackground(OLIVA).setVerticalAlignment('middle');
  aba.setRowHeight(1, 30);
  aba.setFrozenRows(1);
  larguras.forEach(function (w, i) { aba.setColumnWidth(i + 1, w); });
}

function regraTexto_(aba, a1, texto, fundo, cor) {
  return SpreadsheetApp.newConditionalFormatRule()
    .whenTextEqualTo(texto).setBackground(fundo).setFontColor(cor)
    .setRanges([aba.getRange(a1)]).build();
}

function textoLimpo_(v) {
  return String(v || '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, TAMANHO_MAXIMO);
}

// Impede que um texto vindo do site vire fórmula na planilha.
function seguro_(texto) {
  return /^[=+\-@]/.test(texto) ? "'" + texto : texto;
}

function json_(objeto) {
  return ContentService.createTextOutput(JSON.stringify(objeto)).setMimeType(ContentService.MimeType.JSON);
}
