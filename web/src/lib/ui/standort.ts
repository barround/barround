import { lageRunden, type Lage } from "../kern/himmel";

/** Wo das Handy gerade ist, gleich auf rund 10 km gerundet, oder ein Satz, warum es das nicht sagt. */
export const standort = (): Promise<Lage | string> => new Promise((fertig) => {
  // Ohne https fragt der Browser gar nicht erst
  if (!isSecureContext) { fertig("Die Lage gibt es nur auf einer Adresse mit https."); return; }
  const unbekannt = "Das Handy findet die Lage gerade nicht.";
  if (!navigator.geolocation) { fertig(unbekannt); return; }
  navigator.geolocation.getCurrentPosition((p) => fertig(lageRunden(p.coords.latitude, p.coords.longitude) ?? unbekannt),
    (e) => fertig(e?.code === 1 ? "Der Standort ist hier nicht erlaubt. Das ändert man in den Einstellungen des Handys oder Browsers." : unbekannt),
    { enableHighAccuracy: false, timeout: 15000, maximumAge: 36e5 });
});
