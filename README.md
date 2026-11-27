# The 5-Second Challenge (AWS Learning Club × SSITE)

A blind stopwatch booth game built with vanilla HTML, CSS, and JavaScript, designed for GitHub Pages hosting.

## Game Rules
- Tap **Start challenge** to start the timer.
- The elapsed time remains hidden (`--.--`) while the timer runs.
- Tap **Stop** when you think you've reached **05.00 seconds**.
- Only an exact **05.00** stops as a win.

## Organization Logos
Web-optimized `256×256` transparent logos generated from `AWS LOGO.png` and `SSITE LOGO.png` live in `assets/aws-logo.png` and `assets/ssite-logo.png` for fast mobile loading.

## Hosting on GitHub Pages
1. Create a new repository on GitHub (without initializing a README/license, or push over it).
2. Connect and push this folder:
   ```bash
   git remote add origin https://github.com/<your-username>/<your-repo>.git
   git push -u origin main
   ```
3. In your GitHub repository, open **Settings → Pages**.
4. Under **Build and deployment**, set **Source** to **Deploy from a branch**, select **`main`** and **`/ (root)`**, and click **Save**.
5. Your game will be live at `https://<your-username>.github.io/<your-repo>/`.
