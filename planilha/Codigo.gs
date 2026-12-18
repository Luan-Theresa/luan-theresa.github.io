/**
 * Planilha de convidados · Casamento de Luan & Theresa (20/02/2027)
 *
 * O site do convite envia cada confirmação de presença para esta planilha,
 * que fica organizada em três abas:
 *   Resumo      números que se atualizam sozinhos
 *   Convidados  a lista de vocês: escrevam um nome por linha e a situação aparece sozinha
 *   Respostas   tudo o que chegou pelo site (se a pessoa responder de novo, a linha dela é atualizada)
 *
 * Instalação: siga o passo a passo em planilha/LEIA-ME.md, no projeto do site.
 */

const ABA_RESUMO = 'Resumo';
const ABA_CONVIDADOS = 'Convidados';
const ABA_RESPOSTAS = 'Respostas';

const CABECALHO_RESPOSTAS = ['Respondido em', 'Nome completo', 'Presença', 'Como vai', 'Acompanhante', 'Pessoas', 'Vezes que respondeu', 'Está na lista?'];
const CABECALHO_CONVIDADOS = ['Convidado', 'Lado', 'Situação', 'Detalhe', 'Respondido em', 'Observações'];

const OLIVA = '#5a622d';
const FORMATO_DATA = 'dd/MM/yyyy HH:mm';
const PALAVRAS_DE_LIGACAO = ['de', 'da', 'do', 'das', 'dos', 'e'];
const TAMANHO_MAXIMO = 100;

/* ===================== Respostas vindas do site ===================== */

// Abrir o endereço do app no navegador mostra esta frase: serve para testar se está no ar.
// Não devolve nenhum dado da planilha.
function doGet() {
  return ContentService.createTextOutput('A planilha de convidados está funcionando.');
}

function doPost(e) {
  const p = (e && e.parameter) || {};
  if (p.site) return json_({ ok: true }); // campo-armadilha preenchido: é robô, ignora

  const nome = textoLimpo_(p.nome);
  const presenca = p.presenca === 'sim' ? 'Sim' : p.presenca === 'nao' ? 'Não' : '';
  if (!nome || !presenca) return json_({ ok: false, erro: 'Resposta incompleta.' });

  const acompanhado = presenca === 'Sim' && p.como === 'acompanhado';
  const resposta = {
    nome: nome,
    presenca: presenca,
    como: presenca === 'Sim' ? (acompanhado ? 'Acompanhado(a)' : 'Sozinho(a)') : '',
    acompanhante: acompanhado ? textoLimpo_(p.acompanhante) : '',
    pessoas: presenca === 'Sim' ? (acompanhado ? 2 : 1) : 0,
  };

  const trava = LockService.getScriptLock();
  trava.waitLock(30000);
  try {
    registrarResposta_(resposta, new Date());
    atualizarConvidados();
  } finally {
    trava.releaseLock();
  }
  return json_({ ok: true });
}

// Uma linha por pessoa: se o mesmo nome responder de novo, a linha antiga é atualizada.
function registrarResposta_(r, quando) {
  const aba = prepararAbas_().respostas;
  const ultima = aba.getLastRow();
  const chave = normalizar_(r.nome);
  let linha = 0;
  let vezes = 0;
  if (ultima >= 2) {
    const nomes = aba.getRange(2, 2, ultima - 1, 1).getValues();
    const i = nomes.findIndex(function (n) { return normalizar_(n[0]) === chave; });
    if (i >= 0) {
      linha = i + 2;
      vezes = Number(aba.getRange(linha, 7).getValue()) || 1;
    }
  }
  if (!linha) linha = ultima + 1;
  aba.getRange(linha, 1, 1, 7).setValues([[
    quando, seguro_(r.nome), r.presenca, r.como, seguro_(r.acompanhante), r.pessoas, vezes + 1,
  ]]);
  aba.getRange(linha, 1).setNumberFormat(FORMATO_DATA);
}

/* ===================== Lista de convidados ===================== */

// Compara a lista de vocês com as respostas e preenche Situação, Detalhe e Respondido em.
// Roda sozinha a cada resposta e quando vocês mexem nos nomes da aba Convidados.
function atualizarConvidados() {
  const abas = prepararAbas_();
  const convidados = abas.convidados;
  const respostas = abas.respostas;

  const nR = respostas.getLastRow() - 1;
  const lista = nR > 0
    ? respostas.getRange(2, 1, nR, 5).getValues()
      .map(function (v, i) { return { quando: v[0], nome: String(v[1] || ''), presenca: v[2], como: v[3], acompanhante: String(v[4] || ''), i: i }; })
      .filter(function (r) { return r.nome.trim(); })
    : [];

  const nC = convidados.getLastRow() - 1;
  const nomes = nC > 0
    ? convidados.getRange(2, 1, nC, 1).getValues().map(function (v) { return String(v[0] || '').trim(); })
    : [];

  const naLista = {};
  const saida = nomes.map(function (nome) {
    if (!nome) return ['', '', ''];
    const achado = encontrar_(nome, lista);
    if (!achado) return ['Aguardando', '', ''];
    if (achado.varias) return ['Verificar', 'Respostas parecidas: ' + achado.varias.join(', '), ''];
    const r = achado.resposta;
    if (achado.comoAcompanhante) return ['Confirmado', 'Vai como acompanhante de ' + r.nome, r.quando];
    naLista[r.i] = true;
    if (r.presenca === 'Não') return ['Não vai', '', r.quando];
    return ['Confirmado', r.acompanhante ? 'Vai com ' + r.acompanhante : 'Vai sozinho(a)', r.quando];
  });

  if (nC > 0) {
    convidados.getRange(2, 3, nC, 3).setValues(saida);
    convidados.getRange(2, 5, nC, 1).setNumberFormat(FORMATO_DATA);
  }
  if (nR > 0) {
    const temLista = nomes.some(Boolean);
    const coluna = [];
    for (let i = 0; i < nR; i++) coluna.push([!temLista ? '' : naLista[i] ? 'Sim' : 'Não']);
    respostas.getRange(2, 8, nR, 1).setValues(coluna);
  }
}

// Acha a resposta de um convidado: primeiro o nome igual, depois nomes que contêm um ao outro
// ("Ana Souza" na lista e "Ana Paula Souza" no site), e por fim quem foi como acompanhante.
function encontrar_(nome, lista) {
  const chave = normalizar_(nome);
  const iguais = lista.filter(function (r) { return normalizar_(r.nome) === chave; });
  if (iguais.length) return { resposta: iguais[iguais.length - 1] };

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

/* ===================== Menu e gatilhos ===================== */

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Casamento')
    .addItem('Preparar a planilha', 'configurar')
    .addItem('Atualizar a lista de convidados', 'atualizarConvidados')
    .addToUi();
}

// Quando vocês escrevem ou mudam nomes na aba Convidados, a situação é recalculada.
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

  formatarCabecalho_(abas.respostas, CABECALHO_RESPOSTAS, [140, 240, 90, 130, 220, 70, 130, 110]);
  abas.respostas.getRange('A2:A').setNumberFormat(FORMATO_DATA);
  abas.respostas.getRange('F2:G').setNumberFormat('0');
  abas.respostas.setConditionalFormatRules([
    regraTexto_(abas.respostas, 'C2:C', 'Sim', '#e3ead0', '#3f4a12'),
    regraTexto_(abas.respostas, 'C2:C', 'Não', '#f4ded8', '#8a3b2a'),
    regraTexto_(abas.respostas, 'H2:H', 'Não', '#f7edd2', '#7a5a12'),
  ]);

  formatarCabecalho_(abas.convidados, CABECALHO_CONVIDADOS, [240, 90, 120, 300, 140, 260]);
  abas.convidados.getRange('E2:E').setNumberFormat(FORMATO_DATA);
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
      aba.getRange(1, 1, 1, cabecalho.length).setValues([cabecalho]);
      aba.setFrozenRows(1);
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
    ['Respostas recebidas', '=COUNTA(Respostas!B2:B)'],
    ['Confirmaram presença', '=SUMPRODUCT(--(Respostas!C2:C="Sim"))'],
    ['Não poderão ir', '=SUMPRODUCT(--(Respostas!C2:C="Não"))'],
    ['Vão acompanhados', '=SUMPRODUCT(--(Respostas!D2:D="Acompanhado(a)"))'],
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
