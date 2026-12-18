// Prepara a música de fundo do convite: deixa baixinha dentro do próprio arquivo
// (no iPhone o site não consegue mudar o volume), suaviza o começo e o fim para a volta
// ficar gostosa e salva em assets/musica.m4a.
//
// Uso (no Mac):  node tools/preparar-musica.mjs "caminho/da/musica.mp3" [volume em dBFS, padrão -30]
// Quanto mais negativo, mais baixo: -26 fica um pouco mais alto, -34 bem mais baixo.

import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const [entrada, alvoTexto] = process.argv.slice(2);
if (!entrada) {
  console.error('Uso: node tools/preparar-musica.mjs "musica.mp3" [-30]');
  process.exit(1);
}
const ALVO_DBFS = Number(alvoTexto ?? -30);
const ENTRADA_SEG = 2; // suaviza o começo
const SAIDA_SEG = 4; // suaviza o fim, antes de recomeçar
const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const destino = join(raiz, 'assets', 'musica.m4a');

const pasta = mkdtempSync(join(tmpdir(), 'musica-'));
try {
  const wav = join(pasta, 'original.wav');
  execFileSync('afconvert', ['-f', 'WAVE', '-d', 'LEI16@44100', '-c', '2', resolve(entrada), wav]);

  const bytes = readFileSync(wav);
  // Procura o bloco "data" do WAV (o resto é cabeçalho).
  let pos = 12;
  let inicio = -1;
  let tamanho = 0;
  while (pos + 8 <= bytes.length) {
    const id = bytes.toString('ascii', pos, pos + 4);
    const tam = bytes.readUInt32LE(pos + 4);
    if (id === 'data') {
      inicio = pos + 8;
      tamanho = Math.min(tam, bytes.length - inicio);
      break;
    }
    pos += 8 + tam + (tam % 2);
  }
  if (inicio < 0) throw new Error('Não achei o áudio dentro do arquivo convertido.');

  const amostras = new Int16Array(bytes.buffer, bytes.byteOffset + inicio, Math.floor(tamanho / 2));
  const canais = 2;
  const taxa = 44100;
  const quadros = amostras.length / canais;

  let soma = 0;
  for (let i = 0; i < amostras.length; i++) soma += (amostras[i] / 32768) ** 2;
  const rmsDb = 10 * Math.log10(soma / amostras.length || 1e-12);
  const ganho = Math.min(1, 10 ** ((ALVO_DBFS - rmsDb) / 20));

  const entradaQ = ENTRADA_SEG * taxa;
  const saidaQ = SAIDA_SEG * taxa;
  for (let q = 0; q < quadros; q++) {
    let g = ganho;
    if (q < entradaQ) g *= q / entradaQ;
    if (q > quadros - saidaQ) g *= Math.max(0, (quadros - q) / saidaQ);
    for (let c = 0; c < canais; c++) {
      const i = q * canais + c;
      amostras[i] = Math.max(-32768, Math.min(32767, Math.round(amostras[i] * g)));
    }
  }

  const baixo = join(pasta, 'baixo.wav');
  writeFileSync(baixo, bytes);
  execFileSync('afconvert', ['-f', 'm4af', '-d', 'aac', '-b', '96000', baixo, destino]);

  const seg = Math.round(quadros / taxa);
  console.log(`Volume original: ${rmsDb.toFixed(1)} dBFS -> ${(rmsDb + 20 * Math.log10(ganho)).toFixed(1)} dBFS`);
  console.log(`Duração: ${Math.floor(seg / 60)}:${String(seg % 60).padStart(2, '0')}`);
  console.log(`Salvo em ${destino} (${(readFileSync(destino).length / 1048576).toFixed(1)} MB)`);
} finally {
  rmSync(pasta, { recursive: true, force: true });
}
