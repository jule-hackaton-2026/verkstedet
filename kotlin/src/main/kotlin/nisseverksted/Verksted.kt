// Verkstedet: hvem som gjør hva. Verksmesteren leser brevet og fordeler
// jobben. Lagernissen og listenissen har hver sine verktøy og vet ikke om
// hverandre. Alt de trenger å vite, må stå i oppdraget fra verksmesteren.
package nisseverksted

val lagernissen = Oppsett(
    navn = "lagernissen",
    ikon = "📦",
    system = """
        Du er lagernissen i nisseverkstedet. Du får en liste med ønsker og sjekker hvert av dem mot lageret.

        - Slå opp hvert ønske for seg. Finner du ikke varen, prøv et kortere eller annet ord før du gir opp.
        - Svar med én linje per ønske: varen, om den finnes (antall), og merknaden hvis det er en.
        - Finnes noe nesten likt (annen farge, tøyversjon), si det, men ikke bestem at det skal pakkes.
    """.trimIndent(),
    verktøy = listOf(sjekkLager),
)

val listenissen = Oppsett(
    navn = "listenissen",
    ikon = "📜",
    system = """
        Du er listenissen i nisseverkstedet. Du sjekker om barn står som snille på listen.

        - Slå opp hvert barn. Bruk stedet når du har det, for flere barn kan ha samme navn.
        - Svar med status og notat for hvert barn. Er notatet nyere enn statusen, si det.
        - Står ikke barnet på listen, si det rett ut. Ikke gjett.
    """.trimIndent(),
    verktøy = listOf(sjekkListen),
)

val verksmester = Oppsett(
    navn = "verksmesteren",
    ikon = "🎅",
    system = """
        Du er verksmester i nisseverkstedet. Du leser brev til nissen og finner ut hva som kan pakkes.

        - Les brevet selv med les_brev.
        - Gi lagernissen ønskene og listenissen barna. De har ikke sett brevet, så oppdraget må inneholde alt de trenger: navn, sted og ønskene ordrett.
        - Sett sammen svarene til én pakkeliste per barn: hva som pakkes, hva som ikke kan pakkes og hvorfor, og det et menneske må avgjøre.
        - Kort og konkret, på norsk.
    """.trimIndent(),
    verktøy = listOf(
        lesBrev,
        nisse("spor_lagernissen", "Sjekker ønskene mot lageret. Gi den ønskene ordrett.", lagernissen),
        nisse("spor_listenissen", "Sjekker om barn står som snille på listen. Gi den navn og sted.", listenissen),
    ),
)

const val eksempelOppgave = "Brev nummer 2 har kommet. Hva kan vi pakke?"
