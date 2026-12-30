// Realistic planets: the surface is calculated on the graphics card with "noise".
import * as THREE from "three";

const noise = `
float hash(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float noise(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash(i), hash(i+vec3(1,0,0)), f.x), mix(hash(i+vec3(0,1,0)), hash(i+vec3(1,1,0)), f.x), f.y),
             mix(mix(hash(i+vec3(0,0,1)), hash(i+vec3(1,0,1)), f.x), mix(hash(i+vec3(0,1,1)), hash(i+vec3(1,1,1)), f.x), f.y), f.z); }
float fbm(vec3 p){ float v = 0.0, a = 0.5; for (int i = 0; i < 6; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; } return v; }
`;
const vertexShader = `
varying vec3 vLocal; varying vec3 vNormalW; varying vec3 vPos;
void main(){ vLocal = normalize(position); vNormalW = normalize(mat3(modelMatrix) * normal);
  vec4 w = modelMatrix * vec4(position, 1.0); vPos = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;

const surface = {
  rocky: `float h = fbm(vLocal*3.0); float c = smoothstep(0.55,0.75,noise(vLocal*9.0));
          col = mix(base*0.25, base*1.15, h) * (1.0 - 0.45*c);`,
  earth: `float h = fbm(vLocal*2.4); float land = smoothstep(0.49,0.52,h);
          vec3 sea = mix(vec3(0.01,0.05,0.18), base*0.55, smoothstep(0.3,0.5,h));
          vec3 ground = mix(vec3(0.08,0.24,0.09), vec3(0.42,0.33,0.18), smoothstep(0.52,0.68,h));
          col = mix(sea, ground, land);
          col = mix(col, vec3(0.92), max(smoothstep(0.52,0.75,fbm(vLocal*3.5 + time*0.03)), smoothstep(0.82,0.92,abs(vLocal.y))));
          night = vec3(1.0,0.72,0.3) * land * step(0.72, noise(vLocal*38.0)) * 0.9;`,
  gas:   `float w = fbm(vLocal*3.0 + vec3(time*0.04,0.0,0.0)); float b = sin(vLocal.y*16.0 + w*7.0);
          col = mix(base*0.35, mix(base, vec3(1.0,0.93,0.8), 0.55), b*0.5+0.5) * (0.75 + 0.5*w);`,
  ice:   `float h = fbm(vLocal*3.5); float crack = smoothstep(0.06,0.0,abs(fbm(vLocal*5.0)-0.5));
          col = mix(base*0.5, vec3(0.9,0.97,1.0), smoothstep(0.35,0.7,h)); col = mix(col, base*0.2, crack*0.7);`,
  lava:  `float h = fbm(vLocal*3.2); float crack = smoothstep(0.07,0.0,abs(fbm(vLocal*4.0 + time*0.02)-0.5));
          col = vec3(0.06,0.04,0.05) + base*0.3*h; glow = mix(vec3(1.0,0.25,0.02), base, 0.35) * crack * 2.2;`
};

const shader = (uniforms, fragmentShader, extra = {}) => new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader, ...extra });

export function makePlanet(type, color, size, time) {
  const uniforms = { time, base: { value: new THREE.Color(color) } };
  const planet = new THREE.Mesh(new THREE.SphereGeometry(size, 64, 48), shader(uniforms, `
    uniform float time; uniform vec3 base; varying vec3 vLocal; varying vec3 vNormalW; varying vec3 vPos;
    ${noise}
    void main(){
      vec3 col, night = vec3(0.0), glow = vec3(0.0);
      ${surface[type] || surface.rocky}
      float light = dot(vNormalW, normalize(-vPos));          // the sun is in the middle
      float day = smoothstep(-0.15, 0.6, light);
      float rim = pow(1.0 - max(dot(vNormalW, normalize(cameraPosition - vPos)), 0.0), 3.0);
      vec3 final = col * (0.09 + 1.35*day) + night*(1.0-day) + glow + base*rim*(0.35 + day);
      gl_FragColor = vec4(final, 1.0);
      #include <colorspace_fragment>
    }`));
  // Atmosphere: a soft halo around the planet
  planet.add(new THREE.Mesh(new THREE.SphereGeometry(size * 1.18, 48, 32), shader(uniforms, `
    uniform vec3 base; varying vec3 vNormalW; varying vec3 vPos;
    void main(){ float d = dot(vNormalW, normalize(vPos - cameraPosition));
      gl_FragColor = vec4(base, pow(clamp(d*1.6, 0.0, 1.0), 2.5) * 0.7);
      #include <colorspace_fragment>
    }`, { side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })));
  return planet;
}

export function makeRing(color, size) {
  const uniforms = { base: { value: new THREE.Color(color) }, inner: { value: size * 1.4 }, outer: { value: size * 2.3 } };
  const ring = new THREE.Mesh(new THREE.RingGeometry(size * 1.4, size * 2.3, 128), shader(uniforms, `
    uniform vec3 base; uniform float inner, outer; varying vec3 vPos; varying vec3 vLocal;
    varying vec3 vNormalW;
    ${noise}
    varying vec2 vXY;
    void main(){ float t = (length(vXY) - inner) / (outer - inner);
      float a = noise(vec3(t*38.0, 0.0, 0.0)) * smoothstep(0.0,0.1,t) * smoothstep(1.0,0.85,t);
      gl_FragColor = vec4(mix(base, vec3(1.0), a*0.5), a*0.9);
      #include <colorspace_fragment>
    }`, { side: THREE.DoubleSide, transparent: true, depthWrite: false }));
  ring.material.vertexShader = "varying vec2 vXY;\n" + vertexShader.replace("void main(){", "void main(){ vXY = position.xy;");
  ring.rotation.x = -1.25;
  return ring;
}

export function makeSun(time) {
  return new THREE.Mesh(new THREE.SphereGeometry(2.3, 64, 48), shader({ time }, `
    uniform float time; varying vec3 vLocal;
    ${noise}
    void main(){ float n = fbm(vLocal*4.0 + time*0.15); float m = fbm(vLocal*9.0 - time*0.2);
      vec3 col = mix(vec3(0.85,0.18,0.0), vec3(1.0,0.72,0.15), smoothstep(0.3,0.7,n));
      col += vec3(1.0,0.9,0.5) * smoothstep(0.55,0.8,m) * 0.6;
      gl_FragColor = vec4(col, 1.0);
      #include <colorspace_fragment>
    }`));
}
