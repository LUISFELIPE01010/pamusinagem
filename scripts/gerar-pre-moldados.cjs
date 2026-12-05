#!/usr/bin/env node
/* ============================================================================
   gerar-pre-moldados.cjs — gera as imagens e os videos da secao "Pre-moldados".

   Roda so para essa secao (o gerar-imagens.cjs refaz o site inteiro).

     npm i --no-save sharp
     node scripts/gerar-pre-moldados.cjs

   FOTOS   fotos-origem/pre-moldados/*.jpg  ->  assets/img/pm-<nome>-<largura>.webp/.avif
           (mantem a proporcao da foto; o corte final e feito pelo CSS)

   VIDEOS  sao loops curtos, sem audio, em MP4 H.264 (assets/video/pm-*.mp4), feitos com
           o ffmpeg a partir dos videos que o cliente mandou:

             ffmpeg -ss 0 -t 8 -i ORIGINAL.mov -an -vf "scale=480:-2,fps=24,format=yuv420p" \
                    -c:v libx264 -preset slow -crf 29 -movflags +faststart -profile:v main pm-xxx.mp4

           O "poster" de cada um (primeiro quadro, mostrado antes do video carregar e para
           quem prefere menos animacao) e gerado aqui a partir de fotos-origem/pre-moldados/poster-*.png.
   ============================================================================ */
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const RAIZ = path.resolve(__dirname, '..');
const ORIGEM = path.join(RAIZ, 'fotos-origem/pre-moldados');
const DESTINO = path.join(RAIZ, 'assets/img');
const QUALIDADE = { webp: 80, avif: 52 };

// nome gerado  <-  arquivo de origem, larguras
const FOTOS = {
  'pm-cordoalha-macaco':  { de: 'cordoalha-macaco.jpg',  larguras: [480, 720] },
  'pm-cilindro-tampas':   { de: 'cilindro-tampas.jpg',   larguras: [480, 720] },
  'pm-montagem-vedacao':  { de: 'montagem-vedacao.jpg',  larguras: [480, 720] },
  'pm-recuperacao-pecas': { de: 'recuperacao-pecas.jpg', larguras: [480, 720] },
  'pm-camisas-cilindro':  { de: 'camisas-cilindro.jpg',  larguras: [640, 960] },
  'pm-batedor':           { de: 'batedor.jpg',           larguras: [480, 720] },
};
const POSTERS = {
  'pm-poster-macaco-vermelho': { de: 'poster-macaco-vermelho.png', larguras: [480] },
  'pm-poster-embolo':          { de: 'poster-embolo.png',          larguras: [480] },
  'pm-poster-pecas-usinadas':  { de: 'poster-pecas-usinadas.png',  larguras: [800] },
  'pm-poster-rosca-laje':      { de: 'poster-rosca-laje.png',      larguras: [432] },
  'pm-poster-batedor':         { de: 'poster-batedor.png',         larguras: [384] },
};

(async () => {
  for (const grupo of [FOTOS, POSTERS]) {
    for (const [nome, { de, larguras }] of Object.entries(grupo)) {
      const entrada = path.join(ORIGEM, de);
      const meta = await sharp(entrada).metadata();
      for (const w of larguras) {
        const largura = Math.min(w, meta.width); // nunca aumenta a foto
        const buf = await sharp(entrada).resize({ width: largura, kernel: 'lanczos3' }).png().toBuffer();
        for (const [fmt, quality] of Object.entries(QUALIDADE)) {
          if (grupo === POSTERS && fmt === 'avif') continue; // o poster do video so aceita imagem comum
          await sharp(buf)[fmt]({ quality }).toFile(path.join(DESTINO, `${nome}-${w}.${fmt}`));
        }
      }
      console.log('ok', nome);
    }
  }
})();
