# Éditeur Laser & Transfert — AruPaint 2

Éditeur graphique web orienté **transfert laser** et **broderie numérique Brother / Ink/Stitch**, fonctionnant entièrement **hors-ligne** (air-gap). Aucune dépendance externe au runtime : tout est local.

---

## Fonctionnalités

### Document
- Format configurable en centimètres à 300 DPI
- Forme **rectangle** ou **rond** (masque circulaire appliqué au canvas, à l'aperçu et à l'export)

### Éléments
| Type | Capacités |
|------|-----------|
| **Image** | Import JPG/PNG/WebP, déplacement, redimensionnement proportionnel, luminosité, contraste, 7 filtres de traitement |
| **Texte** | 23 polices locales, taille, couleur, alignement horizontal/vertical |

### Filtres de traitement image
1. **Tracé Technique (OpenCV)** — seuillage adaptatif gaussien, taille de bloc et sensibilité réglables
2. **Vectorisation (ImageTracer)** — modes monochrome et couleur, nombre de couleurs 2–16, simplification, lissage ; génère un SVG éditable + aperçu temps réel
3. **Croquis Crayon** — dodge/burn OpenCV, grain de papier, poids des contours
4. **Manga Pro / Screentone** — trames de points en quinconce + contours adaptatifs
5. **Bande Dessinée** — cel-shading couleur ou N&B, densité d'encrage, lissage des traits
6. **Gravure Eau-forte** — hachures multi-couches à 4 angles, épaisseur de plume, aspect fait-main
7. **Pop-Art** — 4 palettes iconiques (Warhol CMJN, Lichtenstein points Ben-Day, Synthwave, Hope Obama)

### Palette broderie
- Aperçu SVG temps réel avec statistiques (chemins, couleurs, dimensions en mm, poids Ko)
- Swatches de couleurs cliquables pour modifier chaque couleur de fil individuellement
- Les couleurs éditées sont **préservées à l'export SVG**

### Ajustements image
- **Luminosité** 0–200 % (appliquée au canvas et aux filtres)
- **Contraste** 0–200 % (idem)
- Re-traitement automatique du filtre actif lors du relâchement du slider

### Aperçu impression
- Simulation N&B (`grayscale(100%) contrast(1.05)`) disponible pour tous les filtres
- Tronquage automatique à la zone visible du canvas (gestion du débordement zoom/pan)

### Export
| Format | Détails |
|--------|---------|
| **PNG 300 DPI** | Chunk pHYs injecté manuellement, effet miroir optionnel pour transfert laser |
| **SVG Broderie** | Compatible Brother PE-Design / Ink/Stitch, dimensions en mm, calques Inkscape par couleur, masque circulaire via `<clipPath>` |

---

## Architecture

```
ardupaint2/
├── index.html                  # Structure HTML pure (aucun JS ni CSS inline)
├── css/
│   └── style.css               # Thème sombre, layout sidebar/canvas
├── js/
│   ├── state.js                # Constantes (DPI, HANDLE_SIZE), état global, utilitaires purs
│   ├── filter-opencv.js        # processWithOpenCV()
│   ├── filter-tracer.js        # Vectorisation ImageTracer, palette SVG, aperçu temps réel
│   ├── filter-pencil.js        # processSketchPencil()
│   ├── filter-halftone.js      # processHalftone()
│   ├── filter-comic.js         # processComic()
│   ├── filter-hatching.js      # processHatching()
│   ├── filter-popart.js        # processPopArt()
│   ├── preview.js              # Aperçu impression N&B
│   ├── render.js               # render(), getMousePos()
│   ├── ui.js                   # Dropdown polices, updatePropsPanel(), updateFilterUI()
│   ├── filters.js              # applyFilterToSelected(), event listeners filtres
│   ├── export.js               # Export PNG 300 DPI et SVG broderie
│   └── app.js                  # initCanvas(), événements canvas/document, initApp()
├── fonts/
│   ├── fonts.css               # 157 déclarations @font-face (font-display: swap)
│   └── *.woff2                 # 114 fichiers WOFF2 (23 familles, nommés lisiblement)
├── opencv.js                   # OpenCV.js (traitement d'image)
└── imagetracer_v1.2.6.js       # ImageTracer (vectorisation bitmap → SVG)
```

### Ordre de chargement des scripts
Les fichiers sont chargés en ordre de dépendance : `state.js` en premier (globals partagés), `app.js` en dernier (point d'entrée). Toutes les fonctions sont exposées en globals — pas de module bundler requis.

---

## Polices disponibles (23 familles)

| Groupe | Polices |
|--------|---------|
| Manuscrit | Pacifico, Caveat, Sacramento, Great Vibes, Dancing Script, Parisienne, Alex Brush |
| Classique | Cinzel, Playfair Display, Merriweather, Cormorant Garamond, Lora |
| Moderne | Montserrat, Oswald, Roboto, Open Sans, Poppins, Bebas Neue |
| Thématique | Lobster, Special Elite, Rye, Abril Fatface, Monoton |

Toutes stockées localement en WOFF2, nommées selon la convention `{Famille}-{poids}-{style}-{subset}.woff2`.  
Chargées via `document.fonts.load()` avant initialisation du dropdown pour garantir l'aperçu correct.

---

## Déploiement air-gap

L'application ne fait **aucun appel réseau**. Déploiement minimal :

```bash
# Serveur local suffisant
python3 -m http.server 8080 --directory /var/www/html/ardupaint2
# → http://localhost:8080
```

Ou via Apache/Nginx en pointant le DocumentRoot sur le dossier du projet.

**Aucun build, aucune compilation, aucun `npm install`.**

---

## Workflow broderie recommandé

1. Importer l'image source
2. Ajuster luminosité et contraste si nécessaire
3. Appliquer le filtre **Vectorisation (ImageTracer)** en mode **Couleurs**
4. Choisir le nombre de couleurs correspondant aux fils disponibles (2–16)
5. Modifier les couleurs des swatches pour correspondre au nuancier de fils réels
6. Exporter en SVG → ouvrir dans Inkscape avec l'extension Ink/Stitch
7. Les calques sont nommés `Couleur 1`, `Couleur 2`, etc. — réordonnables dans Ink/Stitch

---

## Dépendances

| Bibliothèque | Version | Usage |
|---|---|---|
| OpenCV.js | 4.x | Seuillage adaptatif, détection de contours |
| ImageTracer.js | 1.2.6 | Vectorisation bitmap → SVG |
| Polices Google Fonts | — | Servies localement en WOFF2 |

---

## Limitations connues

- Pas de support tactile/mobile (événements souris uniquement)
- Pas d'annulation (Ctrl+Z) ni de sauvegarde de projet
- `processHatching` et `processSketchPencil` peuvent être lents sur de grandes images (traitement pixel par pixel synchrone)
- L'export SVG broderie nécessite que le filtre **Vectorisation** soit actif sur l'élément sélectionné
