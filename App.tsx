// Einstieg der App: einfache Navigation über eine Tab-Leiste am unteren Rand.
import React, { useState } from 'react';
import { SafeAreaView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { AppProvider, useApp } from './src/state/AppContext';
import ProfilScreen from './src/screens/ProfilScreen';
import PutzplanScreen from './src/screens/PutzplanScreen';
import EinkaufslisteScreen from './src/screens/EinkaufslisteScreen';
import FinanzenScreen from './src/screens/FinanzenScreen';
import BudgetScreen from './src/screens/BudgetScreen';
import { profilVergessen } from './src/state/profilSpeicher';

type Tab = 'putzplan' | 'einkauf' | 'finanzen' | 'budget';
const TABS: { key: Tab; label: string }[] = [
  { key: 'putzplan', label: 'Putzplan' },
  { key: 'einkauf', label: 'Einkauf' },
  { key: 'finanzen', label: 'Finanzen' },
  { key: 'budget', label: 'Budget' },
];

function Hauptansicht() {
  const { aktuellesMitglied, setAktuellesMitglied, speicherFehler } = useApp();
  const [tab, setTab] = useState<Tab>('putzplan');

  // Ohne ausgewähltes Profil wird immer der Profil-Screen gezeigt (UC-01, UC-06).
  if (!aktuellesMitglied) return <ProfilScreen />;

  return (
    <View style={styles.container}>
      <View style={styles.kopf}>
        <Text style={styles.kopfText}>👤 {aktuellesMitglied.name}</Text>
        <TouchableOpacity style={styles.wechseln} onPress={() => { profilVergessen(); setAktuellesMitglied(null); }}>
          <Text style={styles.wechselnText}>Profil wechseln</Text>
        </TouchableOpacity>
      </View>
      {speicherFehler && <Text style={styles.fehler}>{speicherFehler}</Text>}
      <View style={styles.inhalt}>
        {tab === 'putzplan' && <PutzplanScreen />}
        {tab === 'einkauf' && <EinkaufslisteScreen />}
        {tab === 'finanzen' && <FinanzenScreen />}
        {tab === 'budget' && <BudgetScreen />}
      </View>
      <View style={styles.tabLeiste}>
        {TABS.map(t => (
          <TouchableOpacity key={t.key} style={styles.tab} onPress={() => setTab(t.key)}>
            <Text style={[styles.tabText, tab === t.key && styles.tabAktiv]}>{t.label}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

export default function App() {
  return (
    <AppProvider>
      <SafeAreaView style={styles.container}>
        <Hauptansicht />
        <StatusBar style="auto" />
      </SafeAreaView>
    </AppProvider>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  inhalt: { flex: 1 },
  fehler: { backgroundColor: '#FDECEA', color: '#B3261E', fontSize: 14, padding: 8 },
  kopf: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, borderBottomWidth: 1, borderBottomColor: '#ddd' },
  kopfText: { fontSize: 15, fontWeight: '600' },
  wechseln: { minHeight: 44, justifyContent: 'center' },
  wechselnText: { fontSize: 14, color: '#2B5C8A' },
  tabLeiste: { flexDirection: 'row', borderTopWidth: 1, borderTopColor: '#ddd' },
  // NFA-04: Tippflächen mindestens 44 dp hoch, Schrift mindestens 14 sp
  tab: { flex: 1, minHeight: 56, alignItems: 'center', justifyContent: 'center' },
  tabText: { fontSize: 14, color: '#555' },
  tabAktiv: { color: '#2B5C8A', fontWeight: '700' },
});
