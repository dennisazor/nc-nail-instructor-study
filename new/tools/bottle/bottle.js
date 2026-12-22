// One nail polish bottle for the Today screen. The polish level is how many of the 12 topics are passed.
// It draws only while something is moving and the bottle is on screen. At rest it draws nothing.
import { WebGLRenderer } from "three/src/renderers/WebGLRenderer.js";
import { Scene } from "three/src/scenes/Scene.js";
import { PerspectiveCamera } from "three/src/cameras/PerspectiveCamera.js";
import { Mesh } from "three/src/objects/Mesh.js";
import { BufferGeometry } from "three/src/core/BufferGeometry.js";
import { Float32BufferAttribute } from "three/src/core/BufferAttribute.js";
import { RawShaderMaterial } from "three/src/materials/RawShaderMaterial.js";
import { Vector3 } from "three/src/math/Vector3.js";
import { DoubleSide, CustomBlending, OneFactor, OneMinusSrcAlphaFactor, GLSL3 } from "three/src/constants.js";

const REST = 0.5, LOW = 0.2, HIGH = 1.62;

/* ---------- Shape: each part is a profile of [height, half-width], swept round a circle or a soft square ---------- */
function shape() {
  const pos = [], nor = [], part = [], idx = [], R = 80;
  const square = (t, n) => { const c = Math.abs(Math.cos(t)), s = Math.abs(Math.sin(t)); return Math.pow(Math.pow(c, n) + Math.pow(s, n), -1 / n); };
  const smooth = (p, steps) => { const out = []; for (let i = 0; i < p.length - 1; i++) { const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)]; for (let k = 0; k < steps; k++) { const t = k / steps, f = j => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t); out.push([f(0), f(1), b[2] + (c[2] - b[2]) * t]); } } out.push(p[p.length - 1]); return out; };
  function side(points, id, steps = 6) {
    const p = smooth(points, steps), at = (i, t) => { const [y, r, n] = p[Math.min(p.length - 1, Math.max(0, i))], q = r * (n > 2 ? square(t, n) : 1); return [Math.cos(t) * q, y, Math.sin(t) * q]; }, base = pos.length / 3;
    for (let i = 0; i < p.length; i++) for (let j = 0; j <= R; j++) {
      const t = j / R * Math.PI * 2, e = 0.01, P = at(i, t), a = at(i, t - e), b = at(i, t + e), c = at(i - 1, t), d = at(i + 1, t), u = [b[0] - a[0], 0, b[2] - a[2]], v = [d[0] - c[0], d[1] - c[1], d[2] - c[2]];
      const n = [v[1] * u[2], v[2] * u[0] - v[0] * u[2], -v[1] * u[0]], l = Math.hypot(...n) || 1; pos.push(...P); nor.push(n[0] / l, n[1] / l, n[2] / l); part.push(id);
    }
    for (let i = 0; i < p.length - 1; i++) for (let j = 0; j < R; j++) { const a = base + i * (R + 1) + j, b = a + R + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  }
  function lid(y, r, id, up = 1) { const base = pos.length / 3; pos.push(0, y, 0); nor.push(0, up, 0); part.push(id); for (let j = 0; j <= R; j++) { const t = j / R * Math.PI * 2; pos.push(Math.cos(t) * r, y, Math.sin(t) * r); nor.push(0, up, 0); part.push(id); if (j) idx.push(base, base + j + 1, base + j); } }
  const N = 4.6, polish = [[0.2, 0, N], [0.2, 0.8, N], [0.24, 0.89, N], [0.36, 0.935, N], [0.8, 0.945, N], [1.2, 0.93, N], [1.45, 0.85, 3.6], [1.62, 0.64, 2.6], [1.76, 0.36, 2], [1.9, 0.28, 2]];
  // Order matters: everything is one draw call, painted back to front.
  side(polish, 0); side([[0.45, 0.02, 2], [0.5, 0.1, 2], [0.8, 0.11, 2], [0.98, 0.075, 2], [1.1, 0.06, 2], [2, 0.06, 2]], 2, 3); side(polish, 1);
  side([[1.95, 0.5, 2], [1.97, 0.53, 2], [2.03, 0.545, 2], [2.8, 0.51, 2], [3.7, 0.465, 2], [3.83, 0.455, 2], [3.88, 0.43, 2], [3.9, 0.395, 2]], 3); lid(3.9, 0.395, 3);
  side([[0, 0.84, N], [0.03, 0.92, N], [0.1, 0.98, N], [0.25, 1, N], [0.8, 1.005, N], [1.25, 0.99, N], [1.5, 0.92, 3.8], [1.68, 0.72, 2.8], [1.8, 0.5, 2.2], [1.87, 0.41, 2], [1.95, 0.39, 2]], 4);
  const g = new BufferGeometry(); g.setAttribute("position", new Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new Float32BufferAttribute(nor, 3)); g.setAttribute("part", new Float32BufferAttribute(part, 1)); g.setIndex(idx); return g;
}

/* ---------- Light: two soft boxes and a pale ceiling, worked out in the shader ---------- */
const VERT = `precision highp float;
uniform mat4 projectionMatrix, viewMatrix; uniform float turn, lean; in vec3 position, normal; in float part;
out vec3 P, W, N; flat out int id;
void main(){ float c=cos(turn), s=sin(turn), a=cos(lean), b=sin(lean); mat3 Y=mat3(c,0.,-s, 0.,1.,0., s,0.,c), Z=mat3(a,b,0., -b,a,0., 0.,0.,1.);
  P=position; W=Z*(Y*position); N=Z*(Y*normal); id=int(part+.5); gl_Position=projectionMatrix*viewMatrix*vec4(W,1.); }`;
const FRAG = `precision highp float;
uniform vec3 cameraPosition, polish; uniform float level, slosh, dark; in vec3 P, W, N; flat in int id; out vec4 color;
float box(float a, float m, float w, float e){ return smoothstep(w+e, w, abs(a-m)); }
float room(vec3 r){ float a=atan(r.x, r.z), up=smoothstep(-.55,-.2,r.y)*smoothstep(1.02,.55,r.y);
  return box(a,-1.0,.26,.10)*up*1.0 + box(a,1.45,.12,.10)*up*.55 + smoothstep(.55,1.,r.y)*.35; }
void main(){
  vec3 n=normalize(N), v=normalize(cameraPosition-W); bool front=gl_FrontFacing; if(!front) n=-n;
  float nv=clamp(dot(n,v),0.,1.), edge=1.-nv, f=.04+.96*pow(edge,5.), lit=room(reflect(-v,n));
  float top=level-(W.y+slosh*W.x), wet=smoothstep(0.,fwidth(top)*1.2,top), full=step(${(LOW + 0.01).toFixed(2)},level);
  vec3 deep=polish*vec3(.30,.36,.50), pale=mix(polish,vec3(1.),.08);
  if(id==0){ if(front||wet*full<=0.) discard; color=vec4(mix(pale,vec3(1.),.12),1.)*wet; return; }
  if(id==1){ if(!front||wet*full<=0.) discard; float d=.5+.5*dot(n,normalize(vec3(-.55,.5,.75)));
    vec3 c=mix(deep,pale,smoothstep(.25,1.05,d)); c=mix(c,deep,smoothstep(.35,1.,edge)*.8); c*=mix(.80,1.,smoothstep(.2,.9,P.y)); c+=pale*.40*smoothstep(.07,.0,top)*(1.-edge); color=vec4(c,1.)*wet; return; }
  if(id==2){ if(!front) discard; vec3 c=mix(vec3(.13,.13,.15),vec3(.30,.31,.34),smoothstep(.2,1.,nv)); color=vec4(c,1.)*.82; return; }
  if(id==3){ if(!front) discard; vec3 c=mix(vec3(.075,.077,.085),vec3(.15,.153,.165),dark); c*=.75+.5*(.5+.5*dot(n,normalize(vec3(-.5,.6,.6)))); c+=lit*(.16+.7*f)*vec3(.92,.95,1.)+f*mix(.10,.32,dark); color=vec4(c,1.); return; }
  if(!front) discard;
  float rim=pow(edge,2.2), foot=smoothstep(.24,.02,P.y); vec3 glass=mix(vec3(.36,.41,.50),vec3(.72,.78,.90),dark); float a=mix(.07,.07,dark)+rim*mix(.62,.72,dark);
  glass=mix(glass,pale,foot*full*.75); a=max(a,foot*full*.62*(.55+.45*nv)); a=max(a,foot*(1.-full)*.16);
  float s=lit*(.34+.6*f)+smoothstep(.055,.0,abs(P.y-.06))*nv*.16; s=clamp(s,0.,.95);
  color=vec4(glass*a*(1.-s)+vec3(s), a+s-a*s);
}`;

export function start(opts) {
  const canvas = document.createElement("canvas"); canvas.setAttribute("aria-hidden", "true");
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: true, powerPreference: "low-power" }); if (!gl) return null;
  const renderer = new WebGLRenderer({ canvas, context: gl, alpha: true, antialias: true }); renderer.setClearColor(0, 0);
  const u = { turn: { value: REST }, lean: { value: 0 }, slosh: { value: 0 }, level: { value: LOW }, dark: { value: 0 }, polish: { value: new Vector3(0.14, 0.34, 0.72) } };
  const mesh = new Mesh(shape(), new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: VERT, fragmentShader: FRAG, uniforms: u, side: DoubleSide, transparent: true, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor }));
  mesh.frustumCulled = false; const scene = new Scene(); scene.add(mesh);
  const cam = new PerspectiveCamera(17, 2 / 3, 1, 40); cam.position.set(0, 4.5, 14.7); cam.lookAt(0, 1.88, 0);
  const calm = matchMedia("(prefers-reduced-motion: reduce)"), night = matchMedia("(prefers-color-scheme: dark)");
  let w = 0, h = 0, ratio = Math.min(devicePixelRatio || 1, 2), seen = false, raf = 0, last = 0, slow = 0, aim = null;
  const spin = { x: 0, v: 0 }, tip = { x: 0, v: 0 }, wave = { x: 0, v: 0 }, fill = { x: 0, to: 0, v: 0 };
  const spring = (s, to, k, c, dt) => { s.v += ((to - s.x) * k - s.v * c) * dt; s.x += s.v * dt; return Math.abs(s.v) > 0.002 || Math.abs(to - s.x) > 0.001; };
  const api = { canvas, frames: 0 };
  function draw() {
    u.turn.value = REST + spin.x; u.lean.value = tip.x; u.slosh.value = wave.x; u.level.value = fill.x <= 0.001 ? 0 : LOW + 0.06 + (HIGH - LOW - 0.06) * fill.x; renderer.render(scene, cam); api.frames++;
  }
  function frame(now) {
    raf = 0; if (!seen || document.hidden) { last = 0; return; }
    const gap = last ? now - last : 16; last = now; if (gap > 34 && gap < 200) { if (++slow > 8 && ratio > 1) { ratio = Math.max(1, ratio - 0.5); slow = 0; size(true); } } else slow = 0;
    let busy = false; const dt = Math.min(gap, 32) / 1000 / 2;
    for (let i = 0; i < 2; i++) { const was = tip.v; busy = spring(spin, 0, 26, 6.4, dt) || busy; busy = spring(tip, 0, 90, 9, dt) || busy; wave.v += (tip.v - was) * 1.6; busy = spring(wave, 0, 70, 5, dt) || busy; busy = spring(fill, fill.to, 14, 7.5, dt) || busy; if (!dt) break; }
    draw(); if (busy) raf = requestAnimationFrame(frame); else last = 0;
  }
  const wake = () => { if (!raf && seen) raf = requestAnimationFrame(frame); };
  function size(force) { const b = canvas.getBoundingClientRect(); if (!b.width || (!force && b.width === w && b.height === h)) return; w = b.width; h = b.height; renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); draw(); }
  const push = x => { if (calm.matches || !seen) return; x = Math.max(-1, Math.min(1, x)); spin.v = Math.max(-3.2, Math.min(3.2, spin.v + x * 1.5)); tip.v = Math.max(-0.5, Math.min(0.5, tip.v - x * 0.16)); wake(); };
  function theme() { const t = document.documentElement.dataset.theme, d = t ? t === "dark" : night.matches; u.dark.value = d ? 1 : 0; d ? u.polish.value.set(0.19, 0.40, 0.88) : u.polish.value.set(0.13, 0.33, 0.74); wake(); }
  let y = scrollY; addEventListener("scroll", () => { const d = scrollY - y; y = scrollY; push(d / 60); }, { passive: true });
  canvas.addEventListener("pointerdown", e => { aim = e.clientX; const b = canvas.getBoundingClientRect(); push((e.clientX - b.left) / b.width - 0.5 > 0 ? 0.6 : -0.6); }, { passive: true });
  canvas.addEventListener("pointermove", e => { if (aim === null) { if (e.pointerType === "mouse") push(e.movementX / 90); return; } push((e.clientX - aim) / 40); aim = e.clientX; }, { passive: true });
  ["pointerup", "pointercancel", "pointerleave"].forEach(t => canvas.addEventListener(t, () => { aim = null; }, { passive: true }));
  new IntersectionObserver(es => { seen = es[es.length - 1].isIntersecting; if (seen) { y = scrollY; size(); wake(); } }).observe(canvas);
  new ResizeObserver(() => size()).observe(canvas); night.addEventListener("change", theme); document.addEventListener("visibilitychange", wake);
  canvas.addEventListener("webglcontextlost", e => { e.preventDefault(); opts.lost(); }); theme();
  let first = true; api.level = x => { fill.to = x; if (first || calm.matches) { fill.x = x; fill.v = 0; first = false; } wake(); }; api.show = () => { size(true); }; return api;
}
