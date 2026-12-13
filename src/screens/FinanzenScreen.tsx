// Finanzen – verantwortlich: Tuğba Matbu (UC-04, UC-05, FA-06–FA-08)
// TODO (Tuğba Matbu):
//  - Ausgabe erfassen (finanz.ausgabeErfassen) mit Auswahl der Beteiligten
//  - Salden und offene Forderungen anzeigen (finanz.salden, finanz.offeneForderungen)
//  - Zahlung als erledigt markieren (finanz.zahlungErledigen)
//  - Hinweis auf offene Zahlungen (erinnerung.zahlungsErinnerungen)
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useApp } from '../state/AppContext';

export default function FinanzenScreen() {
  const { aktuellesMitglied } = useApp();
  return (
    <View style={styles.container}>
      <Text style={styles.titel}>Finanzen</Text>
      <Text style={styles.text}>Angemeldet als: {aktuellesMitglied?.name}</Text>
      <Text style={styles.hinweis}>Wird umgesetzt von Tuğba Matbu (UC-04, UC-05, FA-06–FA-08).</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  titel: { fontSize: 22, fontWeight: '700', marginBottom: 12 },
  text: { fontSize: 16, marginBottom: 8 },
  hinweis: { fontSize: 14, color: '#888' },
});
