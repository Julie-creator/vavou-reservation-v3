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

function isSalonManager(request, env) {
  const signedIn = request.headers.get('oai-authenticated-user-id');
  const email = request.headers.get('oai-authenticated-user-email')?.trim().toLowerCase();
  return Boolean(signedIn && email && email === env.SALON_MANAGER_EMAIL?.trim().toLowerCase());
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const respond = (body,status) => Response.json(body,{status,headers:{'Cache-Control':'no-store'}});
    const managerPlanning = url.pathname === '/api/salon/planning';
    if (managerPlanning || url.pathname === '/api/planning') {
      if (request.method !== 'GET') return respond({ok:false},405);
      if (managerPlanning && !isSalonManager(request, env)) return respond({ok:false},403);
      try {
        return respond({records:await readPlanning(env)},200);
      } catch {
        return respond({ok:false},502);
      }
    }
    const importing = url.pathname === '/api/import-v0';
    if (importing || url.pathname === '/api/reservations') {
      if (request.method !== 'POST') return respond({ok:false},405);
      if (!request.headers.get('oai-authenticated-user-id') || request.headers.get('origin') !== url.origin) return respond({ok:false},403);
      if (importing && !isSalonManager(request, env)) return respond({ok:false},403);
      if (!env.MAKE_WRITE_URL) return respond({ok:false},503);
      try {
        const raw = await request.text();
        if (raw.length > 4096) return respond({ok:false},413);
        const record = JSON.parse(raw);
        const data = payload(record, importing ? 'import-v0' : 'reservation-v1');
        if (!data) return respond({ok:false},422);
        if (!importing) {
          const plan = await readPlanning(env);
          if (plan.some(slot => slot.stylistId === record.stylistId && slot.day === record.day &&
            slot.start < record.end && record.start < slot.end)) return respond({ok:false},409);
        }
        const upstream = await fetch(env.MAKE_WRITE_URL, {
          method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(30000)
        });
        if (!upstream.ok || (await upstream.text()).trim() !== 'VAVOU_IMPORTED') return respond({ok:false},502);
        return respond({ok:true},200);
      } catch {
        return respond({ok:false},502);
      }
    }
    const assetPath = url.pathname === '/espace-gerante' ? '/salon.html' : url.pathname;
    const managerAsset = ['/salon.html','/salon.mjs'].includes(assetPath);
    if (managerAsset && !isSalonManager(request, env)) {
      return new Response('Cet espace est réservé à la gérante.', {
        status:403, headers:{'Cache-Control':'no-store','Content-Type':'text/plain; charset=utf-8'}
      });
    }
    const asset = Object.hasOwn(assets,assetPath) ? assets[assetPath] : null;
    if (!asset || !['GET','HEAD'].includes(request.method)) return new Response('Introuvable',{status:404});
    return new Response(request.method === 'HEAD' ? null : Uint8Array.from(atob(asset.data),ch=>ch.charCodeAt(0)),{
      headers:{'Content-Type':asset.type,'Cache-Control':managerAsset ? 'private, no-store' : 'no-cache'}
    });
  }
};
