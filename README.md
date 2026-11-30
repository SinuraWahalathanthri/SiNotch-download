<p align="center"><img src="assets/icon-256.png" width="112" alt="SiNotch"></p>

<h1 align="center">SiNotch</h1>
<p align="center">A Dynamic Island for Windows 10 &amp; 11.<br>Music, files, clipboard history and game stats in a notch at the top of your screen.</p>

<p align="center"><a href="https://github.com/SinuraWahalathanthri/SiNotch-download/releases/latest"><b>Download the latest release</b></a></p>

---

This repository hosts the **SiNotch website** and the **public downloads** (see [Releases](https://github.com/SinuraWahalathanthri/SiNotch-download/releases)). The app's source code is not public.

## Install

1. Download **`SiNotch-Setup.exe`** from the [latest release](https://github.com/SinuraWahalathanthri/SiNotch-download/releases/latest).
2. Run it and click **Install**. No admin rights needed; the .NET runtime is bundled.
3. Find **SiNotch** in the Start menu. Press **Win + Alt + Space** to open the island on any display.

Windows SmartScreen may warn because the app isn't code-signed yet: choose **More info › Run anyway**.
Prefer no installer? Use `SiNotch-portable.zip`. Uninstall from *Settings › Apps*.

## Website

Plain static HTML, CSS and JavaScript: no build step.

* `index.html`, `styles.css`, `main.js`: the page (night-city skyline, rain and the interactive island demo are all generated in code)
* `vercel.json`: headers, caching and a `/download` shortcut to the latest installer
* Download buttons point to `releases/latest/download/SiNotch-Setup.exe` and pick up the newest version and size from the GitHub API automatically.

**Deploy on Vercel:** *Add New › Project*, import this repository, keep Framework Preset **Other** with no build command and output directory `.`, then click **Deploy**.

**Run locally:**

```powershell
python -m http.server 5180
```

Then open http://localhost:5180.

**Publishing a new version:** create a release in this repo whose assets are named exactly `SiNotch-Setup.exe` and `SiNotch-portable.zip`. The site and the `/download` link update on their own.
