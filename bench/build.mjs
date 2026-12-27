// Packs the site's scripts into web/dist (fewer, smaller files). Only needed after editing web/js: npm run build
import { build } from 'esbuild'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { rmSync } from 'node:fs';
const R = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), V = path.join(R, 'web/vendor'); rmSync(path.join(R, 'web/dist'), { recursive: true, force: true });
const three = { name: 'three', setup(b) { b.onResolve({ filter: /^three$/ }, () => ({ path: path.join(V, 'three.module.js') })); b.onResolve({ filter: /^three\/addons\// }, a => ({ path: path.join(V, 'addons', a.path.slice(13)) })); } };
const r = await build({ entryPoints: [path.join(R, 'web/js/landing.js'), path.join(R, 'web/js/app.js'), path.join(R, 'web/js/reader.js'), path.join(R, 'web/js/phone.js'), path.join(R, 'web/js/tap.js')], outdir: path.join(R, 'web/dist'), bundle: true, splitting: true, format: 'esm', minify: true, target: 'es2022', plugins: [three], metafile: true, legalComments: 'none' });
for (const [f, o] of Object.entries(r.metafile.outputs)) console.log(path.basename(f), Math.round(o.bytes / 1024) + ' KB');
