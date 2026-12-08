# Dazxon Ruleta (`ruletita`)

Ruleta web para elegir al azar: cargás opciones, girás, y cuando sale una podés
sacarla de la ruleta para volver a tirar sin ella.

**En vivo:** https://dazxon.github.io/ruletita/

## Cómo está hecha

Sitio 100 % estático, sin build ni dependencias:

| Archivo | Qué es |
|---|---|
| `index.html` | Marcado + SEO / tarjeta de link (og:*, twitter) |
| `style.css` | Estética de casino (paño verde, oro, rojo y negro) |
| `app.js` | Ruleta en `<canvas>`, sorteo con `crypto.getRandomValues`, estado en `localStorage` |
| `og.png` | Miniatura 1200×630 para Discord / WhatsApp |
| `tools/og.mjs` | Regenera `og.png` con Playwright |
| `tools/prueba.mjs` | Prueba de punta a punta (girar, sacar, devolver) con Playwright |
| `.nojekyll` | Le dice a Pages que sirva los archivos tal cual, sin Jekyll |

Para probar local: `python3 -m http.server 8000` y abrir http://localhost:8000.

## Deploy

**Todo push a `main` se publica solo.** GitHub Pages está en modo
*Deploy from a branch* (`main`, carpeta `/`): no hay workflow, ni carpeta
`.github/`, y GitHub Actions está apagado en el repo. No hace falta crear
releases ni tags: el paso de publicación es el `git push`.

```bash
git push origin main
# ¿qué commit está publicado? (tarda ~1 min; tiene que coincidir con `git rev-parse origin/main`)
gh api repos/dazxon/ruletita/deployments -q '.[0].sha'
# prueba de punta a punta contra producción
node tools/prueba.mjs https://dazxon.github.io/ruletita/
```

Si alguna vez Pages no levanta un push, se fuerza a mano:

```bash
gh api -X POST repos/dazxon/ruletita/pages/builds
```

La configuración se dejó así (una sola vez, al crear el repo):

```bash
gh api -X PUT  repos/dazxon/ruletita/actions/permissions -F enabled=false
gh api -X POST repos/dazxon/ruletita/pages -f 'source[branch]=main' -f 'source[path]=/'
```

## Pruebas y miniatura

Usan Playwright, que no se versiona (no hay `package.json`; `node_modules/` está ignorado):

```bash
npm i --no-save playwright   # una vez por clon; en hanna, la versión cuyo Chromium ya esté bajado
node tools/prueba.mjs   # sale 0 si todo anda
node tools/og.mjs       # regenera og.png si cambió el diseño
```
