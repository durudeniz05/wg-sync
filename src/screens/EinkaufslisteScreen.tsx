// Einkaufsliste – verantwortlich: Nazlıcan Dağ (UC-03, FA-05)
// Offene Artikel anzeigen, hinzufügen, ändern und als gekauft abhaken.
// Die Regeln (Name nicht leer, Menge 1–99) prüft der EinkaufslisteService (src/core).
// Abhaken erzeugt bewusst keine Ausgabe.
import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useApp } from '../state/AppContext';
import { WgSyncFehler } from '../core/model';

export default function EinkaufslisteScreen() {
  const { repo, einkauf, aktuellesMitglied, aktualisieren } = useApp();
  const [name, setName] = useState('');
  const [menge, setMenge] = useState('1');
  const [bearbeitetId, setBearbeitetId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editMenge, setEditMenge] = useState('');
  const [fehler, setFehler] = useState<string | null>(null);

  if (!aktuellesMitglied) return null;
  const ich = aktuellesMitglied;
  const name_ = (id: string) => repo.ladeWg().mitglieder.find(m => m.id === id)?.name ?? '?';
  const offen = einkauf.offeneArtikel().sort((a, b) => a.name.localeCompare(b.name));

  // Führt eine Aktion aus und zeigt Fehler aus der Kernlogik an
  function ausfuehren(aktion: () => void) {
    setFehler(null);
    try {
      aktion();
      aktualisieren();
    } catch (e) {
      setFehler(e instanceof WgSyncFehler ? e.message : 'Speichern fehlgeschlagen.');
    }
  }

  const hinzufuegen = () => ausfuehren(() => {
    einkauf.hinzufuegen(name, Number(menge), ich.id);
    setName('');
    setMenge('1');
  });

  const bearbeitenStarten = (id: string, n: string, m: number) => {
    setBearbeitetId(id); setEditName(n); setEditMenge(String(m)); setFehler(null);
  };

  const speichern = () => ausfuehren(() => {
    einkauf.aendern(bearbeitetId!, editName, Number(editMenge));
    setBearbeitetId(null);
  });

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.titel}>Einkaufsliste</Text>
      {fehler && <View style={styles.fehler}><Text style={styles.fehlerText}>{fehler}</Text></View>}

      <View style={styles.reihe}>
        <TextInput style={[styles.eingabe, styles.flex]} placeholder="Artikel, z. B. Milch" value={name} onChangeText={setName} />
        <TextInput style={[styles.eingabe, styles.zahl]} keyboardType="number-pad" value={menge} onChangeText={setMenge} />
        <TouchableOpacity style={styles.knopf} onPress={hinzufuegen}>
          <Text style={styles.knopfText}>+</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.abschnitt}>Noch zu kaufen ({offen.length})</Text>
      {offen.length === 0 && <Text style={styles.leer}>Alles eingekauft 🎉</Text>}
      {offen.map(a => bearbeitetId === a.id ? (
        <View key={a.id} style={styles.reihe}>
          <TextInput style={[styles.eingabe, styles.flex]} value={editName} onChangeText={setEditName} />
          <TextInput style={[styles.eingabe, styles.zahl]} keyboardType="number-pad" value={editMenge} onChangeText={setEditMenge} />
          <TouchableOpacity style={styles.knopf} onPress={speichern}>
            <Text style={styles.knopfText}>OK</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View key={a.id} style={styles.zeile}>
          <TouchableOpacity style={styles.flex} onPress={() => bearbeitenStarten(a.id, a.name, a.menge)}>
            <Text style={styles.artikel}>{a.menge} × {a.name}</Text>
            <Text style={styles.detail}>von {name_(a.hinzugefuegtVon)} · antippen zum Ändern</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.knopf} onPress={() => ausfuehren(() => einkauf.abhaken(a.id))}>
            <Text style={styles.knopfText}>Gekauft</Text>
          </TouchableOpacity>
        </View>
      ))}
    </ScrollView>
  );
}

// NFA-04: Schrift ≥ 14 sp, Tippflächen ≥ 44 dp
const styles = StyleSheet.create({
  container: { padding: 16, paddingBottom: 40 },
  titel: { fontSize: 22, fontWeight: '700', marginBottom: 12 },
  abschnitt: { fontSize: 17, fontWeight: '700', marginTop: 20, marginBottom: 8 },
  leer: { fontSize: 14, color: '#888' },
  reihe: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  zeile: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#eee', gap: 8 },
  flex: { flex: 1 },
  artikel: { fontSize: 16 },
  detail: { fontSize: 14, color: '#666' },
  eingabe: { minHeight: 44, borderWidth: 1, borderColor: '#ccc', borderRadius: 8, paddingHorizontal: 10, fontSize: 16 },
  zahl: { width: 56, textAlign: 'center' },
  knopf: { minHeight: 44, minWidth: 44, borderRadius: 8, backgroundColor: '#2B5C8A', justifyContent: 'center', paddingHorizontal: 12 },
  knopfText: { color: '#fff', fontSize: 15, textAlign: 'center', fontWeight: '600' },
  fehler: { backgroundColor: '#FDECEA', borderRadius: 8, padding: 10, marginBottom: 8 },
  fehlerText: { fontSize: 15, color: '#B3261E' },
});
