// Prueba de punta a punta. Uso: node tools/prueba.mjs [url]   (por defecto, el index.html local)
import { chromium } from 'playwright';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import assert from 'node:assert/strict';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const url = process.argv[2] || 'file://' + path.join(raiz, 'index.html');
const captura = process.env.CAPTURAS; // carpeta opcional para capturas

const b = await chromium.launch({ chromiumSandbox: true });
const p = await b.newPage({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' });
const errores = [];
p.on('pageerror', (e) => errores.push(String(e)));
p.on('console', (m) => m.type() === 'error' && errores.push(m.text()));
await p.goto(url);

const ops = () => p.locator('#lista li span').allTextContents();
assert.equal((await ops()).length, 6, 'arranca con las 6 de ejemplo');

await p.fill('#nueva', '  Tacos  ');
await p.press('#nueva', 'Enter');
assert.deepEqual((await ops()).at(-1), 'Tacos', 'agrega y recorta espacios');
if (captura) await p.screenshot({ path: path.join(captura, 'inicio.png') });

// girar → modal con una opción válida
await p.click('#girar');
await p.waitForSelector('dialog[open]');
const salio = await p.textContent('#gano');
assert.ok((await ops()).includes(salio), 'la ganadora es una de las opciones');

// lo que marca el puntero (arriba) tiene que ser la ganadora
const bajoPuntero = await p.evaluate(() => {
  const n = st.ops.length, a = (Math.PI * 2) / n;
  const ang = (((-Math.PI / 2 - rot) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  return st.ops[Math.floor(ang / a)];
});
assert.equal(bajoPuntero, salio, 'el puntero apunta a la ganadora');
if (captura) await p.screenshot({ path: path.join(captura, 'modal.png') });

// sacarla → pasa a "Ya salieron" y no está más en la ruleta
await p.click('#sacar');
assert.ok(!(await ops()).includes(salio), 'la sacó de la ruleta');
assert.deepEqual(await p.locator('#salieron li span').allTextContents(), [salio]);
assert.equal((await ops()).length, 6);

// sacar y volver a girar → gira sola y abre otro modal con otra opción
await p.click('#girar');
await p.waitForSelector('dialog[open]');
await p.click('#sacarGirar');
await p.waitForFunction(() => !girando && document.querySelector('dialog').open);
assert.equal((await ops()).length, 5);
await p.click('#dejar');
assert.equal((await ops()).length, 5, '"Dejarla" no saca nada');

// persiste al recargar
await p.reload();
assert.equal((await ops()).length, 5, 'persiste en localStorage');
assert.equal(await p.locator('#salieron li').count(), 2);

// devolver todas
await p.click('#volver');
assert.equal((await ops()).length, 7);
assert.ok(await p.locator('#fuera').isHidden());

// con una sola opción no se puede girar
await p.evaluate(() => { st.ops = ['Sola']; cambio(); });
assert.ok(await p.locator('#girar').isDisabled());

// reparto: 3000 sorteos sobre 6 casilleros, ninguno muy lejos de 500
const cuenta = await p.evaluate(() => { const c = Array(6).fill(0); for (let k = 0; k < 3000; k++) c[azar(6)]++; return c; });
assert.ok(cuenta.every((x) => x > 400 && x < 600), 'sorteo parejo: ' + cuenta);

assert.deepEqual(errores, [], 'sin errores de consola');
await b.close();
console.log('OK — todo anda');
