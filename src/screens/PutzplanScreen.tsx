// Putzplan – verantwortlich: Duru Deniz Küçükoğlu (UC-02, FA-03, FA-04, FA-10)
// Zeigt die eigenen und alle offenen Putzaufgaben, erlaubt das Abhaken (mit Rotation)
// und das Anlegen neuer Aufgaben. Alle Regeln liegen im PutzplanService (src/core).
import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useApp } from '../state/AppContext';
import { WgSyncFehler } from '../core/model';

const datum = (d: Date) => d.toLocaleDateString('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit' });

export default function PutzplanScreen() {
  const { repo, putzplan, erinnerung, aktuellesMitglied, aktualisieren } = useApp();
  const [titel, setTitel] = useState('');
  const [intervall, setIntervall] = useState('7');
  const [fehler, setFehler] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  if (!aktuellesMitglied) return null;
  const ich = aktuellesMitglied;
  const name = (id: string) => repo.ladeWg().mitglieder.find(m => m.id === id)?.name ?? '?';
  const nachDatum = <T extends { faelligAm: Date }>(a: T, b: T) => a.faelligAm.getTime() - b.faelligAm.getTime();

  const meine = putzplan.offeneAufgabenVon(ich.id).sort(nachDatum);
  const alle = repo.putzaufgaben().filter(a => !a.erledigt).sort(nachDatum);

  // FA-10 (vereinfacht): Hinweis in der App statt Push-Benachrichtigung,
  // sobald der Erinnerungszeitpunkt (Vortag 18:00 Uhr) erreicht ist.
  const jetzt = new Date();
  const hinweise = erinnerung.putzErinnerungen()
    .filter(e => e.mitgliedId === ich.id && e.zeitpunkt.getTime() <= jetzt.getTime());

  // UC-02: Aufgabe erledigen → nächstes Mitglied wird zuständig
  function erledigen(aufgabeId: string) {
    setFehler(null);
    try {
      const naechste = putzplan.erledigen(aufgabeId, ich.id, new Date());
      setInfo(`Erledigt! Nächste: ${name(naechste.zustaendigId)}, fällig am ${datum(naechste.faelligAm)}.`);
      aktualisieren();
    } catch (e) {
      setInfo(null);
      setFehler(e instanceof WgSyncFehler ? e.message : 'Speichern fehlgeschlagen. Die Aufgabe bleibt offen.');
    }
  }

  // FA-03: neue wiederkehrende Aufgabe anlegen (zuerst zuständig: ich, fällig: morgen)
  function anlegen() {
    setFehler(null);
    try {
      const morgen = new Date();
      morgen.setDate(morgen.getDate() + 1);
      putzplan.aufgabeAnlegen(titel, Number(intervall), ich.id, morgen);
      setTitel('');
      setInfo('Aufgabe angelegt.');
      aktualisieren();
    } catch (e) {
      setInfo(null);
      setFehler(e instanceof WgSyncFehler ? e.message : 'Speichern fehlgeschlagen.');
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.titel}>Putzplan</Text>

      {hinweise.map((h, i) => (
        <View key={i} style={styles.hinweis}><Text style={styles.hinweisText}>🔔 {h.text}</Text></View>
      ))}
      {fehler && <View style={styles.fehler}><Text style={styles.fehlerText}>{fehler}</Text></View>}
      {info && <View style={styles.info}><Text style={styles.infoText}>{info}</Text></View>}

      <Text style={styles.abschnitt}>Meine Aufgaben</Text>
      {meine.length === 0 && <Text style={styles.leer}>Keine offenen Aufgaben 🎉</Text>}
      {meine.map(a => (
        <View key={a.id} style={styles.zeile}>
          <View style={styles.zeileText}>
            <Text style={styles.aufgabe}>{a.titel}</Text>
            <Text style={styles.detail}>fällig {datum(a.faelligAm)} · alle {a.intervallTage} Tage</Text>
          </View>
          <TouchableOpacity style={styles.knopf} onPress={() => erledigen(a.id)}>
            <Text style={styles.knopfText}>Erledigt</Text>
          </TouchableOpacity>
        </View>
      ))}

      <Text style={styles.abschnitt}>Alle Aufgaben der WG</Text>
      {alle.length === 0 && <Text style={styles.leer}>Noch keine Aufgaben.</Text>}
      {alle.map(a => (
        <View key={a.id} style={styles.zeile}>
          <View style={styles.zeileText}>
            <Text style={styles.aufgabe}>{a.titel}</Text>
            <Text style={styles.detail}>{name(a.zustaendigId)} · fällig {datum(a.faelligAm)}</Text>
          </View>
        </View>
      ))}

      <Text style={styles.abschnitt}>Neue Aufgabe</Text>
      <TextInput style={styles.eingabe} placeholder="Titel, z. B. Bad putzen" value={titel} onChangeText={setTitel} />
      <View style={styles.reihe}>
        <Text style={styles.detail}>alle</Text>
        <TextInput style={[styles.eingabe, styles.zahl]} keyboardType="number-pad" value={intervall} onChangeText={setIntervall} />
        <Text style={styles.detail}>Tage</Text>
        <TouchableOpacity style={[styles.knopf, styles.rechts]} onPress={anlegen}>
          <Text style={styles.knopfText}>Anlegen</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

// NFA-04: Schrift ≥ 14 sp, Tippflächen ≥ 44 dp
const styles = StyleSheet.create({
  container: { padding: 16, paddingBottom: 40 },
  titel: { fontSize: 22, fontWeight: '700', marginBottom: 12 },
  abschnitt: { fontSize: 17, fontWeight: '700', marginTop: 20, marginBottom: 8 },
  leer: { fontSize: 14, color: '#888' },
  zeile: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#eee' },
  zeileText: { flex: 1 },
  aufgabe: { fontSize: 16 },
  detail: { fontSize: 14, color: '#666' },
  knopf: { minHeight: 44, minWidth: 88, borderRadius: 8, backgroundColor: '#2B5C8A', justifyContent: 'center', paddingHorizontal: 12 },
  knopfText: { color: '#fff', fontSize: 15, textAlign: 'center', fontWeight: '600' },
  eingabe: { minHeight: 44, borderWidth: 1, borderColor: '#ccc', borderRadius: 8, paddingHorizontal: 10, fontSize: 16, marginBottom: 8 },
  reihe: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  zahl: { width: 56, textAlign: 'center', marginBottom: 0 },
  rechts: { marginLeft: 'auto' },
  hinweis: { backgroundColor: '#FFF6DD', borderRadius: 8, padding: 10, marginBottom: 8 },
  hinweisText: { fontSize: 15 },
  fehler: { backgroundColor: '#FDECEA', borderRadius: 8, padding: 10, marginBottom: 8 },
  fehlerText: { fontSize: 15, color: '#B3261E' },
  info: { backgroundColor: '#E8F5E9', borderRadius: 8, padding: 10, marginBottom: 8 },
  infoText: { fontSize: 15, color: '#1B5E20' },
});
