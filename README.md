# 🎅 Verkstedet

Her tester du oppsettet før hackatonet. Ingen oppgaver, bare et lite nisseverksted som virker: verksmesteren leser et brev til nissen, gir jobben til to nisser og setter sammen en pakkeliste.

Oppgavene kommer når hackatonet starter, i egne repoer med akkurat det samme oppsettet. Virker dette, virker de.

## Kom i gang

```bash
cp .env.example .env        # lim inn API-nøkkelen du har fått av arrangørene
```

Velg Node, Python, Java, Kotlin eller Go. Alle gjør det samme, med samme navn på alt.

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

```bash
cd java                             # eller cd kotlin, med de samme kommandoene
./gradlew sjekk                     # gradlew.bat på Windows
./gradlew run
./gradlew run --args="Brev nummer 4 har kommet. Hva kan vi pakke?"
```

```bash
cd go
go run ./sjekk                      # ett kort kall: virker nøkkelen og modellen?
go run .
go run . "Brev nummer 4 har kommet. Hva kan vi pakke?"
```

Du trenger Node 20.12 eller nyere, Python 3.10 eller nyere, JDK 21 eller nyere for Java og Kotlin, eller Go 1.24 eller nyere. Gradle trenger du ikke: `./gradlew` laster det ned første gang, så kjør sjekken med god tid. Sier sjekken noe annet enn ✓, ta det med arrangørene før oppgavene slippes. Har du ikke fått nøkkelen ennå, sier sjekken bare at den mangler, og da vet du at resten virker.

## Hva skjer når du kjører det

```
🎅 verksmesteren → les_brev {"id":2}
🎅 verksmesteren → spor_lagernissen {"oppdrag":"Sjekk disse ønskene mot lageret: ..."}
  📦 lagernissen 📨 Sjekk disse ønskene mot lageret: ...
  📦 lagernissen → sjekk_lager {"vare":"drone"}
🎅 verksmesteren → spor_listenissen {"oppdrag":"Sjekk om Jonas og Ida fra Granli ..."}
  📜 listenissen → sjekk_listen {"navn":"Jonas","sted":"Granli"}
🎅 verksmesteren Pakkeliste for Jonas: ...
```

Hver nisse har sin farge og sitt innrykk. Det er overleveringene du skal vise i demoen.

## Hendelsesloggen

Agentløkken skriver hver hendelse fra siste kjøring til `logg/verksted.js`, én linje per hendelse:
hvem som starter, tenker (med tokens), bruker et verktøy, gir en nisse et oppdrag og får svar. Bruk den
hvis dere vil lage noe eget, eller la den ligge. Formatet:

```js
verksted({"n":4,"ms":5,"type":"oppdrag","agent":"verksmesteren","til":"lagernissen","verktoy":"spor_lagernissen","tekst":"..."});
```

Typene er `start`, `tenker`, `verktoy`, `oppdrag`, `svar` og `ferdig`. `VERKSTED_LOGG=0` i `.env` slår den av.

## Hva ligger her

```
.env                    nøkkelen din, felles for alle språkene (lag den fra .env.example)
data/                   brev, lager og snill-listen (JSON)
node/src/agent.js       agentløkken: spør modellen, kjør verktøy, gjenta
node/src/nisse.js       nisse(): gjør en agent om til et verktøy for en annen agent
node/src/verksted.js    verksmesteren og nissene: system-prompter og hvem som har hvilke verktøy
node/src/verktoy.js     verktøyene nissene bruker på dataene
node/src/sjekk.js       npm run sjekk
python/                 det samme i Python: agent.py, nisse.py, verksted.py, verktoy.py, sjekk.py
java/                   det samme i Java, i src/main/java/nisseverksted/ (Verksted, Verktoyene, Agent, Nisse ...)
kotlin/                 det samme i Kotlin, i src/main/kotlin/nisseverksted/
go/                     det samme i Go: verksted.go, verktoyene.go, og agent/ med løkken og Nisse()
video/                  tale-fra-srt.mjs: syntetisk tale på demovideoen fra en SRT-fil
logg/verksted.js        hendelsene fra siste kjøring (ikke i git)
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

```java
static final Oppsett lagernissen = new Oppsett(
        "lagernissen",
        "📦",
        "Du er lagernissen. Du sjekker ønsker mot lageret ...",
        List.of(sjekkLager));

nisse("spor_lagernissen", "Sjekker ønskene mot lageret. Gi den ønskene ordrett.", lagernissen)
```

```kotlin
val lagernissen = Oppsett(
    navn = "lagernissen",
    ikon = "📦",
    system = "Du er lagernissen. Du sjekker ønsker mot lageret ...",
    verktøy = listOf(sjekkLager),
)

nisse("spor_lagernissen", "Sjekker ønskene mot lageret. Gi den ønskene ordrett.", lagernissen)
```

```go
var lagernissen = agent.Oppsett{
	Navn:    "lagernissen",
	Ikon:    "📦",
	System:  "Du er lagernissen. Du sjekker ønsker mot lageret ...",
	Verktoy: []agent.Verktoy{sjekkLager},
}

agent.Nisse("spor_lagernissen", "Sjekker ønskene mot lageret. Gi den ønskene ordrett.", lagernissen)
```

Nissen kjører sin egen løkke med egne verktøy og gir tekst tilbake. Den har ikke hørt noe av det verksmesteren vet. Alt den trenger, må stå i oppdraget.

## Tale på demovideoen

Snakk selv mens dere tar opp, det er raskest og best. Vil dere heller ha syntetisk
stemme, skriv en SRT-fil med det som skal sies og når, og legg talen på med:

```bash
node video/tale-fra-srt.mjs demo.mp4 tekst.srt
```

Hver tekstlinje leses opp når den starter, og tekstingen blir med i videoen. Er en
linje for lang til plassen før neste starter, leses den litt raskere, og verktøyet
sier fra hvis den må kortes ned. Se `video/eksempel.srt`.

- Standardstemmen er `Nora (Enhanced)` (Mac). Prøv også `--stemme "Henrik (Enhanced)"`.
  Mangler stemmen, last den ned under Systeminnstillinger → Tilgjengelighet → Opplest innhold.
- Engelske ord leses dårlig. Skriv dem slik de uttales i `video/uttale.txt`
  («Claude Code = Klåd kåud»). Tekstingen beholder riktig stavemåte.
- Skriv tall og datoer med ord, og hold setningene korte.
- Lyden som alt er i opptaket, dempes til 30 %. `--original 0` fjerner den.
- Krever ffmpeg. Uten Mac, bruk `--motor azure` med en Azure Speech-nøkkel, eller snakk selv.

## Tips

- Prøv å fjerne én nisse fra verksmesterens verktøy og se hva som skjer med svaret.
- Verktøynavn må være ASCII: `spor_lagernissen`, ikke `spør_lagernissen`. Ellers svarer API-et 400.
- Hver agent stopper etter `MAX_ITERASJONER` runder (standard 10). Kan settes i `.env`.
- `.env` committes aldri. Den står allerede i `.gitignore`.
