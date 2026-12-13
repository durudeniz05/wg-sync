// Demo-Daten, damit alle Screens sofort ausprobiert werden können.
// Wird entfernt, sobald WG-Einrichtung (Nursu) und Firestore (Nazlım) fertig sind.
import { InMemoryRepository } from '../core/repository';
import { ProfilService, PutzplanService, EinkaufslisteService } from '../core/services';

export function erzeugeDemoRepository(): InMemoryRepository {
  const repo = new InMemoryRepository();
  const profil = new ProfilService(repo);
  profil.wgEinrichten('Demo-WG');
  const anna = profil.profilAnlegen('Anna');
  profil.profilAnlegen('Ben');
  profil.profilAnlegen('Can');
  const morgen = new Date(); morgen.setDate(morgen.getDate() + 1);
  new PutzplanService(repo).aufgabeAnlegen('Küche reinigen', 7, anna.id, morgen);
  new EinkaufslisteService(repo).hinzufuegen('Milch', 2, anna.id);
  return repo;
}
