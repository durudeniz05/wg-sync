// FirestoreRepository – verantwortlich: Nazlım Dinçer (NFA-02, NFA-03, NFA-06)
// Implementiert das Interface WgRepository mit Cloud Firestore.
// TODO (Nazlım Dinçer):
//  - Firebase-Projekt anlegen, Konfiguration in firebaseConfig.ts eintragen
//  - Paket installieren:  npx expo install firebase
//  - Idee: Daten werden in einem lokalen Zwischenspeicher gehalten, der über
//    onSnapshot-Listener aktuell bleibt (Synchronisation ≤ 5 s, NFA-02).
//    Schreiben: in den Zwischenspeicher UND per setDoc nach Firestore.
//  - In src/state/AppContext.tsx das Demo-Repository durch dieses Repository ersetzen
//  - Security Rules in firestore.rules + Test (MS2-Feedback)
export {};
