export const stylists = [
  { id:'coupe-1', name:'Thyfanie · Coupe & Brushing', team:'coupe' },
  { id:'coupe-2', name:'Cladhia · Coupe & Brushing', team:'coupe' },
  { id:'couleur-1', name:'Romane · Couleur & Technique', team:'couleur' },
  { id:'couleur-2', name:'Cyndhi · Couleur & Technique', team:'couleur' },
  { id:'barbier', name:'Vincent · Barbier', team:'barbe' },
  { id:'cyril', name:'Cyril · Barbier', team:'barbe' }
];
export const dateLabel = new Intl.DateTimeFormat('fr-FR', {dateStyle:'full', timeZone:'UTC'});
export const clock = minutes => `${String(Math.floor(minutes / 60)).padStart(2,'0')}:${String(minutes % 60).padStart(2,'0')}`;
