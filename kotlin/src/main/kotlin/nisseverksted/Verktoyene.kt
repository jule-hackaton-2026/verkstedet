// Verktøyene nissene i verkstedet har. Et verktøy er en definisjon (det
// modellen ser) og en kjør-funksjon (det som faktisk skjer).
// kjør = null betyr stub, og da sendes verktøyet ikke til modellen.
package nisseverksted

val DATA = Miljo.ROT.resolve("data")

private fun les(fil: String): List<Map<String, Any?>> = Json.les(DATA.resolve(fil))

val lesBrev = Verktoy(
    navn = "les_brev",
    beskrivelse = "Leser brev til nissen. Uten id: en liste over alle brevene med avsender og dato. " +
        "Med id: hele brevet, med avsender, alder, sted og teksten.",
    skjema = """
    {
      "type": "object",
      "properties": {
        "id": { "type": "number", "description": "Brevets nummer." }
      }
    }""",
) { inn ->
    val brev = les("brev.json")
    val id = inn.tall("id") ?: return@Verktoy brev.map {
        mapOf("id" to it["id"], "fra" to it["fra"], "alder" to it["alder"], "sted" to it["sted"], "mottatt" to it["mottatt"])
    }
    brev.find { it["id"].somTall() == id }
        ?: throw IllegalArgumentException("Fant ikke brev ${inn.tekst("id")}. Gyldige: ${brev.joinToString(", ") { it["id"].toString() }}")
}

val sjekkLager = Verktoy(
    navn = "sjekk_lager",
    beskrivelse = "Slår opp en vare på lageret til nisseverkstedet og gir antall og eventuell merknad. " +
        "Søker på deler av navnet, så «sykkel» gir alle syklene.",
    skjema = """
    {
      "type": "object",
      "properties": {
        "vare": { "type": "string", "description": "Varen, f.eks. «sykkel» eller «tøykatt»." }
      },
      "required": ["vare"]
    }""",
) { inn ->
    val vare = inn.tekst("vare") ?: ""
    val søk = vare.lowercase().trim()
    if (søk.isEmpty()) throw IllegalArgumentException("""Tom vare. Send f.eks. {"vare": "sykkel"}.""")
    val treff = les("lager.json").filter {
        val navn = (it["vare"] as String).lowercase()
        søk in navn || navn in søk
    }
    treff.ifEmpty { "Ingen vare på lageret matcher «$vare». Prøv et kortere ord." }
}

val sjekkListen = Verktoy(
    navn = "sjekk_listen",
    beskrivelse = "Slår opp et barn på snill-listen og gir status (snill, slem eller sjekkes to ganger) og eventuelt notat. " +
        "Flere barn kan ha samme navn, så send med stedet hvis du vet det.",
    skjema = """
    {
      "type": "object",
      "properties": {
        "navn": { "type": "string", "description": "Fornavnet til barnet." },
        "sted": { "type": "string", "description": "Hvor barnet bor, hvis du vet det." }
      },
      "required": ["navn"]
    }""",
) { inn ->
    val navn = inn.tekst("navn") ?: ""
    val sted = inn.tekst("sted")
    val treff = les("snill-listen.json").filter {
        (it["navn"] as String).equals(navn, ignoreCase = true) &&
            (sted.isNullOrEmpty() || (it["sted"] as String).equals(sted, ignoreCase = true))
    }
    treff.ifEmpty { "$navn${if (!sted.isNullOrEmpty()) " fra $sted" else ""} står ikke på listen." }
}
