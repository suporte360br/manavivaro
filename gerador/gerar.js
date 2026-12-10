// Gera todas as páginas do site manavivaro.com.br.
// Uso (na pasta manavivaro): node gerador/gerar.js
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { materias, servicos } = require('./conteudo');

const RAIZ = path.join(__dirname, '..');
const SITE = 'https://manavivaro.com.br';
const NOME = 'Mana Vivaro';
const EMAIL = 'contato@manavivaro.com.br';
const HOJE = new Date().toISOString().slice(0, 10);

const hash = f => crypto.createHash('md5').update(fs.readFileSync(path.join(RAIZ, f))).digest('hex').slice(0, 8);
const V_CSS = hash('assets/css/style.css');
const V_JS = hash('assets/js/main.js');

// Content Security Policy (o GitHub Pages não permite cabeçalhos HTTP, por isso vai em <meta>).
// Sem 'unsafe-inline': nada de <script> inline, on...="" nem style="" no HTML final (ver semEstiloInline abaixo).
const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' https://fonts.googleapis.com",
  "font-src https://fonts.gstatic.com",
  "img-src 'self' data:",
  "connect-src 'self'",
  "frame-src 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "upgrade-insecure-requests",
].join('; ');
// Área do cliente: Supabase (login, banco e arquivos com URL assinada) e supabase-js fixo no jsDelivr (com SRI)
const SUPABASE = 'https://sodztpnfelmntvnbmzff.supabase.co';
const SUPABASE_JS = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0/dist/umd/supabase.js';

// CAPTCHA do login (Cloudflare Turnstile). Chave pública do site; vazia = CAPTCHA desligado.
// Ao preencher, ligar também o CAPTCHA no Supabase (Auth > Attack Protection) com a chave secreta.
const TURNSTILE_SITEKEY = '';
const TURNSTILE = 'https://challenges.cloudflare.com';
const CAPTCHA_HTML = TURNSTILE_SITEKEY ? `<div class="cf-turnstile" data-sitekey="${TURNSTILE_SITEKEY}" data-language="pt-br" data-size="flexible"></div>` : '';
const CAPTCHA_JS = TURNSTILE_SITEKEY ? `<script src="${TURNSTILE}/turnstile/v0/api.js" async defer></script>` : '';
const CSP_AREA = [
  "default-src 'self'",
  "script-src 'self' " + SUPABASE_JS + (TURNSTILE_SITEKEY ? ' ' + TURNSTILE : ''),
  "style-src 'self' https://fonts.googleapis.com",
  'font-src https://fonts.gstatic.com',
  "img-src 'self' data: blob: " + SUPABASE,
  "media-src 'self' blob: " + SUPABASE,
  "connect-src 'self' " + SUPABASE,
  TURNSTILE_SITEKEY ? 'frame-src ' + TURNSTILE : "frame-src 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  'upgrade-insecure-requests',
].join('; ');
const CSP_REDIRECIONAR = "default-src 'none'; base-uri 'none'; form-action 'none'";
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const dataBR = d => new Date(d + 'T12:00:00').toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' });
// Mais recentes primeiro; na mesma data, vale a ordem do conteudo.js
const ordenadas = materias.map((m, i) => ({ ...m, i })).sort((a, b) => b.data.localeCompare(a.data) || a.i - b.i);
const porSlug = slug => ordenadas.find(m => m.slug === slug);

// Fotos com versão WebP (gerada à parte em <nome>-<largura>.webp) e JPG de reserva.
const LARGURAS = { 'prolabore-lucros.jpg': [600, 1200], 'organizacao-financeira.jpg': [600, 1200], 'governanca-familiar.jpg': [600, 1200], 'sucessao-caminhos.jpg': [600, 1200], 'roteiro-contrato.jpg': [600, 1200], 'doacoes-ir.jpg': [600, 1200], 'custos-holding.jpg': [600, 1200], 'inventario-cartorio.jpg': [600, 1200], 'hero.jpg': [800, 1536], 'familia-card.jpg': [600, 1200], 'protecao.jpg': [600, 1200], 'holding.jpg': [600, 1200], 'casa-card.jpg': [600, 1200], 'galpao.jpg': [600, 1200] };
function foto(arquivo, alt, largura, altura, { carregar = 'lazy', sizes = '(max-width: 760px) 100vw, 600px', classe = '', extra = '' } = {}) {
  const img = `<img${classe ? ` class="${classe}"` : ''} src="/assets/img/${arquivo}" alt="${esc(alt)}" width="${largura}" height="${altura}"${carregar === 'eager' ? ' fetchpriority="high"' : ' loading="lazy"'}${extra}>`;
  const ws = LARGURAS[arquivo];
  if (!ws) return img;
  const base = arquivo.replace(/\.jpg$/, '');
  return `<picture><source type="image/webp" srcset="${ws.map(w => `/assets/img/${base}-${w}.webp ${w}w`).join(', ')}" sizes="${sizes}">${img}</picture>`;
}

const svg = d => `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const icones = {
  arvore: svg('<path d="M12 22v-7"/><path d="M9 22h6"/><circle cx="12" cy="8" r="5"/><path d="M12 15c-3 0-6-1-7-4M12 15c3 0 6-1 7-4"/>'),
  predio: svg('<rect x="4" y="2" width="16" height="20" rx="1"/><path d="M9 22v-4h6v4M8 6h.01M12 6h.01M16 6h.01M8 10h.01M12 10h.01M16 10h.01M8 14h.01M12 14h.01M16 14h.01"/>'),
  escudo: svg('<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>'),
  grafico: svg('<path d="M3 3v18h18"/><path d="m7 15 4-4 3 3 6-6"/><path d="M16 8h4v4"/>'),
  maleta: svg('<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2M2 13h20"/>'),
  pessoas: svg('<circle cx="9" cy="7" r="4"/><path d="M2 21v-2a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v2M16 3.1a4 4 0 0 1 0 7.8M22 21v-2a4 4 0 0 0-3-3.9"/>'),
  email: svg('<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 6-10 7L2 6"/>'),
  mapa: svg('<path d="M12 22s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/>'),
  relogio: svg('<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>')
};

const MENU = [
  ['/', 'Início'],
  ['/servicos/', 'Serviços'],
  ['/sobre/', 'Sobre'],
  ['/blog/', 'Blog'],
  ['/area/', 'Área do cliente'],
];

function pagina({ caminho, titulo, tituloSEO, descricao, conteudo, imagem = 'og.jpg', tipo = 'website', jsonld = [], semIndex = false, preload = '', csp = CSP }) {
  const url = SITE + caminho;
  // O Google corta títulos por volta de 60 caracteres: só acrescenta a marca se couber
  const base = tituloSEO || titulo;
  const tituloCompleto = caminho === '/' || `${base} | ${NOME}`.length > 60 ? base : `${base} | ${NOME}`;
  const menu = MENU.map(([href, txt]) => {
    const atual = href === '/' ? caminho === '/' : caminho.startsWith(href);
    return `<li><a href="${href}"${atual ? ' aria-current="page"' : ''}>${txt}</a></li>`;
  }).join('\n          ');
  const ld = jsonld.map(o => `<script type="application/ld+json">${JSON.stringify(o)}</script>`).join('\n  ');
  return `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <meta http-equiv="Content-Security-Policy" content="${csp}">
  <meta name="referrer" content="strict-origin-when-cross-origin">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(tituloCompleto)}</title>
  <meta name="description" content="${esc(descricao)}">
  <link rel="canonical" href="${url}">
  ${semIndex ? '<meta name="robots" content="noindex, follow">' : '<meta name="robots" content="index, follow, max-image-preview:large">'}
  <meta name="theme-color" content="#0e0f12">
  <meta property="og:locale" content="pt_BR">
  <meta property="og:site_name" content="${NOME}">
  <meta property="og:type" content="${tipo}">
  <meta property="og:title" content="${esc(titulo)}">
  <meta property="og:description" content="${esc(descricao)}">
  <meta property="og:url" content="${url}">
  <meta property="og:image" content="${SITE}/assets/img/${imagem}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${esc(titulo)}">
  <meta name="twitter:description" content="${esc(descricao)}">
  <meta name="twitter:image" content="${SITE}/assets/img/${imagem}">
  <link rel="icon" type="image/png" sizes="192x192" href="/assets/img/icon-192.png?v=2">
  <link rel="icon" href="/favicon.ico?v=2" sizes="48x48">
  <link rel="icon" type="image/png" sizes="32x32" href="/assets/img/favicon-32.png?v=2">
  <link rel="icon" type="image/png" sizes="16x16" href="/assets/img/favicon-16.png?v=2">
  <link rel="apple-touch-icon" href="/assets/img/apple-touch-icon.png?v=2">
  <link rel="manifest" href="/site.webmanifest">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Outfit:wght@500;600&family=Inter:wght@400;500;600;700&display=swap">
  ${preload}<link rel="stylesheet" href="/assets/css/style.css?v=${V_CSS}">
  ${ld}
</head>
<body>
  <a class="pular" href="#conteudo">Pular para o conteúdo</a>
  <header class="topo">
    <div class="container">
      <a class="marca" href="/" aria-label="${NOME}, página inicial">
        <img src="/assets/img/logo.png" alt="" width="54" height="54">
        <span>Mana Vivaro</span>
      </a>
      <button class="botao-menu" aria-expanded="false" aria-controls="menu">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 6h18M3 12h18M3 18h18"/></svg> Menu
      </button>
      <nav class="menu" id="menu" aria-label="Principal">
        <ul>
          ${menu}
          <li><a class="cta-menu" href="/contato/"${caminho.startsWith('/contato/') ? ' aria-current="page"' : ''}>Fale conosco</a></li>
        </ul>
      </nav>
    </div>
  </header>

  <main id="conteudo">
${conteudo}
  </main>

  <footer class="rodape">
    <div class="container">
      <div class="colunas">
        <div>
          <img class="logo-rodape" src="/assets/img/logo.png" alt="Logotipo Mana Vivaro" width="72" height="72" loading="lazy">
          <p>Administração de holding familiar e assessoria para famílias empresárias: patrimônio organizado, sucessão planejada e decisões transparentes.</p>
        </div>
        <div>
          <h2>Navegação</h2>
          <ul>
            <li><a href="/servicos/">Serviços</a></li>
            <li><a href="/sobre/">Sobre a Mana Vivaro</a></li>
            <li><a href="/blog/">Blog</a></li>
            <li><a href="/contato/">Contato</a></li>
          </ul>
        </div>
        <div>
          <h2>Contato</h2>
          <ul>
            <li><a href="mailto:${EMAIL}">${EMAIL}</a></li>
            <li>São Paulo – SP</li>
            <li><a href="/privacidade/">Política de privacidade</a></li>
            <li>Holding empresarial: <a href="https://1972corp.com.br/">1972corp</a></li>
          </ul>
        </div>
      </div>
      <div class="base">
        <span>© <span id="ano">${new Date().getFullYear()}</span> Mana Vivaro. Todos os direitos reservados.</span>
        <span>Administração de holding familiar</span>
      </div>
    </div>
  </footer>
  <script src="/assets/js/main.js?v=${V_JS}" defer></script>
</body>
</html>
`;
}

function trilha(itens) {
  const lis = itens.map(([href, txt], i) => i === itens.length - 1
    ? `<li aria-current="page">${esc(txt)}</li>`
    : `<li><a href="${href}">${esc(txt)}</a></li>`).join('');
  const ld = {
    '@context': 'https://schema.org', '@type': 'BreadcrumbList',
    itemListElement: itens.map(([href, txt], i) => ({ '@type': 'ListItem', position: i + 1, name: txt, item: SITE + href }))
  };
  return { html: `<nav class="trilha" aria-label="Você está em"><ol>${lis}</ol></nav>`, ld };
}

function placa(m, classe = '') {
  return `<div class="placa${classe}" aria-hidden="true"><div><small>${esc(m.tema)}</small><strong>${esc(m.titulo.split(':')[0])}</strong></div></div>`;
}

function cartaoMateria(m) {
  const midia = m.imagem
    ? foto(m.imagem, m.imagemAlt, 1200, 800, { sizes: '(max-width: 760px) 100vw, 380px' })
    : placa(m);
  return `<article class="cartao" data-tema="${esc(m.tema)}">
        <div class="midia">${midia}</div>
        <div class="corpo">
          <span class="tag">${esc(m.tema)}</span>
          <h3><a href="/blog/${m.slug}/">${esc(m.titulo)}</a></h3>
          <p>${esc(m.descricao)}</p>
          <span class="meta"><time datetime="${m.data}">${dataBR(m.data)}</time></span>
        </div>
      </article>`;
}

const ORG = {
  '@context': 'https://schema.org',
  '@type': 'ProfessionalService',
  '@id': SITE + '/#organizacao',
  name: NOME,
  url: SITE + '/',
  logo: SITE + '/assets/img/logo.png',
  image: SITE + '/assets/img/og.jpg',
  email: EMAIL,
  description: 'Administração de holding familiar e assessoria empresarial para famílias: gestão de patrimônio, planejamento sucessório e governança.',
  areaServed: { '@type': 'Country', name: 'Brasil' },
  address: { '@type': 'PostalAddress', addressLocality: 'São Paulo', addressRegion: 'SP', addressCountry: 'BR' },
  knowsAbout: ['Holding familiar', 'Holding patrimonial', 'Planejamento sucessório', 'Governança familiar', 'Administração de imóveis', 'Assessoria empresarial']
};

const SERVICOS = [
  ['arvore', 'Administração de holding familiar', 'Cuidamos do dia a dia da holding: rotinas societárias, controle de receitas e despesas, distribuição de lucros e relatórios para os sócios.',
    ['Rotinas e atas de sócios', 'Controle financeiro e prestação de contas', 'Relacionamento com contador e bancos']],
  ['pessoas', 'Planejamento sucessório', 'Ajudamos a família a desenhar a sucessão em vida, com regras claras e menos risco de conflito entre herdeiros.',
    ['Mapeamento do patrimônio e dos objetivos', 'Estudo de doação de quotas com usufruto', 'Coordenação com advogados e contadores']],
  ['predio', 'Administração de imóveis', 'Gestão do patrimônio imobiliário da família, para que cada imóvel renda bem e esteja em ordem.',
    ['Contratos, reajustes e cobranças', 'Vistorias e manutenção', 'IPTU, condomínios e documentação']],
  ['maleta', 'Assessoria empresarial', 'Apoio para empresas familiares crescerem com organização e indicadores claros.',
    ['Organização financeira e orçamento', 'Separação entre contas da família e da empresa', 'Rotina de indicadores e reuniões']],
  ['grafico', 'Planejamento estratégico', 'Estratégias personalizadas para alavancar resultados e orientar investimentos do patrimônio.',
    ['Diagnóstico e metas', 'Plano de ação com responsáveis', 'Acompanhamento periódico']],
  ['escudo', 'Governança familiar', 'Regras e fóruns para que a família decida junto e prepare a próxima geração.',
    ['Acordo de sócios e protocolo familiar', 'Conselho de família', 'Preparação de sucessores']],
];

// Serviços com página própria ganham o link "Saiba mais"
const paginaServico = nome => servicos.find(s => s.nome === nome);
const servicoHTML = ([ic, titulo, texto, itens], comLista) => {
  const sp = paginaServico(titulo);
  return `<div class="servico">
            <div class="icone">${icones[ic]}</div>
            <h3>${sp ? `<a href="/servicos/${sp.slug}/">${titulo}</a>` : titulo}</h3>
            <p>${texto}</p>${comLista ? `\n            <ul>${itens.map(i => `<li>${i}</li>`).join('')}</ul>` : ''}${sp ? `\n            <p class="servico-link"><a href="/servicos/${sp.slug}/" aria-hidden="true" tabindex="-1">Saiba mais →</a></p>` : ''}
          </div>`;
};

const FAQ = [
  ['O que é uma holding familiar?', 'É uma empresa criada para ser dona dos bens e das participações da família, como imóveis, aplicações e quotas de outras empresas. Ela organiza a gestão do patrimônio e permite planejar a sucessão em vida.'],
  ['Holding familiar serve para qualquer família?', 'Não. Ela costuma compensar para famílias com vários imóveis, renda de aluguéis ou participações em empresas. Para patrimônios menores, testamento e inventário em cartório podem ser mais simples e baratos.'],
  ['A Mana Vivaro substitui advogado e contador?', 'Não. Cuidamos da administração e da organização do patrimônio e trabalhamos junto com o advogado e o contador da família, que respondem pelos atos jurídicos e contábeis.'],
  ['Como começar?', 'Envie uma mensagem pela página de contato contando, em linhas gerais, o patrimônio e os objetivos da família. Retornamos para marcar uma conversa inicial.'],
];

// ---------- Páginas ----------
const paginas = {};

// Início
paginas['index.html'] = pagina({
  caminho: '/',
  titulo: 'Mana Vivaro | Holding familiar e assessoria empresarial',
  descricao: 'Administração de holding familiar, planejamento sucessório, gestão de imóveis e assessoria empresarial para famílias em São Paulo.',
  preload: '<link rel="preload" as="image" type="image/webp" imagesrcset="/assets/img/hero-800.webp 800w, /assets/img/hero-1536.webp 1536w" imagesizes="100vw">\n  ',
  jsonld: [ORG, {
    '@context': 'https://schema.org', '@type': 'WebSite', '@id': SITE + '/#site', url: SITE + '/', name: NOME, inLanguage: 'pt-BR', publisher: { '@id': SITE + '/#organizacao' }
  }, {
    '@context': 'https://schema.org', '@type': 'FAQPage',
    mainEntity: FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } }))
  }],
  conteudo: `
    <section class="hero">
      ${foto('hero.jpg', '', 1536, 1024, { carregar: 'eager', sizes: '100vw' })}
      <div class="container">
        <span class="sobretitulo">Holding familiar</span>
        <h1>O patrimônio da sua família, <span class="destaque-ouro">organizado para gerações</span></h1>
        <p>A Mana Vivaro é uma empresa familiar de administração de holdings, imóveis e empresas. Cuidamos da gestão para que a sua família decida com clareza e transmita o que construiu.</p>
        <div class="acoes">
          <a class="botao botao-ouro" href="/contato/">Agendar uma conversa</a>
          <a class="botao botao-claro" href="/servicos/">Conhecer os serviços</a>
        </div>
        <ul class="pontos"><li>Gestão de patrimônio</li><li>Sucessão planejada</li><li>Governança familiar</li></ul>
      </div>
    </section>

    <section class="secao" aria-labelledby="servicos-titulo">
      <div class="container">
        <div class="secao-cabeca">
          <span class="sobretitulo">O que fazemos</span>
          <h2 id="servicos-titulo">Soluções para você e para o seu negócio</h2>
          <p>Da administração do dia a dia ao planejamento de longo prazo, apoiamos a família em cada etapa da gestão do patrimônio.</p>
        </div>
        <div class="grade grade-3">
          ${SERVICOS.filter(s => paginaServico(s[1])).map(s => servicoHTML(s, true)).join('\n          ')}
        </div>
        <p style="margin-top:28px"><a class="botao botao-contorno" href="/servicos/">Ver todos os serviços</a></p>
      </div>
    </section>

    <section class="secao secao-alt" aria-labelledby="holding-titulo">
      <div class="container dupla">
        ${foto('protecao.jpg', 'Mão segurando guarda-chuva sobre recortes de papel de família, casa e carro (imagem ilustrativa)', 1200, 800)}
        <div>
          <span class="sobretitulo">Por que uma holding</span>
          <h2 id="holding-titulo">Proteção, continuidade e decisões em família</h2>
          <p>Concentrar imóveis, aplicações e participações em uma holding permite organizar a gestão e resolver a sucessão ainda em vida, com as regras que a família escolher.</p>
          <ul class="lista-check">
            <li>Sucessão planejada, com menos risco de inventário longo e conflitos</li>
            <li>Gestão unificada do patrimônio, com prestação de contas</li>
            <li>Regras claras para entrada e saída de sócios</li>
            <li>Possível eficiência tributária, analisada caso a caso</li>
          </ul>
          <a class="botao botao-primario" href="/blog/o-que-e-holding-familiar/">Entenda a holding familiar</a>
        </div>
      </div>
    </section>

    <section class="secao faixa" aria-labelledby="como-titulo">
      <div class="container">
        <div class="secao-cabeca">
          <span class="sobretitulo">Como trabalhamos</span>
          <h2 id="como-titulo">Do primeiro diagnóstico à gestão contínua</h2>
          <p>Um processo simples e transparente, construído junto com a família.</p>
        </div>
        <div class="grade grade-4">
          <div class="etapa"><span class="num destaque-ouro">01</span><h3>Escuta</h3><p>Entendemos a família, o patrimônio e o que cada um espera do futuro.</p></div>
          <div class="etapa"><span class="num destaque-ouro">02</span><h3>Diagnóstico</h3><p>Mapeamos bens, rendimentos, riscos e custos, com números na mesa.</p></div>
          <div class="etapa"><span class="num destaque-ouro">03</span><h3>Estrutura</h3><p>Com advogado e contador, desenhamos a holding e as regras de governança.</p></div>
          <div class="etapa"><span class="num destaque-ouro">04</span><h3>Gestão</h3><p>Administramos o dia a dia e prestamos contas aos sócios com regularidade.</p></div>
        </div>
      </div>
    </section>

    <section class="secao" aria-labelledby="valores-titulo">
      <div class="container">
        <div class="secao-cabeca">
          <span class="sobretitulo">Nossos valores</span>
          <h2 id="valores-titulo">Compromisso e excelência</h2>
        </div>
        <div class="grade grade-3">
          <div class="valor"><h3>Transparência</h3><p>Trabalhamos com honestidade e integridade sempre, com informação clara para todos os sócios.</p></div>
          <div class="valor"><h3>Dedicação</h3><p>Nosso compromisso é com a continuidade do patrimônio e o sucesso do seu negócio.</p></div>
          <div class="valor"><h3>Inovação</h3><p>Buscamos soluções criativas e eficazes, com ferramentas digitais para acompanhar tudo de perto.</p></div>
        </div>
      </div>
    </section>

    <section class="secao secao-alt" aria-labelledby="blog-titulo">
      <div class="container">
        <div class="secao-cabeca">
          <span class="sobretitulo">Blog</span>
          <h2 id="blog-titulo">Conteúdo para famílias empresárias</h2>
          <p>Guias práticos sobre holding familiar, sucessão, governança e organização do patrimônio.</p>
        </div>
        <div class="grade grade-3">
      ${ordenadas.slice(0, 3).map(cartaoMateria).join('\n      ')}
        </div>
        <p style="margin-top:28px"><a class="botao botao-contorno" href="/blog/">Ver todas as matérias</a></p>
      </div>
    </section>

    <section class="secao faq" aria-labelledby="faq-titulo">
      <div class="container" style="max-width:820px">
        <div class="secao-cabeca">
          <span class="sobretitulo">Dúvidas frequentes</span>
          <h2 id="faq-titulo">Perguntas frequentes</h2>
        </div>
        ${FAQ.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('\n        ')}
      </div>
    </section>

    <section class="secao" style="padding-top:0">
      <div class="container">
        <div class="chamada">
          <div>
            <h2>Vamos conversar sobre o futuro do patrimônio da sua família?</h2>
            <p>Conte, em linhas gerais, a sua situação. Retornamos para marcar uma conversa inicial.</p>
          </div>
          <a class="botao botao-ouro" href="/contato/">Fale conosco</a>
        </div>
      </div>
    </section>`
});

// Serviços
{
  const t = trilha([['/', 'Início'], ['/servicos/', 'Serviços']]);
  paginas['servicos/index.html'] = pagina({
    caminho: '/servicos/',
    titulo: 'Serviços: holding familiar, sucessão, imóveis e assessoria',
    descricao: 'Administração de holding familiar, planejamento sucessório, administração de imóveis, assessoria empresarial, planejamento estratégico e governança familiar.',
    jsonld: [t.ld, {
      '@context': 'https://schema.org', '@type': 'ItemList', name: 'Serviços da Mana Vivaro',
      itemListElement: SERVICOS.map(([, nome, texto], i) => ({
        '@type': 'ListItem', position: i + 1,
        item: { '@type': 'Service', name: nome, description: texto, provider: { '@id': SITE + '/#organizacao' },
          ...(paginaServico(nome) ? { url: `${SITE}/servicos/${paginaServico(nome).slug}/` } : {}) }
      }))
    }],
    conteudo: `
    <section class="cabecalho-pagina">
      <div class="container">
        ${t.html}
        <h1>Serviços</h1>
        <p>Administração, planejamento e governança para que o patrimônio da família seja bem cuidado hoje e chegue organizado à próxima geração.</p>
      </div>
    </section>
    <section class="secao">
      <div class="container">
        <div class="grade grade-3">
          ${SERVICOS.map(s => servicoHTML(s, true)).join('\n          ')}
        </div>
        <p class="legenda" style="margin-top:20px">Atos jurídicos e contábeis são realizados pelo advogado e pelo contador da família, com quem trabalhamos em conjunto.</p>
      </div>
    </section>
    <section class="secao secao-alt">
      <div class="container">
        <div class="chamada">
          <div>
            <h2>Não sabe por onde começar?</h2>
            <p>Uma conversa inicial ajuda a entender qual caminho faz sentido para a sua família.</p>
          </div>
          <a class="botao botao-ouro" href="/contato/?assunto=Holding familiar">Agendar uma conversa</a>
        </div>
      </div>
    </section>`
  });
}

// Páginas de cada serviço principal
for (const s of servicos) {
  const t = trilha([['/', 'Início'], ['/servicos/', 'Serviços'], [`/servicos/${s.slug}/`, s.nome]]);
  const relacionadas = s.materias.map(porSlug).filter(Boolean);
  paginas[`servicos/${s.slug}/index.html`] = pagina({
    caminho: `/servicos/${s.slug}/`,
    titulo: s.titulo,
    descricao: s.descricao,
    jsonld: [t.ld, {
      '@context': 'https://schema.org', '@type': 'Service', name: s.nome, description: s.descricao, url: `${SITE}/servicos/${s.slug}/`,
      serviceType: s.nome, provider: { '@id': SITE + '/#organizacao' }, areaServed: { '@type': 'Country', name: 'Brasil' }
    }, {
      '@context': 'https://schema.org', '@type': 'FAQPage',
      mainEntity: s.faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } }))
    }],
    conteudo: `
    <section class="cabecalho-pagina">
      <div class="container">
        ${t.html}
        <h1>${esc(s.titulo)}</h1>
        <p>${esc(s.intro)}</p>
      </div>
    </section>
    <section class="secao">
      <div class="container">
        <div class="secao-cabeca"><span class="sobretitulo">Para quem é</span><h2>Quando este serviço faz sentido</h2></div>
        <ul class="lista-check" style="max-width:820px">
          ${s.paraQuem.map(i => `<li>${esc(i)}</li>`).join('\n          ')}
        </ul>
        <div class="grade grade-3" style="margin-top:36px">
          ${s.situacoes.map(([titulo, texto]) => `<div class="servico"><h3>${esc(titulo)}</h3><p>${esc(texto)}</p></div>`).join('\n          ')}
        </div>${s.exemplo ? `
        <div class="aviso" style="max-width:820px;margin-top:36px"><strong>Exemplo:</strong> ${esc(s.exemplo)}</div>` : ''}
      </div>
    </section>
    <section class="secao secao-alt">
      <div class="container dupla" style="align-items:start">
        <div>
          <span class="sobretitulo">O que está incluído</span>
          <h2>Como a Mana Vivaro ajuda</h2>
          <ul class="lista-check">
            ${s.inclui.map(i => `<li>${esc(i)}</li>`).join('\n            ')}
          </ul>
          <a class="botao botao-primario" href="/contato/?assunto=${encodeURIComponent(s.nome === 'Planejamento sucessório' ? s.nome : 'Holding familiar')}">Agendar uma conversa</a>
        </div>
        <div>
          <span class="sobretitulo">Como funciona</span>
          <h2>Etapas</h2>
          ${s.etapas.map(([titulo, texto], i) => `<div class="valor" style="margin-bottom:18px"><h3>${i + 1}. ${esc(titulo)}</h3><p>${esc(texto)}</p></div>`).join('\n          ')}
        </div>
      </div>
      <div class="container">
        <p class="legenda">Atos jurídicos e contábeis são realizados pelo advogado e pelo contador da família, com quem trabalhamos em conjunto.</p>
      </div>
    </section>
    <section class="secao faq">
      <div class="container" style="max-width:820px">
        <div class="secao-cabeca"><span class="sobretitulo">Dúvidas frequentes</span><h2>Perguntas sobre ${esc(s.nome.toLowerCase())}</h2></div>
        ${s.faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('\n        ')}
      </div>
    </section>
    <section class="secao secao-alt">
      <div class="container">
        <div class="secao-cabeca"><span class="sobretitulo">Para ler antes</span><h2>Matérias relacionadas</h2></div>
        <div class="grade grade-3">
      ${relacionadas.map(cartaoMateria).join('\n      ')}
        </div>
      </div>
    </section>`
  });
}

// Sobre
{
  const t = trilha([['/', 'Início'], ['/sobre/', 'Sobre']]);
  paginas['sobre/index.html'] = pagina({
    caminho: '/sobre/',
    titulo: 'Sobre a Mana Vivaro',
    tituloSEO: 'Sobre nós',
    descricao: 'Conheça a Mana Vivaro, empresa familiar de administração de holdings, imóveis e empresas, com foco em transparência e continuidade do patrimônio.',
    jsonld: [t.ld, ORG],
    conteudo: `
    <section class="cabecalho-pagina">
      <div class="container">
        ${t.html}
        <h1>Sobre a Mana Vivaro</h1>
        <p>Uma empresa familiar que entende, por experiência própria, o que é cuidar de um patrimônio construído em família.</p>
      </div>
    </section>
    <section class="secao">
      <div class="container dupla">
        <div>
          <span class="sobretitulo">Quem somos</span>
          <h2>Assessoria e administração com olhar de família</h2>
          <p>A Mana Vivaro é uma empresa familiar dedicada a oferecer soluções em <strong>administração de holding</strong>, assessoria empresarial e administração de imóveis.</p>
          <p>Nossa equipe se compromete a ajudar cada cliente a alcançar seus objetivos com eficiência e transparência: organizar o patrimônio, preparar a sucessão e criar regras que mantenham a família unida em torno das decisões.</p>
          <p>Nosso foco é a <strong>holding familiar</strong>. Se o que você procura é a holding de uma empresa, que reúne participações societárias e patrimônio imobiliário empresarial, conheça também a <a href="https://1972corp.com.br/">1972corp, holding empresarial em São Paulo</a>.</p>
          <a class="botao botao-primario" href="/contato/">Fale conosco</a>
        </div>
        ${foto('familia-card.jpg', 'Família de três gerações reunida em escritório corporativo (imagem ilustrativa)', 1200, 800)}
      </div>
    </section>
    <section class="secao secao-alt">
      <div class="container">
        <div class="secao-cabeca"><span class="sobretitulo">No que acreditamos</span><h2>Nossos valores</h2></div>
        <div class="grade grade-3">
          <div class="servico"><div class="icone">${icones.escudo}</div><h3>Transparência</h3><p>Trabalhamos com honestidade e integridade sempre. Todos os sócios recebem a mesma informação.</p></div>
          <div class="servico"><div class="icone">${icones.relogio}</div><h3>Dedicação</h3><p>Nosso compromisso é com o sucesso do seu negócio e a continuidade do patrimônio ao longo das gerações.</p></div>
          <div class="servico"><div class="icone">${icones.grafico}</div><h3>Inovação</h3><p>Buscamos sempre soluções criativas e eficazes, com processos simples e ferramentas digitais.</p></div>
        </div>
      </div>
    </section>`
  });
}

// Contato
{
  const t = trilha([['/', 'Início'], ['/contato/', 'Contato']]);
  paginas['contato/index.html'] = pagina({
    caminho: '/contato/',
    titulo: 'Contato',
    descricao: 'Fale com a Mana Vivaro sobre holding familiar, planejamento sucessório, administração de imóveis ou assessoria empresarial. E-mail: contato@manavivaro.com.br.',
    jsonld: [t.ld, { '@context': 'https://schema.org', '@type': 'ContactPage', url: SITE + '/contato/', about: { '@id': SITE + '/#organizacao' } }],
    conteudo: `
    <section class="cabecalho-pagina">
      <div class="container">
        ${t.html}
        <h1>Contato</h1>
        <p>Conte, em linhas gerais, o patrimônio e os objetivos da sua família. Retornamos para marcar uma conversa.</p>
      </div>
    </section>
    <section class="secao">
      <div class="container grade grade-2">
        <form class="formulario" id="form-contato" aria-label="Formulário de contato">
          <label>Nome<input name="nome" required autocomplete="name"></label>
          <label>E-mail<input name="email" type="email" required autocomplete="email"></label>
          <label>Telefone <small>(opcional)</small><input name="telefone" type="tel" autocomplete="tel"></label>
          <label>Assunto
            <select name="assunto">
              <option>Holding familiar</option>
              <option>Planejamento sucessório</option>
              <option>Administração de imóveis</option>
              <option>Assessoria empresarial</option>
              <option>Outro assunto</option>
            </select>
          </label>
          <label>Mensagem<textarea name="mensagem" required></textarea></label>
          <button class="botao botao-primario" type="submit">Enviar mensagem</button>
          <small>Ao enviar, o seu programa de e-mail abre com a mensagem pronta. Seus dados são usados apenas para responder ao contato (veja a <a href="/privacidade/">política de privacidade</a>).</small>
        </form>
        <div class="contato-info">
          <div class="item"><div class="icone">${icones.email}</div><div><h3>E-mail</h3><p><a href="mailto:${EMAIL}">${EMAIL}</a></p></div></div>
          <div class="item"><div class="icone">${icones.mapa}</div><div><h3>Onde estamos</h3><p>São Paulo – SP<br>Atendimento presencial com hora marcada e reuniões on-line.</p></div></div>
          <div class="item"><div class="icone">${icones.relogio}</div><div><h3>Retorno</h3><p>Respondemos as mensagens em dias úteis.</p></div></div>
        </div>
      </div>
    </section>`
  });
}

// Blog (listagem)
{
  const t = trilha([['/', 'Início'], ['/blog/', 'Blog']]);
  const temas = [...new Set(ordenadas.map(m => m.tema))];
  paginas['blog/index.html'] = pagina({
    caminho: '/blog/',
    titulo: 'Blog: holding familiar, sucessão e governança',
    descricao: 'Guias práticos para famílias empresárias: holding familiar, planejamento sucessório, cláusulas de proteção, tributação de aluguéis e governança.',
    jsonld: [t.ld, {
      '@context': 'https://schema.org', '@type': 'Blog', name: 'Blog Mana Vivaro', url: SITE + '/blog/', inLanguage: 'pt-BR',
      publisher: { '@id': SITE + '/#organizacao' },
      blogPost: ordenadas.map(m => ({ '@type': 'BlogPosting', headline: m.titulo, url: `${SITE}/blog/${m.slug}/`, datePublished: m.data }))
    }],
    conteudo: `
    <section class="cabecalho-pagina">
      <div class="container">
        ${t.html}
        <h1>Blog</h1>
        <p>Conteúdo prático sobre holding familiar, sucessão, governança e organização do patrimônio.</p>
      </div>
    </section>
    <section class="secao">
      <div class="container">
        <div class="filtros" role="group" aria-label="Filtrar por tema">
          <button data-filtro="todos" aria-pressed="true">Todos</button>
          ${temas.map(tm => `<button data-filtro="${esc(tm)}" aria-pressed="false">${esc(tm)}</button>`).join('\n          ')}
        </div>
        <div class="grade grade-3">
      ${ordenadas.map(cartaoMateria).join('\n      ')}
        </div>
      </div>
    </section>`
  });
}

// Matérias
for (const m of ordenadas) {
  const t = trilha([['/', 'Início'], ['/blog/', 'Blog'], [`/blog/${m.slug}/`, m.titulo]]);
  const relacionadas = [...ordenadas.filter(x => x !== m && x.tema === m.tema), ...ordenadas.filter(x => x !== m && x.tema !== m.tema)].slice(0, 3);
  paginas[`blog/${m.slug}/index.html`] = pagina({
    caminho: `/blog/${m.slug}/`,
    titulo: m.titulo,
    tituloSEO: m.tituloSEO,
    descricao: m.descricao,
    tipo: 'article',
    imagem: m.imagem || 'og.jpg',
    jsonld: [t.ld, {
      '@context': 'https://schema.org', '@type': 'BlogPosting',
      headline: m.titulo, description: m.descricao, inLanguage: 'pt-BR',
      image: `${SITE}/assets/img/${m.imagem || 'og.jpg'}`,
      datePublished: m.data, dateModified: m.atualizado || m.data,
      ...(m.fontes ? { citation: m.fontes.map(([nome, url]) => ({ '@type': 'CreativeWork', name: nome, url })) } : {}),
      mainEntityOfPage: `${SITE}/blog/${m.slug}/`,
      author: { '@type': 'Organization', name: NOME, url: SITE + '/' },
      publisher: { '@id': SITE + '/#organizacao' },
      articleSection: m.tema
    }],
    conteudo: `
    <article class="artigo">
      ${t.html}
      <span class="tag">${esc(m.tema)}</span>
      <h1 style="margin-top:12px">${esc(m.titulo)}</h1>
      <p class="meta">Publicado em <time datetime="${m.data}">${dataBR(m.data)}</time>${m.atualizado && m.atualizado !== m.data ? ` · Atualizado em <time datetime="${m.atualizado}">${dataBR(m.atualizado)}</time>` : ''} · por ${NOME}</p>
      ${m.imagem ? foto(m.imagem, m.imagemAlt, 1200, 800, { carregar: 'eager', classe: 'capa', sizes: '(max-width: 780px) 100vw, 720px' }) : placa(m, ' capa')}
      ${m.corpo.trim()}${m.fontes ? `
      <section class="fontes" aria-labelledby="fontes-${m.slug}">
        <h2 id="fontes-${m.slug}">Fontes</h2>
        <ul>${m.fontes.map(([nome, url]) => `<li><a href="${url}" rel="noopener">${esc(nome)}</a></li>`).join('')}</ul>
        <p class="legenda">Links oficiais conferidos em ${dataBR(m.atualizado || m.data)}.</p>
      </section>` : ''}
      <div class="chamada" style="margin-top:40px;padding:32px">
        <div><h2 style="font-size:1.4rem">Quer organizar o patrimônio da sua família?</h2><p>Converse com a Mana Vivaro sobre holding, sucessão e governança.</p></div>
        <a class="botao botao-ouro" href="/contato/">Fale conosco</a>
      </div>
      <section class="leia-tambem" aria-labelledby="leia-tambem">
        <h2 id="leia-tambem" style="margin-top:0">Leia também</h2>
        <div class="grade grade-3" style="grid-template-columns:repeat(auto-fit,minmax(200px,1fr))">
      ${relacionadas.map(cartaoMateria).join('\n      ')}
        </div>
      </section>
    </article>`
  });
}

// Privacidade
{
  const t = trilha([['/', 'Início'], ['/privacidade/', 'Política de privacidade']]);
  paginas['privacidade/index.html'] = pagina({
    caminho: '/privacidade/',
    titulo: 'Política de privacidade',
    descricao: 'Como a Mana Vivaro trata os dados pessoais enviados pelo site, em conformidade com a Lei Geral de Proteção de Dados (LGPD).',
    jsonld: [t.ld],
    conteudo: `
    <article class="artigo">
      ${t.html}
      <h1>Política de privacidade</h1>
      <p class="meta">Atualizada em ${dataBR(HOJE)}</p>
      <p>Esta política explica como a Mana Vivaro trata os dados pessoais de quem visita o site manavivaro.com.br, de acordo com a Lei Geral de Proteção de Dados (Lei 13.709/2018).</p>
      <h2>Visitantes do site</h2>
      <p>O site não usa cookies de rastreamento nem ferramentas de publicidade. O formulário de contato não grava dados em servidor: ele apenas abre o seu programa de e-mail com a mensagem pronta. Recebemos somente o que você decidir enviar por e-mail (nome, e-mail, telefone e mensagem) e usamos esses dados para responder ao seu contato e, se houver contratação, para prestar os serviços combinados.</p>
      <h2>Área do cliente</h2>
      <p>A <a href="/area/">área do cliente</a> é restrita a clientes cadastrados pela Mana Vivaro. Para ela, tratamos:</p>
      <ul>
        <li><strong>dados de cadastro:</strong> nome e número de celular, informados pelo cliente ao contratar;</li>
        <li><strong>dados de acesso:</strong> data e hora do último acesso e, para o administrador, o registro de quais documentos foram abertos;</li>
        <li><strong>sessão de login:</strong> guardada no seu navegador (armazenamento local, não são cookies de rastreamento) até você sair ou ficar 30 minutos sem usar a área.</li>
      </ul>
      <p>Esses dados servem para confirmar sua identidade, mostrar os imóveis e documentos que você pode ver e manter a segurança da área. A base legal é a execução do contrato de prestação de serviços e o legítimo interesse em proteger as informações dos clientes (LGPD, art. 7º, V e IX).</p>
      <h2>Prestadores de serviço</h2>
      <ul>
        <li><strong>Supabase:</strong> banco de dados, login e armazenamento dos arquivos dos imóveis, em servidores no Brasil (região de São Paulo).</li>
        <li><strong>Twilio:</strong> envio do código de acesso por SMS. Para isso, o número do celular é processado nos Estados Unidos, com as garantias contratuais do prestador (LGPD, art. 33).</li>
        <li><strong>GitHub Pages:</strong> hospedagem das páginas do site.</li>
        <li><strong>Google Fonts:</strong> fontes tipográficas, que podem registrar o endereço IP do visitante conforme a política do Google.</li>
      </ul>
      <p>Não vendemos nem compartilhamos seus dados com terceiros para fins de marketing. Eles podem ser compartilhados apenas quando necessário para o serviço (por exemplo, com o advogado ou o contador indicados pela família) ou por obrigação legal.</p>
      <h2>Por quanto tempo guardamos</h2>
      <p>Os dados de cadastro e de acesso da área do cliente são mantidos enquanto durar a relação com a Mana Vivaro e, depois, apenas pelo prazo necessário para cumprir obrigações legais ou defender direitos. O acesso pode ser desativado a qualquer momento, a pedido do cliente.</p>
      <h2>Segurança</h2>
      <p>O acesso exige código de uso único enviado por SMS; o administrador usa também um segundo fator por aplicativo autenticador. Os arquivos ficam em armazenamento privado e são abertos por links que expiram em poucos minutos. Se identificar um problema de segurança, avise pelo e-mail abaixo.</p>
      <h2>Seus direitos</h2>
      <p>Você pode pedir a qualquer momento confirmação, acesso, correção, anonimização, portabilidade ou exclusão dos seus dados, além de informações sobre o compartilhamento, escrevendo para <a href="mailto:${EMAIL}">${EMAIL}</a>.</p>
    </article>`
  });
}

// Área do cliente (login por código SMS; dados no Supabase do AXIA, tabelas mv_*; ver Projetos IA/manavivaro-backend)
paginas['area/index.html'] = pagina({
  caminho: '/area/',
  titulo: 'Área do cliente',
  descricao: 'Área restrita aos clientes cadastrados do Mana Vivaro.',
  semIndex: true,
  // CSP própria da área do cliente (o GitHub Pages não permite cabeçalhos; frame-ancestors é tratado no area.js)
  csp: CSP_AREA,
  conteudo: `
    <section class="cabecalho-pagina">
      <div class="container">
        <h1>Área do cliente</h1>
        <p>Acesso restrito aos clientes cadastrados do Mana Vivaro.</p>
      </div>
    </section>
    <section class="secao">
      <div class="container" style="max-width:560px" id="area-login">
        <form class="formulario" id="form-celular">
          <label>Celular com DDD<input name="celular" type="tel" inputmode="tel" autocomplete="tel" placeholder="(11) 99999-9999" required></label>
          ${CAPTCHA_HTML}
          <button class="botao botao-primario" type="submit">Receber código por SMS</button>
          <small>Enviaremos um código de 6 dígitos para o celular cadastrado.</small>
        </form>
        <form class="formulario oculto" id="form-codigo" style="margin-top:16px">
          <label>Código recebido por SMS<input name="codigo" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6" required></label>
          <button class="botao botao-primario" type="submit">Entrar</button>
          <button class="botao botao-contorno" type="button" id="trocar-celular">Usar outro celular</button>
        </form>
        <p id="area-msg" role="status" aria-live="polite" style="margin-top:16px"></p>
      </div>
      <div class="container oculto" style="max-width:560px" id="area-mfa">
        <form class="formulario" id="form-mfa">
          <h2 id="mfa-titulo" style="margin:0;font-size:1.4rem">Ative o segundo fator de acesso</h2>
          <div id="mfa-cadastro" class="oculto">
            <p>Como administrador, você vê os documentos dos imóveis. Para protegê-los, instale um aplicativo autenticador (Google Authenticator, Microsoft Authenticator ou similar), toque em adicionar conta e leia o código abaixo.</p>
            <img id="mfa-qr" alt="Código QR para o aplicativo autenticador" width="200" height="200" style="background:#fff;padding:8px;border-radius:10px">
            <p><small>Se não conseguir ler o QR, digite esta chave no aplicativo: <code id="mfa-segredo" style="word-break:break-all"></code></small></p>
          </div>
          <label>Código de 6 dígitos do aplicativo<input name="codigo" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6" required></label>
          <button class="botao botao-primario" type="submit">Confirmar</button>
          <button class="botao botao-contorno" type="button" id="mfa-pular">Ver só os imóveis, sem documentos</button>
          <p id="mfa-msg" role="status" aria-live="polite" style="margin:0;color:#b42318"></p>
        </form>
      </div>
      <div class="container oculto" id="area-painel">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;margin-bottom:24px">
          <p style="margin:0">Olá, <strong id="area-nome"></strong>.</p>
          <button class="botao botao-contorno" type="button" id="sair">Sair</button>
        </div>
        <div class="grade grade-3" id="area-imoveis"></div>
      </div>
    </section>
    ${CAPTCHA_JS}
    <script src="${SUPABASE_JS}" integrity="sha384-52qrr4g2otI6DO3GY9aVkrMvpcIQmZsUFXzMF3SqV/x7cWDxfdXmNBaNj1lio1MV" crossorigin="anonymous" defer></script>
    <script src="/assets/js/area.js?v=${hash('assets/js/area.js')}" defer></script>`
});

// 404
paginas['404.html'] = pagina({
  caminho: '/404.html',
  titulo: 'Página não encontrada',
  descricao: 'A página que você procurou não existe ou mudou de endereço.',
  semIndex: true,
  conteudo: `
    <section class="secao">
      <div class="container" style="max-width:640px;text-align:center">
        <h1>Página não encontrada</h1>
        <p>O endereço pode ter mudado. Que tal começar por aqui?</p>
        <p style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap;margin-top:24px">
          <a class="botao botao-primario" href="/">Página inicial</a>
          <a class="botao botao-contorno" href="/servicos/">Serviços</a>
          <a class="botao botao-contorno" href="/blog/">Blog</a>
        </p>
      </div>
    </section>`
});

// Redirecionamentos dos endereços do site antigo da UOL
function redirecionar(destino) {
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${CSP_REDIRECIONAR}"><title>Redirecionando…</title><link rel="canonical" href="${SITE}${destino}"><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0; url=${destino}"></head><body><p><a href="${destino}">Clique aqui se não for redirecionado.</a></p></body></html>\n`;
}
paginas['privacy/index.html'] = redirecionar('/privacidade/');
paginas['legal-notice/index.html'] = redirecionar('/privacidade/');
paginas['blog-single-page-layout/index.html'] = redirecionar('/blog/');
// Posts de exemplo do modelo da UOL (lorem ipsum) que o Google ainda tinha guardados
for (let n = 1; n <= 6; n++) paginas[`blog-single-page-layout/blog-post-${n}/index.html`] = redirecionar('/blog/');

// ---------- Estilos inline -> classes (a CSP não tem 'unsafe-inline' em style-src) ----------
// Cada style="..." dos modelos vira uma classe ei-xxxxxxx em assets/css/estilos-inline.css (gerado; não editar).
// As regras levam !important para manter a prioridade que o atributo style tinha.
const estilosInline = new Map();
const desfazEntidades = s => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
function semEstiloInline(html) {
  return html.replace(/<[a-zA-Z][^<>]*?\sstyle="[^"]*"[^<>]*>/g, tag => {
    const css = desfazEntidades(tag.match(/\sstyle="([^"]*)"/)[1]).trim().replace(/;\s*$/, '');
    const classe = 'ei-' + crypto.createHash('md5').update(css).digest('hex').slice(0, 7);
    estilosInline.set(classe, css);
    const t = tag.replace(/\sstyle="[^"]*"/, '');
    return /\sclass="/.test(t) ? t.replace(/\sclass="([^"]*)"/, (m, c) => ` class="${c} ${classe}"`) : t.replace(/^<([a-zA-Z][\w:-]*)/, `<$1 class="${classe}"`);
  });
}
const usaEstilosInline = new Set();
for (const arq of Object.keys(paginas)) {
  const html = semEstiloInline(paginas[arq]);
  if (html !== paginas[arq]) usaEstilosInline.add(arq);
  paginas[arq] = html;
}
const cssInline = '/* Gerado por gerador/gerar.js a partir dos style="" dos modelos. Não edite à mão. */\n' +
  [...estilosInline].sort(([a], [b]) => a.localeCompare(b))
    .map(([c, css]) => `.${c}{${css.split(';').map(d => d.trim()).filter(Boolean).map(d => /!important$/.test(d) ? d : d + ' !important').join(';')}}`).join('\n') + '\n';
fs.writeFileSync(path.join(RAIZ, 'assets/css/estilos-inline.css'), cssInline);
const V_EI = hash('assets/css/estilos-inline.css');
for (const arq of usaEstilosInline) paginas[arq] = paginas[arq].replace('</head>', `  <link rel="stylesheet" href="/assets/css/estilos-inline.css?v=${V_EI}">\n</head>`);
// Trava: nada que a CSP bloquearia (style="", <script> inline, on...="") pode sair no HTML
for (const [arq, html] of Object.entries(paginas)) {
  if (/\sstyle="|<script>|\son[a-z]+="/i.test(html.replace(/<script type="application\/(ld\+)?json"[^>]*>[\s\S]*?<\/script>/g, ''))) throw new Error(`${arq}: conteúdo inline bloqueado pela CSP`);
}

// ---------- Gravação ----------
for (const [arq, html] of Object.entries(paginas)) {
  const destino = path.join(RAIZ, arq);
  fs.mkdirSync(path.dirname(destino), { recursive: true });
  fs.writeFileSync(destino, html);
}

const urls = [
  ['/', '1.0'], ['/servicos/', '0.9'], ['/blog/', '0.8'], ['/sobre/', '0.6'], ['/contato/', '0.6'], ['/privacidade/', '0.2'],
  ...servicos.map(s => [`/servicos/${s.slug}/`, '0.8']),
  ...ordenadas.map(m => [`/blog/${m.slug}/`, '0.7', m.atualizado || m.data])
];
fs.writeFileSync(path.join(RAIZ, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
  urls.map(([u, p, d]) => `  <url><loc>${SITE}${u}</loc><lastmod>${d || HOJE}</lastmod><priority>${p}</priority></url>`).join('\n') +
  `\n</urlset>\n`);
// Contato para avisos de segurança (RFC 9116). A pasta .well-known só é publicada por causa do .nojekyll.
fs.mkdirSync(path.join(RAIZ, '.well-known'), { recursive: true });
fs.writeFileSync(path.join(RAIZ, '.well-known', 'security.txt'),
  `Contact: mailto:${EMAIL}\nExpires: 2027-11-24T00:00:00.000Z\nPreferred-Languages: pt, en\nCanonical: ${SITE}/.well-known/security.txt\nPolicy: ${SITE}/privacidade/\n`);
fs.writeFileSync(path.join(RAIZ, '.nojekyll'), '');

// /area/ não vai no Disallow: o Google precisa ler a página para respeitar o noindex dela
fs.writeFileSync(path.join(RAIZ, 'robots.txt'), `User-agent: *\nAllow: /\nDisallow: /gerador/\n\nSitemap: ${SITE}/sitemap.xml\n`);

console.log(`${Object.keys(paginas).length} páginas geradas (css v=${V_CSS}, js v=${V_JS}).`);
