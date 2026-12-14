// Firebase-Konfiguration – verantwortlich: Nazlım Dinçer
// Werte aus der Firebase-Konsole kopieren: Projekteinstellungen → Allgemein → Meine Apps → Web-App.
// Diese Werte sind nicht geheim (sie stehen in jeder Web-App). Niemals Service-Account-Schlüssel hier eintragen!
// Solange projectId leer ist, startet die App mit Demo-Daten ohne Firebase.
export const firebaseConfig = {
  apiKey: 'AIzaSyBQweeQ7xj7p7neqYbGTLojMSSsem7uyx8',
  authDomain: 'wg-sync-2e292.firebaseapp.com',
  projectId: 'wg-sync-2e292',
  storageBucket: 'wg-sync-2e292.firebasestorage.app',
  messagingSenderId: '621383391049',
  appId: '1:621383391049:web:13cfd395288289a4246c98',
};

/** Die App verwaltet bewusst genau eine WG (Vereinfachung, siehe Produktumfang). */
export const WG_ID = 'wg-sync-demo';

export const firebaseAktiv = firebaseConfig.projectId !== '';
