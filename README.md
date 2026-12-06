# luiscruzga.github.io

CV online de **Luis Alberto Cruz García** — Engineering Team Lead · Senior Technical Lead · AI-First & Agentic Engineering.

🌐 https://luiscruzga.github.io

## Cómo editar

Todo el contenido (ES y EN) vive en **un solo archivo**: [`data/cv.json`](data/cv.json).
Al editarlo se actualizan la web, el CV imprimible y el Word.

| Qué | Dónde |
|---|---|
| Textos, experiencia, skills, proyectos | `data/cv.json` |
| Colores / estilos de la web | `assets/css/style.css` (variables en `:root`) |
| Lógica (buscador, terminal, efectos) | `assets/js/main.js` |
| CV imprimible (PDF) | `cv/index.html` → abrir `/cv/?lang=es` y `Ctrl/⌘+P → Guardar como PDF` |
| CV en Word (solo local, no se publica) | `python3 scripts/build_docx.py` (requiere `pip install python-docx`) |

### Regenerar los PDF desde la terminal (macOS)

```bash
python3 -m http.server 8080 &
for l in es en; do
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --no-pdf-header-footer \
    --virtual-time-budget=10000 --print-to-pdf="cv/Luis_Cruz_CV_$(echo $l | tr a-z A-Z).pdf" "http://localhost:8080/cv/?lang=$l"
done
python3 scripts/build_docx.py
```

El PDF está ajustado para cerrar en **3 páginas** por idioma; si agregas contenido, revisa el conteo.
En `data/cv.json`: `meta.featuredProjects` define los proyectos que salen en PDF/Word, `highlights[].print: false` oculta un logro solo en el PDF y `meta.clients` alimenta la banda de clientes de la web.

### Imagen para compartir (LinkedIn, WhatsApp)

```bash
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --hide-scrollbars \
  --window-size=1200,630 --virtual-time-budget=8000 --screenshot=assets/img/og.png "http://localhost:8080/scripts/og.html"
```

## Funcionalidades

- Loader estilo terminal “booting agents”, breve y saltable (clic, tecla o `skip`)
- Logros destacados, banda animada de clientes y dock flotante con CV y contacto que aparece al hacer scroll
- Filtros de skills y proyectos animados con View Transitions
- Buscador global tipo command palette (**⌘K / Ctrl+K** o **/**), sin acentos, con resaltado y navegación por teclado
- Terminal interactiva (tecla **`**): `help`, `whoami`, `experience`, `skills`, `contact`, `sudo hire-luis`…
- ES / EN, tema claro / oscuro (con View Transitions), estado guardado
- Identidad editorial cálida: papel con grano, tinta, terracota y verde bosque; Fraunces + IBM Plex; foto polaroid, subrayado dibujado a mano, stickers y sombras sólidas
- Fondo interactivo (`assets/js/background.js`): papel punteado quieto en reposo; bajo el mouse los puntos crecen, se tiñen y se apartan como una lupa de tinta con estela, onda al hacer clic, luz de lámpara y cursor-anillo; spotlight cálido en tarjetas
- Timeline de experiencia con línea de progreso y tarjetas expandibles; chips clicables que buscan en el sitio
- Pipeline animado del framework agéntico
- Estrellas de GitHub en vivo
- SEO (Open Graph, JSON-LD `Person`), `prefers-reduced-motion`, responsive, estilos de impresión
- Easter egg “Modo reclutador”: código Konami (↑↑↓↓←→←→BA), comando `konami` en la terminal o tocar la foto 7 veces en móvil. Glitch, salto al hiperespacio, sonido 8-bit y ficha RPG con resumen copiable para ATS, invitación a entrevista y CV. Textos editables en `data/cv.json → konami`

Hecho a mano con HTML, CSS y JavaScript vanilla — sin build, sin dependencias.
