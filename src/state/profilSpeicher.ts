// Merkt sich das gewählte Profil auf dem Gerät (FA-02) – verantwortlich: Nursu Emsen
import AsyncStorage from '@react-native-async-storage/async-storage';

const SCHLUESSEL = 'wgsync.profilId';

export async function gemerktesProfilLaden(): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(SCHLUESSEL);
  } catch {
    return null; // Speicher nicht verfügbar → Profilliste wird angezeigt
  }
}

export async function profilMerken(id: string): Promise<void> {
  try { await AsyncStorage.setItem(SCHLUESSEL, id); } catch { /* ignorieren */ }
}

export async function profilVergessen(): Promise<void> {
  try { await AsyncStorage.removeItem(SCHLUESSEL); } catch { /* ignorieren */ }
}
