// Legger syntetisk tale på en demovideo, styrt av en SRT-fil. Hver tekstlinje
// leses opp når den starter, og tekstingen blir med i videoen.
//
//   node video/tale-fra-srt.mjs demo.mp4 tekst.srt
//   node video/tale-fra-srt.mjs demo.mp4 tekst.srt --stemme "Henrik (Enhanced)" --tempo 165
//   node video/tale-fra-srt.mjs demo.mp4 tekst.srt --motor azure --stemme nb-NO-PernilleNeural
//
// Valg:
//   --motor say|azure      say er standard (Mac). azure trenger AZURE_SPEECH_KEY og AZURE_SPEECH_REGION
//   --stemme <navn>        say: "Nora (Enhanced)" (standard) eller "Henrik (Enhanced)". azure: nb-NO-PernilleNeural, nb-NO-FinnNeural, nb-NO-IselinNeural
//   --tempo <ord/min>      bare say, standard 170
//   --uttale <fil>         linjer som «Claude Code = Klåd kåud». Standard: video/uttale.txt hvis den finnes
//   --original <0–1>       volumet på lyden som alt er i videoen, standard 0.3 (0 fjerner den)
//   --ut <fil>             standard: <video>-med-tale.mp4
//
// Krever Node 20.12+ og ffmpeg. Ingen pakker å installere.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, extname, join } from 'node:path';

const [video, srt, ...resten] = process.argv.slice(2);
if (!video || !srt) {
  console.error('Bruk: node video/tale-fra-srt.mjs <video> <srt> [--stemme …] [--tempo …] [--motor say|azure] [--uttale fil] [--original 0.3] [--ut fil]');
  process.exit(1);
}
const valg = {};
for (let i = 0; i < resten.length; i += 2) valg[resten[i].replace(/^--/, '')] = resten[i + 1];
const motor = valg.motor || 'say';
const stemme = valg.stemme || (motor === 'azure' ? 'nb-NO-PernilleNeural' : 'Nora (Enhanced)');
const tempo = Number(valg.tempo || 170);
const original = Number(valg.original ?? 0.3);
const ut = valg.ut || join(dirname(video), `${basename(video, extname(video))}-med-tale.mp4`);
const MAKS_FART = 1.25; // raskere enn dette blir tale uforståelig

try {
  process.loadEnvFile(join(import.meta.dirname, '..', '.env'));
} catch {
  // Ingen .env. Da brukes miljøet.
}

// ─── SRT ───

function tid(t) {
  const [h, m, s] = t.trim().replace(',', '.').split(':');
  return Number(h) * 3600 + Number(m) * 60 + Number(s);
}

const linjer = readFileSync(srt, 'utf8')
  .replace(/\r/g, '')
  .split(/\n\s*\n/)
  .map((blokk) => blokk.trim().split('\n'))
  .filter((b) => b.length >= 2 && b.some((l) => l.includes('-->')))
  .map((b) => {
    const i = b.findIndex((l) => l.includes('-->'));
    const [fra, til] = b[i].split('-->');
    return { start: tid(fra), slutt: tid(til), tekst: b.slice(i + 1).join(' ').replace(/<[^>]+>/g, '').trim() };
  })
  .filter((l) => l.tekst);
if (!linjer.length) throw new Error(`Fant ingen tekstlinjer i ${srt}.`);

// Uttale: talen leser høyre side, tekstingen beholder venstre.
const uttaleFil = valg.uttale || join(import.meta.dirname, 'uttale.txt');
const uttale = existsSync(uttaleFil)
  ? readFileSync(uttaleFil, 'utf8').split('\n').filter((l) => l.includes('=') && !l.trim().startsWith('#'))
      .map((l) => l.split('=').map((d) => d.trim()))
  : [];
const somUttalt = (t) => uttale.reduce((s, [ord, lyd]) => s.replaceAll(ord, lyd), t);

// ─── Tale ───

const varighet = (fil) => Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration',
  '-of', 'default=nw=1:nk=1', fil]).toString().trim());

async function lagTale(tekst, fil) {
  if (motor === 'say') {
    execFileSync('say', ['-v', stemme, '-r', String(tempo), '-o', fil, tekst]);
    return;
  }
  if (motor === 'azure') {
    const { AZURE_SPEECH_KEY: nokkel, AZURE_SPEECH_REGION: region } = process.env;
    if (!nokkel || !region) throw new Error('Mangler AZURE_SPEECH_KEY eller AZURE_SPEECH_REGION i .env.');
    const vask = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const svar = await fetch(`https://${region}.tts.speech.microsoft.com/cognitiveservices/v1`, {
      method: 'POST',
      headers: {
        'Ocp-Apim-Subscription-Key': nokkel,
        'Content-Type': 'application/ssml+xml',
        'X-Microsoft-OutputFormat': 'riff-24khz-16bit-mono-pcm',
      },
      body: `<speak version="1.0" xml:lang="nb-NO"><voice name="${vask(stemme)}">${vask(tekst)}</voice></speak>`,
    });
    if (!svar.ok) throw new Error(`Azure svarte ${svar.status}: ${(await svar.text()).slice(0, 200)}`);
    writeFileSync(fil, Buffer.from(await svar.arrayBuffer()));
    return;
  }
  throw new Error(`Ukjent motor «${motor}». Bruk say eller azure.`);
}

const arbeid = mkdtempSync(join(tmpdir(), 'tale-fra-srt-'));
try {
  const deler = [];
  for (const [i, l] of linjer.entries()) {
    const fil = join(arbeid, `${i}.${motor === 'say' ? 'aiff' : 'wav'}`);
    await lagTale(somUttalt(l.tekst), fil);
    const lengde = varighet(fil);
    const plass = Math.max(0.5, (linjer[i + 1]?.start ?? Infinity) - l.start); // til neste linje starter
    let fart = 1;
    if (lengde > plass) {
      fart = Math.min(MAKS_FART, lengde / plass);
      const varsel = fart >= MAKS_FART ? ` Fortsatt ${(lengde / fart - plass).toFixed(1)} s for lang: kort ned teksten.` : '';
      console.log(`  ⚠ linje ${i + 1} (${l.tekst.slice(0, 40)}…) tar ${lengde.toFixed(1)} s, plass til ${plass.toFixed(1)} s. Leses ${Math.round((fart - 1) * 100)} % raskere.${varsel}`);
    }
    deler.push({ fil, start: l.start, fart });
    console.log(`  ${String(i + 1).padStart(2)}  ${l.start.toFixed(1).padStart(6)} s  ${l.tekst.slice(0, 60)}`);
  }

  // ─── Montering ───
  const harLyd = execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'a', '-show_entries', 'stream=index',
    '-of', 'csv=p=0', video]).toString().trim() !== '';
  const args = ['-y', '-i', video];
  for (const d of deler) args.push('-i', d.fil);
  args.push('-i', srt);
  const mono = 'aresample=48000,aformat=channel_layouts=stereo';
  const f = deler.map((d, i) =>
    `[${i + 1}:a]${mono}${d.fart > 1 ? `,atempo=${d.fart.toFixed(3)}` : ''},adelay=${Math.round(d.start * 1000)}:all=1[t${i}]`);
  const tale = deler.map((_, i) => `[t${i}]`).join('');
  if (harLyd && original > 0) {
    f.push(`[0:a]${mono},volume=${original}[orig]`);
    f.push(`${tale}[orig]amix=inputs=${deler.length + 1}:normalize=0:duration=longest,apad[a]`);
  } else {
    f.push(`${tale}amix=inputs=${deler.length}:normalize=0:duration=longest,apad[a]`);
  }
  // H.264 kopieres som det er. Annet (f.eks. VP9 fra .webm) kodes om, så mp4-filen spiller overalt.
  const kodek = execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=codec_name',
    '-of', 'csv=p=0', video]).toString().trim();
  const bilde = kodek === 'h264' ? ['-c:v', 'copy'] : ['-c:v', 'libx264', '-crf', '20', '-preset', 'medium', '-pix_fmt', 'yuv420p'];
  // Videoen bestemmer lengden. Talen fylles ut med stillhet (apad) og kuttes der
  // videoen slutter, også om siste tekstlinje slutter tidligere.
  const lengde = varighet(video).toFixed(3);
  args.push('-filter_complex', f.join(';'), '-map', '0:v', '-map', '[a]', '-map', `${deler.length + 1}:s`,
    ...bilde, '-c:a', 'aac', '-b:a', '192k', '-c:s', 'mov_text', '-metadata:s:s:0', 'language=nor',
    '-t', lengde, ut);
  execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', ...args], { stdio: 'inherit' });
  console.log(`Ferdig: ${ut} (${linjer.length} linjer, stemme ${stemme})`);
} finally {
  rmSync(arbeid, { recursive: true, force: true });
}
