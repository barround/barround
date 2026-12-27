<!-- Die Texte liegen in der App selbst und sind damit auch ohne Netz da. Was hier steht, muss stimmen; sonst wird die App
     angepasst, nicht der Text. -->
<script lang="ts">
  import Symbol from "../../lib/ui/Symbol.svelte";
  import Titel from "../../lib/ui/Titel.svelte";
  import { NAME, QUELLTEXT } from "../../lib/name";
  // Die MIT-Lizenz verlangt ihren ganzen Text; er kommt aus dem Paket und passt damit immer zur ausgelieferten Fassung
  import svelteLizenz from "../../../node_modules/svelte/LICENSE.md?raw";
  let { welcher }: { welcher: string } = $props();
</script>

{#if welcher === "lizenzen"}
  <Titel text="Lizenzen" zurueck={["mehr", "info"]} />
  <div class="karte"><div class="fz"><span>{NAME}<small>AGPL-3.0, ohne Gewähr. Der Name gehört nicht dazu.</small></span></div>
    <a class="fz" href={QUELLTEXT} target="_blank" rel="noopener"><span>Quelltext<small>{QUELLTEXT.replace("https://", "")}</small></span><Symbol bild="rechts" /></a></div>
  <div class="karte"><div class="fz"><span>Svelte<small>MIT-Lizenz, Oberfläche</small></span></div></div>
  <p class="lizenz" lang="en">{svelteLizenz.replace(/\[(.+?)\]\((.+?)\)/g, "$1 ($2)").trim()}</p>
{:else}
  <Titel text="Deine Daten" zurueck={["mehr", "info"]} />
  <article>
    <h3>Alles liegt auf diesem Handy</h3>
    <p>Es gibt kein Konto und keinen Server für deine Daten. Abende, Getränke, Preise, Notizen, Namen, Orte mit Bild und Lage, Karten, Budget, Gewicht und
      Geschlecht stehen nur im Speicher dieses Browsers. Sie sind dort nicht verschlüsselt: Wer dein Handy entsperren kann, kann sie lesen.</p>
    <h3>Ab wann</h3>
    <p>Bis du auf „Los geht’s“ tippst, speichert die App nichts. Danach liegt auch die App selbst auf dem Handy, damit sie ohne Netz läuft.</p>
    <h3>Was ins Netz geht</h3>
    <p>Die App lädt sich von ihrer Adresse und sieht dort nach, ob es eine neue Fassung gibt. Dabei sieht der Anbieter dieser Adresse deine IP-Adresse, wie bei jeder
      Internetseite. Liegt die App auf GitHub Pages, ist das GitHub in den USA; dort wird die IP-Adresse gespeichert. Deine Daten sendet die App nicht. Es gibt keine Werbung und keine Auswertung.</p>
    <p>Andere Anbieter fragt die App nur, wenn du eine Karte über einen Link lädst, und nur dieses eine Mal. Dropbox, GitHub oder Google sieht dabei deine IP-Adresse, den Link und dass der Abruf
      von dieser App kommt. Die App merkt sich den Link nicht und sieht nie von selbst nach.</p>
    <h3>Promille</h3>
    <p>Die Schätzung wird auf dem Handy gerechnet und nicht gespeichert. Auch ältere Abende rechnen mit dem Gewicht, das jetzt eingetragen ist.</p>
    <h3>Namen</h3>
    <p>Buchst du für jemand anderen, steht der Name nur in deinem Abend. Er verschwindet mit der letzten Buchung, in der er vorkommt.
      Eine angefangene Runde merkt sich die App, bis du sie buchst, den Ort wechselst oder der Abend endet, spätestens bis zum nächsten Tag.</p>
    <h3>Karten weitergeben</h3>
    <p>Gibst du eine Karte als Datei weiter, stehen darin die Karte und der Name des Orts, sonst nichts. Die App schickt sie nirgendwohin; wem du sie gibst, entscheidest du. Eine Karte aus einer
      Datei oder über einen Link wird auf dem Handy geprüft und bleibt dort.</p>
    <h3>Sicherung</h3>
    <p>Die Datei entsteht auf diesem Handy, die App schickt sie nirgendwohin. Darin stehen Abende mit Notizen und Namen, Orte mit Bild und Lage, Karten, Budget, Gewicht,
      Geschlecht, Aussehen und Sternbilder. Mit Passwort ist sie verschlüsselt, ohne kann sie jeder lesen, der sie bekommt. Wohin sie geht, entscheidest du; was ein
      Cloud-Dienst oder Messenger damit macht, liegt nicht bei der App. Das Passwort merkt sich dieses Handy lesbar und schreibt es nie in die Datei. Nimm keins, das du
      auch anderswo benutzt.</p>
    <h3>Lage und Sternbilder</h3>
    <p>Zu einem Ort kannst du eine Lage angeben, schon beim Anlegen oder später, damit Sonne, Mond und Sterne stimmen. Gespeichert wird sie nur auf rund 10 km genau, und nur auf diesem Handy. Sie
      verschwindet mit „Lage entfernen“ und wenn du den Ort entfernst. Bei „Hier bin ich gerade“ sucht der Browser die Lage; dabei kann er den Ortungsdienst seines
      Herstellers fragen. Die App fragt nur, wenn du das antippst. Von gefundenen Sternbildern merkt sie sich die Namen, nicht wann und wo.</p>
    <h3>Löschen</h3>
    <p>Was du löschst, ist sofort von diesem Handy weg. In Sicherungsdateien, die du vorher gespeichert hast, steht es weiter. Damit ein gelöschter Abend oder Ort beim
      Einlesen nicht heimlich zurückkommt, merkt sich die App dann seine Kennung und den Zeitpunkt, sonst nichts. Unter Mehr → Meine Daten löschst du alles auf einmal; nur die App selbst bleibt liegen, bis du sie vom Handy nimmst oder die
      Browserdaten löschst. Auch der Browser kann den Speicher leeren, etwa wenn der Platz knapp wird. Die App bittet ihn, das nicht zu tun.</p>
  </article>
{/if}

<style>
  article { display: grid; gap: 8px; margin: 0 4px; }
  h3 { font: 640 19px/1.25 var(--gross); margin-top: 14px; }
  p { color: var(--ink2); }
  a { color: inherit; text-decoration: none; }
  .lizenz { margin: 0 4px; white-space: pre-line; overflow-wrap: anywhere; }
</style>
