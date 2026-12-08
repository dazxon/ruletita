// Genera og.png (1200×630) a partir de la app real. Uso: node tools/og.mjs
import { chromium } from 'playwright';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const b = await chromium.launch({ chromiumSandbox: true });
const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
await p.goto('file://' + path.join(raiz, 'index.html'));
await p.addStyleTag({ content: `
  header { position: absolute; left: 640px; top: 170px; width: 520px; text-align: left; padding: 0; }
  h1 { font-size: 92px; line-height: 1; }
  h1 span { display: block; font-size: 64px; }
  header p { font-size: 30px; margin-top: 24px; }
  main { display: block; padding: 0; margin: 0; }
  .panel, .aviso { display: none; }
  .rueda { position: absolute; left: 40px; top: 35px; width: 560px; margin: 0; }
  #girar { font-size: 22px; }
` });
await p.screenshot({ path: path.join(raiz, 'og.png') });
await b.close();
