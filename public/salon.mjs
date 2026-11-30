import { stylists, dateLabel, clock } from './booking-display.mjs';

const storageKey = 'vavou-reservations-v0';

function readRecords() {
  const records = JSON.parse(localStorage.getItem(storageKey) ?? '[]');
  if (!Array.isArray(records)) throw new Error('Invalid booking data');
  return records;
}

function element(tag, content) {
  const node = document.createElement(tag);
  node.textContent = content;
  return node;
}

const salonContent = document.querySelector('#salon-content');
const salonAccess = document.querySelector('#salon-access');

async function loadSalon() {
  salonContent.hidden = true;
  salonAccess.textContent = 'Vérification de l’accès au salon…';
  try {
    const response = await fetch('/api/salon/planning');
    if (response.status === 403) {
      salonAccess.textContent = 'Cet espace est réservé à la gérante.';
      return;
    }
    const data = await response.json();
    if (!response.ok || !Array.isArray(data.records)) throw new Error('Planning unavailable');
    renderRecords(data.records);
    salonAccess.textContent = '';
    salonContent.hidden = false;
  } catch {
    salonAccess.textContent = 'Impossible de charger le planning du salon. Réessaie dans quelques instants.';
  }
}

function renderRecords(entries) {
  const container = document.querySelector('#records');
  const count = document.querySelector('#count');
  container.replaceChildren();
  try {
    const records = [...entries].sort((a,b) => a.day.localeCompare(b.day) || a.start - b.start);
    count.textContent = records.length ? `${records.length} rendez-vous` : 'Aucun rendez-vous pour le moment.';
    if (!records.length) return;
    const table = document.createElement('table');
    table.className = 'reservations';
    table.setAttribute('aria-label', 'Rendez-vous enregistrés');
    const head = table.createTHead().insertRow();
    for (const title of ['Coiffeur', 'Date', 'Horaire']) {
      const cell = element('th', title);
      cell.scope = 'col';
      head.append(cell);
    }
    const body = table.createTBody();
    for (const record of records) {
      const row = body.insertRow();
      for (const text of [stylists.find(person => person.id === record.stylistId)?.name ?? record.stylistId,
        dateLabel.format(new Date(record.day + 'T12:00:00Z')), `${clock(record.start)}–${clock(record.end)}`]) {
        row.insertCell().textContent = text;
      }
    }
    container.append(table);
  } catch {
    count.textContent = 'Impossible de charger le planning du salon.';
  }
}

const importButton = document.querySelector('#import-v0');
const importStatus = document.querySelector('#import-status');
importButton.hidden = false;
importButton.addEventListener('click', async () => {
  importButton.disabled = true;
  try {
    const records = readRecords();
    if (!records.length) {
      importStatus.textContent = 'Aucune réservation locale à importer sur ce navigateur.';
      return;
    }
    let imported = 0;
    let failed = 0;
    for (const record of records) {
      importStatus.textContent = `Import en cours · ${imported + failed + 1}/${records.length}`;
      try {
        const response = await fetch('/api/import-v0', {
          method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(record)
        });
        const result = await response.json();
        if (!response.ok || result.ok !== true) throw new Error('Import refusé');
        imported += 1;
      } catch {
        failed += 1;
      }
    }
    if (imported) await loadSalon();
    importStatus.textContent = `${imported} réservation(s) synchronisée(s) avec Airtable. ${failed ? `${failed} en échec. Tu peux relancer l’import.` : ''}`;
  } catch {
    importStatus.textContent = 'Impossible de lire les réservations de ce navigateur.';
  } finally {
    importButton.disabled = false;
  }
});

loadSalon();
