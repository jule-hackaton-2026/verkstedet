"""Verktøyene nissene i verkstedet har. Et verktøy er en definisjon (det
modellen ser) og en kjør-funksjon (det som faktisk skjer).
"kjør": None betyr stub, og da sendes verktøyet ikke til modellen.
"""

import json
from pathlib import Path

DATA = Path(__file__).resolve().parent.parent / "data"


def _les(fil):
    return json.loads((DATA / fil).read_text(encoding="utf-8"))


def _les_brev(id=None):
    brev = _les("brev.json")
    if id is None:
        return [{k: b[k] for k in ("id", "fra", "alder", "sted", "mottatt")} for b in brev]
    funnet = next((b for b in brev if b["id"] == int(id)), None)
    if funnet is None:
        raise ValueError(f"Fant ikke brev {id}. Gyldige: {', '.join(str(b['id']) for b in brev)}")
    return funnet


les_brev = {
    "definisjon": {
        "name": "les_brev",
        "description": (
            "Leser brev til nissen. Uten id: en liste over alle brevene med avsender og dato. "
            "Med id: hele brevet, med avsender, alder, sted og teksten."
        ),
        "input_schema": {
            "type": "object",
            "properties": {"id": {"type": "number", "description": "Brevets nummer."}},
        },
    },
    "kjør": _les_brev,
}


def _sjekk_lager(vare):
    søk = str(vare or "").lower().strip()
    if not søk:
        raise ValueError('Tom vare. Send f.eks. {"vare": "sykkel"}.')
    treff = [v for v in _les("lager.json") if søk in v["vare"].lower() or v["vare"].lower() in søk]
    return treff or f"Ingen vare på lageret matcher «{vare}». Prøv et kortere ord."


sjekk_lager = {
    "definisjon": {
        "name": "sjekk_lager",
        "description": (
            "Slår opp en vare på lageret til nisseverkstedet og gir antall og eventuell merknad. "
            "Søker på deler av navnet, så «sykkel» gir alle syklene."
        ),
        "input_schema": {
            "type": "object",
            "properties": {"vare": {"type": "string", "description": "Varen, f.eks. «sykkel» eller «tøykatt»."}},
            "required": ["vare"],
        },
    },
    "kjør": _sjekk_lager,
}


def _sjekk_listen(navn, sted=None):
    treff = [
        b
        for b in _les("snill-listen.json")
        if b["navn"].lower() == str(navn or "").lower() and (not sted or b["sted"].lower() == str(sted).lower())
    ]
    return treff or f"{navn}{f' fra {sted}' if sted else ''} står ikke på listen."


sjekk_listen = {
    "definisjon": {
        "name": "sjekk_listen",
        "description": (
            "Slår opp et barn på snill-listen og gir status (snill, slem eller sjekkes to ganger) og eventuelt notat. "
            "Flere barn kan ha samme navn, så send med stedet hvis du vet det."
        ),
        "input_schema": {
            "type": "object",
            "properties": {
                "navn": {"type": "string", "description": "Fornavnet til barnet."},
                "sted": {"type": "string", "description": "Hvor barnet bor, hvis du vet det."},
            },
            "required": ["navn"],
        },
    },
    "kjør": _sjekk_listen,
}
