// Putzplan – verantwortlich: Duru Deniz Küçükoğlu (UC-02, FA-03/FA-04)
// TODO (Duru Deniz Küçükoğlu):
//  - eigene und alle Putzaufgaben anzeigen (putzplan.offeneAufgabenVon)
//  - Aufgabe abhaken (putzplan.erledigen) und Fehlermeldungen anzeigen
//  - Hinweis auf morgen fällige Aufgaben (erinnerung.putzErinnerungen)
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useApp } from '../state/AppContext';

export default function PutzplanScreen() {
  const { aktuellesMitglied } = useApp();
  return (
    <View style={styles.container}>
      <Text style={styles.titel}>Putzplan</Text>
      <Text style={styles.text}>Angemeldet als: {aktuellesMitglied?.name}</Text>
      <Text style={styles.hinweis}>Wird umgesetzt von Duru Deniz Küçükoğlu (UC-02, FA-03/FA-04).</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  titel: { fontSize: 22, fontWeight: '700', marginBottom: 12 },
  text: { fontSize: 16, marginBottom: 8 },
  hinweis: { fontSize: 14, color: '#888' },
});
