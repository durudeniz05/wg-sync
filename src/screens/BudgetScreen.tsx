// Budget – verantwortlich: Nazlıcan Dağ (UC-07, FA-09)
// Monatsbudget festlegen; Ausgaben des laufenden Monats und Restbetrag anzeigen.
// Bei Überschreitung wird der Restbetrag rot mit „Budget überschritten“ angezeigt.
import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useApp } from '../state/AppContext';
import { formatEuro, WgSyncFehler } from '../core/model';
import { euroZuCent } from '../core/geld';

const MONATE = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];

export default function BudgetScreen() {
  const { budget, aktualisieren } = useApp();
  const [eingabe, setEingabe] = useState('');
  const [fehler, setFehler] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const heute = new Date();
  const u = budget.uebersicht(heute.getFullYear(), heute.getMonth() + 1);

  function festlegen() {
    setFehler(null); setInfo(null);
    const cent = euroZuCent(eingabe);
    if (cent === null) {
      setFehler('Bitte einen Betrag wie 300 oder 300,50 eingeben.');
      return;
    }
    try {
      budget.budgetFestlegen(cent);
      setEingabe('');
      setInfo(`Monatsbudget auf ${formatEuro(cent)} gesetzt.`);
      aktualisieren();
    } catch (e) {
      setFehler(e instanceof WgSyncFehler ? e.message : 'Speichern fehlgeschlagen.');
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.titel}>Budget {MONATE[heute.getMonth()]} {heute.getFullYear()}</Text>

      <View style={styles.karte}>
        <Zeile label="Monatsbudget" wert={u.budgetCent > 0 ? formatEuro(u.budgetCent) : 'nicht festgelegt'} />
        <Zeile label="Ausgaben" wert={formatEuro(u.ausgabenCent)} />
        <Zeile label="Restbetrag" wert={formatEuro(u.restCent)} rot={u.ueberschritten} />
        {u.ueberschritten && <Text style={styles.warnung}>Budget überschritten</Text>}
      </View>

      {fehler && <View style={styles.fehler}><Text style={styles.fehlerText}>{fehler}</Text></View>}
      {info && <View style={styles.info}><Text style={styles.infoText}>{info}</Text></View>}

      <Text style={styles.abschnitt}>Monatsbudget festlegen</Text>
      <View style={styles.reihe}>
        <TextInput style={[styles.eingabe, styles.flex]} placeholder="z. B. 300,00" keyboardType="decimal-pad"
          value={eingabe} onChangeText={setEingabe} />
        <Text style={styles.detail}>EUR</Text>
        <TouchableOpacity style={styles.knopf} onPress={festlegen}>
          <Text style={styles.knopfText}>Speichern</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

function Zeile({ label, wert, rot }: { label: string; wert: string; rot?: boolean }) {
  return (
    <View style={styles.zeile}>
      <Text style={styles.label}>{label}</Text>
      <Text style={[styles.betrag, rot && styles.rot]}>{wert}</Text>
    </View>
  );
}

// NFA-04: Schrift ≥ 14 sp, Geldbeträge ≥ 16 sp, Tippflächen ≥ 44 dp
const styles = StyleSheet.create({
  container: { padding: 16, paddingBottom: 40 },
  titel: { fontSize: 22, fontWeight: '700', marginBottom: 12 },
  abschnitt: { fontSize: 17, fontWeight: '700', marginTop: 20, marginBottom: 8 },
  karte: { borderWidth: 1, borderColor: '#ddd', borderRadius: 10, padding: 12 },
  zeile: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6 },
  label: { fontSize: 16 },
  betrag: { fontSize: 18, fontWeight: '600' },
  rot: { color: '#B3261E' },
  warnung: { fontSize: 15, color: '#B3261E', fontWeight: '700', textAlign: 'right' },
  reihe: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  flex: { flex: 1 },
  detail: { fontSize: 14, color: '#666' },
  eingabe: { minHeight: 44, borderWidth: 1, borderColor: '#ccc', borderRadius: 8, paddingHorizontal: 10, fontSize: 16 },
  knopf: { minHeight: 44, borderRadius: 8, backgroundColor: '#2B5C8A', justifyContent: 'center', paddingHorizontal: 12 },
  knopfText: { color: '#fff', fontSize: 15, textAlign: 'center', fontWeight: '600' },
  fehler: { backgroundColor: '#FDECEA', borderRadius: 8, padding: 10, marginTop: 12 },
  fehlerText: { fontSize: 15, color: '#B3261E' },
  info: { backgroundColor: '#E8F5E9', borderRadius: 8, padding: 10, marginTop: 12 },
  infoText: { fontSize: 15, color: '#1B5E20' },
});
