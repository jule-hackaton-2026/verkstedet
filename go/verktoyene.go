// Verktøyene nissene i verkstedet har. Et verktøy er en definisjon (det
// modellen ser) og en kjør-funksjon (det som faktisk skjer).
// Kjor == nil betyr stub, og da sendes verktøyet ikke til modellen.
package main

import (
	"context"
	"fmt"
	"path/filepath"
	"strings"

	"nisseverksted/agent"
)

var data = filepath.Join(agent.Rot, "data")

func les(fil string) ([]*agent.Obj, error) { return agent.LesListe(filepath.Join(data, fil)) }

var lesBrev = agent.Verktoy{
	Navn: "les_brev",
	Beskrivelse: "Leser brev til nissen. Uten id: en liste over alle brevene med avsender og dato. " +
		"Med id: hele brevet, med avsender, alder, sted og teksten.",
	Skjema: `{
  "type": "object",
  "properties": {
    "id": { "type": "number", "description": "Brevets nummer." }
  }
}`,
	Kjor: func(ctx context.Context, inn agent.Inndata) (any, error) {
		brev, err := les("brev.json")
		if err != nil {
			return nil, err
		}
		id, finnes := inn.Tall("id")
		if !finnes {
			liste := []*agent.Obj{}
			for _, b := range brev {
				liste = append(liste, agent.NyObj("id", b.Hent("id"), "fra", b.Hent("fra"), "alder", b.Hent("alder"), "sted", b.Hent("sted"), "mottatt", b.Hent("mottatt")))
			}
			return liste, nil
		}
		var gyldige []string
		for _, b := range brev {
			if agent.Tall(b.Hent("id")) == id {
				return b, nil
			}
			gyldige = append(gyldige, agent.Kompakt(b.Hent("id")))
		}
		return nil, fmt.Errorf("Fant ikke brev %s. Gyldige: %s", inn.Tekst("id"), strings.Join(gyldige, ", "))
	},
}

var sjekkLager = agent.Verktoy{
	Navn: "sjekk_lager",
	Beskrivelse: "Slår opp en vare på lageret til nisseverkstedet og gir antall og eventuell merknad. " +
		"Søker på deler av navnet, så «sykkel» gir alle syklene.",
	Skjema: `{
  "type": "object",
  "properties": {
    "vare": { "type": "string", "description": "Varen, f.eks. «sykkel» eller «tøykatt»." }
  },
  "required": ["vare"]
}`,
	Kjor: func(ctx context.Context, inn agent.Inndata) (any, error) {
		vare := inn.Tekst("vare")
		søk := strings.TrimSpace(strings.ToLower(vare))
		if søk == "" {
			return nil, fmt.Errorf(`Tom vare. Send f.eks. {"vare": "sykkel"}.`)
		}
		lager, err := les("lager.json")
		if err != nil {
			return nil, err
		}
		treff := []*agent.Obj{}
		for _, v := range lager {
			navn := strings.ToLower(v.Tekst("vare"))
			if strings.Contains(navn, søk) || strings.Contains(søk, navn) {
				treff = append(treff, v)
			}
		}
		if len(treff) == 0 {
			return fmt.Sprintf("Ingen vare på lageret matcher «%s». Prøv et kortere ord.", vare), nil
		}
		return treff, nil
	},
}

var sjekkListen = agent.Verktoy{
	Navn: "sjekk_listen",
	Beskrivelse: "Slår opp et barn på snill-listen og gir status (snill, slem eller sjekkes to ganger) og eventuelt notat. " +
		"Flere barn kan ha samme navn, så send med stedet hvis du vet det.",
	Skjema: `{
  "type": "object",
  "properties": {
    "navn": { "type": "string", "description": "Fornavnet til barnet." },
    "sted": { "type": "string", "description": "Hvor barnet bor, hvis du vet det." }
  },
  "required": ["navn"]
}`,
	Kjor: func(ctx context.Context, inn agent.Inndata) (any, error) {
		navn, sted := inn.Tekst("navn"), inn.Tekst("sted")
		listen, err := les("snill-listen.json")
		if err != nil {
			return nil, err
		}
		treff := []*agent.Obj{}
		for _, b := range listen {
			if strings.EqualFold(b.Tekst("navn"), navn) && (sted == "" || strings.EqualFold(b.Tekst("sted"), sted)) {
				treff = append(treff, b)
			}
		}
		if len(treff) == 0 {
			fra := ""
			if sted != "" {
				fra = " fra " + sted
			}
			return navn + fra + " står ikke på listen.", nil
		}
		return treff, nil
	},
}
