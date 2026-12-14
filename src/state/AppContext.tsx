// App-Zustand: hält das Repository, die Services und das ausgewählte Profil.
// Alle Screens greifen über useApp() auf die Kernlogik zu (siehe Komponentendiagramm).
//
// Firebase-Anbindung (Nazlım Dinçer): Ist in src/data/firebaseConfig.ts ein Projekt
// eingetragen, verbindet sich die App mit Cloud Firestore (FirestoreRepository).
// Sonst startet sie mit Demo-Daten im Speicher (InMemoryRepository).
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { InMemoryRepository, WgRepository } from '../core/repository';
import {
  BudgetService, EinkaufslisteService, ErinnerungsService, FinanzService, ProfilService, PutzplanService,
} from '../core/services';
import { Mitglied } from '../core/model';
import { erzeugeDemoRepository } from './demoDaten';
import { FirestoreRepository } from '../data/FirestoreRepository';
import { firebaseAktiv, firebaseConfig, WG_ID } from '../data/firebaseConfig';

export interface AppServices {
  repo: WgRepository;
  profil: ProfilService;
  putzplan: PutzplanService;
  einkauf: EinkaufslisteService;
  finanz: FinanzService;
  budget: BudgetService;
  erinnerung: ErinnerungsService;
  aktuellesMitglied: Mitglied | null;
  setAktuellesMitglied: (m: Mitglied | null) => void;
  /** true = Demo-Daten im Speicher, false = Cloud Firestore */
  demoModus: boolean;
  /** Demo: mit einer leeren WG neu beginnen (zeigt die WG-Einrichtung, UC-06). */
  neueLeereWg: () => void;
  /** Fehlermeldung, wenn Firestore einen Schreibvorgang abgelehnt hat (sonst null). */
  speicherFehler: string | null;
  /** Nach jeder Änderung aufrufen, damit die Screens neu gezeichnet werden. */
  aktualisieren: () => void;
  version: number;
}

const AppContext = createContext<AppServices | null>(null);

export function AppProvider({ repo, children }: { repo?: WgRepository; children: React.ReactNode }) {
  const [r, setR] = useState<WgRepository | null>(() => repo ?? (firebaseAktiv ? null : erzeugeDemoRepository()));
  const [ladefehler, setLadefehler] = useState<string | null>(null);
  const [aktuellesMitglied, setAktuellesMitglied] = useState<Mitglied | null>(null);
  const [version, setVersion] = useState(0);

  // Mit Firestore verbinden (nur wenn ein Firebase-Projekt eingetragen ist)
  const verbinden = useCallback(() => {
    setLadefehler(null);
    FirestoreRepository.verbinden(firebaseConfig, WG_ID)
      .then(setR)
      .catch(() => setLadefehler('Keine Verbindung zum Server. Bitte Internetverbindung prüfen.'));
  }, []);

  useEffect(() => {
    if (!r && firebaseAktiv) verbinden();
  }, []);

  // Änderungen anderer Geräte → Screens neu zeichnen (NFA-02)
  useEffect(() => {
    if (r instanceof FirestoreRepository) return r.beobachten(() => setVersion(v => v + 1));
  }, [r]);

  const value = useMemo<AppServices | null>(() => r && ({
    repo: r,
    profil: new ProfilService(r),
    putzplan: new PutzplanService(r),
    einkauf: new EinkaufslisteService(r),
    finanz: new FinanzService(r),
    budget: new BudgetService(r),
    erinnerung: new ErinnerungsService(r),
    aktuellesMitglied,
    setAktuellesMitglied,
    demoModus: !(r instanceof FirestoreRepository),
    neueLeereWg: () => {
      if (r instanceof FirestoreRepository) return; // nur im Demo-Modus
      setR(new InMemoryRepository());
      setAktuellesMitglied(null);
    },
    speicherFehler: r instanceof FirestoreRepository ? r.letzterFehler : null,
    aktualisieren: () => setVersion(v => v + 1),
    version,
  }), [r, aktuellesMitglied, version]);

  if (!value) {
    return (
      <View style={styles.laden}>
        {ladefehler ? (
          <>
            <Text style={styles.text}>{ladefehler}</Text>
            <TouchableOpacity style={styles.knopf} onPress={verbinden}>
              <Text style={styles.knopfText}>Erneut versuchen</Text>
            </TouchableOpacity>
          </>
        ) : (
          <>
            <ActivityIndicator size="large" />
            <Text style={styles.text}>Verbinde mit dem Server …</Text>
          </>
        )}
      </View>
    );
  }
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppServices {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp() muss innerhalb von <AppProvider> verwendet werden.');
  return ctx;
}

const styles = StyleSheet.create({
  laden: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 16 },
  text: { fontSize: 16, textAlign: 'center' },
  knopf: { minHeight: 48, borderRadius: 8, backgroundColor: '#2B5C8A', justifyContent: 'center', paddingHorizontal: 20 },
  knopfText: { color: '#fff', fontSize: 16, fontWeight: '600' },
});
