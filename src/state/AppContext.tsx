// App-Zustand: hält das Repository, die Services und das ausgewählte Profil.
// Alle Screens greifen über useApp() auf die Kernlogik zu (siehe Komponentendiagramm).
import React, { createContext, useContext, useMemo, useState } from 'react';
import { InMemoryRepository, WgRepository } from '../core/repository';
import {
  BudgetService, EinkaufslisteService, ErinnerungsService, FinanzService, ProfilService, PutzplanService,
} from '../core/services';
import { Mitglied } from '../core/model';
import { erzeugeDemoRepository } from './demoDaten';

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
  /** Demo: mit einer leeren WG neu beginnen (zeigt die WG-Einrichtung, UC-06). */
  neueLeereWg: () => void;
  /** Nach jeder Änderung aufrufen, damit die Screens neu gezeichnet werden. */
  aktualisieren: () => void;
  version: number;
}

const AppContext = createContext<AppServices | null>(null);

export function AppProvider({ repo, children }: { repo?: WgRepository; children: React.ReactNode }) {
  // TODO (Nazlım): InMemoryRepository durch FirestoreRepository ersetzen.
  const [r, setR] = useState<WgRepository>(() => repo ?? erzeugeDemoRepository());
  const [aktuellesMitglied, setAktuellesMitglied] = useState<Mitglied | null>(null);
  const [version, setVersion] = useState(0);
  const value = useMemo<AppServices>(() => ({
    repo: r,
    profil: new ProfilService(r),
    putzplan: new PutzplanService(r),
    einkauf: new EinkaufslisteService(r),
    finanz: new FinanzService(r),
    budget: new BudgetService(r),
    erinnerung: new ErinnerungsService(r),
    aktuellesMitglied,
    setAktuellesMitglied,
    neueLeereWg: () => { setR(new InMemoryRepository()); setAktuellesMitglied(null); },
    aktualisieren: () => setVersion(v => v + 1),
    version,
  }), [r, aktuellesMitglied, version]);
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppServices {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp() muss innerhalb von <AppProvider> verwendet werden.');
  return ctx;
}
