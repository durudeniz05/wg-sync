// Profil auswählen und WG einrichten – verantwortlich: Nursu Emsen (UC-01, UC-06, FA-01/FA-02)
// Vorläufige Version: zeigt die Profile und erlaubt die Auswahl, damit alle anderen
// Screens getestet werden können.
// TODO (Nursu Emsen):
//  - WG-Einrichtung beim ersten Start (profil.wgEinrichten, profil.profilAnlegen)
//  - Prüfung: mindestens 2 Profile (MS2-Feedback) – in src/core/services.ts ergänzen + Test
//  - Fehlermeldungen bei leerem/doppeltem Namen anzeigen
//  - gewähltes Profil auf dem Gerät merken (FA-02)
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useApp } from '../state/AppContext';

export default function ProfilScreen() {
  const { repo, setAktuellesMitglied } = useApp();
  const wg = repo.ladeWg();
  return (
    <View style={styles.container}>
      <Text style={styles.titel}>{wg.name}</Text>
      <Text style={styles.text}>Wer bist du?</Text>
      {wg.mitglieder.map(m => (
        <TouchableOpacity key={m.id} style={styles.knopf} onPress={() => setAktuellesMitglied(m)}>
          <Text style={styles.knopfText}>{m.name}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, justifyContent: 'center' },
  titel: { fontSize: 24, fontWeight: '700', marginBottom: 8, textAlign: 'center' },
  text: { fontSize: 16, marginBottom: 16, textAlign: 'center' },
  knopf: { minHeight: 48, borderRadius: 8, backgroundColor: '#2B5C8A', justifyContent: 'center', marginBottom: 10 },
  knopfText: { color: '#fff', fontSize: 18, textAlign: 'center' },
});
