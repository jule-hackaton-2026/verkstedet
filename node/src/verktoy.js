// Verktøyene nissene i verkstedet har. Et verktøy er en definisjon (det
// modellen ser) og en kjør-funksjon (det som faktisk skjer).
// kjør: null betyr stub, og da sendes verktøyet ikke til modellen.
import fs from 'node:fs';
import path from 'node:path';

const DATA = path.join(import.meta.dirname, '..', '..', 'data');
const les = (fil) => JSON.parse(fs.readFileSync(path.join(DATA, fil), 'utf8'));

export const lesBrev = {
  definisjon: {
    name: 'les_brev',
    description:
      'Leser brev til nissen. Uten id: en liste over alle brevene med avsender og dato. ' +
      'Med id: hele brevet, med avsender, alder, sted og teksten.',
    input_schema: {
      type: 'object',
      properties: { id: { type: 'number', description: 'Brevets nummer.' } },
    },
  },
  kjør: async ({ id } = {}) => {
    const brev = les('brev.json');
    if (id === undefined) return brev.map(({ id, fra, alder, sted, mottatt }) => ({ id, fra, alder, sted, mottatt }));
    const funnet = brev.find((b) => b.id === Number(id));
    if (!funnet) throw new Error(`Fant ikke brev ${id}. Gyldige: ${brev.map((b) => b.id).join(', ')}`);
    return funnet;
  },
};

export const sjekkLager = {
  definisjon: {
    name: 'sjekk_lager',
    description:
      'Slår opp en vare på lageret til nisseverkstedet og gir antall og eventuell merknad. ' +
      'Søker på deler av navnet, så «sykkel» gir alle syklene.',
    input_schema: {
      type: 'object',
      properties: { vare: { type: 'string', description: 'Varen, f.eks. «sykkel» eller «tøykatt».' } },
      required: ['vare'],
    },
  },
  kjør: async ({ vare }) => {
    const sok = String(vare ?? '').toLowerCase().trim();
    if (!sok) throw new Error('Tom vare. Send f.eks. {"vare": "sykkel"}.');
    const treff = les('lager.json').filter((v) => v.vare.toLowerCase().includes(sok) || sok.includes(v.vare.toLowerCase()));
    return treff.length ? treff : `Ingen vare på lageret matcher «${vare}». Prøv et kortere ord.`;
  },
};

export const sjekkListen = {
  definisjon: {
    name: 'sjekk_listen',
    description:
      'Slår opp et barn på snill-listen og gir status (snill, slem eller sjekkes to ganger) og eventuelt notat. ' +
      'Flere barn kan ha samme navn, så send med stedet hvis du vet det.',
    input_schema: {
      type: 'object',
      properties: {
        navn: { type: 'string', description: 'Fornavnet til barnet.' },
        sted: { type: 'string', description: 'Hvor barnet bor, hvis du vet det.' },
      },
      required: ['navn'],
    },
  },
  kjør: async ({ navn, sted }) => {
    const treff = les('snill-listen.json').filter(
      (b) => b.navn.toLowerCase() === String(navn ?? '').toLowerCase() && (!sted || b.sted.toLowerCase() === String(sted).toLowerCase()),
    );
    return treff.length ? treff : `${navn}${sted ? ` fra ${sted}` : ''} står ikke på listen.`;
  },
};
