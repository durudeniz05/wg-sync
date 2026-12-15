// Finanzen – verantwortlich: Tuğba Matbu (UC-04, UC-05, FA-06, FA-07, FA-08, FA-10)
// Gemeinsame Ausgabe erfassen, Salden anzeigen und offene Zahlungen als erledigt markieren.
// Aufteilung, Rundung und Berechtigungen prüft der FinanzService (src/core).
import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useApp } from '../state/AppContext';
import { formatEuro, WgSyncFehler } from '../core/model';
import { euroZuCent } from '../core/geld';

export default function FinanzenScreen() {
  const { repo, finanz, erinnerung, aktuellesMitglied, aktualisieren } = useApp();
  const mitglieder = repo.ladeWg().mitglieder;
  const [beschreibung, setBeschreibung] = useState('');
  const [betrag, setBetrag] = useState('');
  const [zahlerId, setZahlerId] = useState(aktuellesMitglied?.id ?? '');
  const [beteiligte, setBeteiligte] = useState<string[]>(mitglieder.map(m => m.id));
  const [fehler, setFehler] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  if (!aktuellesMitglied) return null;
  const ich = aktuellesMitglied;
  const name = (id: string) => mitglieder.find(m => m.id === id)?.name ?? '?';
  const salden = finanz.salden();
  const offen = finanz.offeneForderungen().filter(f => f.schuldnerId === ich.id || f.glaeubigerId === ich.id);

  // FA-10 (vereinfacht): Hinweis in der App, wenn eine eigene Schuld seit ≥ 3 Tagen offen ist
  const hinweise = erinnerung.zahlungsErinnerungen(new Date()).filter(e => e.mitgliedId === ich.id);

  const umschalten = (id: string) =>
    setBeteiligte(beteiligte.includes(id) ? beteiligte.filter(x => x !== id) : [...beteiligte, id]);

  // UC-04: Ausgabe erfassen → Anteile und Forderungen werden berechnet
  function speichern() {
    setFehler(null); setInfo(null);
    const cent = euroZuCent(betrag);
    if (cent === null) {
      setFehler('Bitte einen gültigen Betrag eingeben, z. B. 12,50.');
      return;
    }
    try {
      finanz.ausgabeErfassen(beschreibung, cent, zahlerId, beteiligte, new Date());
      const anteile = finanz.kostenAufteilen(cent, zahlerId, beteiligte)
        .map(a => `${name(a.mitgliedId)} ${formatEuro(a.betragCent)}`).join(', ');
      setInfo(`Gespeichert. Anteile: ${anteile}`);
      setBeschreibung(''); setBetrag('');
      aktualisieren();
    } catch (e) {
      setFehler(e instanceof WgSyncFehler ? e.message : 'Die Ausgabe konnte nicht gespeichert werden.');
    }
  }

  // UC-05: offene Zahlung als erledigt markieren
  function bezahlt(forderungId: string) {
    setFehler(null); setInfo(null);
    try {
      finanz.zahlungErledigen(forderungId, ich.id, new Date());
      setInfo('Zahlung als erledigt markiert.');
      aktualisieren();
    } catch (e) {
      setFehler(e instanceof WgSyncFehler ? e.message : 'Speichern fehlgeschlagen.');
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.titel}>Finanzen</Text>
      {hinweise.map((h, i) => (
        <View key={i} style={styles.hinweis}><Text style={styles.hinweisText}>🔔 {h.text}</Text></View>
      ))}
      {fehler && <View style={styles.fehler}><Text style={styles.fehlerText}>{fehler}</Text></View>}
      {info && <View style={styles.info}><Text style={styles.infoText}>{info}</Text></View>}

      <Text style={styles.abschnitt}>Salden</Text>
      {mitglieder.map(m => {
        const s = salden.get(m.id) ?? 0;
        return (
          <View key={m.id} style={styles.zeile}>
            <Text style={styles.text}>{m.name}{m.id === ich.id ? ' (ich)' : ''}</Text>
            <Text style={[styles.betrag, s > 0 && styles.gruen, s < 0 && styles.rot]}>
              {s > 0 ? '+' : ''}{formatEuro(s)}
            </Text>
          </View>
        );
      })}

      <Text style={styles.abschnitt}>Meine offenen Beträge</Text>
      {offen.length === 0 && <Text style={styles.leer}>Keine offenen Beträge.</Text>}
      {offen.map(f => (
        <View key={f.id} style={styles.zeile}>
          <Text style={[styles.text, styles.flex]}>
            {f.schuldnerId === ich.id
              ? `Ich schulde ${name(f.glaeubigerId)}`
              : `${name(f.schuldnerId)} schuldet mir`}
          </Text>
          <Text style={styles.betrag}>{formatEuro(f.betragCent)}</Text>
          <TouchableOpacity style={[styles.knopf, styles.klein]} onPress={() => bezahlt(f.id)}>
            <Text style={styles.knopfText}>Bezahlt</Text>
          </TouchableOpacity>
        </View>
      ))}

      <Text style={styles.abschnitt}>Neue Ausgabe</Text>
      <TextInput style={styles.eingabe} placeholder="Beschreibung, z. B. Einkauf" value={beschreibung} onChangeText={setBeschreibung} />
      <TextInput style={styles.eingabe} placeholder="Betrag in EUR, z. B. 30,00" keyboardType="decimal-pad" value={betrag} onChangeText={setBetrag} />

      <Text style={styles.label}>Bezahlt von</Text>
      <View style={styles.chips}>
        {mitglieder.map(m => (
          <TouchableOpacity key={m.id} style={[styles.chip, zahlerId === m.id && styles.chipAktiv]} onPress={() => setZahlerId(m.id)}>
            <Text style={[styles.chipText, zahlerId === m.id && styles.chipTextAktiv]}>{m.name}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.label}>Beteiligt</Text>
      <View style={styles.chips}>
        {mitglieder.map(m => (
          <TouchableOpacity key={m.id} style={[styles.chip, beteiligte.includes(m.id) && styles.chipAktiv]} onPress={() => umschalten(m.id)}>
            <Text style={[styles.chipText, beteiligte.includes(m.id) && styles.chipTextAktiv]}>{m.name}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <TouchableOpacity style={styles.knopf} onPress={speichern}>
        <Text style={styles.knopfText}>Ausgabe speichern</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

// NFA-04: Schrift ≥ 14 sp, Geldbeträge ≥ 16 sp, Tippflächen ≥ 44 dp
const styles = StyleSheet.create({
  container: { padding: 16, paddingBottom: 40 },
  titel: { fontSize: 22, fontWeight: '700', marginBottom: 12 },
  abschnitt: { fontSize: 17, fontWeight: '700', marginTop: 20, marginBottom: 8 },
  label: { fontSize: 15, fontWeight: '600', marginTop: 8, marginBottom: 6 },
  leer: { fontSize: 14, color: '#888' },
  zeile: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#eee', gap: 8 },
  flex: { flex: 1 },
  text: { fontSize: 16 },
  betrag: { fontSize: 16, fontWeight: '600' },
  gruen: { color: '#1B5E20' },
  rot: { color: '#B3261E' },
  eingabe: { minHeight: 44, borderWidth: 1, borderColor: '#ccc', borderRadius: 8, paddingHorizontal: 10, fontSize: 16, marginBottom: 8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8 },
  chip: { minHeight: 44, borderRadius: 22, borderWidth: 1, borderColor: '#2B5C8A', paddingHorizontal: 16, justifyContent: 'center' },
  chipAktiv: { backgroundColor: '#2B5C8A' },
  chipText: { fontSize: 15, color: '#2B5C8A' },
  chipTextAktiv: { color: '#fff' },
  knopf: { minHeight: 48, borderRadius: 8, backgroundColor: '#2B5C8A', justifyContent: 'center', paddingHorizontal: 12, marginTop: 8 },
  klein: { minHeight: 44, marginTop: 0 },
  knopfText: { color: '#fff', fontSize: 15, textAlign: 'center', fontWeight: '600' },
  hinweis: { backgroundColor: '#FFF6DD', borderRadius: 8, padding: 10, marginBottom: 8 },
  hinweisText: { fontSize: 15 },
  fehler: { backgroundColor: '#FDECEA', borderRadius: 8, padding: 10, marginBottom: 8 },
  fehlerText: { fontSize: 15, color: '#B3261E' },
  info: { backgroundColor: '#E8F5E9', borderRadius: 8, padding: 10, marginBottom: 8 },
  infoText: { fontSize: 15, color: '#1B5E20' },
});
