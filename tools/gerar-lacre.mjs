// Gera a imagem do lacre de cera da capa a partir de tools/lacre.html.
//
// Uso (com o servidor local ligado: node tools/servidor.mjs):
//   node tools/gerar-lacre.mjs                          lacre dourado em assets/lacre/dourado.webp
//   node tools/gerar-lacre.mjs --cor marfim             lacre marfim
//   node tools/gerar-lacre.mjs --pasta assets/previa/lacre

import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const arg = (nome, padrao) => { const i = process.argv.indexOf(nome); return i > 0 ? process.argv[i + 1] : padrao; };
const COR = arg('--cor', 'dourado');
const PASTA = arg('--pasta', 'assets/lacre');
const URL_FONTE = (process.env.URL_LACRE || 'http://localhost:5173/tools/lacre.html?exportar') + '&cor=' + encodeURIComponent(COR);

const html = execFileSync(CHROME, [
  '--headless=new', '--disable-gpu', '--hide-scrollbars',
  '--virtual-time-budget=30000', '--dump-dom', URL_FONTE,
], { maxBuffer: 128 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'] }).toString();

const ABRE = '<pre id="saida">';
const ini = html.lastIndexOf(ABRE);
const fim = html.indexOf('</pre>', ini);
const texto = ini < 0 ? '' : html.slice(ini + ABRE.length, fim).replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
if (!texto) {
  console.error('Não encontrei o resultado. O servidor local está ligado?');
  process.exit(1);
}
const dados = JSON.parse(texto);
if (!dados.fonte) console.warn('Atenção: as fontes das iniciais não carregaram (sem internet?).');

mkdirSync(path.join(RAIZ, PASTA), { recursive: true });
const arquivo = path.join(RAIZ, PASTA, `${COR}.webp`);
writeFileSync(arquivo, Buffer.from(dados.webp.split(',')[1], 'base64'));
console.log(`${PASTA}/${COR}.webp  ${(statSync(arquivo).size / 1024).toFixed(0)} KB  largura da imagem = ${dados.larguraEmRaios.toFixed(3)} raios do lacre`);
