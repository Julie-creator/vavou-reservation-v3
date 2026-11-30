const stylistByRecord = new Map([
  ['rec8aq0erbLoakXoI', 'coupe-1'],
  ['rec7v0j9pC2FBqhYR', 'coupe-2'],
  ['recdFykPLMiy94bgh', 'couleur-1'],
  ['rec2P5sZDZwK8yI4X', 'couleur-2'],
  ['recx1QYJO83KuRoSI', 'barbier'],
  ['recRgG0AaxMIgXfR8', 'cyril'],
]);

const parisClock = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Europe/Paris',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ ok: false });
  }

  const webhookUrl = process.env.MAKE_READ_URL;
  if (!webhookUrl) {
    return res.status(503).json({ ok: false });
  }

  let stage = 'webhook';
  try {
    const upstream = await fetch(webhookUrl, {
      signal: AbortSignal.timeout(15_000),
    });

    if (!upstream.ok) {
      console.warn('[planning] Make HTTP status:', upstream.status);
      return res.status(502).json({ ok: false });
    }

    stage = 'json';
    const data = await upstream.json();
    if (!Array.isArray(data?.records) || data.offset) {
      console.warn('[planning] Unexpected Make response:', data?.offset ? 'paginated' : 'missing records');
      return res.status(502).json({ ok: false });
    }

    stage = 'records';
    const records = data.records.flatMap(({ fields }) => {
      const date = new Date(fields?.['Date et heure']);
      const duration = fields?.['Durée (min)'];

      if (!Number.isFinite(date.getTime()) ||
          !Number.isFinite(duration) || duration <= 0) {
        stage = !Number.isFinite(date.getTime()) ? 'invalid date' : 'invalid duration';
        throw new Error('Réservation invalide');
      }

      const [day, time] = parisClock.format(date).split(' ');
      const [hour, minute] = time.split(':').map(Number);
      const start = hour * 60 + minute;

      return (fields.Coiffeur ?? [])
        .map(id => stylistByRecord.get(id))
        .filter(Boolean)
        .map(stylistId => ({ day, start, end: start + duration, stylistId }));
    });

    // Succès uniquement : Vercel garde cette réponse 20 s, pour limiter les appels à Make.
    // Les erreurs restent en 'no-store'. La vérification à la réservation reste en temps réel.
    res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=20, stale-while-revalidate=10');
    return res.status(200).json({ records });
  } catch {
    console.warn('[planning] Failed stage:', stage);
    return res.status(502).json({ ok: false });
  }
}
