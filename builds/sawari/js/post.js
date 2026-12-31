// Camera finish: anti-aliasing, soft contact shading, light bloom, film tone and a gentle grade.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
const Grade = { uniforms: { tDiffuse: { value: null }, t: { value: 0 }, sat: { value: 1.06 }, vig: { value: .32 }, tint: { value: new THREE.Color('#fff') }, blur: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float t, sat, vig, blur; uniform vec3 tint; varying vec2 vUv;
  void main(){ vec2 d = vUv - vec2(.5,.56); float r = dot(d,d); vec3 c = texture2D(tDiffuse, vUv).rgb;
    if (blur > .01) { for (int i = 1; i < 5; i++) c += texture2D(tDiffuse, vUv - d * r * blur * float(i) * .09).rgb; c /= 5.; }
    float l = dot(c, vec3(.2126,.7152,.0722)); c = mix(vec3(l), c, sat); c = mix(c, c*c*(3.-2.*c), .22); c *= mix(vec3(1.), tint, .55);
    c *= 1. - vig * smoothstep(.12, .62, r * 1.5); c += (fract(sin(dot(gl_FragCoord.xy + t, vec2(12.9898,78.233))) * 43758.5453) - .5) * .022; gl_FragColor = vec4(c, 1.); }` };
export class Post {
  constructor(R, scene, cam, q) { this.R = R; this.scene = scene; this.cam = cam; this.make(q); }
  make(q) {
    this.q = q; if (this.c) { this.c.dispose(); this.c = null; } if (q < 1) return; const s = this.R.getDrawingBufferSize(new THREE.Vector2());
    this.c = new EffectComposer(this.R, new THREE.WebGLRenderTarget(s.x, s.y, { type: THREE.HalfFloatType, samples: q > 1 ? 4 : 2 })); this.c.addPass(new RenderPass(this.scene, this.cam));
    if (q > 2) { const g = this.ao = new GTAOPass(this.scene, this.cam, s.x, s.y); g.updateGtaoMaterial({ radius: .55, distanceExponent: 1.5, thickness: 1, scale: 1.15, samples: 12 }); g.blendIntensity = .9; this.c.addPass(g); }
    this.bloom = new UnrealBloomPass(new THREE.Vector2(s.x / 2, s.y / 2), .42, .65, 1.0); this.c.addPass(this.bloom); this.c.addPass(new OutputPass()); this.grade = new ShaderPass(Grade); this.c.addPass(this.grade);
  }
  size() { if (this.c) { this.c.setPixelRatio(this.R.getPixelRatio()); const s = this.R.getSize(new THREE.Vector2()); this.c.setSize(s.x, s.y); } }
  render(t, blur, tint) { if (!this.c) return this.R.render(this.scene, this.cam); const u = this.grade.uniforms; u.t.value = t * 60 % 97; u.blur.value = blur; u.tint.value.copy(tint); this.c.render(); }
}
