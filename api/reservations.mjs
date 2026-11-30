const services = new Map([["Couleur racine","recWkMsO82UJCe7Cb"],["Brushing","reccuXYRRYpG1eCVL"],["Coupe femme","reclsBowoVGckmKfK"],["Balayage","reco5kmCOpjVWG2PY"],["Coupe barbe","recsZGzGzv0DO21kY"],["Coupe homme","recuVF6wmNmWE70aY"],["Coupe + barbe","reczTP3X26aZafVtW"]]);
const stylists = {
  'coupe-1':'rec8aq0erbLoakXoI', 'coupe-2':'rec7v0j9pC2FBqhYR',
  'couleur-1':'recdFykPLMiy94bgh', 'couleur-2':'rec2P5sZDZwK8yI4X',
  barbier:'recx1QYJO83KuRoSI', cyril:'recRgG0AaxMIgXfR8'
};
const parisZone = new Intl.DateTimeFormat('fr-FR', {timeZone:'Europe/Paris',timeZoneName:'longOffset'});

function timestamp(day, minute) {
  const time = [Math.floor(minute / 60), minute % 60].map(value => String(value).padStart(2,'0')).join(':');
  const local = `${day}T${time}:00`;
  const offset = parisZone.formatToParts(new Date(local + 'Z')).find(part => part.type === 'timeZoneName').value.slice(3);
  return `${local}${offset}`;
}

function payload(record, mode) {
  if (!record || !/^VAV-[A-F0-9]{8}$/.test(record.reference) ||
      !/^\d{4}-\d{2}-\d{2}$/.test(record.day) || !Number.isFinite(Date.parse(record.day)) ||
      !Number.isInteger(record.start) || !Number.isInteger(record.end) ||
      record.start < 540 || record.end > 1140 || record.end <= record.start ||
      !Number.isFinite(record.price) || record.price < 0 ||
      typeof record.name !== 'string' || !record.name.trim() || record.name.length > 100 ||
      typeof record.phone !== 'string' || record.phone.length > 30 ||
      typeof record.email !== 'string' || !/^[^\s@]+@[^\s@]+$/.test(record.email) || record.email.length > 160 ||
      !Object.hasOwn(stylists, record.stylistId) || !services.has(record.serviceName)) return null;
  return {
    mode, reference:record.reference, client:record.name, telephone:record.phone, email:record.email,
    prestation:services.get(record.serviceName), coiffeur:stylists[record.stylistId],
    debut:timestamp(record.day,record.start), fin:timestamp(record.day,record.end),
    duree:record.end-record.start, tarif:record.price
  };
}

const stylistByRecord = new Map(Object.entries(stylists).map(([key, value]) => [value, key]));
const parisClock = new Intl.DateTimeFormat('sv-SE', {
  timeZone:'Europe/Paris', year:'numeric', month:'2-digit', day:'2-digit',
  hour:'2-digit', minute:'2-digit', hourCycle:'h23'
});

async function readPlanning(env) {
  const upstream = await fetch(env.MAKE_READ_URL, {signal:AbortSignal.timeout(15000)});
  if (!upstream.ok) throw new Error('Planning unavailable');
  const data = await upstream.json();
  if (!Array.isArray(data.records) || data.offset) throw new Error('Incomplete planning');
  return data.records.flatMap(({fields}) => {
    const date = new Date(fields?.['Date et heure']);
    const minutes = fields?.['Durée (min)'];
    if (!Number.isFinite(date.getTime()) || !Number.isFinite(minutes) || minutes <= 0) {
      throw new Error('Invalid planning entry');
    }
    const [day, time] = parisClock.format(date).split(' ');
    const [hours, fraction] = time.split(':').map(Number);
    const start = hours * 60 + fraction;
    return (fields.Coiffeur ?? []).map(id => stylistByRecord.get(id))
      .filter(Boolean).map(stylistId => ({day, start, end:start + minutes, stylistId}));
  });
}


const catalogue = [
  { id:'coupe-femme', name:'Coupe femme', minutes:45, price:42, teams:['coupe'] },
  { id:'coupe-homme', name:'Coupe homme', minutes:30, price:28, teams:['coupe','barbe'] },
  { id:'brushing', name:'Brushing', minutes:30, price:25, teams:['coupe'] },
  { id:'racine', name:'Couleur racine', minutes:75, price:55, teams:['couleur'], longHair:true },
  { id:'balayage', name:'Balayage', minutes:150, price:95, teams:['couleur'], longHair:true },
  { id:'barbe', name:'Coupe barbe', minutes:20, price:18, teams:['barbe'] },
  { id:'coupe-barbe', name:'Coupe + barbe', minutes:45, price:40, teams:['barbe'] }
];

const teams = {
  'coupe-1': 'coupe', 'coupe-2': 'coupe',
  'couleur-1': 'couleur', 'couleur-2': 'couleur',
  barbier: 'barbe', cyril: 'barbe',
};

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const respond = (status, ok = false) => res.status(status).json({ ok });
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return respond(405);
  }

  const allowedOrigins = new Set([
    'https://vavou-reservation-nine.vercel.app',
    'https://vavou-reservation-v3.vercel.app',
    process.env.VERCEL_URL && 'https://' + process.env.VERCEL_URL,
    process.env.VERCEL_PROJECT_PRODUCTION_URL && 'https://' + process.env.VERCEL_PROJECT_PRODUCTION_URL,
  ]);
  if (!req.headers.origin || !allowedOrigins.has(req.headers.origin)) {
    return respond(403);
  }

  if (req.headers['content-type']?.split(';')[0].trim() !== 'application/json') {
    return respond(415);
  }

  const { MAKE_READ_URL, MAKE_WRITE_URL } = process.env;
  if (!MAKE_READ_URL || !MAKE_WRITE_URL) return respond(503);

  let record;
  try {
    const raw = typeof req.body === 'string' ? req.body : JSON.stringify(req.body);
    if (!raw) return respond(400);
    if (Buffer.byteLength(raw) > 4096) return respond(413);
    record = JSON.parse(raw);
  } catch {
    return respond(400);
  }

  const data = payload(record, 'reservation-v1');
  if (!data) return respond(422);
  const service = catalogue.find(item => item.name === record.serviceName);
  const date = new Date(record.day + 'T00:00:00Z');
  const weekday = date.getUTCDay();
  const [today, currentTime] = parisClock.format(new Date()).split(' ');
  const [hour, minute] = currentTime.split(':').map(Number);
  if (!service || date.toISOString().slice(0, 10) !== record.day ||
      weekday < 2 || record.day < today ||
      (record.day === today && record.start <= hour * 60 + minute) ||
      record.start % 15 !== 0 || record.end - record.start !== service.minutes ||
      !service.teams.includes(teams[record.stylistId]) ||
      (record.price !== service.price && !(service.longHair && record.price === service.price + 10))) {
    return respond(422);
  }

  try {
    const plan = await readPlanning({ MAKE_READ_URL });
    if (plan.some(slot => slot.stylistId === record.stylistId && slot.day === record.day &&
      slot.start < record.end && record.start < slot.end)) return respond(409);

    const upstream = await fetch(MAKE_WRITE_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
      signal: AbortSignal.timeout(30_000),
    });
    if (!upstream.ok || (await upstream.text()).trim() !== 'VAVOU_IMPORTED') {
      return respond(502);
    }
    return respond(200, true);
  } catch {
    return respond(502);
  }
}
