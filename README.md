# Convite de casamento (verde oliva)

Site do convite, feito para celular e computador. É um site estático: HTML, CSS e JavaScript, sem instalação nem build.

## Como funciona

1. **Capa:** envelope verde oliva com textura de papel, monograma dourado e lacre de cera dourado. Ao tocar, o lacre se parte e o envelope abre.
2. **Convite:** nomes, texto, data e horário, botão "Salvar na agenda" e os ícones de atalho.
3. **Onde será:** cerimônia e recepção, com botões para Google Maps e Waze.
4. **Sugestão de presente:** botão para a lista na Havan.
5. **Confirme presença:** a pessoa procura o próprio nome na lista de convidados (planilha), diz se vai e escolhe quem da lista vai com ela; todos são confirmados de uma vez. Quem já respondeu não aparece mais na busca. Sem planilha, o botão abre o WhatsApp dos noivos (ou um formulário externo, se configurado).
6. **Música:** toca sozinha, baixinha, ao abrir o convite; o botão "Aperte o play" e o ícone no canto da tela desligam e ligam.

## Onde editar

Quase tudo fica em **`js/config.js`**: nomes, data, textos, locais, link da lista de presentes, confirmação e música.

| O que mudar | Onde |
| --- | --- |
| Nomes, data, textos, locais, links | `js/config.js` |
| Planilha que recebe as confirmações | `js/config.js`, campo `confirmacao.planilha` (passo a passo em `planilha/LEIA-ME.md`) |
| Número do WhatsApp para confirmações (sem planilha) | `js/config.js`, campo `confirmacao.whatsapp` (ex.: `'5512999998888'`) |
| Usar Google Forms em vez do WhatsApp | `js/config.js`, campo `confirmacao.formulario` |
| Cores e fontes | `css/style.css`, no início (`:root`) |
| Título da aba e prévia do link no WhatsApp | `index.html`, no `<head>` |

Enquanto a planilha e o número do WhatsApp estiverem vazios, o botão de confirmação fica desativado e aparece "A confirmação de presença será liberada em breve".

## Música

"Turning Page" começa sozinha, baixinha, quando o convidado toca no lacre, e fica em loop. O ícone de música no canto da tela desliga e liga de novo. Os navegadores não deixam tocar som antes desse primeiro toque.

Para trocar a música ou o volume, rode no Mac:

```bash
node tools/preparar-musica.mjs "caminho/da/musica.mp3" -30
```

Isso grava `assets/musica.m4a` já baixinha (no iPhone o site não consegue mudar o volume). O número é o volume: -26 fica um pouco mais alto, -34 bem mais baixo.

## Ver no computador

```bash
node tools/servidor.mjs
```

Depois abra http://localhost:5173. Para pular a capa durante os testes, use http://localhost:5173/#texto.

## Publicar no GitHub Pages

O site é estático, então o GitHub Pages serve de graça. No plano gratuito o repositório precisa ser **público**: qualquer pessoa pode ver os arquivos, inclusive o número do WhatsApp (que já aparece para quem abre o convite). A página tem `noindex` para não aparecer no Google.

O `.gitignore` deixa de fora o vídeo de referência, a pasta `.github/` (sobras de outro projeto) e a configuração local.

Primeira vez (troque `USUARIO` e `REPO`):

```bash
git init -b main
git add .
git commit -m "Convite de casamento"
gh repo create REPO --public --source . --push
gh api -X POST repos/USUARIO/REPO/pages -f "source[branch]=main" -f "source[path]=/"
```

Em 1 a 2 minutos o convite fica em `https://USUARIO.github.io/REPO/`. Depois troque no `index.html` o `og:image` pelo endereço completo da imagem (`https://USUARIO.github.io/REPO/assets/og-imagem.jpg`). O WhatsApp só mostra a prévia com endereço completo.

Para atualizar depois de qualquer mudança:

```bash
git add . && git commit -m "Atualiza convite" && git push
```

O WhatsApp guarda a prévia do link em cache. Se mudar a imagem depois de já ter enviado o link, a prévia antiga pode continuar aparecendo por um tempo.

## Imagens

- Lacre de cera da capa: relevo desenhado e iluminado em `tools/lacre.html` e exportado para `assets/lacre/dourado.webp` por `node tools/gerar-lacre.mjs`, com o servidor local ligado (`--cor marfim` gera a versão creme). No site, a mesma imagem aparece cortada em duas metades, que se separam na abertura.
- `assets/ramo-canto.svg` e `assets/divisor.svg`: ramos de oliveira, gerados por `node tools/gerar-arte.mjs`.
- `assets/og-imagem.jpg`: prévia do link (1200x630), feita a partir de `tools/og.html`. Para gerar de novo depois de mudar nomes ou data, com o servidor local ligado:

```bash
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --hide-scrollbars --window-size=1200,630 --virtual-time-budget=6000 --screenshot=/tmp/og.png http://localhost:5173/tools/og.html && sips -s format jpeg /tmp/og.png --out assets/og-imagem.jpg
```
