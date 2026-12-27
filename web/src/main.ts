// Einstieg: Stil laden, App zeichnen, Daten vom Gerät holen.
import { mount } from "svelte";
import App from "./App.svelte";
import { fensterUebernehmen, starten } from "./lib/daten/app.svelte";
import "./stil/farben.css";
import "./stil/grund.css";
import "./stil/bild.css";

mount(App, { target: document.getElementById("app")! });
fensterUebernehmen();
starten();
