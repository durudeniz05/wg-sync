// Einkaufsliste – verantwortlich: Nazlıcan Dağ (UC-03, FA-05)
// TODO (Nazlıcan Dağ):
//  - offene Artikel anzeigen (einkauf.offeneArtikel)
//  - Artikel hinzufügen / ändern / abhaken, Fehler bei leerem Namen anzeigen
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useApp } from '../state/AppContext';

export default function EinkaufslisteScreen() {
  const { aktuellesMitglied } = useApp();
  return (
    <View style={styles.container}>
      <Text style={styles.titel}>Einkaufsliste</Text>
      <Text style={styles.text}>Angemeldet als: {aktuellesMitglied?.name}</Text>
      <Text style={styles.hinweis}>Wird umgesetzt von Nazlıcan Dağ (UC-03, FA-05).</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  titel: { fontSize: 22, fontWeight: '700', marginBottom: 12 },
  text: { fontSize: 16, marginBottom: 8 },
  hinweis: { fontSize: 14, color: '#888' },
});
