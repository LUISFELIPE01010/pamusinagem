# Site da PAM Usinagem e Manutenção

Site institucional de uma página só (Campo Limpo Paulista/SP). É um site **estático**: HTML, CSS e
JavaScript escritos à mão, sem framework e sem banco de dados. O `build` só monta a pasta `dist/`,
que é o que vai para o ar.

Mesma base dos sites da Pastri, da Terto e da TAE: a estrutura de pastas, o `build.js` e o
`serve.js` são os mesmos, com o conteúdo, as cores e a hero trocados para a PAM.

## Rodar no seu computador

```bash
npm run dev       # abre em http://localhost:4183 (arquivos como estão, bom para editar)
npm run preview   # gera a dist/ e abre em http://localhost:4184 (igual ao que vai para o ar)
```

Não precisa instalar nada para isso: só o Node.

## Publicar na Vercel

O `vercel.json` já está pronto. Na Vercel:

- **Framework Preset**: `Other`
- **Build Command**: `npm run build`
- **Output Directory**: `dist`
- **Environment Variable**: `SITE_URL` = o domínio real, por exemplo `https://www.pamusinagem.com.br`

O `SITE_URL` troca o domínio em todo lugar que ele aparece (canonical, Open Graph, dados
estruturados, `sitemap.xml`, `robots.txt` e `llms.txt`). Sem ele, o site usa
`https://www.pamusinagem.com.br` como padrão.

Depois de publicar, cadastre o site no **Google Search Console** e envie o
`https://SEUDOMINIO/sitemap.xml`.

## Estrutura

```
index.html                 a página inteira (conteúdo, textos e dados estruturados)
404.html                   página de endereço não encontrado
robots.txt                 libera buscadores e robôs de IA
sitemap.xml                mapa do site
llms.txt                   resumo do site em texto, para ChatGPT, Gemini, Perplexity e Claude
vercel.json                cache, segurança e redirecionamentos de endereços antigos
build.js                   gera a dist/
serve.js                   servidor local
assets/css/styles.css      todo o estilo, em seções numeradas
assets/js/main.js          menu, animações e o formulário que abre o WhatsApp
assets/fonts/              Inter (textos) e Poppins (títulos), hospedadas aqui
assets/img/                todas as imagens, geradas pelo script (não edite à mão)
fotos-origem/              as imagens originais + CREDITOS.txt (de onde veio cada uma)
scripts/gerar-imagens.cjs  gera assets/img/ a partir de fotos-origem/
```

O `build.js` coloca dentro do HTML o CSS das seções 1 a 7 e 17 do `styles.css` (o que aparece na
primeira tela), carrega o resto depois, põe um código do conteúdo no nome de cada arquivo de
`assets/` (cache de um ano na Vercel) e confere se o FAQ do schema bate com o FAQ visível.
**Se aparecer "AVISO" no fim do build, leia.** Os marcadores de seção do CSS
(`/* ---------- N. Título ---------- */`) não podem ser renumerados sem ajustar `SECOES_CRITICAS`.

## A hero

Feita para ficar igual ao esboço aprovado (`fotos-origem/prototipo-hero.webp`). O que foi medido
nele virou variável no CSS:

- **Azul-marinho** `#071226` (`--nv-900`) e **azul do botão** `#0565df` (`--az-600`). O azul claro
  `#2e88ff` (`--az-400`) é só para texto sobre o azul-marinho.
- **Diagonal**: `--diag-top` (55%) e `--diag-bottom` (40,5%). A faixa azul acompanha a mesma borda
  (`--faixa-w`).
- **Logo**: o arquivo do cliente é grafite sobre branco. O script gera a versão transparente para
  o cabeçalho e uma versão branca para o rodapé.

## Seção "Pré-moldados" (destaque)

Fica logo abaixo da faixa de diferenciais (`id="pre-moldados"` no `index.html`) e tem atalhos no menu
(item "Pré-moldados — Novo"), na hero (etiqueta "Novo") e no formulário. Os botões abrem o WhatsApp com a
mensagem do serviço já preenchida.

- **Fotos** — originais em `fotos-origem/pre-moldados/`; para trocar, salve a nova com o mesmo nome e rode
  `node scripts/gerar-pre-moldados.cjs`.
- **Vídeos** — loops curtos, mudos, em `assets/video/pm-*.mp4` (menos de 700 kB cada). Só tocam enquanto aparecem na
  tela; com "reduzir movimento" ligado no aparelho aparece só a imagem de capa (`pm-poster-*`). O comando do
  `ffmpeg` para refazer um vídeo está no topo de `scripts/gerar-pre-moldados.cjs`.
- **Textos** — os títulos, a lista de serviços e as legendas foram escritos a partir do que as fotos e os vídeos
  mostram; confirme com o cliente e ajuste no `index.html`.

## Trocar as fotos

1. Salve a foto nova em `fotos-origem/`, com o mesmo nome do arquivo que você quer substituir.
2. Rode:

```bash
npm i --no-save sharp
npm run imagens
```

Ajustes por foto, na lista `FOTOS` do `scripts/gerar-imagens.cjs`: `foco` (0 corta pelo topo,
1 pela base), `cinza` (0 = preto e branco, 1 = cor original) e `recorte` (pedaço exato em pixels).
Depois de trocar uma foto, **confira o texto `alt` dela no `index.html`**.

## Mudar textos e contatos

Tudo está no `index.html`. Se mudar o número do WhatsApp, troque em **três** lugares:

- `assets/js/main.js`, na linha `var WHATSAPP = "5511971721917";`
- todos os links `https://wa.me/5511971721917...` do `index.html`
- o telefone nos dados estruturados (o bloco `application/ld+json` no topo do `index.html`)

Ao mexer no FAQ, mude o texto **nos dois lugares**: no `<details>` visível e no bloco `FAQPage`.

## O que ainda falta (informação que o cliente precisa mandar)

- **CEP** — o endereço (Av. Dom Pedro, 1613 — Jardim Guanciale) ainda não tem CEP no site.
- **Confirmar o e-mail** `pamusinagem@gmail.com` — no cartão ele aparece cortado no fim
  ("pamusinagem@gmail.c").
- **Link do Facebook** — o cartão cita "Pam Usinagem" no Facebook, mas sem o endereço da página.
- **Horário de atendimento** e **coordenadas exatas** (o `geo` usa o centro de Campo Limpo Paulista).
- **Fotos reais** da oficina, do torno, da fresa e da solda, para tirar as fotos de banco de imagens
  da hero e dos cards (ver `fotos-origem/CREDITOS.txt`).
- **Maquinário e clientes** — a Pastri tem essas seções; aqui ficaram de fora porque não vieram
  dados. Com a lista de máquinas (e autorização por escrito para usar logos de clientes) dá para
  montar.
- **Revisão dos textos** pelo cliente: serviços, FAQ e "Quem somos" foram escritos a partir do
  cartão, do esboço e das fotos; não há número de anos de mercado, funcionários ou certificações.
