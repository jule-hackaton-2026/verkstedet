# 🎅 Verkstedet

Her tester du oppsettet før julehackatonet. Ingen oppgaver, bare et lite nisseverksted som virker: verksmesteren leser et brev til nissen, gir jobben til to nisser og setter sammen en pakkeliste.

Oppgavene kommer kl. 16:15 i egne repoer, med akkurat det samme oppsettet. Virker dette, virker de.

## Kom i gang

```bash
cp .env.example .env        # lim inn API-nøkkelen fra Nisserådet
```

Velg Node eller Python. Begge gjør det samme, med samme navn på alt.

```bash
cd node
npm install
npm run sjekk               # ett kort kall: virker nøkkelen og modellen?
npm start                   # kjører eksempelet
npm start -- "Brev nummer 4 har kommet. Hva kan vi pakke?"
```

```bash
cd python
pip install -r requirements.txt     # eller hopp over og bruk uv run
python -m sjekk                     # uv run python -m sjekk
python main.py                      # uv run main.py
python main.py "Brev nummer 4 har kommet. Hva kan vi pakke?"
```

Du trenger Node 20.12 eller nyere, eller Python 3.10 eller nyere. Sier sjekken noe annet enn ✓, ta det med lokasjonsverten før 16:15.

## Hva skjer når du kjører det

```
🎅 verksmesteren → les_brev {"id":2}
🎅 verksmesteren → spor_lagernissen {"oppdrag":"Sjekk disse ønskene mot lageret: ..."}
  📦 lagernissen 📨 Sjekk disse ønskene mot lageret: ...
  📦 lagernissen → sjekk_lager {"vare":"drone"}
🎅 verksmesteren → spor_listenissen {"oppdrag":"Sjekk om Jonas og Ida fra Granli ..."}
  📜 listenissen → sjekk_lista {"navn":"Jonas","sted":"Granli"}
🎅 verksmesteren Pakkeliste for Jonas: ...
```

Hver nisse har sin farge og sitt innrykk. Det er overleveringene du skal vise i demoen.

## Hva ligger her

```
.env                    nøkkelen din, felles for node/ og python/ (lag den fra .env.example)
data/                   brev, lager og snill-lista (JSON)
node/src/agent.js       agentløkken: spør modellen, kjør verktøy, gjenta
node/src/nisse.js       nisse(): gjør en agent om til et verktøy for en annen agent
node/src/verksted.js    verksmesteren og nissene: system-prompter og hvem som har hvilke verktøy
node/src/verktoy.js     verktøyene nissene bruker på dataene
node/src/sjekk.js       npm run sjekk
python/                 det samme i Python: agent.py, nisse.py, verksted.py, verktoy.py, sjekk.py
```

## En nisse er bare et verktøy

```js
const lagernissen = {
  navn: 'lagernissen',
  ikon: '📦',
  system: 'Du er lagernissen. Du sjekker ønsker mot lageret ...',
  verktøy: [sjekkLager],
};

// For verksmesteren er nissen et verktøy som tar ett argument: oppdraget.
nisse('spor_lagernissen', 'Sjekker ønskene mot lageret. Gi den ønskene ordrett.', lagernissen);
```

```python
nisse("spor_lagernissen", "Sjekker ønskene mot lageret. Gi den ønskene ordrett.", **lagernissen)
```

Nissen kjører sin egen løkke med egne verktøy og gir tekst tilbake. Den har ikke hørt noe av det verksmesteren vet. Alt den trenger, må stå i oppdraget.

## Tips

- Prøv å fjerne én nisse fra verksmesterens verktøy og se hva som skjer med svaret.
- Verktøynavn må være ASCII: `spor_lagernissen`, ikke `spør_lagernissen`. Ellers svarer API-et 400.
- Hver agent stopper etter `MAX_ITERASJONER` runder (standard 10). Kan settes i `.env`.
- `.env` committes aldri. Den står allerede i `.gitignore`.
