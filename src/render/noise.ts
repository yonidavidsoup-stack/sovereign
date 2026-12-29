import * as THREE from 'three';
/** Smooth random numbers from a small picture: one look-up instead of four pieces of arithmetic, which keeps weak graphics chips quick. */
const S = 256; const d = new Uint8Array(S * S); { let s = 91; for (let i = 0; i < d.length; i++) d[i] = (s = s * 16807 % 2147483647) >> 8 & 255; }
export const tNoise = new THREE.DataTexture(d as any, S, S, THREE.RedFormat); tNoise.wrapS = tNoise.wrapT = THREE.RepeatWrapping; tNoise.magFilter = tNoise.minFilter = THREE.LinearFilter; tNoise.unpackAlignment = 1; tNoise.needsUpdate = true;
export const NOISE = `uniform sampler2D tN; float vn(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return texture2D(tN,(i+f+.5)/256.).r;} float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=vn(p)*a;p=p*2.03+17.;a*=.5;}return s/.9375;}`;
