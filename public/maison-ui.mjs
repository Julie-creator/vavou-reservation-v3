// VAVOU · Maison de coiffure — interactions d’interface uniquement.
// Ce module ne modifie ni la logique de réservation (app.mjs), ni les API,
// ni le moteur de simulation du Studio Couleur (color-lab.html).

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const desktopNav = matchMedia('(min-width: 1081px)');
const canHover = matchMedia('(hover: hover) and (pointer: fine)');
let revealObserver = null;

/* ---------------------------------------------------------
   1. Navigation : un seul menu ouvert, fermeture à la sortie
      de la souris, au clic extérieur, à Échap et à la sélection.
   --------------------------------------------------------- */
const header = $('.site-header');
const nav = $('#main-nav');
const toggle = $('.nav-toggle');
const groups = $$('.nav-group');
const closeTimers = new WeakMap();

function setGroup(group, open) {
  group.classList.toggle('is-open', open);
  $('.nav-trigger', group).setAttribute('aria-expanded', String(open));
}
function closeAll(except) {
  groups.forEach(g => { if (g !== except) setGroup(g, false); });
}
const openedAt = new WeakMap();
function openGroup(group) {
  clearTimeout(closeTimers.get(group));
  if (!group.classList.contains('is-open')) openedAt.set(group, performance.now());
  closeAll(group);
  setGroup(group, true);
}
function setMobileMenu(open) {
  nav.classList.toggle('is-open', open);
  toggle.setAttribute('aria-expanded', String(open));
  toggle.setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu');
  document.body.style.overflow = open ? 'hidden' : '';
  if (!open) closeAll();
}

groups.forEach(group => {
  const trigger = $('.nav-trigger', group);
  trigger.addEventListener('click', () => {
    const isOpen = group.classList.contains('is-open');
    // Un menu qui vient d’être ouvert au survol reste ouvert au clic qui suit.
    const justOpened = performance.now() - (openedAt.get(group) ?? 0) < 600;
    if (isOpen && !justOpened) setGroup(group, false); else openGroup(group);
  });
  group.addEventListener('mouseenter', () => {
    if (desktopNav.matches && canHover.matches) openGroup(group);
  });
  group.addEventListener('mouseleave', () => {
    if (!desktopNav.matches) return;
    closeTimers.set(group, setTimeout(() => setGroup(group, false), 160));
  });
  group.addEventListener('focusout', event => {
    if (desktopNav.matches && !group.contains(event.relatedTarget)) setGroup(group, false);
  });
  trigger.addEventListener('keydown', event => {
    if (event.key === 'ArrowDown') { event.preventDefault(); openGroup(group); $('.nav-panel a', group)?.focus(); }
  });
});

// Fermeture après sélection d’une rubrique (menus et menu mobile)
nav.addEventListener('click', event => {
  if (event.target.closest('a')) { closeAll(); setMobileMenu(false); }
});
// Clic extérieur
document.addEventListener('click', event => {
  if (!event.target.closest('.nav-group')) closeAll();
  if (nav.classList.contains('is-open') && !event.target.closest('#main-nav') && !event.target.closest('.nav-toggle')) setMobileMenu(false);
});
// Échap
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return;
  const open = groups.find(g => g.classList.contains('is-open'));
  closeAll();
  if (open) $('.nav-trigger', open).focus();
  else if (nav.classList.contains('is-open')) { setMobileMenu(false); toggle.focus(); }
});
toggle.addEventListener('click', () => setMobileMenu(!nav.classList.contains('is-open')));
desktopNav.addEventListener('change', () => { setMobileMenu(false); closeAll(); });

// Ombre de l’en-tête au défilement
const onScrollHeader = () => header.classList.toggle('is-scrolled', scrollY > 20);
addEventListener('scroll', onScrollHeader, { passive: true });
onScrollHeader();

/* ---------------------------------------------------------
   2. Studio Couleur — vitrine (18 nuances identiques à color-lab.html)
   --------------------------------------------------------- */
const collections = [
  ['Collection naturelle', [['Noir', '#222027'], ['Brun profond', '#302018'], ['Chocolat', '#593323'], ['Châtain', '#89634d'], ['Caramel', '#99704d'], ['Blond doré', '#d9b36b']]],
  ['Collection audacieuse', [['Cuivré', '#b45023'], ['Rouge intense', '#bc5532'], ['Acajou', '#8d3049'], ['Rose', '#be799c'], ['Framboise', '#a34b65'], ['Prune', '#763c79']]],
  ['Collection tendance', [['Noisette', '#ad7854'], ['Rose gold', '#d1a38b'], ['Blond cendré', '#b5a99d'], ['Blond polaire', '#ded4c0'], ['Moka', '#63402e'], ['Miel', '#d4b17a']]]
];
const studio = $('#color-lab');
const collectionsBox = $('#studio-collections');
if (studio && collectionsBox) {
  const importLink = $('#studio-import');
  const nameOut = $('#shade-name');
  const colOut = $('#shade-collection');
  const select = (button, name, hex, collection) => {
    $$('.swatch', collectionsBox).forEach(b => b.setAttribute('aria-pressed', String(b === button)));
    studio.style.setProperty('--current', hex);
    nameOut.textContent = name;
    colOut.textContent = collection;
    importLink.href = 'color-lab.html?nuance=' + encodeURIComponent(name);
  };
  for (const [title, palette] of collections) {
    const row = document.createElement('div');
    row.className = 'collection';
    const h = document.createElement('h3');
    h.textContent = title.replace('Collection ', '');
    const list = document.createElement('div');
    list.className = 'swatches';
    list.setAttribute('role', 'group');
    list.setAttribute('aria-label', title);
    for (const [name, hex] of palette) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'swatch';
      b.style.setProperty('--shade', hex);
      b.title = name;
      b.setAttribute('aria-label', name);
      b.setAttribute('aria-pressed', String(name === 'Cuivré'));
      b.addEventListener('click', () => select(b, name, hex, title));
      list.append(b);
    }
    row.append(h, list);
    collectionsBox.append(row);
  }
  studio.style.setProperty('--current', '#b45023');
  const strength = $('#shade-strength');
  const applyStrength = () => studio.style.setProperty('--strength', String(strength.value / 100));
  strength.addEventListener('input', applyStrength);
  applyStrength();
}

/* ---------------------------------------------------------
   3. Comparateurs avant / après (Studio Couleur et métamorphoses)
   --------------------------------------------------------- */
$$('[data-compare], [data-ba]').forEach(box => {
  const range = $('.compare-range', box);
  const set = () => box.style.setProperty('--pos', range.value + '%');
  range.addEventListener('input', set);
  set();
});

/* ---------------------------------------------------------
   4. Les rituels — catalogue illustré construit à partir des
      prestations, durées et tarifs rendus par app.mjs.
   --------------------------------------------------------- */
const ritualInfo = {
  'Coupe femme': { id: 'coupe-femme', cat: 'femme', label: 'Coupe & brushing', img: 'rituel-coupe-femme', text: 'Un diagnostic, une coupe sur mesure et un coiffage qui révèle le mouvement naturel de vos cheveux.', alt: 'Coupe aux ciseaux sur cheveux bruns' },
  'Brushing': { id: 'brushing', cat: 'femme', label: 'Coupe & brushing', img: 'rituel-brushing', text: 'Volume, souplesse et brillance : le brushing signature pour sortir du salon transformée.', alt: 'Brushing à la brosse ronde et au séchoir' },
  'Couleur racine': { id: 'racine', cat: 'couleur', label: 'Couleur & technique', img: 'rituel-couleur', text: 'La couleur ravivée dès la racine, pour une teinte homogène et lumineuse.', alt: 'Application de coloration au pinceau' },
  'Balayage': { id: 'balayage', cat: 'couleur', label: 'Couleur & technique', img: 'rituel-balayage', text: 'Des reflets peints à main levée, fondus et naturels, comme une lumière d’été.', alt: 'Longs cheveux ondulés aux reflets balayés, vue de dos', feature: true },
  'Coupe homme': { id: 'coupe-homme', cat: 'homme', label: 'Homme', img: 'rituel-coupe-homme', text: 'Une coupe nette et structurée, réalisée par nos pôles Coupe ou Barbier.', alt: 'Homme de profil avec une coupe dégradée' },
  'Coupe barbe': { id: 'barbe', cat: 'homme', label: 'Barbier', img: 'rituel-barbe', text: 'Contours dessinés, longueur maîtrisée : la barbe taillée avec précision.', alt: 'Barbier taillant une barbe' },
  'Coupe + barbe': { id: 'coupe-barbe', cat: 'homme', label: 'Barbier', img: 'rituel-coupe-barbe', text: 'Le duo complet, pour une allure soignée de la nuque à la barbe.', alt: 'Barbier peaufinant une coupe et une barbe', feature: true }
};
const grid = $('#ritual-grid');
const catalogue = $('#catalogue');
function buildRituals() {
  const rows = $$('.items li', catalogue);
  if (!rows.length || grid.childElementCount) return Boolean(rows.length);
  rows.forEach((row, index) => {
    const label = row.querySelector('span');
    const name = label.firstChild.textContent.trim();
    const minutes = label.querySelector('small')?.textContent.trim() ?? '';
    const price = row.lastElementChild.textContent.trim();
    const info = ritualInfo[name] ?? { id: '', cat: 'all', label: 'Rituel', img: 'rituel-soin', text: '', alt: '' };
    const card = document.createElement('article');
    card.className = 'ritual reveal' + (info.feature ? ' feature' : '') + (index % 3 ? ` d${index % 3}` : '');
    card.dataset.cat = info.cat;
    card.innerHTML = `
      <div class="frame"><img src="images/maison/${info.img}.webp" alt="" loading="lazy"></div>
      <div class="body">
        <span class="cat"></span><h3></h3><p></p>
        <div class="meta"><span class="dur"></span><span class="price"><small>dès</small></span></div>
        <a class="btn" href="#reservation">Réserver ce rituel <span class="arrow" aria-hidden="true">→</span></a>
      </div>`;
    $('img', card).alt = info.alt;
    $('.cat', card).textContent = info.label;
    $('h3', card).textContent = name;
    $('p', card).textContent = info.text;
    $('.dur', card).textContent = minutes;
    $('.price', card).append(price);
    if (!/racine|balayage/.test(info.id)) $('.price small', card).remove();
    $('.btn', card).dataset.service = info.id;
    $('.btn', card).setAttribute('aria-label', `Réserver : ${name}, ${minutes}, ${price}`);
    grid.append(card);
  });
  observeReveals(grid);
  return true;
}
if (grid && catalogue && !buildRituals()) {
  const mo = new MutationObserver(() => { if (buildRituals()) mo.disconnect(); });
  mo.observe(catalogue, { childList: true, subtree: true });
}
$$('.filters button').forEach(button => button.addEventListener('click', () => {
  $$('.filters button').forEach(b => b.setAttribute('aria-pressed', String(b === button)));
  const filter = button.dataset.filter;
  $$('.ritual', grid).forEach(card => card.classList.toggle('is-hidden', filter !== 'all' && card.dataset.cat !== filter));
}));

/* ---------------------------------------------------------
   5. Réservation ciblée : pré-sélectionne la prestation dans le
      formulaire existant (aucun envoi, aucune requête ajoutée).
   --------------------------------------------------------- */
document.addEventListener('click', event => {
  const link = event.target.closest('a[data-service][href="#reservation"]');
  if (!link || !link.dataset.service) return;
  const id = link.dataset.service;
  setTimeout(() => {
    const select = $('#booking-form select[name="service"]');
    if (!select || ![...select.options].some(o => o.value === id)) return;
    select.value = id;
    select.dispatchEvent(new Event('change', { bubbles: true }));
    const panel = $('#booking-panel');
    if (panel && !panel.open) panel.open = true;
  }, 30);
});

/* ---------------------------------------------------------
   6. Mon diagnostic — orientation indicative (rien n’est envoyé)
   --------------------------------------------------------- */
const diag = $('#diag-form');
if (diag) {
  const out = $('#diag-result');
  const recommend = ({ envie, pour, longueur }) => {
    if (envie === 'barbe' && pour === 'femme') return { id: 'coupe-femme', title: 'Coupe femme', text: 'Les soins barbe sont réservés à nos barbiers. Pour vous, voici notre coupe sur mesure et son coiffage.' };
    if (envie === 'barbe') return { id: 'coupe-barbe', title: 'Coupe + barbe', text: 'Le duo complet de nos barbiers. Pour la barbe seule, choisissez « Coupe barbe ».' };
    if (envie === 'couleur') return { id: 'racine', title: 'Couleur racine', text: 'Pour raviver ou changer de teinte. Essayez d’abord vos nuances dans le Studio Couleur.', studio: true };
    if (envie === 'reflets') return { id: 'balayage', title: 'Balayage', text: 'Des reflets fondus et naturels, peints à main levée par nos coloristes.', studio: true };
    if (envie === 'beaute') return pour === 'homme'
      ? { id: 'coupe-homme', title: 'Coupe homme', text: 'Une coupe nette et structurée pour retrouver de l’allure.' }
      : { id: 'brushing', title: 'Brushing', text: 'Volume, souplesse et brillance pour une occasion ou simplement pour vous.' };
    return pour === 'homme'
      ? { id: 'coupe-homme', title: 'Coupe homme', text: 'Une coupe sur mesure, réalisée par nos pôles Coupe ou Barbier.' }
      : { id: 'coupe-femme', title: 'Coupe femme', text: 'Une coupe sur mesure et un coiffage qui révèle votre mouvement naturel.' };
  };
  diag.addEventListener('change', () => {
    const data = Object.fromEntries(new FormData(diag));
    if (!data.envie || !data.pour || !data.longueur) return;
    const r = recommend(data);
    const long = data.longueur === 'longs' && /racine|balayage/.test(r.id);
    out.replaceChildren();
    const h = document.createElement('h4'); h.textContent = r.title;
    const p = document.createElement('p'); p.textContent = r.text + (long ? ' Pour des cheveux au-delà des omoplates, un supplément de 10 € s’applique.' : '');
    const L = { courts: 'courtes', mi: 'mi-longues', longs: 'au-delà des omoplates' };
    const recap = document.createElement('p'); recap.style.cssText = 'font-size:.85rem;opacity:.75;margin:0 0 14px'; recap.textContent = 'Pour : ' + (data.pour === 'homme' ? 'coupe homme' : 'coupe femme') + ' · Longueurs : ' + L[data.longueur];
    const actions = document.createElement('div'); actions.style.cssText = 'display:flex;flex-wrap:wrap;gap:12px';
    const book = document.createElement('a'); book.className = 'btn'; book.href = '#reservation'; book.dataset.service = r.id; book.textContent = 'Réserver ce rituel →';
    actions.append(book);
    if (r.studio) { const s = document.createElement('a'); s.className = 'btn'; s.href = 'color-lab.html'; s.textContent = 'Essayer une nuance'; actions.append(s); }
    const kicker = document.createElement('p'); kicker.className = 'kicker'; kicker.style.marginBottom = '10px'; kicker.textContent = 'Notre suggestion';
    out.append(kicker, h, recap, p, actions);
    out.classList.add('is-visible');
  });
  diag.addEventListener('submit', e => e.preventDefault());
}

/* ---------------------------------------------------------
   7. Galerie : visionneuse plein écran
   --------------------------------------------------------- */
const lightbox = $('#lightbox');
if (lightbox) {
  const img = $('img', lightbox);
  const cap = $('figcaption', lightbox);
  let lastFocus = null;
  const close = () => { lightbox.classList.remove('is-open'); document.body.style.overflow = ''; lastFocus?.focus(); };
  $$('.tile').forEach(tile => tile.addEventListener('click', () => {
    const source = $('img', tile);
    img.src = source.currentSrc || source.src;
    img.alt = source.alt;
    cap.textContent = tile.dataset.caption;
    const small = document.createElement('small');
    small.textContent = tile.dataset.sub;
    cap.append(small);
    lastFocus = tile;
    lightbox.classList.add('is-open');
    document.body.style.overflow = 'hidden';
    $('.close', lightbox).focus();
  }));
  $('.close', lightbox).addEventListener('click', close);
  lightbox.addEventListener('click', e => { if (e.target === lightbox) close(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && lightbox.classList.contains('is-open')) close(); });
}

/* ---------------------------------------------------------
   8. Horaires : mise en avant du jour (heure de Paris)
   --------------------------------------------------------- */
const weekday = new Date(new Date().toLocaleString('en-US', { timeZone: 'Europe/Paris' })).getDay();
$$('.hours tr').forEach(tr => tr.classList.toggle('today', tr.dataset.day.split(' ').includes(String(weekday))));

/* ---------------------------------------------------------
   9. Apparitions au défilement & parallaxe subtile
   --------------------------------------------------------- */
function observeReveals(root = document) {
  const items = $$('.reveal, .reveal-mask', root).filter(el => !el.classList.contains('is-in'));
  if (reduceMotion || !('IntersectionObserver' in window)) { items.forEach(el => el.classList.add('is-in')); return; }
  revealObserver ??= new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) { entry.target.classList.add('is-in'); revealObserver.unobserve(entry.target); }
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  items.forEach(el => revealObserver.observe(el));
}
observeReveals();

if (!reduceMotion) {
  const layers = $$('[data-parallax]');
  let ticking = false;
  const update = () => {
    const vh = innerHeight;
    for (const el of layers) {
      const rect = el.parentElement.getBoundingClientRect();
      if (rect.bottom < -200 || rect.top > vh + 200) continue;
      const speed = parseFloat(el.dataset.parallax) || 0;
      const offset = (rect.top + rect.height / 2 - vh / 2) * speed;
      el.style.transform = `translate3d(0, ${offset.toFixed(1)}px, 0)` + (el.closest('.frame') ? ' scale(1.08)' : '');
    }
    ticking = false;
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  addEventListener('resize', update);
  update();
}

// Quand on revient de la réservation vers l’accueil, les éléments déjà visibles s’affichent.
addEventListener('hashchange', () => requestAnimationFrame(() => observeReveals()));
