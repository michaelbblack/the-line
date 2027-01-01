// Lets node import the site's modules: 'three' comes from vendor/, as in the page.
import { registerHooks } from 'node:module';
const at = new URL('../vendor/three/three.module.min.js', import.meta.url).href;
registerHooks({ resolve: (name, ctx, next) => name === 'three' ? { url: at, format: 'module', shortCircuit: true } : next(name, ctx) });
