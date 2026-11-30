import { stylists, dateLabel, clock } from './booking-display.mjs';

const services = [
  { id:'coupe-femme', name:'Coupe femme', minutes:45, price:42, teams:['coupe'] },
  { id:'coupe-homme', name:'Coupe homme', minutes:30, price:28, teams:['coupe','barbe'] },
  { id:'brushing', name:'Brushing', minutes:30, price:25, teams:['coupe'] },
  { id:'racine', name:'Couleur racine', minutes:75, price:55, teams:['couleur'], longHair:true },
  { id:'balayage', name:'Balayage', minutes:150, price:95, teams:['couleur'], longHair:true },
  { id:'barbe', name:'Coupe barbe', minutes:20, price:18, teams:['barbe'] },
  { id:'coupe-barbe', name:'Coupe + barbe', minutes:45, price:40, teams:['barbe'] }
];
const parisClock = new Intl.DateTimeFormat('sv-SE', {
  timeZone:'Europe/Paris', year:'numeric', month:'2-digit', day:'2-digit',
  hour:'2-digit', minute:'2-digit', hourCycle:'h23'
});
const euros = price => `${price} €`;
const duration = minutes => minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2,'0')}`;
const priceFor = (service, longHair) => service.price + (service.longHair && longHair ? 10 : 0);

function compatible(service, stylistId) {
  return stylists.filter(person => service.teams.includes(person.team) && (stylistId === 'any' || person.id === stylistId));
}

function availableSlots(day, service, stylistId, records, now = new Date()) {
  const slots = new Map();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return slots;
  const weekday = new Date(day + 'T12:00:00Z').getUTCDay();
  if (weekday < 2 || !Number.isFinite(weekday)) return slots;
  const people = compatible(service, stylistId);
  const current = parisClock.format(now);
  for (let start = 9 * 60; start + service.minutes <= 19 * 60; start += 15) {
    const end = start + service.minutes;
    if (`${day} ${clock(start)}` <= current) continue;
    const person = people.find(candidate => !records.some(record =>
      record.day === day && record.stylistId === candidate.id && record.start < end && start < record.end
    ));
    if (person) slots.set(clock(start), {person, start, end});
  }
  return slots;
}

const form = document.querySelector('#booking-form');
const bookingPanel = document.querySelector('#booking-panel');
const field = name => form.elements.namedItem(name);
const error = document.querySelector('#error');
const availability = document.querySelector('#availability');
const confirmation = document.querySelector('#confirmation');
const serviceSelect = field('service');
const stylistSelect = field('stylist');
const timeSelect = field('time');
const selectedService = () => services.find(service => service.id === serviceSelect.value);

function option(value, title) {
  return new Option(title, value);
}

let planning = null;
let planningRequest = null;
let pendingBooking = null;

async function refreshPlanning() {
  if (planningRequest) return planningRequest;
  planningRequest = (async () => {
    try {
      const response = await fetch('/api/planning');
      const data = await response.json();
      planning = response.ok && Array.isArray(data.records) ? data.records : null;
    } catch {
      planning = null;
    }
  })();
  await planningRequest;
  planningRequest = null;
  updateSlots();
}

function updateSlots() {
  const previous = timeSelect.value;
  const service = selectedService();
  const day = field('day').value;
  let slots = new Map();
  availability.textContent = day ? 'Choisissez d’abord une prestation et un coiffeur.' : 'Choisissez une date, du mardi au samedi.';
  if (service && stylistSelect.value && day) {
    try {
      if (planning === null) throw new Error('Planning unavailable');
      slots = availableSlots(day, service, stylistSelect.value, planning);
      availability.textContent = slots.size ? 'Horaires du salon · heure de Paris' : 'Aucun créneau disponible. Choisissez une autre date ou un autre coiffeur.';
    } catch {
      availability.textContent = 'Le planning est indisponible. Rouvrez le formulaire pour réessayer.';
    }
  }
  timeSelect.replaceChildren(option('', 'Choisir une heure'));
  for (const time of slots.keys()) timeSelect.add(option(time, time));
  if (slots.has(previous)) timeSelect.value = previous;
  timeSelect.disabled = !slots.size;
}

function updatePrice() {
  const service = selectedService();
  document.querySelector('#duration').textContent = service ? duration(service.minutes) : 'Durée et tarif';
  document.querySelector('#price').textContent = service ? euros(priceFor(service, field('longHair').checked)) : '—';
}

function updateService() {
  const service = selectedService();
  const previous = stylistSelect.value;
  stylistSelect.replaceChildren(option('', 'Choisir un coiffeur'));
  stylistSelect.disabled = !service;
  if (service) {
    stylistSelect.add(option('any', 'Peu importe le coiffeur'));
    for (const person of compatible(service, 'any')) stylistSelect.add(option(person.id, person.name));
    if ([...stylistSelect.options].some(entry => entry.value === previous)) stylistSelect.value = previous;
  }
  document.querySelector('#length-option').hidden = !service?.longHair;
  if (!service?.longHair) field('longHair').checked = false;
  updatePrice();
  updateSlots();
}

function visit() {
  const showBooking = location.hash === '#reservation';
  const publicView = document.querySelector('#public');
  const wasOnHome = !publicView.hidden;
  document.querySelector('#reservation').hidden = !showBooking;
  publicView.hidden = showBooking;
  if (showBooking) {
    updateSlots();
    refreshPlanning();
    window.scrollTo(0, 0);
  } else if (!wasOnHome) {
    requestAnimationFrame(() => document.getElementById(location.hash.slice(1) || 'accueil')?.scrollIntoView());
  }
}

function describe(record) {
  return `${record.serviceName} · ${record.stylistName} · ${dateLabel.format(new Date(record.day + 'T12:00:00Z'))}, de ${clock(record.start)} à ${clock(record.end)} · ${euros(record.price)}`;
}

function element(tag, content) {
  const node = document.createElement(tag);
  node.textContent = content;
  return node;
}

async function saveBooking(details) {
  if (planning === null) throw new Error('Planning unavailable');
  const slot = availableSlots(details.day, details.service, details.stylistId, planning).get(details.time);
  if (!slot) return null;
  const record = {
    reference: pendingBooking ??= 'VAV-' + crypto.randomUUID().slice(0,8).toUpperCase(),
    day:details.day, start:slot.start, end:slot.end,
    stylistId:slot.person.id, stylistName:slot.person.name, serviceName:details.service.name,
    name:details.name, phone:details.phone, email:details.email,
    price:priceFor(details.service, details.longHair)
  };
  const response = await fetch('/api/reservations', {
    method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(record)
  });
  if (response.status === 409) {
    await refreshPlanning();
    return null;
  }
  if (!response.ok || (await response.json()).ok !== true) throw new Error('Booking rejected');
  pendingBooking = null;
  planning.push(record);
  refreshPlanning();
  return record;
}

form.addEventListener('submit', async event => {
  event.preventDefault();
  const submit = form.querySelector('[type=submit]');
  if (submit.disabled) return;
  error.textContent = '';
  const details = {
    service:selectedService(), stylistId:stylistSelect.value, time:timeSelect.value,
    day:field('day').value, name:field('name').value.trim(), phone:field('phone').value.trim(),
    email:field('email').value.trim(), longHair:field('longHair').checked
  };
  if (!details.name || !/^[+\d ().-]+$/.test(details.phone) || !/^\d{8,15}$/.test(details.phone.replace(/\D/g,''))) {
    error.textContent = 'Vérifiez le nom et saisissez un numéro de téléphone valide.';
    return;
  }
  if (!details.service || !details.time || !details.stylistId) {
    error.textContent = 'Sélectionnez une prestation, un coiffeur et un créneau disponible.';
    return;
  }
  submit.disabled = true;
  try {
    const record = await saveBooking(details);
    if (!record) {
      updateSlots();
      error.textContent = 'Ce créneau n’est plus disponible. Choisissez un autre horaire.';
      return;
    }
    document.querySelector('#receipt').textContent = `${record.reference} · ${describe(record)}`;
    form.hidden = true;
    confirmation.hidden = false;
    confirmation.focus();
  } catch {
    error.textContent = 'Impossible de confirmer l’enregistrement pour le moment. Réessayez dans quelques instants.';
  } finally {
    submit.disabled = false;
  }
});

serviceSelect.replaceChildren(option('', 'Choisir une prestation'));
const menu = element('ul','');
menu.className = 'items';
for (const service of services) {
  serviceSelect.add(option(service.id, `${service.name} · ${euros(service.price)}`));
  const row = element('li','');
  const label = element('span', service.name);
  label.append(element('small', duration(service.minutes)));
  row.append(label, element('span', euros(service.price)));
  menu.append(row);
}
document.querySelector('#catalogue').append(menu);
field('day').min = parisClock.format(new Date()).split(' ')[0];
serviceSelect.addEventListener('change', updateService);
stylistSelect.addEventListener('change', updateSlots);
field('day').addEventListener('change', updateSlots);
field('longHair').addEventListener('change', updatePrice);
form.addEventListener('input', () => { error.textContent = ''; pendingBooking = null; });
bookingPanel.addEventListener('toggle', () => { if (bookingPanel.open) refreshPlanning(); });
document.querySelector('#book-again').addEventListener('click', () => {
  form.reset();
  confirmation.hidden = true;
  form.hidden = false;
  updateService();
  serviceSelect.focus();
});
window.addEventListener('hashchange', visit);
updateService();
visit();

const sample = new URLSearchParams(location.search).get('exemple') === 'reservation';
if (sample) {
  bookingPanel.open = true;
  await refreshPlanning();
  serviceSelect.value = 'coupe-femme';
  updateService();
  stylistSelect.value = 'any';
  const day = new Date(field('day').min + 'T12:00:00Z');
  for (let offset = 0; offset < 7; offset += 1) {
    day.setUTCDate(day.getUTCDate() + 1);
    field('day').value = day.toISOString().slice(0, 10);
    updateSlots();
    if (!timeSelect.disabled) {
      timeSelect.value = timeSelect.querySelector('option[value="10:00"]')?.value
        ?? timeSelect.options[1].value;
      break;
    }
  }
  field('name').value = 'Camille Martin';
  field('phone').value = '06 00 00 00 00';
  field('email').value = 'camille@example.com';
}
