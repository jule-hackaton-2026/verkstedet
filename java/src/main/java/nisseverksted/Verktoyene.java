package nisseverksted;

import java.nio.file.Path;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/**
 * Verktøyene nissene i verkstedet har. Et verktøy er en definisjon (det
 * modellen ser) og en kjør-funksjon (det som faktisk skjer).
 * kjør = null betyr stub, og da sendes verktøyet ikke til modellen.
 */
final class Verktoyene {
    private Verktoyene() {}

    static final Path DATA = Miljo.ROT.resolve("data");

    private static List<Map<String, Object>> les(String fil) {
        return Json.les(DATA.resolve(fil));
    }

    static final Verktoy lesBrev = new Verktoy(
            "les_brev",
            "Leser brev til nissen. Uten id: en liste over alle brevene med avsender og dato. "
                    + "Med id: hele brevet, med avsender, alder, sted og teksten.",
            """
            {
              "type": "object",
              "properties": {
                "id": { "type": "number", "description": "Brevets nummer." }
              }
            }""",
            inn -> {
                List<Map<String, Object>> brev = les("brev.json");
                Double id = inn.tall("id");
                if (id == null) {
                    return brev.stream()
                            .map(b -> Json.obj("id", b.get("id"), "fra", b.get("fra"), "alder", b.get("alder"), "sted", b.get("sted"), "mottatt", b.get("mottatt")))
                            .toList();
                }
                return brev.stream()
                        .filter(b -> Json.tall(b.get("id")) == id)
                        .findFirst()
                        .orElseThrow(() -> new IllegalArgumentException("Fant ikke brev " + inn.tekst("id") + ". Gyldige: "
                                + String.join(", ", brev.stream().map(b -> String.valueOf(b.get("id"))).toList())));
            });

    static final Verktoy sjekkLager = new Verktoy(
            "sjekk_lager",
            "Slår opp en vare på lageret til nisseverkstedet og gir antall og eventuell merknad. "
                    + "Søker på deler av navnet, så «sykkel» gir alle syklene.",
            """
            {
              "type": "object",
              "properties": {
                "vare": { "type": "string", "description": "Varen, f.eks. «sykkel» eller «tøykatt»." }
              },
              "required": ["vare"]
            }""",
            inn -> {
                String vare = inn.tekst("vare", "");
                String søk = vare.toLowerCase(Locale.ROOT).strip();
                if (søk.isEmpty()) throw new IllegalArgumentException("Tom vare. Send f.eks. {\"vare\": \"sykkel\"}.");
                List<Map<String, Object>> treff = les("lager.json").stream()
                        .filter(v -> {
                            String navn = ((String) v.get("vare")).toLowerCase(Locale.ROOT);
                            return navn.contains(søk) || søk.contains(navn);
                        })
                        .toList();
                return treff.isEmpty() ? "Ingen vare på lageret matcher «" + vare + "». Prøv et kortere ord." : treff;
            });

    static final Verktoy sjekkListen = new Verktoy(
            "sjekk_listen",
            "Slår opp et barn på snill-listen og gir status (snill, slem eller sjekkes to ganger) og eventuelt notat. "
                    + "Flere barn kan ha samme navn, så send med stedet hvis du vet det.",
            """
            {
              "type": "object",
              "properties": {
                "navn": { "type": "string", "description": "Fornavnet til barnet." },
                "sted": { "type": "string", "description": "Hvor barnet bor, hvis du vet det." }
              },
              "required": ["navn"]
            }""",
            inn -> {
                String navn = inn.tekst("navn", "");
                String sted = inn.tekst("sted");
                List<Map<String, Object>> treff = les("snill-listen.json").stream()
                        .filter(b -> ((String) b.get("navn")).equalsIgnoreCase(navn)
                                && (sted == null || sted.isEmpty() || ((String) b.get("sted")).equalsIgnoreCase(sted)))
                        .toList();
                return treff.isEmpty() ? navn + (sted != null && !sted.isEmpty() ? " fra " + sted : "") + " står ikke på listen." : treff;
            });
}
