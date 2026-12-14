# Testprotokoll: Firestore Security Rules (NFA-06)

Durchführung im **Rules Playground** der Firebase-Konsole
(Firestore Database → Regeln → „Rules Playground“). Für „angemeldet“ den Schalter
**Authenticated** einschalten (Anbieter: Anonymous).

| ID | Simulation | Pfad | Angemeldet | Daten (bei create/update) | Erwartet | Ergebnis |
|---|---|---|---|---|---|---|
| SR-01 | get | `wgs/wg-sync-demo` | nein | – | abgelehnt | abgelehnt ✅ |
| SR-02 | get | `wgs/wg-sync-demo` | ja | – | erlaubt | erlaubt ✅ |
| SR-03 | get | `andere/irgendwas` | ja | – | abgelehnt | abgelehnt ✅ |
| SR-04 | create | `wgs/wg-sync-demo/ausgaben/t1` | ja | `{"betragCent": 3000, "beteiligteIds": ["m-1"]}` | erlaubt | erlaubt ✅ |
| SR-05 | create | `wgs/wg-sync-demo/ausgaben/t2` | ja | `{"betragCent": -500, "beteiligteIds": ["m-1"]}` | abgelehnt | abgelehnt ✅ |
| SR-06 | create | `wgs/wg-sync-demo/ausgaben/t3` | ja | `{"betragCent": 1000001, "beteiligteIds": ["m-1"]}` | abgelehnt | abgelehnt ✅ |
| SR-07 | create | `wgs/wg-sync-demo/artikel/t4` | ja | `{"name": "", "menge": 1}` | abgelehnt | abgelehnt ✅ |
| SR-08 | create | `wgs/wg-sync-demo/artikel/t5` | ja | `{"name": "Milch", "menge": 2}` | erlaubt | erlaubt ✅ |
| SR-09 | create | `wgs/wg-sync-demo/putzaufgaben/t6` | ja | `{"titel": "Bad", "intervallTage": 0}` | abgelehnt | abgelehnt ✅ |
| SR-10 | delete | `wgs/wg-sync-demo/ausgaben/t1` | ja | – | abgelehnt | abgelehnt ✅ |

**Durchgeführt am 15.12.2026** von Nazlım Dinçer im Rules Playground (Projekt `wg-sync-2e292`).
Ergebnis: **10 von 10 Tests bestanden** – alle Ergebnisse entsprechen der Erwartung.
Zahlenfelder wurden als `int64` eingegeben. Screenshots SR-01 bis SR-10 liegen im Bericht (Kapitel 9).
