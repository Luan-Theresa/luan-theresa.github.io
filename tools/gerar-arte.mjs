// Gera as ilustrações de ramos de oliveira (SVG) usadas no convite.
// Uso: node tools/gerar-arte.mjs
// Os arquivos são gravados em assets/. Mude as "sementes" para variar o desenho.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const pastaSaida = join(raiz, 'assets');
mkdirSync(pastaSaida, { recursive: true });

// Gerador pseudoaleatório com semente, para o desenho sair sempre igual.
function aleatorio(semente) {
  let a = semente >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const n = (v) => Math.round(v * 100) / 100;

// Ponto e ângulo numa curva de Bézier cúbica.
function bezier(p, t) {
  const mt = 1 - t;
  const x = mt ** 3 * p[0][0] + 3 * mt * mt * t * p[1][0] + 3 * mt * t * t * p[2][0] + t ** 3 * p[3][0];
  const y = mt ** 3 * p[0][1] + 3 * mt * mt * t * p[1][1] + 3 * mt * t * t * p[2][1] + t ** 3 * p[3][1];
  const dx = 3 * mt * mt * (p[1][0] - p[0][0]) + 6 * mt * t * (p[2][0] - p[1][0]) + 3 * t * t * (p[3][0] - p[2][0]);
  const dy = 3 * mt * mt * (p[1][1] - p[0][1]) + 6 * mt * t * (p[2][1] - p[1][1]) + 3 * t * t * (p[3][1] - p[2][1]);
  return { x, y, a: (Math.atan2(dy, dx) * 180) / Math.PI };
}

// Galho com espessura que afina até a ponta.
function caule(p, larguraBase, larguraPonta, cor) {
  const passos = 32;
  const lado1 = [];
  const lado2 = [];
  for (let i = 0; i <= passos; i++) {
    const t = i / passos;
    const { x, y, a } = bezier(p, t);
    const meia = (larguraBase + (larguraPonta - larguraBase) * t) / 2;
    const rad = ((a + 90) * Math.PI) / 180;
    lado1.push([x + Math.cos(rad) * meia, y + Math.sin(rad) * meia]);
    lado2.push([x - Math.cos(rad) * meia, y - Math.sin(rad) * meia]);
  }
  const pontos = lado1.concat(lado2.reverse()).map(([x, y]) => `${n(x)},${n(y)}`);
  return `<path d="M${pontos.join('L')}Z" fill="${cor}"/>`;
}

const GRADIENTES_FOLHA = ['f0', 'f0', 'f1', 'f1', 'f2', 'f3', 'f4'];

// Folha de oliveira: longa, estreita e pontuda.
function folha(x, y, angulo, comprimento, largura, r) {
  const g = GRADIENTES_FOLHA[Math.floor(r() * GRADIENTES_FOLHA.length)];
  const c = (r() - 0.5) * largura * 0.9;
  const L = comprimento;
  const W = largura;
  const d =
    `M0,0 C${n(L * 0.2)},${n(-W + c)} ${n(L * 0.66)},${n(-W * 0.9 + c)} ${n(L)},${n(c * 0.6)} ` +
    `C${n(L * 0.62)},${n(W * 0.82 + c)} ${n(L * 0.22)},${n(W * 0.95 + c)} 0,0Z`;
  const nervura = `M${n(L * 0.05)},0 Q${n(L * 0.5)},${n(c * 0.55)} ${n(L * 0.92)},${n(c * 0.6)}`;
  return (
    `<g transform="translate(${n(x)},${n(y)}) rotate(${n(angulo)})">` +
    `<path d="${d}" fill="url(#${g})"/>` +
    `<path d="${nervura}" fill="none" stroke="#eef0da" stroke-opacity=".4" stroke-width=".7"/>` +
    `</g>`
  );
}

// Azeitona com cabinho.
function azeitona(x, y, angulo, r, tamanho = 1) {
  const madura = r() < 0.28;
  const rad = (angulo * Math.PI) / 180;
  const haste = 9 * tamanho;
  const ax = x + Math.cos(rad) * haste;
  const ay = y + Math.sin(rad) * haste;
  return (
    `<path d="M${n(x)},${n(y)} Q${n(x + Math.cos(rad) * haste * 0.5 + 2)},${n(y + Math.sin(rad) * haste * 0.5)} ${n(ax)},${n(ay)}" stroke="#6b6238" stroke-width="1" fill="none"/>` +
    `<g transform="translate(${n(ax)},${n(ay)}) rotate(${n(angulo - 90)}) scale(${tamanho})">` +
    `<ellipse cy="5.6" rx="4.7" ry="6.6" fill="url(#${madura ? 'az2' : 'az1'})"/>` +
    `<ellipse cx="-1.5" cy="3.4" rx="1.1" ry="2.1" fill="#fff" opacity=".5"/>` +
    `</g>`
  );
}

// Florzinha da oliveira: quatro pétalas creme.
function flor(x, y, tamanho, r) {
  const giro = r() * 90;
  let petalas = '';
  for (let i = 0; i < 4; i++) {
    petalas += `<ellipse cx="${n(tamanho * 0.55)}" rx="${n(tamanho * 0.55)}" ry="${n(tamanho * 0.3)}" transform="rotate(${n(giro + i * 90)})" fill="#fbf7e6" stroke="#d8cfa6" stroke-width=".45"/>`;
  }
  return `<g transform="translate(${n(x)},${n(y)})">${petalas}<circle r="${n(tamanho * 0.24)}" fill="#d4bb6a"/></g>`;
}

function cacho(x, y, r, quantidade = 3, tamanho = 4) {
  let s = '';
  for (let i = 0; i < quantidade; i++) {
    s += flor(x + (r() - 0.5) * tamanho * 3, y + (r() - 0.5) * tamanho * 3, tamanho * (0.8 + r() * 0.4), r);
  }
  return s;
}

function ramo({ p, pares, folhaMax, folhaMin, proporcao = 0.17, base = 3.4, ponta = 0.9, r, azeitonas = [], flores = [] }) {
  const partes = [caule(p, base, ponta, '#6f6539')];
  const folhas = [];
  for (let i = 0; i < pares; i++) {
    const t = 0.1 + (i / pares) * 0.84 + (r() - 0.5) * 0.03;
    const { x, y, a } = bezier(p, t);
    const L = folhaMax - (folhaMax - folhaMin) * t;
    for (const lado of [-1, 1]) {
      if (r() < 0.07) continue;
      const LL = L * (0.82 + r() * 0.32);
      folhas.push(folha(x, y, a + lado * (30 + r() * 24), LL, LL * proporcao, r));
    }
  }
  const fim = bezier(p, 1);
  folhas.push(folha(fim.x, fim.y, fim.a, folhaMin * 1.15, folhaMin * 1.15 * proporcao, r));
  partes.push(folhas.join(''));
  for (const [t, lado, tam] of azeitonas) {
    const { x, y, a } = bezier(p, t);
    partes.push(azeitona(x, y, a + lado * 75, r, tam ?? 1));
  }
  for (const [t, lado, qtd] of flores) {
    const { x, y, a } = bezier(p, t);
    const rad = ((a + lado * 80) * Math.PI) / 180;
    partes.push(cacho(x + Math.cos(rad) * 8, y + Math.sin(rad) * 8, r, qtd ?? 3, 3.6));
  }
  return partes.join('');
}

const DEFS = `
<defs>
  <linearGradient id="f0" x1="0" y1=".5" x2="1" y2=".5"><stop offset="0" stop-color="#4d5828"/><stop offset="1" stop-color="#6f7c3f"/></linearGradient>
  <linearGradient id="f1" x1="0" y1=".5" x2="1" y2=".5"><stop offset="0" stop-color="#5d6932"/><stop offset="1" stop-color="#86924f"/></linearGradient>
  <linearGradient id="f2" x1="0" y1=".5" x2="1" y2=".5"><stop offset="0" stop-color="#6a7541"/><stop offset="1" stop-color="#9ba468"/></linearGradient>
  <linearGradient id="f3" x1="0" y1=".5" x2="1" y2=".5"><stop offset="0" stop-color="#8b9370"/><stop offset="1" stop-color="#bcc0a0"/></linearGradient>
  <linearGradient id="f4" x1="0" y1=".5" x2="1" y2=".5"><stop offset="0" stop-color="#535e2c"/><stop offset="1" stop-color="#7a864a"/></linearGradient>
  <radialGradient id="az1" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="#a3ad4a"/><stop offset=".55" stop-color="#66711f"/><stop offset="1" stop-color="#3d4514"/></radialGradient>
  <radialGradient id="az2" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="#77657b"/><stop offset=".55" stop-color="#3e3146"/><stop offset="1" stop-color="#231b28"/></radialGradient>
  <filter id="aquarela" x="-5%" y="-5%" width="110%" height="110%" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency=".045" numOctaves="2" seed="7" result="ruido"/>
    <feDisplacementMap in="SourceGraphic" in2="ruido" scale="3" xChannelSelector="R" yChannelSelector="G"/>
  </filter>
</defs>`;

function svg(largura, altura, conteudo) {
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${largura} ${altura}" width="${largura}" height="${altura}">` +
    DEFS +
    `<g filter="url(#aquarela)" fill-opacity=".94">${conteudo}</g></svg>\n`
  );
}

// Canto: ramos saindo do canto superior esquerdo.
// Cada ramo também é gravado em um arquivo próprio (ramo-canto-1/2/3.svg) para balançar separado.
{
  const r = aleatorio(11);
  const ramos = [
    ramo({ p: [[-12, 14], [56, 4], [118, 6], [176, 30]], pares: 6, folhaMax: 34, folhaMin: 18, base: 2.6, r, azeitonas: [[0.55, 1, 0.9]] }),
    ramo({ p: [[-12, 20], [40, 100], [52, 176], [82, 262]], pares: 8, folhaMax: 40, folhaMin: 19, base: 3, r, azeitonas: [[0.42, -1], [0.7, 1, 0.9]], flores: [[0.28, 1, 3]] }),
    ramo({ p: [[-12, 18], [80, 36], [160, 86], [236, 176]], pares: 10, folhaMax: 48, folhaMin: 21, base: 4, r, azeitonas: [[0.34, 1], [0.38, 1, 0.85], [0.66, -1]], flores: [[0.22, -1, 4], [0.8, 1, 3]] }),
  ];
  writeFileSync(join(pastaSaida, 'ramo-canto.svg'), svg(320, 280, ramos.join('')));
  ramos.forEach((conteudo, i) => writeFileSync(join(pastaSaida, `ramo-canto-${i + 1}.svg`), svg(320, 280, conteudo)));
}

// Folhas e florzinhas soltas, que caem pela tela.
{
  const r = aleatorio(31);
  const folhaSolta = (gradiente) =>
    `<path d="M9,1 C15,10 15,34 9,49 C3,34 3,10 9,1Z" fill="url(#${gradiente})"/>` +
    `<path d="M9,4 Q9.6,26 9,46" stroke="#eef0da" stroke-opacity=".45" stroke-width=".7" fill="none"/>`;
  writeFileSync(join(pastaSaida, 'folha.svg'), svg(18, 50, folhaSolta('f1')));
  writeFileSync(join(pastaSaida, 'folha-clara.svg'), svg(18, 50, folhaSolta('f3')));
  writeFileSync(join(pastaSaida, 'flor.svg'), svg(24, 24, flor(12, 12, 9, r)));
}

// Divisor: dois raminhos que se encontram no centro.
{
  const r = aleatorio(23);
  const conteudo = [
    ramo({ p: [[160, 40], [196, 28], [244, 26], [306, 38]], pares: 6, folhaMax: 27, folhaMin: 14, base: 2.2, ponta: 0.7, proporcao: 0.18, r, azeitonas: [[0.45, 1, 0.75]] }),
    ramo({ p: [[160, 40], [124, 28], [76, 26], [14, 38]], pares: 6, folhaMax: 27, folhaMin: 14, base: 2.2, ponta: 0.7, proporcao: 0.18, r, azeitonas: [[0.5, -1, 0.75]] }),
    azeitona(160, 40, 95, r, 0.95),
    azeitona(160, 40, 62, r, 0.85),
    azeitona(160, 40, 124, r, 0.85),
    cacho(160, 34, r, 3, 3.4),
  ].join('');
  writeFileSync(join(pastaSaida, 'divisor.svg'), svg(320, 76, conteudo));
}

console.log('Ilustrações geradas em', pastaSaida);
