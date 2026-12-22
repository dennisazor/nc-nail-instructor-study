// Rebuilds ../../js/bottle.js. In a scratch folder: npm install three@0.170.0 esbuild, then  node build.mjs <that folder>
import path from "node:path"; import { createRequire } from "node:module"; import { fileURLToPath } from "node:url"; import trim from "./stubs.mjs";
const here = path.dirname(fileURLToPath(import.meta.url)), lib = path.resolve(process.argv[2] || "."), { build } = createRequire(path.join(lib, "x.js"))("esbuild");
const r = await build({ entryPoints: [path.join(here, "bottle.js")], outfile: path.join(here, "../../js/bottle.js"), bundle: true, minify: true, format: "iife", globalName: "Bottle", target: "es2020", nodePaths: [path.join(lib, "node_modules")], plugins: [trim], legalComments: "none", metafile: true,
  banner: { js: "/* Polish bottle, built from tools/bottle. Contains a trimmed three.js 0.170.0. Copyright 2010-2024 three.js authors. MIT License, see licenses/three-MIT.txt */" } });
if (process.argv[3]) Object.entries(Object.values(r.metafile.outputs)[0].inputs).sort((a, b) => b[1].bytesInOutput - a[1].bytesInOutput).slice(0, 45).forEach(([k, v]) => console.log(v.bytesInOutput, k.split("three/")[1] || k));
