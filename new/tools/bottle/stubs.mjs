// Leaves out the parts of three.js that this one small object never uses: built-in shader text, shadows, VR and so on.
import fs from "node:fs";
const empty = { name: "trim", setup(b) {
  b.onLoad({ filter: /renderers\/shaders\/ShaderChunk\.js$/ }, () => ({ contents: "export const ShaderChunk = {};" }));
  b.onLoad({ filter: /renderers\/shaders\/ShaderLib\.js$/ }, () => ({ contents: "export const ShaderLib = {};" }));
  b.onLoad({ filter: /webgl\/WebGLShadowMap\.js$/ }, () => ({ contents: "export function WebGLShadowMap(){ this.enabled=false; this.autoUpdate=false; this.needsUpdate=false; this.type=0; this.render=function(){}; }" }));
  b.onLoad({ filter: /webxr\/WebXRManager\.js$/ }, () => ({ contents: "export class WebXRManager{ constructor(){ this.enabled=false; this.isPresenting=false; this.cameraAutoUpdate=false; } addEventListener(){} removeEventListener(){} setAnimationLoop(){} dispose(){} hasDepthSensing(){ return false; } getEnvironmentBlendMode(){} getDepthSensingMesh(){} getCamera(){} }" }));
  b.onLoad({ filter: /extras\/PMREMGenerator\.js$/ }, () => ({ contents: "export class PMREMGenerator{}" }));
  b.onLoad({ filter: /webgl\/WebGLTextures\.js$/ }, () => ({ contents: "export function WebGLTextures(){ const no=()=>{}; Object.assign(this,{ allocateTextureUnit:()=>0, resetTextureUnits:no, setTexture2D:no, setTexture2DArray:no, setTexture3D:no, setTextureCube:no, rebindTextures:no, setupRenderTarget:no, updateRenderTargetMipmap:no, updateMultisampleRenderTarget:no, setupDepthRenderbuffer:no, setupFrameBufferTexture:no, useMultisampledRTT:()=>false }); }" }));
  b.onLoad({ filter: /webgl\/WebGLCubeMaps\.js$/ }, () => ({ contents: "export function WebGLCubeMaps(){ return { get:x=>x, dispose(){} }; }" }));
  b.onLoad({ filter: /webgl\/WebGLCubeUVMaps\.js$/ }, () => ({ contents: "export function WebGLCubeUVMaps(){ return { get:x=>x, dispose(){} }; }" }));
  b.onLoad({ filter: /webgl\/WebGLMorphtargets\.js$/ }, () => ({ contents: "export function WebGLMorphtargets(){ return { update(){} }; }" }));
  b.onLoad({ filter: /webgl\/WebGLUniformsGroups\.js$/ }, () => ({ contents: "export function WebGLUniformsGroups(){ return { bind(){}, update(){}, dispose(){} }; }" }));
  b.onLoad({ filter: /webgl\/WebGLBackground\.js$/ }, () => ({ contents: "import { Color } from '../../math/Color.js'; export function WebGLBackground(renderer,cubemaps,cubeuvmaps,state,objects,alpha){ const c=new Color(0); let a=alpha===true?0:1; const set=()=>state.buffers.color.setClear(c.r,c.g,c.b,a,true); return { getClearColor:()=>c, setClearColor(x,y=1){ c.set(x); a=y; set(); }, getClearAlpha:()=>a, setClearAlpha(y){ a=y; set(); }, render(){ set(); state.buffers.depth.setTest(true); state.buffers.depth.setMask(true); state.buffers.color.setMask(true); renderer.clear(renderer.autoClearColor,renderer.autoClearDepth,renderer.autoClearStencil); }, addToRenderList(){} }; }" }));
} };
export default empty;
