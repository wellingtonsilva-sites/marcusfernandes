'use strict';

window.__siteReady = true;

const root = document.documentElement;
const header = document.querySelector('.site-header');
const menu = document.querySelector('.menu');
const menuButton = document.querySelector('.menu-toggle');
const mobileLayout = window.matchMedia('(max-width: 70rem)');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

/* ----------------------------------------------------------------------------
   Menu mobile
---------------------------------------------------------------------------- */

function setMenu(open) {
  menu.classList.toggle('is-open', open);
  menuButton.setAttribute('aria-expanded', String(open));
  menuButton.querySelector('[data-menu-label]').textContent = open ? 'Fechar' : 'Menu';
}

menuButton.hidden = false;
menuButton.addEventListener('click', () => setMenu(!menu.classList.contains('is-open')));
menu.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => setMenu(false)));
mobileLayout.addEventListener('change', () => setMenu(false));

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && menu.classList.contains('is-open')) {
    setMenu(false);
    menuButton.focus();
  }
});

document.addEventListener('pointerdown', (event) => {
  if (menu.classList.contains('is-open') && !header.contains(event.target)) setMenu(false);
});

/* ----------------------------------------------------------------------------
   Cabeçalho: sombra depois que a página rola
---------------------------------------------------------------------------- */

let ticking = false;
function updateHeader() {
  header.classList.toggle('is-scrolled', window.scrollY > 8);
  ticking = false;
}
window.addEventListener('scroll', () => {
  if (!ticking) {
    ticking = true;
    requestAnimationFrame(updateHeader);
  }
}, { passive: true });
updateHeader();

/* ----------------------------------------------------------------------------
   Link ativo no menu conforme a seção visível
---------------------------------------------------------------------------- */

const navLinks = [...menu.querySelectorAll('a[href^="#"]')];
const sections = navLinks
  .map((link) => document.querySelector(link.getAttribute('href')))
  .filter((section) => section && section.tagName === 'SECTION');

if ('IntersectionObserver' in window && sections.length) {
  const spy = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      navLinks.forEach((link) => {
        if (link.getAttribute('href') === `#${entry.target.id}`) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  sections.forEach((section) => spy.observe(section));
}

/* ----------------------------------------------------------------------------
   Revelação ao rolar — dispara uma vez por elemento.
   Atrasos decrescentes (0, 70, 130, 180…) para o grupo ler como uma onda,
   não como um metrônomo. O total fica abaixo de ~350ms.
---------------------------------------------------------------------------- */

const STAGGER = [0, 70, 130, 180, 220, 255, 285, 310, 330, 345];

document.querySelectorAll('[data-reveal-group]').forEach((group) => {
  [...group.children].forEach((child, index) => {
    child.style.setProperty('--delay', `${STAGGER[Math.min(index, STAGGER.length - 1)]}ms`);
  });
});

function finishReveal(element) {
  // Depois da entrada, devolve ao elemento as próprias transições (hover etc.).
  window.setTimeout(() => element.classList.add('is-done'), 1200);
}

const revealTargets = document.querySelectorAll('[data-reveal], [data-reveal-group]');
if ('IntersectionObserver' in window) {
  const revealer = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-visible');
      finishReveal(entry.target);
      observer.unobserve(entry.target);
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
  revealTargets.forEach((element) => revealer.observe(element));
} else {
  revealTargets.forEach((element) => element.classList.add('is-visible', 'is-done'));
}

/* ----------------------------------------------------------------------------
   CTA fixo no celular: aparece depois do hero, some perto do formulário
---------------------------------------------------------------------------- */

const mobileCta = document.querySelector('.mobile-cta');
const hero = document.querySelector('.hero');
const contact = document.querySelector('#contato');

if (mobileCta && hero && contact && 'IntersectionObserver' in window) {
  let heroVisible = true;
  let contactVisible = false;
  const updateCta = () => {
    const show = !heroVisible && !contactVisible;
    mobileCta.classList.toggle('is-visible', show);
    mobileCta.toggleAttribute('inert', !show);
  };
  mobileCta.toggleAttribute('inert', true);
  new IntersectionObserver(([entry]) => { heroVisible = entry.isIntersecting; updateCta(); }).observe(hero);
  new IntersectionObserver(([entry]) => { contactVisible = entry.isIntersecting; updateCta(); }).observe(contact);
}

/* ----------------------------------------------------------------------------
   Filtros do catálogo (quando existem)
---------------------------------------------------------------------------- */

const filters = document.querySelector('[data-filters]');
if (filters) {
  const grid = document.querySelector('.product-grid');
  const cards = [...document.querySelectorAll('[data-category]')];
  const buttons = [...filters.querySelectorAll('[data-filter]')];
  const status = document.querySelector('[data-filter-status]');
  const singular = filters.dataset.singular || 'item';
  const plural = filters.dataset.plural || 'itens';
  filters.hidden = false;

  buttons.forEach((button) => {
    button.addEventListener('click', () => {
      const category = button.dataset.filter;
      grid.toggleAttribute('data-filtered', true);
      buttons.forEach((item) => item.setAttribute('aria-pressed', String(item === button)));
      cards.forEach((card) => {
        card.hidden = Boolean(category) && card.dataset.category !== category;
      });
      const visibleCount = cards.filter((card) => !card.hidden).length;
      status.textContent = visibleCount === 1 ? `1 ${singular}` : `${visibleCount} ${plural}`;
    });
  });
}

/* ----------------------------------------------------------------------------
   Formulário: monta um texto pronto para copiar
---------------------------------------------------------------------------- */

// Páginas sem formulário de solicitação (ex.: loja com carrinho) pulam este bloco.
const form = document.querySelector('#solicitacao');
if (form) {
  const choice = form.elements.opcao;
  const request = document.querySelector('[data-request]');
  const requestText = document.querySelector('#texto-solicitacao');
  const copyButton = document.querySelector('[data-copy]');
  const copyLabel = copyButton.querySelector('[data-copy-label]');
  const copyStatus = document.querySelector('[data-copy-status]');
  const dateFormat = new Intl.DateTimeFormat('pt-BR', { timeZone: 'UTC' });
  let copyTimer;
  form.hidden = false;

  document.querySelectorAll('[data-product]').forEach((link) => {
    link.addEventListener('click', () => {
      choice.value = link.dataset.product;
      request.hidden = true;
      // Foca depois da rolagem suave para não cortar a animação.
      window.setTimeout(() => choice.focus({ preventScroll: true }), reduceMotion.matches ? 0 : 450);
    });
  });

  form.addEventListener('input', () => {
    request.hidden = true;
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const lines = [form.dataset.requestTitle];

    form.querySelectorAll('input, select, textarea').forEach((field) => {
      const value = field.value.trim();
      if (value) {
        const formattedValue = field.type === 'date' ? dateFormat.format(new Date(`${value}T00:00:00Z`)) : value;
        lines.push(`${field.labels[0].textContent.trim()}: ${formattedValue}`);
      }
    });

    requestText.value = lines.join('\n');
    copyStatus.textContent = '';
    copyButton.classList.remove('is-copied');
    copyLabel.textContent = 'Copiar texto';
    request.hidden = false;
    requestText.focus();
  });

  copyButton.addEventListener('click', async () => {
    window.clearTimeout(copyTimer);
    try {
      await navigator.clipboard.writeText(requestText.value);
      copyButton.classList.add('is-copied');
      copyLabel.textContent = 'Copiado';
      copyStatus.textContent = 'Texto copiado. Agora é só colar na mensagem.';
      copyTimer = window.setTimeout(() => {
        copyButton.classList.remove('is-copied');
        copyLabel.textContent = 'Copiar texto';
      }, 2200);
    } catch {
      requestText.focus();
      requestText.select();
      copyStatus.textContent = 'Texto selecionado. Use o comando de copiar do seu dispositivo.';
    }
  });
}

/* ----------------------------------------------------------------------------
   Ano no rodapé
---------------------------------------------------------------------------- */

document.querySelectorAll('[data-year]').forEach((element) => {
  element.textContent = String(new Date().getFullYear());
});

root.classList.add('is-ready');

/* ----------------------------------------------------------------------------
   Como chegar: mapa e rotas saem do endereço escrito na página.
   Para trocar o endereço, edite só o texto de [data-map-address].
---------------------------------------------------------------------------- */

const mapAddress = document.querySelector('[data-map-address]');
if (mapAddress) {
  const query = encodeURIComponent(mapAddress.textContent.replace(/\s+/g, ' ').trim());
  const routes = {
    google: `https://www.google.com/maps/dir/?api=1&destination=${query}`,
    waze: `https://waze.com/ul?q=${query}&navigate=yes`,
  };
  document.querySelectorAll('[data-route]').forEach((link) => {
    const href = routes[link.dataset.route];
    if (href && link.href !== href) link.href = href;
  });
  const frame = document.querySelector('[data-map-frame]');
  const embed = `https://www.google.com/maps?q=${query}&hl=pt-BR&z=16&output=embed`;
  if (frame && frame.getAttribute('src') !== embed) frame.setAttribute('src', embed);
}

/* ============================================================================
   Advogado — índice de áreas de atuação.
   Desktop: passar o mouse, focar ou clicar numa linha revela a foto ao lado
   (corte lateral). Celular/tablet: cada linha é uma sanfona com a própria foto.
============================================================================ */
{
  const list = document.querySelector('[data-areas]');
  if (list) {
    const areas = [...list.querySelectorAll('.adv-area')];
    const shots = [...document.querySelectorAll('.adv-shot')];
    const previewNum = document.querySelector('[data-preview-num]');
    const previewTitle = document.querySelector('[data-preview-title]');
    const wide = window.matchMedia('(min-width: 60.01rem)');
    let active = 0;

    const parts = (area) => ({
      button: area.querySelector('.adv-area-head'),
      panel: area.querySelector('.adv-area-panel'),
      num: area.querySelector('.adv-num').textContent,
      title: area.querySelector('.adv-area-title').textContent,
    });

    function activate(index) {
      if (index === active) return;
      // A foto nova entra por cima da atual; a atual fica como "anterior" até o corte terminar.
      shots.forEach((shot) => shot.classList.remove('is-prev'));
      shots[active].classList.replace('is-active', 'is-prev');
      shots[index].classList.add('is-active');
      areas[active].classList.remove('is-active');
      areas[index].classList.add('is-active');
      const { num, title } = parts(areas[index]);
      previewNum.textContent = num;
      previewTitle.textContent = title;
      active = index;
    }

    function setMode() {
      areas.forEach((area, index) => {
        const { button, panel } = parts(area);
        if (wide.matches) {
          button.removeAttribute('aria-expanded');
          panel.hidden = false;
        } else {
          const open = index === active;
          button.setAttribute('aria-expanded', String(open));
          panel.hidden = !open;
        }
      });
    }

    areas.forEach((area, index) => {
      const { button, panel } = parts(area);
      area.addEventListener('mouseenter', () => { if (wide.matches) activate(index); });
      area.addEventListener('focusin', () => { if (wide.matches) activate(index); });
      button.addEventListener('click', () => {
        if (wide.matches) { activate(index); return; }
        const open = button.getAttribute('aria-expanded') !== 'true';
        button.setAttribute('aria-expanded', String(open));
        panel.hidden = !open;
        if (open) activate(index);
      });
    });

    wide.addEventListener('change', setMode);
    setMode();
  }
}
