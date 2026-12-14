// Profil auswählen und WG einrichten – verantwortlich: Nursu Emsen (UC-01, UC-06, FA-01, FA-02)
// - Gibt es noch keine WG (weniger als 2 Profile), wird die WG-Einrichtung angezeigt (UC-06).
// - Sonst wählt das Mitglied sein Profil; die Auswahl wird auf dem Gerät gemerkt (FA-02).
// Die Regeln (mind. 2 Profile, eindeutige Namen …) prüft der ProfilService (src/core).
import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useApp } from '../state/AppContext';
import { WgSyncFehler } from '../core/model';
import { MAX_MITGLIEDER, MIN_MITGLIEDER } from '../core/services';
import { gemerktesProfilLaden, profilMerken, profilVergessen } from '../state/profilSpeicher';

export default function ProfilScreen() {
  const { repo, profil, setAktuellesMitglied, neueLeereWg, demoModus, aktualisieren } = useApp();
  const wg = repo.ladeWg();
  const [fehler, setFehler] = useState<string | null>(null);

  // FA-02: gemerktes Profil beim Start automatisch übernehmen
  useEffect(() => {
    gemerktesProfilLaden().then(id => {
      const m = id ? repo.ladeWg().mitglieder.find(x => x.id === id) : undefined;
      if (m) setAktuellesMitglied(m);
    });
  }, [repo]);

  if (wg.mitglieder.length < MIN_MITGLIEDER) {
    return <WgEinrichten onFertig={aktualisieren} />;
  }

  function auswaehlen(id: string) {
    try {
      const m = profil.profilAuswaehlen(id);
      profilMerken(m.id);
      setAktuellesMitglied(m);
    } catch (e) {
      setFehler(e instanceof WgSyncFehler ? e.message : 'Profil konnte nicht geladen werden.');
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.titel}>{wg.name}</Text>
      <Text style={styles.text}>Wer bist du?</Text>
      {fehler && <View style={styles.fehler}><Text style={styles.fehlerText}>{fehler}</Text></View>}
      {wg.mitglieder.map(m => (
        <TouchableOpacity key={m.id} style={styles.knopf} onPress={() => auswaehlen(m.id)}>
          <Text style={styles.knopfText}>{m.name}</Text>
        </TouchableOpacity>
      ))}
      {demoModus && (
        <TouchableOpacity style={styles.link} onPress={() => { profilVergessen(); neueLeereWg(); }}>
          <Text style={styles.linkText}>Neue WG einrichten (Demo)</Text>
        </TouchableOpacity>
      )}
    </ScrollView>
  );
}

// UC-06: WG-Name und mindestens 2 Profile eingeben
function WgEinrichten({ onFertig }: { onFertig: () => void }) {
  const { profil } = useApp();
  const [wgName, setWgName] = useState('');
  const [namen, setNamen] = useState<string[]>(['', '']);
  const [fehler, setFehler] = useState<string | null>(null);

  const nameAendern = (i: number, wert: string) => setNamen(namen.map((n, j) => (j === i ? wert : n)));

  function erstellen() {
    setFehler(null);
    try {
      profil.wgMitProfilenEinrichten(wgName, namen);
      onFertig();
    } catch (e) {
      setFehler(e instanceof WgSyncFehler ? e.message : 'Die WG konnte nicht gespeichert werden.');
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.titel}>WG einrichten</Text>
      <Text style={styles.text}>Gib den Namen der WG und mindestens {MIN_MITGLIEDER} Mitglieder ein.</Text>
      {fehler && <View style={styles.fehler}><Text style={styles.fehlerText}>{fehler}</Text></View>}
      <TextInput style={styles.eingabe} placeholder="Name der WG" value={wgName} onChangeText={setWgName} />
      {namen.map((n, i) => (
        <TextInput key={i} style={styles.eingabe} placeholder={`Mitglied ${i + 1}`} value={n}
          onChangeText={w => nameAendern(i, w)} />
      ))}
      {namen.length < MAX_MITGLIEDER && (
        <TouchableOpacity style={styles.link} onPress={() => setNamen([...namen, ''])}>
          <Text style={styles.linkText}>+ weiteres Mitglied</Text>
        </TouchableOpacity>
      )}
      <TouchableOpacity style={styles.knopf} onPress={erstellen}>
        <Text style={styles.knopfText}>WG erstellen</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

// NFA-04: Schrift ≥ 14 sp, Tippflächen ≥ 44 dp
const styles = StyleSheet.create({
  container: { flexGrow: 1, padding: 16, justifyContent: 'center' },
  titel: { fontSize: 24, fontWeight: '700', marginBottom: 8, textAlign: 'center' },
  text: { fontSize: 16, marginBottom: 16, textAlign: 'center' },
  knopf: { minHeight: 48, borderRadius: 8, backgroundColor: '#2B5C8A', justifyContent: 'center', marginBottom: 10 },
  knopfText: { color: '#fff', fontSize: 18, textAlign: 'center' },
  eingabe: { minHeight: 44, borderWidth: 1, borderColor: '#ccc', borderRadius: 8, paddingHorizontal: 10, fontSize: 16, marginBottom: 8 },
  link: { minHeight: 44, justifyContent: 'center', marginBottom: 8 },
  linkText: { fontSize: 15, color: '#2B5C8A', textAlign: 'center' },
  fehler: { backgroundColor: '#FDECEA', borderRadius: 8, padding: 10, marginBottom: 8 },
  fehlerText: { fontSize: 15, color: '#B3261E' },
});
