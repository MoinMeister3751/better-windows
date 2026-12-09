# Better Windows

Eine Windows-App, die drei Dinge vereint – im Design von [moinmeister3751.de](https://moinmeister3751.de):

| Bereich | Inspiriert von | Was drin ist (v0.1) |
|---|---|---|
| **Statusleiste** | YASB | Eigene Leiste oben/unten, reserviert Bildschirmplatz (AppBar), mehrere Monitore. 15 Widget-Typen: Start, Uhr, Datum, CPU, RAM, Laufwerk, Netzwerk, Akku, aktives Fenster, Wetter (Open-Meteo), Schnellstart, Text, PowerShell-Ausgabe, Power-Menü, Trenner – plus eigene Code-Widgets. 5 Vorlagen. |
| **Mods** | Windhawk | 21 System-Tweaks (klassisches Kontextmenü, Taskleiste links, Sekunden in der Uhr, Taskleiste ausblenden, Dateiendungen, Dark Mode, keine Websuche, …). Jede Mod = offene PowerShell-Skripte für Prüfen/Aktivieren/Deaktivieren. |
| **Live-Wallpaper** | Wallpaper Engine | Eigene Engine: HTML/Canvas-, Video- und Bild-Wallpaper hinter den Desktop-Symbolen, pausiert bei Vollbild-Apps. 8 selbst erstellte Wallpaper mit Reglern (Farben, Tempo, …). Video/Bild-Import. |
| **Editor** | – | Leisten-Builder per Drag & Drop, Widget-Code-Editor (HTML/CSS/JS mit Live-Vorschau), Mod-Editor mit Testkonsole, Wallpaper-Studio (Drag & Drop-Szenen **oder** Code). |

Es wird **kein Code und kein Inhalt** von YASB, Windhawk oder Wallpaper Engine verwendet, siehe `THIRD_PARTY_NOTICES.md`.

## Installieren
`BetterWindows-Setup-x.y.z.exe` ausführen. Installation pro Benutzer (keine Adminrechte), optional Desktop-Verknüpfung und Autostart.
Da der Installer nicht signiert ist, zeigt Windows SmartScreen beim ersten Start „Unbekannter Herausgeber“ → *Weitere Informationen → Trotzdem ausführen*.

## Entwickeln
```bash
npm install
npm start                 # App starten (Statusleiste/Wallpaper/Mods wirken nur unter Windows)
npm run dist              # Installer unter Windows bauen (electron-builder)
./scripts/build-installer.sh   # Installer unter Linux bauen (NSIS direkt, ohne Wine)
```
GitHub Actions (`.github/workflows/build.yml`) baut den Installer bei jedem Tag `v*` oder per Hand.

## Aufbau
```
src/main/        Electron-Hauptprozess (Fenster, Tray, IPC, Win32 über koffi, PowerShell)
src/renderer/    bar/ (Statusleiste), manager/ (Hauptfenster + Editor), wallpaper/ (Video/Bild-Player), shared/ (Theme, Widgets)
presets/         mitgelieferte Leisten, Widgets, Mods, Wallpaper
scripts/         Smoke-Test, Installer-Build, Wallpaper-Generator
```
Eigene Inhalte liegen in `%APPDATA%\Better Windows\content\` (bars, widgets, mods, wallpapers).
