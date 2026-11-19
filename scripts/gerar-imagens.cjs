#!/usr/bin/env node
/* ============================================================================
   gerar-imagens.cjs — cria tudo o que esta em assets/img/ a partir das
   imagens originais guardadas em fotos-origem/.

   Quando rodar: sempre que trocar uma foto de origem.

     npm i --no-save sharp
     npm run imagens

   O que ele gera:
     - o logo com fundo transparente, em duas versoes: grafite (cabecalho, sobre
       branco) e branca (rodape, sobre azul-marinho)
     - favicons e icone do iPhone
     - cada foto em WebP e AVIF, em varias larguras (o navegador baixa so a que
       couber na tela)
     - a imagem de compartilhamento (og-pam.jpg, 1200x630)

   Para TROCAR uma foto: salve a nova em fotos-origem/ com o mesmo nome e rode o
   script. Ele corta sozinho no formato certo. Se o assunto da foto nova ficar
   cortado, ajuste o "foco" dela na lista FOTOS abaixo.

   De onde veio cada imagem: veja fotos-origem/CREDITOS.txt
   ============================================================================ */
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const RAIZ = path.resolve(__dirname, '..');
const ORIGEM = path.join(RAIZ, 'fotos-origem');
const DESTINO = path.join(RAIZ, 'assets/img');
const LOGO = path.join(ORIGEM, 'logo-pam.png');

const MARINHO = '#071226';
const AZUL = '#0565df';
const AZUL_CLARO = '#2e88ff';
const QUALIDADE = { webp: 80, avif: 52 };

/* Cada foto: de qual arquivo sai, em que proporcao (largura / altura) e em
   quais larguras.
     foco    — 0 corta pelo topo, 0,5 pelo meio, 1 pela base
     cinza   — 0 a 1: quanto de cor sobra (1 = cor original)
     recorte — [esquerda, topo, largura, altura] em pixels, quando um pedaco
               exato da foto original precisa ser usado */
const FOTOS = {
  // 2,25 e a proporcao da area da foto na hero do computador
  'hero-usinagem':   { de: 'hero-usinagem.jpg',      proporcao: 2.25, larguras: [640, 900, 1200, 1500, 1900], foco: 0.42 },

  // quatro cards inclinados de "Nossos servicos" (Torno, Fresa, Solda, Manutencao)
  'card-torno':      { de: 'proj-buchas-roscadas.webp', proporcao: 1.65, larguras: [420, 640, 900], foco: 0.5, cinza: 0.7 },
  'card-fresa':      { de: 'card-fresa.jpg',         proporcao: 1.65, larguras: [420, 640, 900], foco: 0.5, cinza: 0.7 },
  'card-solda':      { de: 'card-solda.jpg',         proporcao: 1.65, larguras: [420, 640, 900], foco: 0.36, cinza: 0.7 },
  // so as maos, a chave e a bomba: a foto inteira aparece na secao "Sobre"
  'card-manutencao': { de: 'equipe-manutencao.webp', proporcao: 1.65, larguras: [420, 640, 860], recorte: [190, 290, 1000, 606], cinza: 0.7 },

  // secao "Sobre": o mecanico da PAM com o logo na parede
  'sobre-equipe':    { de: 'equipe-manutencao.webp', proporcao: 16 / 9, larguras: [560, 900, 1200, 1600] },

  // fundo da faixa escura do processo
  'faixa-processo':  { de: 'faixa-processo.jpg',     proporcao: 2.2,  larguras: [800, 1200, 1600], foco: 0.5, cinza: 0.35 },

  // galeria de pecas feitas pela PAM (fotos enviadas pelo cliente)
  'proj-eixos-roscados':       { de: 'proj-eixos-roscados.webp',       proporcao: 4 / 3, larguras: [380, 560, 760] },
  'proj-flanges':              { de: 'proj-flanges.webp',              proporcao: 4 / 3, larguras: [380, 560, 760] },
  'proj-rodas-dentadas':       { de: 'proj-rodas-dentadas.webp',       proporcao: 4 / 3, larguras: [380, 560, 760] },
  'proj-pinos-buchas':         { de: 'proj-pinos-buchas.webp',         proporcao: 4 / 3, larguras: [380, 560, 760], foco: 0.46 },
  'proj-polia':                { de: 'proj-polia.webp',                proporcao: 4 / 3, larguras: [380, 560, 760] },
  'proj-discos-flangeados':    { de: 'proj-discos-flangeados.webp',    proporcao: 4 / 3, larguras: [380, 560, 760] },
  'proj-engrenagens-conicas':  { de: 'proj-engrenagens-conicas.webp',  proporcao: 4 / 3, larguras: [380, 560, 760] },
  'proj-buchas-roscadas':      { de: 'proj-buchas-roscadas.webp',      proporcao: 4 / 3, larguras: [380, 560, 760] },
  'proj-dispositivo':          { de: 'proj-dispositivo.webp',          proporcao: 4 / 3, larguras: [380, 560, 760], foco: 0.56 },
  'proj-flanges-prisioneiros': { de: 'proj-flanges-prisioneiros.webp', proporcao: 4 / 3, larguras: [380, 560, 760] },
  'proj-lote-pinos':           { de: 'proj-lote-pinos.webp',           proporcao: 4 / 3, larguras: [380, 560, 760] },
  'proj-aneis-tampas':         { de: 'proj-aneis-tampas.webp',         proporcao: 4 / 3, larguras: [380, 560, 760] },
};

fs.mkdirSync(DESTINO, { recursive: true });
const gerados = [];

async function salvarVariantes(nome, cfg) {
  let entrada = path.join(ORIGEM, cfg.de);
  const { proporcao, larguras, cinza } = cfg;
  let foco = cfg.foco;

  if (cfg.recorte) {
    const [left, top, width, height] = cfg.recorte;
    entrada = await sharp(entrada).extract({ left, top, width, height }).png().toBuffer();
  }

  // foco numerico: corta na altura exata antes de redimensionar
  if (typeof foco === 'number') {
    const m = await sharp(entrada).metadata();
    let w = m.width, h = Math.round(w / proporcao);
    if (h > m.height) { h = m.height; w = Math.round(h * proporcao); }
    const left = Math.round((m.width - w) / 2);
    const top = Math.max(0, Math.min(m.height - h, Math.round(m.height * foco - h / 2)));
    entrada = await sharp(entrada).extract({ left, top, width: w, height: h }).png().toBuffer();
    foco = 'centre';
  }

  for (const w of larguras) {
    const h = Math.round(w / proporcao);
    let img = sharp(entrada).resize({ width: w, height: h, fit: 'cover', position: foco || 'centre', kernel: 'lanczos3' });
    if (typeof cinza === 'number') img = img.modulate({ saturation: cinza });
    const buf = await img.png().toBuffer();
    for (const [fmt, quality] of Object.entries(QUALIDADE)) {
      const arq = path.join(DESTINO, `${nome}-${w}.${fmt}`);
      await sharp(buf)[fmt]({ quality }).toFile(arq);
      gerados.push(arq);
    }
  }
}

/* ---------------------------------------------------------------- logo ---- */
/* O arquivo do cliente e grafite (#282b32) e cinza sobre fundo BRANCO. A
   opacidade de cada pixel e o quanto ele e mais escuro que o branco, medida de
   forma que o grafite fique 100% opaco. O cinza do "E MANUTENCAO" vira o mesmo
   grafite com ~65% de opacidade: sobre branco ele volta a ser o cinza original,
   e na versao branca (rodape) vira um branco translucido, mantendo os dois tons.
   As bordas continuam suaves. */
const GRAFITE = { r: 0x28, g: 0x2b, b: 0x32 };
const LUM_GRAFITE = 44;

async function fazerLogo() {
  const { data, info } = await sharp(LOGO).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: W, height: H, channels: C } = info;
  const lum = (o) => 0.2126 * data[o] + 0.7152 * data[o + 1] + 0.0722 * data[o + 2];

  let x0 = W, y0 = H, x1 = 0, y1 = 0;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (lum((y * W + x) * C) < 232) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    }
  }
  const lw = x1 - x0 + 1, lh = y1 - y0 + 1;
  const escuro = Buffer.alloc(lw * lh * 4);
  const branco = Buffer.alloc(lw * lh * 4);
  for (let y = 0; y < lh; y++) {
    for (let x = 0; x < lw; x++) {
      const i = ((y + y0) * W + (x + x0)) * C;
      const o = (y * lw + x) * 4;
      let a = (255 - lum(i)) / (255 - LUM_GRAFITE);
      // o fundo quase branco (ruido de compressao) vira transparente
      a = Math.max(0, Math.min(1, (a - 0.04) / 0.96));
      const A = Math.round(a * 255);
      escuro[o] = GRAFITE.r; escuro[o + 1] = GRAFITE.g; escuro[o + 2] = GRAFITE.b; escuro[o + 3] = A;
      branco[o] = 255; branco[o + 1] = 255; branco[o + 2] = 255; branco[o + 3] = A;
    }
  }
  const pngEscuro = await sharp(escuro, { raw: { width: lw, height: lh, channels: 4 } }).png().toBuffer();
  const pngBranco = await sharp(branco, { raw: { width: lw, height: lh, channels: 4 } }).png().toBuffer();
  console.log('logo recortado: ' + lw + 'x' + lh + ' (proporcao ' + (lw / lh).toFixed(3) + ')');

  for (const [sufixo, png] of [['', pngEscuro], ['-branco', pngBranco]]) {
    for (const w of [240, 360, 520]) {
      const arq = path.join(DESTINO, `logo-pam${sufixo}-${w}.webp`);
      await sharp(png).resize({ width: w }).webp({ quality: 92, alphaQuality: 100 }).toFile(arq);
      gerados.push(arq);
    }
  }
  const cheio = path.join(DESTINO, 'logo-pam.png');
  await sharp(pngEscuro).png({ compressionLevel: 9 }).toFile(cheio);
  gerados.push(cheio);

  // favicons: so as garras do paquimetro com a engrenagem, em branco sobre
  // azul-marinho. O texto "PAM USINAGEM" ficaria ilegivel em 32px.
  // Coordenadas medidas no arquivo original (1600x551).
  const SIMBOLO = { left: 205, top: 15, width: 275, height: 320 };
  const simbolo = await sharp(pngBranco)
    .extract({ left: SIMBOLO.left - x0, top: Math.max(0, SIMBOLO.top - y0), width: SIMBOLO.width, height: SIMBOLO.height })
    .trim({ threshold: 1 }).png().toBuffer();
  for (const [arquivo, lado] of [['favicon-32.png', 32], ['favicon-64.png', 64], ['apple-touch-icon.png', 180]]) {
    const margem = Math.round(lado * 0.12);
    const marca = await sharp(simbolo).resize({ width: lado - margem * 2, height: lado - margem * 2, fit: 'inside' }).toBuffer();
    const m = await sharp(marca).metadata();
    await sharp({ create: { width: lado, height: lado, channels: 4, background: MARINHO } })
      .composite([{ input: marca, left: Math.round((lado - m.width) / 2), top: Math.round((lado - m.height) / 2) }])
      .png().toFile(path.join(DESTINO, arquivo));
    gerados.push(path.join(DESTINO, arquivo));
  }
  return { pngBranco };
}

/* ------------------------------------------------- imagem de compartilhar -- */
async function fazerOg(logoBranco) {
  const W = 1200, H = 630;
  const foto = await sharp(path.join(ORIGEM, FOTOS['hero-usinagem'].de))
    .resize({ width: W, height: H, fit: 'cover', position: 'centre', kernel: 'lanczos3' })
    .toBuffer();
  const veu = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
       <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="0">
         <stop offset="0" stop-color="${MARINHO}" stop-opacity="0.98"/>
         <stop offset="0.52" stop-color="${MARINHO}" stop-opacity="0.9"/>
         <stop offset="1" stop-color="${MARINHO}" stop-opacity="0.35"/>
       </linearGradient></defs>
       <rect width="${W}" height="${H}" fill="url(#g)"/>
       <rect x="72" y="262" width="56" height="5" fill="${AZUL}"/>
       <path d="M1060 0 L1084 0 L994 ${H} L970 ${H} Z" fill="${AZUL}"/>
     </svg>`);
  const texto = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
       <style>
         .t{font-family:Arial,Helvetica,sans-serif;font-weight:800;fill:#ffffff}
         .b{font-family:Arial,Helvetica,sans-serif;font-weight:800;fill:${AZUL_CLARO}}
         .s{font-family:Arial,Helvetica,sans-serif;font-weight:600;fill:#c9d3e3}
         .k{font-family:Arial,Helvetica,sans-serif;font-weight:700;fill:#ffffff;letter-spacing:4px}
       </style>
       <text class="k" x="146" y="272" font-size="19">USINAGEM E MANUTENÇÃO</text>
       <text class="t" x="72" y="360" font-size="60">Precisão e qualidade</text>
       <text class="b" x="72" y="432" font-size="60">em cada detalhe.</text>
       <text class="s" x="72" y="494" font-size="26">Torno · Fresa · Solda · Manutenção — Campo Limpo Paulista/SP</text>
     </svg>`);
  const marca = await sharp(logoBranco).resize({ width: 330 }).toBuffer();
  const arq = path.join(DESTINO, 'og-pam.jpg');
  await sharp(foto)
    .composite([{ input: veu }, { input: marca, left: 72, top: 70 }, { input: texto }])
    .jpeg({ quality: 86, mozjpeg: true }).toFile(arq);
  gerados.push(arq);
}

(async () => {
  for (const f of [LOGO, ...Object.values(FOTOS).map((x) => path.join(ORIGEM, x.de))]) {
    if (!fs.existsSync(f)) throw new Error('falta a imagem de origem: ' + f);
  }
  const { pngBranco } = await fazerLogo();
  for (const [nome, cfg] of Object.entries(FOTOS)) await salvarVariantes(nome, cfg);
  await fazerOg(pngBranco);

  let total = 0;
  for (const g of gerados) total += fs.statSync(g).size;
  console.log(gerados.length + ' arquivos gerados em assets/img/  (' + (total / 1024).toFixed(0) + ' kB no total)');
})();
