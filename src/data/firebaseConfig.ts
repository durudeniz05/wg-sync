// Firebase-Konfiguration – verantwortlich: Nazlım Dinçer
// Werte aus der Firebase-Konsole kopieren: Projekteinstellungen → Allgemein → Meine Apps → Web-App.
// Diese Werte sind nicht geheim (sie stehen in jeder Web-App). Niemals Service-Account-Schlüssel hier eintragen!
// Solange projectId leer ist, startet die App mit Demo-Daten ohne Firebase.
export const firebaseConfig = {
  apiKey: '',
  authDomain: '',
  projectId: '',
  storageBucket: '',
  messagingSenderId: '',
  appId: '',
};

/** Die App verwaltet bewusst genau eine WG (Vereinfachung, siehe Produktumfang). */
export const WG_ID = 'wg-sync-demo';

export const firebaseAktiv = firebaseConfig.projectId !== '';
