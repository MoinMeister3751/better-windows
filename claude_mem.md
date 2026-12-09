# claude_mem.md – Projektgedächtnis für Better Windows

## Ziel
Eine Windows-App mit Installer, die YASB (Statusleiste), Windhawk (Mods) und Wallpaper Engine (Live-Wallpaper)
vereint, mit fertigen Vorlagen und einem Editor (Code + Drag & Drop). Design = Farbschema von moinmeister3751.de.

## Entscheidungen
- Stack: Electron 39 + plain JS (kein Bundler), CodeMirror 5, koffi (FFI für Win32), Fonts via @fontsource (Inter, Exo 2).
- Keine Code-/Inhaltsübernahme aus YASB/Windhawk/Wallpaper Engine; alles neu erstellt (Lizenz-Gründe).
- Mods sind PowerShell-Skripte (check/apply/revert), keine DLL-Injection wie Windhawk.
- Wallpaper: BrowserWindow wird per SetParent hinter die Desktop-Symbole gehängt
  (WorkerW klassisch, bzw. Progman-Kind bei Win11 24H2+). Pausiert per Fenster-Verstecken bei Vollbild-Apps.
- Statusleiste: transparentes Always-on-top-Fenster, Platz per SHAppBarMessage reserviert;
  nach Explorer-Neustart (TaskbarCreated) werden Leiste + Wallpaper neu aufgebaut.
- Installer: unter Linux eigenes NSIS-Skript (build/installer.nsi) + resedit fürs Exe-Icon,
  weil Wine im Container abstürzt. Unter Windows/CI: electron-builder nsis.

## Farben (style.css von moinmeister3751.de_2026)
bg #0d0d14, surface #11111a, primary #4f8cff, accent #a855f7, text #e8e6f0, muted #9896aa,
border #32324a, Verlauf 135deg #4f8cff → #a855f7. Schriften: Exo 2 (Display), Inter (Text).

## Releases & Updates
- Repo MoinMeister3751/better-windows ist öffentlich (für den Auto-Updater).
- Release bauen: Version in package.json erhöhen, .github/release-notes.md anpassen, Workflow „Build Windows Installer“
  per workflow_dispatch mit tag=vX.Y.Z starten (oder Tag pushen). CI lädt exe + latest.yml + blockmap hoch.
- electron-updater prüft alle 15 min, lädt automatisch, Hinweis in Leiste/Hauptfenster + Windows-Benachrichtigung.
- Eigenes NSIS-Skript liegt in build/nsis/ (nur für Linux-Builds); CI nutzt electron-builder nsis.

## Offen / Ideen
- Medien-Widget (Now Playing), Lautstärke, virtuelle Desktops
- Wallpaper pro Monitor, Maus-Interaktion, Audio-Visualizer
- Auto-Update, Code-Signatur
- Auf echter Windows-Hardware testen: WorkerW/24H2-Andocken, AppBar, Mods
