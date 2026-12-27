import { lageRunden, type Lage } from "../kern/himmel";

/** Wo das Handy gerade ist, oder ein Satz, warum es das nicht sagt. Die genaue Stelle braucht nur die Karte beim Ausrichten; gespeichert wird sie nie. */
export const stelle = (genau: boolean): Promise<[number, number] | string> => new Promise((fertig) => {
  // Ohne https fragt der Browser gar nicht erst
  if (!isSecureContext) { fertig("Die Lage gibt es nur auf einer Adresse mit https."); return; }
  const unbekannt = "Das Handy findet die Lage gerade nicht.";
  if (!navigator.geolocation) { fertig(unbekannt); return; }
  navigator.geolocation.getCurrentPosition((p) => fertig([p.coords.latitude, p.coords.longitude]),
    (e) => fertig(e?.code === 1 ? "Der Standort ist hier nicht erlaubt. Das ändert man in den Einstellungen des Handys oder Browsers." : unbekannt),
    { enableHighAccuracy: genau, timeout: 15000, maximumAge: genau ? 6e4 : 36e5 });
});

/** Gleich auf rund 10 km gerundet. */
export async function standort(): Promise<Lage | string> {
  const s = await stelle(false);
  return typeof s === "string" ? s : lageRunden(...s) ?? "Das Handy findet die Lage gerade nicht.";
}
