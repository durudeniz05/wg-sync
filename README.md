# WG-Sync

Smartphone-App für studentische Wohngemeinschaften: rotierender Putzplan, gemeinsame
Einkaufsliste, Kostenaufteilung mit Salden und Monatsbudget.

Projekt im Kurs **INF303 Software Engineering Projekt** (Wintersemester 2026/2027,
Türkisch-Deutsche Universität), Betreuer: Dr.-Ing. Thomas Wilde.

## Team

| Name | Verantwortung |
|---|---|
| Nursu Emsen | Profil auswählen, WG einrichten (UC-01, UC-06) |
| Duru Deniz Küçükoğlu | Putzplan (UC-02), Repository-Verwaltung |
| Nazlıcan Dağ | Einkaufsliste (UC-03), Budget (UC-07) |
| Nazlım Dinçer | Firestore-Anbindung, Security Rules |
| Tuğba Matbu | Finanzen (UC-04, UC-05) |

## Installation

Voraussetzungen: [Node.js](https://nodejs.org) (Version 20 oder neuer) und Git.
Zum Ausprobieren auf dem Smartphone: die App **Expo Go** (Android/iOS).

```bash
git clone <URL dieses Repositorys>
cd wg-sync
npm install
```

## Starten

```bash
npx expo start
```

Danach den angezeigten QR-Code mit **Expo Go** (Android) bzw. der Kamera-App (iOS)
scannen. Smartphone und Computer müssen im selben WLAN sein.

Die App startet mit einer Demo-WG (Anna, Ben, Can), damit alle Funktionen sofort
ausprobiert werden können.

## Tests

```bash
npm test               # Unit-Tests der Kernlogik (Jest)
npx jest --coverage    # mit Code Coverage
npm run typecheck      # TypeScript-Prüfung
```

## Projektstruktur

```
App.tsx                  Einstieg, Navigation (Tab-Leiste)
src/core/                Kernlogik: Modell, Services, Repository-Interface
src/state/               App-Zustand (Services, ausgewähltes Profil), Demo-Daten
src/screens/             Bildschirme (Profil, Putzplan, Einkaufsliste, Finanzen, Budget)
src/data/                Firestore-Anbindung
tests/                   Unit-Tests der Kernlogik
firestore.rules          Firestore Security Rules
```

Die Geschäftsregeln (Rotation im Putzplan, centgenaue Kostenaufteilung, Validierung,
Erinnerungszeitpunkte) liegen ausschließlich in `src/core/services.ts` und sind
unabhängig von Oberfläche und Datenbank getestet.

## Hilfsmittel

Bei der Entwicklung wurde Claude (KI-Assistent von Anthropic) als Programmierassistent
eingesetzt.
