// Budget – verantwortlich: Nazlıcan Dağ (UC-07, FA-09)
// TODO (Nazlıcan Dağ):
//  - Monatsbudget festlegen (budget.budgetFestlegen)
//  - Ausgaben und Restbetrag anzeigen, rot bei Überschreitung (budget.uebersicht)
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useApp } from '../state/AppContext';

export default function BudgetScreen() {
  const { aktuellesMitglied } = useApp();
  return (
    <View style={styles.container}>
      <Text style={styles.titel}>Budget</Text>
      <Text style={styles.text}>Angemeldet als: {aktuellesMitglied?.name}</Text>
      <Text style={styles.hinweis}>Wird umgesetzt von Nazlıcan Dağ (UC-07, FA-09).</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  titel: { fontSize: 22, fontWeight: '700', marginBottom: 12 },
  text: { fontSize: 16, marginBottom: 8 },
  hinweis: { fontSize: 14, color: '#888' },
});
