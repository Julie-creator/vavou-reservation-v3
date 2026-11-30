import { timingSafeEqual, createHash } from 'node:crypto';
const digest = s => createHash('sha256').update(s).digest();
export default async function handler(req,res){
 res.setHeader('Cache-Control','no-store');
 if(req.method!=='GET') return res.status(405).json({ok:false});
 const password=process.env.GERANTE_PASSWORD, url=process.env.MAKE_READ_URL;
 if(!password || password.length<16 || !url) return res.status(503).json({error:'Configuration serveur manquante'});
 const expected='Basic '+Buffer.from('gerante:'+password).toString('base64');
 if(!timingSafeEqual(digest(req.headers.authorization||''),digest(expected))) {res.setHeader('WWW-Authenticate','Basic realm="VAVOU", charset="UTF-8"');return res.status(401).json({error:'Accès réservé'});}
 try {const upstream=await fetch(url,{signal:AbortSignal.timeout(15000)});if(!upstream.ok) throw Error();const data=await upstream.json();if(!Array.isArray(data.records)||data.offset) throw Error();return res.status(200).json({records:data.records.map(r=>({id:r.id,fields:r.fields||{}}))});}catch{return res.status(502).json({error:'Lecture Make indisponible ou incomplète'});}
}
