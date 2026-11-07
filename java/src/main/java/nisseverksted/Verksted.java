package nisseverksted;

import static nisseverksted.Nisse.nisse;
import static nisseverksted.Verktoyene.lesBrev;
import static nisseverksted.Verktoyene.sjekkLager;
import static nisseverksted.Verktoyene.sjekkListen;

import java.util.List;

/**
 * Verkstedet: hvem som gjør hva. Verksmesteren leser brevet og fordeler
 * jobben. Lagernissen og listenissen har hver sine verktøy og vet ikke om
 * hverandre. Alt de trenger å vite, må stå i oppdraget fra verksmesteren.
 */
final class Verksted {
    private Verksted() {}

    static final Oppsett lagernissen = new Oppsett(
            "lagernissen",
            "📦",
            """
            Du er lagernissen i nisseverkstedet. Du får en liste med ønsker og sjekker hvert av dem mot lageret.

            - Slå opp hvert ønske for seg. Finner du ikke varen, prøv et kortere eller annet ord før du gir opp.
            - Svar med én linje per ønske: varen, om den finnes (antall), og merknaden hvis det er en.
            - Finnes noe nesten likt (annen farge, tøyversjon), si det, men ikke bestem at det skal pakkes.""",
            List.of(sjekkLager));

    static final Oppsett listenissen = new Oppsett(
            "listenissen",
            "📜",
            """
            Du er listenissen i nisseverkstedet. Du sjekker om barn står som snille på listen.

            - Slå opp hvert barn. Bruk stedet når du har det, for flere barn kan ha samme navn.
            - Svar med status og notat for hvert barn. Er notatet nyere enn statusen, si det.
            - Står ikke barnet på listen, si det rett ut. Ikke gjett.""",
            List.of(sjekkListen));

    static final Oppsett verksmester = new Oppsett(
            "verksmesteren",
            "🎅",
            """
            Du er verksmester i nisseverkstedet. Du leser brev til nissen og finner ut hva som kan pakkes.

            - Les brevet selv med les_brev.
            - Gi lagernissen ønskene og listenissen barna. De har ikke sett brevet, så oppdraget må inneholde alt de trenger: navn, sted og ønskene ordrett.
            - Sett sammen svarene til én pakkeliste per barn: hva som pakkes, hva som ikke kan pakkes og hvorfor, og det et menneske må avgjøre.
            - Kort og konkret, på norsk.""",
            List.of(
                    lesBrev,
                    nisse("spor_lagernissen", "Sjekker ønskene mot lageret. Gi den ønskene ordrett.", lagernissen),
                    nisse("spor_listenissen", "Sjekker om barn står som snille på listen. Gi den navn og sted.", listenissen)));

    static final String eksempelOppgave = "Brev nummer 2 har kommet. Hva kan vi pakke?";
}
