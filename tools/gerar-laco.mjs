// Gera as imagens do laço da capa (assets/laco/*.webp) a partir de tools/laco.html
// e atualiza o trecho do laço no index.html.
//
// Uso (com o servidor local ligado: node tools/servidor.mjs):
//   node tools/gerar-laco.mjs
//
// Cada parte (fitas, alças e nó) vira uma imagem separada para a animação de abertura
// continuar desfazendo o laço peça por peça.

import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync, readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const URL_FONTE = process.env.URL_LACO || 'http://localhost:5173/tools/laco.html?exportar';

// Ordem de desenho: fitas atrás, depois alças, nó por cima. Classes usadas pela animação no CSS.
const PARTES = [
  ['cauda-esq', 'laco-cauda-esq'],
  ['cauda-dir', 'laco-cauda-dir'],
  ['alca-esq', 'laco-esq'],
  ['alca-dir', 'laco-dir'],
  ['no', 'laco-no'],
];

const html = execFileSync(CHROME, [
  '--headless=new', '--disable-gpu', '--hide-scrollbars',
  '--virtual-time-budget=20000', '--dump-dom', URL_FONTE,
], { maxBuffer: 128 * 1024 * 1024 }).toString();

// O resultado é o último <pre id="saida"> da página (o primeiro aparece num comentário do script).
const ABRE = '<pre id="saida">';
const ini = html.lastIndexOf(ABRE);
const fim = html.indexOf('</pre>', ini);
if (ini < 0 || fim < 0) {
  console.error('Não encontrei o resultado. O servidor local está ligado?');
  process.exit(1);
}
const texto = html.slice(ini + ABRE.length, fim).replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const dados = JSON.parse(texto);

const pasta = path.join(RAIZ, 'assets', 'laco');
mkdirSync(pasta, { recursive: true });

const linhas = [];
for (const [id, classe] of PARTES) {
  const p = dados[id];
  if (!p) throw new Error(`Parte ausente: ${id}`);
  const arquivo = path.join(pasta, `${id}.webp`);
  writeFileSync(arquivo, Buffer.from(p.webp.split(',')[1], 'base64'));
  console.log(`${id}.webp  ${(statSync(arquivo).size / 1024).toFixed(0)} KB  x=${p.x} y=${p.y} w=${p.w} h=${p.h}`);
  linhas.push(`        <g class="laco-parte ${classe}"><image href="assets/laco/${id}.webp" x="${p.x}" y="${p.y}" width="${p.w}" height="${p.h}"/></g>`);
}

const indice = path.join(RAIZ, 'index.html');
const pagina = readFileSync(indice, 'utf8');
const INICIO = '<!-- laco:inicio -->';
const FIM = '<!-- laco:fim -->';
const a = pagina.indexOf(INICIO);
const b = pagina.indexOf(FIM);
if (a < 0 || b < 0) throw new Error('Marcadores do laço não encontrados no index.html');
const novo = `${INICIO}\n${linhas.join('\n')}\n        ${FIM}`;
writeFileSync(indice, pagina.slice(0, a) + novo + pagina.slice(b + FIM.length));
console.log('index.html atualizado.');
