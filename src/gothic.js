// Personality Islands: gothic cosmic addon.
// Runs after the main bundle, which exposes its scene and helpers on window.__PI (see tools/build.py).
// Chart math, ephemeris, toggles and the WebGL fallback all stay in the bundle untouched.

const SIGNS = ['Aries','Taurus','Gemini','Cancer','Leo','Virgo','Libra','Scorpio','Sagittarius','Capricorn','Aquarius','Pisces'];
const SIGN_GLYPH = ['♈','♉','♊','♋','♌','♍','♎','♏','♐','♑','♒','♓'].map(g => g + '\uFE0E');
const ELEMENTS = ['fire','earth','air','water'];
const EL_NAME = { fire: 'Fire', earth: 'Earth', air: 'Air', water: 'Water' };
const EL_COLOR = { fire: '#ff4fd8', earth: '#c9b6ff', air: '#dcd8f0', water: '#6f7bff' };
const MODES = ['Cardinal','Fixed','Mutable'];
const PLANET_GLYPH = { sun:'☉', moon:'☽', mercury:'☿', venus:'♀', mars:'♂', jupiter:'♃', saturn:'♄', uranus:'♅', neptune:'♆', pluto:'♇', asc:'AC' };
const ASPECT_WORD = { con:'conjunct', opp:'opposite', sq:'square', tri:'trine', sex:'sextile' };
const ASPECT_NATURE = { con:'Fusion', opp:'Tension', sq:'Tension', tri:'Harmony', sex:'Opportunity' };

// Traditional dignities, with modern rulers for the outer planets.
const DOMICILE = { sun:[4], moon:[3], mercury:[2,5], venus:[1,6], mars:[0,7], jupiter:[8,11], saturn:[9,10], uranus:[10], neptune:[11], pluto:[7] };
const EXALT = { sun:0, moon:1, mercury:5, venus:11, mars:9, jupiter:3, saturn:6, uranus:7, neptune:4, pluto:0 };
function dignity(kind, si) {
  if (!(kind in DOMICILE) || si == null) return null;
  if (DOMICILE[kind].includes(si)) return { name: 'Domicile', strong: true, line: 'Here it is at home and speaks with its full voice.' };
  if (EXALT[kind] === si) return { name: 'Exalted', strong: true, line: 'Here it is honoured, lifted to its finest expression.' };
  if (DOMICILE[kind].some(s => (s + 6) % 12 === si)) return { name: 'Detriment', weak: true, line: 'Here it is a stranger, and must learn another tongue.' };
  if ((EXALT[kind] + 6) % 12 === si) return { name: 'Fall', weak: true, line: 'Here it is humbled, and its gifts come the hard way.' };
  return { name: 'Peregrine', line: 'Here it wanders, taking colour from whatever it touches.' };
}
const ESSENCE = {
  sun: 'Your core flame', moon: 'Your inner tide', mercury: 'Your quicksilver mind', venus: 'Your longing',
  mars: 'Your will', jupiter: 'Your luck', saturn: 'Your discipline',
  uranus: 'Your lightning of change', neptune: 'Your dreaming', pluto: 'Your power to transform', asc: 'The face you show the night',
};
const EL_MOOD = {
  fire: 'burns in violet embers, quick to ignite and slow to forget',
  earth: 'rests in velvet stone, patient, rooted and real',
  air: 'turns like silver rings in twilight, curious and restless',
  water: 'glows in deep indigo pools, feeling everything beneath the surface',
};

const fmtDeg = (d, m) => `${d}°${String(m ?? 0).padStart(2, '0')}′`;
const fmtOrb = o => { const d = Math.floor(o), m = Math.round((o - d) * 60); return m === 60 ? `${d + 1}°00′` : `${d}°${String(m).padStart(2, '0')}′`; };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
const $ = s => document.querySelector(s);
const kindOf = e => e?.kind ?? e?.id;
const isBody = e => e && typeof e.signIndex === 'number' && kindOf(e) in PLANET_GLYPH;

function start(PI) {
  const { T } = PI;
  const V3 = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
  const LITE = PI.lite, CALM = PI.reducedMotion;
  const ADD = 2; // AdditiveBlending
  const SEA_Y = -30;
  const timeU = PI.uTime;
  const glowMats = []; // [material, baseIntensity] pulsed by the tour

  // ------------------------------------------------------------------ rim light
  const rim = new T.DirectionalLight(0xcfd4ff, 1.35);
  rim.position.set(80, 150, -260);
  PI.scene.add(rim);

  // ------------------------------------------------------------------ astral sea
  const seaMat = new T.ShaderMaterial({
    transparent: true,
    defines: LITE ? { LITE: 1 } : {},
    uniforms: { uTime: timeU, uFog: PI.uFog, uFogColor: { value: new T.Color(0x0a0619) }, uMoon: { value: V3(-90, 200, 140).normalize() } },
    vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float uTime; uniform vec3 uFogColor, uMoon; ${PI.fogGLSL} varying vec3 vW;
      float hsh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float nz(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
        return mix(mix(hsh(i), hsh(i+vec2(1,0)), f.x), mix(hsh(i+vec2(0,1)), hsh(i+vec2(1,1)), f.x), f.y); }
      float wav(vec2 p){ float t = uTime;
        float h = sin(p.x*0.045 + t*0.55)*0.6 + sin(p.y*0.061 - t*0.43)*0.5 + sin((p.x+p.y)*0.11 + t*0.9)*0.22 + sin(length(p)*0.09 - t*0.8)*0.3;
      #ifndef LITE
        h += nz(p*0.08 + t*0.05)*0.9 + nz(p*0.21 - t*0.09)*0.35;
      #endif
        return h; }
      void main(){
        vec2 p = vW.xz; float e = 0.9;
        vec3 n = normalize(vec3(wav(p - vec2(e,0.0)) - wav(p + vec2(e,0.0)), 2.2, wav(p - vec2(0.0,e)) - wav(p + vec2(0.0,e))));
        vec3 v = normalize(cameraPosition - vW);
        float fres = pow(1.0 - max(dot(n, v), 0.0), 3.0);
        vec3 col = vec3(0.016, 0.010, 0.035);
        vec3 irid = 0.5 + 0.5 * cos(6.2832 * (fres * 0.8 + n.x * 1.6 + n.z * 1.2 + vec3(0.0, 0.2, 0.42)));
        irid = mix(vec3(0.36, 0.2, 0.62), vec3(0.8, 0.78, 0.92), irid.g) * mix(vec3(0.7, 0.4, 1.0), vec3(1.0), irid.b);
        col += irid * min(fres, 0.7) * 0.15;
        col += vec3(0.09, 0.03, 0.16) * (1.0 - n.y) * 2.5;
      #ifndef LITE
        float sp = pow(max(dot(reflect(-uMoon, n), v), 0.0), 140.0);
        col += vec3(0.85, 0.85, 1.0) * sp * 2.4;
        float glint = step(0.985, nz(p * 0.9 + uTime * 0.3)) * fres;
        col += vec3(0.8, 0.7, 1.0) * glint * 1.8;
      #endif
        float r = length(p);
        float a = (1.0 - smoothstep(380.0, 470.0, r)) * 0.97;
        float d = length(vW - cameraPosition);
        col = mix(uFogColor, col, fogFade(d));
        gl_FragColor = vec4(col, a); }`,
  });
  const sea = new T.Mesh(new T.CircleGeometry(480, LITE ? 64 : 128), seaMat);
  sea.rotation.x = -Math.PI / 2; sea.position.y = SEA_Y; sea.renderOrder = -1;
  PI.scene.add(sea);

  // lavender shoreline mist rings that follow each island
  const mistMat = new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: ADD,
    uniforms: { uTime: timeU, uFog: PI.uFog, uC: { value: new T.Color(0xcdb2ff).multiplyScalar(1.15) } },
    vertexShader: `varying vec2 vP; varying vec3 vV; void main(){ vP = position.xy; vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = -mv.xyz; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float uTime; uniform vec3 uC; ${PI.fogGLSL} varying vec2 vP; varying vec3 vV;
      void main(){ float r = length(vP), a = atan(vP.y, vP.x);
        float ring = exp(-pow((r - 1.55) / 0.32, 2.0)) * 0.75 + exp(-pow((r - 2.1) / 0.18, 2.0)) * 0.3;
        float wisp = 0.6 + 0.4 * sin(a * 5.0 + uTime * 0.7 + r * 3.0) * sin(a * 3.0 - uTime * 0.45);
        gl_FragColor = vec4(uC, ring * wisp * 0.4 * fogFade(length(vV))); }`,
  });
  const mistGeo = new T.RingGeometry(0.9, 2.6, 72, 1);
  const mists = [];
  const islandWorld = e => (e.group ? e.group.getWorldPosition(V3()) : e.pos.clone());
  for (const e of PI.islands) {
    if (!e.pos) continue;
    const m = new T.Mesh(mistGeo, mistMat);
    m.rotation.x = -Math.PI / 2; m.scale.setScalar(e.size || 8); m.renderOrder = 2;
    PI.scene.add(m); mists.push([m, e]);
  }

  // ------------------------------------------------------------------ star layers (parallax) + constellation filaments
  const starMat = new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: ADD,
    uniforms: { uTime: timeU, uMap: { value: PI.dotTex } },
    vertexShader: `attribute float aSeed; attribute float aSize; uniform float uTime; varying float vA;
      void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0);
        float tw = 0.65 + 0.35 * sin(uTime * (0.6 + aSeed * 1.7) + aSeed * 60.0); vA = tw;
        gl_PointSize = aSize * tw * (900.0 / -mv.z); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform sampler2D uMap; varying float vA; void main(){ vec4 t = texture2D(uMap, gl_PointCoord); gl_FragColor = vec4(vec3(0.92, 0.9, 1.0) * 1.7, t.a * vA); }`,
  });
  const shell = (count, rMin, rMax, size, seed) => {
    let s = seed; const rnd = () => ((s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9 | 0) >>> 0) / 4294967296;
    const pos = new Float32Array(count * 3), seeds = new Float32Array(count), sizes = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const v = V3().setFromSphericalCoords(rMin + rnd() * (rMax - rMin), Math.acos(-0.05 + rnd() * 1.05), rnd() * Math.PI * 2);
      pos.set([v.x, v.y, v.z], i * 3); seeds[i] = rnd(); sizes[i] = size * (0.5 + rnd() ** 3 * 1.8);
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(pos, 3));
    g.setAttribute('aSeed', new T.BufferAttribute(seeds, 1));
    g.setAttribute('aSize', new T.BufferAttribute(sizes, 1));
    const p = new T.Points(g, starMat); p.frustumCulled = false; PI.scene.add(p); return p;
  };
  const nearStars = shell(LITE ? 260 : 700, 620, 900, 2.2, 7);
  const midStars = shell(LITE ? 300 : 900, 1000, 1500, 3.0, 19);
  PI.frame.push((t, dt) => { nearStars.rotation.y += dt * 0.006; midStars.rotation.y += dt * 0.003; });

  {
    let s = 4242; const rnd = () => ((s = Math.imul(s ^ (s >>> 13), 1274126177) + 0x6d2b79f5 | 0) >>> 0) / 4294967296;
    const lines = [], nodes = [];
    for (let c = 0; c < 11; c++) {
      const center = V3().setFromSphericalCoords(1900, Math.acos(0.18 + rnd() * 0.7), rnd() * Math.PI * 2);
      const tA = V3(0, 1, 0).cross(center).normalize(), tB = center.clone().cross(tA).normalize();
      const pts = []; let u = 0, v = 0;
      const n = 4 + Math.floor(rnd() * 3);
      for (let i = 0; i < n; i++) {
        u += (rnd() - 0.3) * 120; v += (rnd() - 0.5) * 120;
        pts.push(center.clone().addScaledVector(tA, u).addScaledVector(tB, v).setLength(1900));
      }
      for (let i = 1; i < n; i++) lines.push(pts[i - 1], pts[i]);
      if (n > 4) lines.push(pts[1], pts[n - 1]);
      nodes.push(...pts);
    }
    const lg = new T.BufferGeometry().setFromPoints(lines);
    PI.scene.add(new T.LineSegments(lg, new T.LineBasicMaterial({ color: 0xd8d3ea, transparent: true, opacity: 0.2, fog: false, depthWrite: false })));
    const ng = new T.BufferGeometry().setFromPoints(nodes);
    PI.scene.add(new T.Points(ng, new T.PointsMaterial({ map: PI.dotTex, color: new T.Color(0xf1ecff).multiplyScalar(1.9), size: 5, sizeAttenuation: false, transparent: true, depthWrite: false, fog: false, blending: ADD })));
  }

  // ------------------------------------------------------------------ gothic island sanctuaries
  const silver = new T.MeshStandardMaterial({ color: 0x8b8599, metalness: 0.95, roughness: 0.4, emissive: 0x140a24, flatShading: false });
  const obsidian = new T.MeshStandardMaterial({ color: 0x0b0812, metalness: 0.55, roughness: 0.16, flatShading: true });
  const amethyst = new T.MeshStandardMaterial({ color: 0x5a2aa0, emissive: 0xa463ff, emissiveIntensity: LITE ? 1.1 : 1.6, metalness: 0.1, roughness: 0.18, flatShading: true });
  const quartz = new T.MeshStandardMaterial({ color: 0xe6dcff, emissive: 0xb89dff, emissiveIntensity: 1.05, metalness: 0.05, roughness: 0.2, flatShading: true, transparent: true, opacity: 0.92 });
  const moss = new T.MeshStandardMaterial({ color: 0x1a2117, emissive: 0x0b0f0c, roughness: 1, flatShading: true });
  glowMats.push([amethyst, amethyst.emissiveIntensity], [quartz, quartz.emissiveIntensity]);

  const runeMat = new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: ADD, side: 2,
    uniforms: { uTime: timeU, uFog: PI.uFog, uC: { value: new T.Color(0xc9a2ff).multiplyScalar(2.1) }, uPulse: { value: 1 } },
    vertexShader: `varying vec2 vP; varying vec3 vV; void main(){ vP = position.xy; vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = -mv.xyz; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float uTime, uPulse; uniform vec3 uC; ${PI.fogGLSL} varying vec2 vP; varying vec3 vV;
      float h(float n){ return fract(sin(n) * 43758.5453); }
      void main(){ float r = length(vP), a = atan(vP.y, vP.x) / 6.2832 + 0.5;
        float k = a * 36.0 + uTime * 0.04; float cell = floor(k), f = fract(k);
        float band = smoothstep(1.06, 1.08, r) * (1.0 - smoothstep(1.16, 1.18, r));
        float y = (r - 1.07) / 0.1;
        float g1 = step(0.25, f) * step(f, 0.32) * step(0.1, y) * step(y, 0.9);
        float g2 = step(0.32, f) * step(f, 0.7) * step(abs(y - mix(0.25, 0.75, h(cell))), 0.06);
        float g3 = step(0.62, f) * step(f, 0.68) * step(h(cell + 3.1), 0.55) * step(0.2, y) * step(y, 0.8);
        float line = exp(-pow((r - 1.045) / 0.006, 2.0)) + exp(-pow((r - 1.195) / 0.006, 2.0));
        float glyph = max(g1, max(g2, g3)) * band;
        float flick = 0.75 + 0.25 * sin(uTime * 2.0 + cell * 1.7);
        gl_FragColor = vec4(uC, (glyph * flick + line * 0.6) * uPulse * fogFade(length(vV))); }`,
  });
  glowMats.push([runeMat.uniforms.uPulse, 1]);
  const runeGeo = new T.RingGeometry(1.03, 1.21, 120, 1);
  const crystalGeo = new T.OctahedronGeometry(1, 0);
  const torusGeo = new T.TorusGeometry(1, 0.012, 6, 96);
  const thinTorus = new T.TorusGeometry(1, 0.008, 5, 96);
  const spireGeo = new T.ConeGeometry(1, 1, 5, 1);
  const monoGeo = new T.CylinderGeometry(0.7, 1, 1, 4, 1);
  const lumpGeo = new T.IcosahedronGeometry(1, 0);
  const poolGeo = new T.CircleGeometry(1, 28);
  const poolMat = new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: ADD,
    uniforms: { uTime: timeU, uFog: PI.uFog },
    vertexShader: `varying vec2 vP; varying vec3 vV; void main(){ vP = position.xy; vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = -mv.xyz; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float uTime; ${PI.fogGLSL} varying vec2 vP; varying vec3 vV;
      void main(){ float r = length(vP); float pulse = 0.7 + 0.3 * sin(uTime * 1.6 + vP.x * 3.0);
        vec3 c = mix(vec3(0.25, 0.32, 1.6), vec3(0.75, 0.4, 1.8), smoothstep(0.0, 1.0, r));
        float a = (1.0 - smoothstep(0.75, 1.0, r)) * (0.55 + 0.45 * sin(r * 14.0 - uTime * 2.2)) * pulse;
        gl_FragColor = vec4(c, a * fogFade(length(vV))); }`,
  });
  const dotMat = (hex, k, size) => new T.PointsMaterial({ map: PI.dotTex, color: new T.Color(hex).multiplyScalar(k), size, sizeAttenuation: true, transparent: true, depthWrite: false, blending: ADD });
  const emberMat = dotMat(0xff4fd8, 2.2, 0.55), mistDot = dotMat(0xb9a7e6, 0.6, 3.2);

  function cluster(parent, x, y, z, k, n, down) {
    const g = new T.Group(); g.position.set(x, y, z);
    for (let i = 0; i < n; i++) {
      const c = new T.Mesh(crystalGeo, amethyst);
      const s = k * (0.55 + (i === 0 ? 0.5 : Math.random() * 0.35));
      c.scale.set(s * 0.32, s * 1.25, s * 0.32);
      c.position.set((Math.random() - 0.5) * k * 0.7, (down ? -1 : 1) * s * 0.9, (Math.random() - 0.5) * k * 0.7);
      c.rotation.set((Math.random() - 0.5) * 0.7 + (down ? Math.PI : 0), Math.random() * 3, (Math.random() - 0.5) * 0.7);
      g.add(c);
    }
    parent.add(g); return g;
  }
  function riser(parent, mat, count, radius, height, speed) {
    const pos = new Float32Array(count * 3), seeds = [];
    for (let i = 0; i < count; i++) seeds.push([Math.random() * Math.PI * 2, Math.random(), radius * (0.3 + Math.random() * 0.7)]);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3));
    const p = new T.Points(g, mat); p.frustumCulled = false; parent.add(p);
    PI.frame.push(t => {
      for (let i = 0; i < count; i++) { const [a, ph, r] = seeds[i], f = (ph + t * speed) % 1;
        pos[i * 3] = Math.cos(a + t * 0.2) * r; pos[i * 3 + 1] = f * height; pos[i * 3 + 2] = Math.sin(a + t * 0.2) * r; }
      g.attributes.position.needsUpdate = true;
    });
  }

  // darken the islands toward basalt and obsidian, keeping a trace of each one's own colour
  const basalt = new T.Color(0x110b1c), seen = new Set();
  for (const e of PI.islands) e.group?.traverse(o => {
    const m = o.material;
    if (!m || seen.has(m) || !m.isMeshStandardMaterial || m.emissiveIntensity > 0.5 && m.emissive?.getHex()) return;
    seen.add(m); m.color.lerp(basalt, 0.42); m.roughness = Math.min(m.roughness, 0.7); m.metalness = Math.max(m.metalness, 0.15);
  });

  const accentsByEl = { fire: [], earth: [], air: [], water: [] };
  for (const e of PI.islands) {
    const si = typeof e.signIndex === 'number' ? e.signIndex : null;
    if (si == null || !e.pos) continue;
    const el = ELEMENTS[si % 4], size = e.size || 8, k = size / 11;
    const host = e.group || PI.scene;
    host.updateMatrixWorld(true);
    const box = new T.Box3().setFromObject(host);
    const root = new T.Group();
    root.position.copy(e.group ? e.group.worldToLocal(e.pos.clone()) : e.pos);
    host.add(root);
    accentsByEl[el].push(root);
    const lip = -size * 0.14, under = Math.min(-size * 0.5, box.min.y - e.pos.y + size * 0.15);
    const R = size * 1.0;

    // tarnished silver filigree + etched neon-lavender rune band
    const f1 = new T.Mesh(torusGeo, silver); f1.scale.set(R * 1.02, R * 1.02, R * 1.6); f1.rotation.x = Math.PI / 2; f1.position.y = lip; root.add(f1);
    const f2 = new T.Mesh(thinTorus, silver); f2.scale.set(R * 1.12, R * 1.12, R); f2.rotation.set(Math.PI / 2 + 0.05, 0, 0.04); f2.position.y = lip - size * 0.04; root.add(f2);
    const runes = new T.Mesh(runeGeo, runeMat); runes.scale.setScalar(R); runes.rotation.x = -Math.PI / 2; runes.position.y = lip + 0.05; root.add(runes);
    // amethyst crystal clusters on the rim and hanging beneath like stalactites
    const a0 = (e.lon || 0) * 0.0174;
    for (let i = 0; i < 3; i++) { const a = a0 + i * 2.1; cluster(root, Math.cos(a) * R * 0.92, lip, Math.sin(a) * R * 0.92, k * 1.4, 3, false); }
    cluster(root, 0, under, 0, k * 2.2, 4, true);

    if (el === 'fire') {
      for (let i = 0; i < 3; i++) { const a = a0 + 1.05 + i * 2.1, h = size * (0.75 + i * 0.18);
        const s = new T.Mesh(spireGeo, obsidian); s.scale.set(k * 0.9, h, k * 0.9); s.position.set(Math.cos(a) * R * 0.98, lip + h / 2, Math.sin(a) * R * 0.98); root.add(s); }
      if (!LITE) riser(root, emberMat, 26, R, size * 1.8, 0.18);
    } else if (el === 'earth') {
      const a = a0 + 1.05, m = new T.Mesh(monoGeo, quartz); m.scale.set(k * 0.9, size * 1.05, k * 0.9);
      m.position.set(Math.cos(a) * R * 0.95, lip + size * 0.52, Math.sin(a) * R * 0.95); m.rotation.y = 0.4; root.add(m);
      for (let i = 0; i < 6; i++) { const b = a + (i - 2.5) * 0.28, l = new T.Mesh(lumpGeo, moss);
        l.scale.set(k * 1.3, k * 0.45, k * 1.3); l.position.set(Math.cos(b) * R * 1.0, lip + k * 0.2, Math.sin(b) * R * 1.0); root.add(l); }
    } else if (el === 'air') {
      const ringA = new T.Mesh(thinTorus, silver), ringB = new T.Mesh(thinTorus, silver), ringC = new T.Mesh(torusGeo, silver);
      ringA.scale.setScalar(R * 1.4); ringB.scale.setScalar(R * 1.55); ringC.scale.setScalar(R * 1.25);
      const astro = new T.Group(); astro.position.y = size * 0.75; astro.add(ringA, ringB, ringC); root.add(astro);
      const ph = Math.random() * 6;
      PI.frame.push((t, dt) => { ringA.rotation.x = 1.2 + Math.sin(t * 0.3 + ph) * 0.3; ringB.rotation.z = t * 0.22 + ph; ringB.rotation.x = 0.4; ringC.rotation.x = Math.PI / 2 + Math.sin(t * 0.25) * 0.12; astro.rotation.y += dt * 0.1; });
      if (!LITE) riser(root, mistDot, 14, R * 1.3, size * 1.2, 0.05);
    } else {
      for (let i = 0; i < 3; i++) { const a = a0 + 1.05 + i * 2.1, p = new T.Mesh(poolGeo, poolMat);
        p.scale.setScalar(size * 0.17); p.rotation.x = -Math.PI / 2; p.position.set(Math.cos(a) * R * 0.78, lip + 0.12, Math.sin(a) * R * 0.78); root.add(p); }
      const deep = new T.Mesh(poolGeo, poolMat); deep.scale.setScalar(size * 0.5); deep.rotation.x = Math.PI / 2; deep.position.y = under * 0.55; root.add(deep);
    }
  }

  PI.frame.push(() => {
    for (const [m, e] of mists) { const w = islandWorld(e); m.position.set(w.x, SEA_Y + 0.35, w.z); }
  });

  // ------------------------------------------------------------------ audio
  const audio = (() => {
    let shimmer = null, noise = null;
    const ctx = () => (PI.soundOn ? PI.audio : null);
    const env = (c, g, t, peak, dur, attack = 0.01) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); };
    const tone = (c, type, f, t, dur, peak, dest, attack) => { const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = f; env(c, g, t, peak, dur, attack); o.connect(g); g.connect(dest || c.destination); o.start(t); o.stop(t + dur + 0.05); return o; };
    const noiseBuf = c => { if (noise && noise.sampleRate === c.sampleRate) return noise; const b = c.createBuffer(1, c.sampleRate, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return (noise = b); };
    return {
      // velvety drone additions + glass-harp shimmer, started with the bundle's drone on the Sound toggle
      drone(c, master) {
        const out = [];
        const velvet = c.createOscillator(), vg = c.createGain(); velvet.type = 'triangle'; velvet.frequency.value = 82.41; velvet.detune.value = -6; vg.gain.value = 0.12; velvet.connect(vg); vg.connect(master); velvet.start(); out.push(velvet);
        const sg = c.createGain(); sg.gain.value = 0.0001; sg.connect(c.destination);
        const hp = c.createBiquadFilter(); hp.type = 'bandpass'; hp.frequency.value = 1400; hp.Q.value = 0.7; hp.connect(sg);
        for (const [f, amp, rate] of [[659.25, 0.5, 0.11], [987.77, 0.35, 0.07], [1318.5, 0.22, 0.05], [1975.5, 0.1, 0.13]]) {
          const o = c.createOscillator(), g = c.createGain(), l = c.createOscillator(), lg = c.createGain();
          o.type = 'sine'; o.frequency.value = f; o.detune.value = (Math.random() - 0.5) * 8; g.gain.value = amp * 0.5;
          l.frequency.value = rate; lg.gain.value = amp * 0.5; l.connect(lg); lg.connect(g.gain);
          o.connect(g); g.connect(hp); o.start(); l.start(); out.push(o, l);
        }
        sg.gain.linearRampToValueAtTime(LITE ? 0.006 : 0.009, c.currentTime + 2.5);
        shimmer = sg; return out;
      },
      fade() { if (shimmer) { const c = shimmer.context, t = c.currentTime; shimmer.gain.cancelScheduledValues(t); shimmer.gain.setValueAtTime(Math.max(shimmer.gain.value, 0.0001), t); shimmer.gain.exponentialRampToValueAtTime(0.0001, t + 0.25); shimmer = null; } },
      chime() { const c = ctx(); if (!c) return; const t = c.currentTime;
        for (const [r, a, d] of [[1, 0.05, 1.4], [2.756, 0.025, 0.9], [5.404, 0.012, 0.6], [1.003, 0.03, 1.6]]) tone(c, 'sine', 1174.66 * r, t, d, a, null, 0.004);
        tone(c, 'sine', 1760, t + 0.07, 1.1, 0.02, null, 0.004); },
      chord(notes, type = 'triangle') { const c = ctx(); if (!c) return; const t = c.currentTime, lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1800; lp.connect(c.destination);
        notes.forEach((f, i) => { tone(c, type, f, t + i * 0.05, 2.2, 0.04, lp, 0.12); tone(c, 'sine', f * 2, t + i * 0.05, 1.6, 0.012, lp, 0.12); }); },
      trine() { this.chord([220, 277.18, 329.63, 440]); },
      sextile() { this.chord([293.66, 440, 587.33], 'sine'); },
      crackle() { const c = ctx(); if (!c) return; const t = c.currentTime, src = c.createBufferSource(), bp = c.createBiquadFilter(), g = c.createGain();
        src.buffer = noiseBuf(c); bp.type = 'bandpass'; bp.frequency.value = 2600; bp.Q.value = 1.4; g.gain.value = 0;
        for (let i = 0; i < 14; i++) { const s = t + i * 0.035 + Math.random() * 0.02; g.gain.setValueAtTime(0.0001, s); g.gain.linearRampToValueAtTime(0.09 * Math.random() + 0.02, s + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, s + 0.03); }
        src.connect(bp); bp.connect(g); g.connect(c.destination); src.start(t); src.stop(t + 0.6);
        const z = c.createOscillator(), zg = c.createGain(); z.type = 'sawtooth'; z.frequency.setValueAtTime(880, t); z.frequency.exponentialRampToValueAtTime(70, t + 0.35); env(c, zg, t, 0.025, 0.4, 0.005); z.connect(zg); zg.connect(c.destination); z.start(t); z.stop(t + 0.45); },
      tick() { const c = ctx(); if (!c) return; const t = c.currentTime, src = c.createBufferSource(), hp = c.createBiquadFilter(), g = c.createGain();
        src.buffer = noiseBuf(c); hp.type = 'highpass'; hp.frequency.value = 3200; env(c, g, t, 0.05, 0.03, 0.001); src.connect(hp); hp.connect(g); g.connect(c.destination); src.start(t, Math.random() * 0.5); src.stop(t + 0.05);
        tone(c, 'square', 1900, t, 0.02, 0.006); },
    };
  })();
  window.__PIaudio = audio;

  let lastSel = PI.sel.selected, lastAsp = PI.sel.aspect;
  PI.frame.push(() => {
    const s = PI.sel;
    if (s.aspect !== lastAsp) { lastAsp = s.aspect; if (s.aspect) { const ty = s.aspect.type; ty === 'opp' || ty === 'sq' ? audio.crackle() : ty === 'sex' ? audio.sextile() : audio.trine(); } }
    if (s.selected !== lastSel) { lastSel = s.selected; if (s.selected && !s.aspect) audio.chime(); }
  });
  let lastTick = 0;
  const tickSoon = () => { const n = performance.now(); if (n - lastTick > 55) { lastTick = n; audio.tick(); } };
  for (const sel of ['#tbSlide', '#skyWhen', '#progWhen', '#srWhen']) $(sel)?.addEventListener('input', tickSoon);
  $('#tbSpans')?.addEventListener('click', tickSoon);
  for (const sel of ['#skyBtn', '#progBtn', '#srBtn', '#tbNow']) $(sel)?.addEventListener('click', tickSoon);

  // ------------------------------------------------------------------ inspector drawer
  const visibleAspects = () => PI.aspects.filter(a => a.uniforms && PI.beamSets[a.set ?? 'x']?.visible).sort((a, b) => a.orb - b.orb);
  function nextAspect() {
    const list = visibleAspects(); if (!list.length) return PI.toast('No aspect beams are on show.');
    const cur = PI.sel.aspect, id = PI.sel.selected;
    let pool = id ? list.filter(a => a.from === id || a.to === id) : list;
    if (!pool.length) pool = list;
    const i = cur ? pool.indexOf(cur) : -1;
    PI.selectAspect(pool[(i + 1) % pool.length]);
  }
  function focusAspect(a) {
    const u = a.uniforms, p0 = u.uP0.value, p1 = u.uP1.value, p2 = u.uP2.value;
    const mid = p0.clone().multiplyScalar(0.25).addScaledVector(p1, 0.5).addScaledVector(p2, 0.25);
    const span = p0.distanceTo(p2);
    PI.fly(mid.clone().addScaledVector(u.uSide.value, Math.max(40, span * 0.55)).add(V3(0, 22, 0)), mid, 1.6);
  }
  function inspectorHTML() {
    const a = PI.sel.aspect;
    if (a) {
      const f = PI.byId[a.from], t = PI.byId[a.to]; if (!f || !t) return '';
      return `<div class="pi-insp" data-k="a:${esc(a.key)}"><dl>
        <div><dt>Aspect</dt><dd>${esc(a.look?.name || a.type)}</dd></div>
        <div><dt>Nature</dt><dd class="${a.type === 'opp' || a.type === 'sq' ? 'dig-weak' : 'dig-strong'}">${ASPECT_NATURE[a.type] || ''}</dd></div>
        <div><dt>Orb</dt><dd>${fmtOrb(a.orb)}</dd></div></dl>
        <p>${esc(f.name)} in ${esc(f.sign)} ${ASPECT_WORD[a.type] || ''} ${esc(t.name)} in ${esc(t.sign)}. ${a.type === 'opp' || a.type === 'sq' ? 'Lightning crosses the dark water between them.' : 'A quiet current of light runs between them.'}</p>
        <div class="pi-nav"><button type="button" data-pi="focus">Focus Camera</button><button type="button" data-pi="next">Next Aspect</button></div></div>`;
    }
    const e = PI.byId[PI.sel.selected];
    if (!isBody(e)) return '';
    const kind = kindOf(e), el = ELEMENTS[e.signIndex % 4], dig = dignity(kind, e.signIndex);
    const hn = e.houseNum || parseInt(e.hs, 10) || 0;
    const house = hn ? `${hn}${hn === 1 ? 'st' : hn === 2 ? 'nd' : hn === 3 ? 'rd' : 'th'}` : '—';
    const line = `${ESSENCE[kind] || esc(e.name)} ${EL_MOOD[el]} in ${esc(e.sign)}. ${dig ? dig.line : ''}`;
    return `<div class="pi-insp" data-k="p:${esc(e.id)}"><dl>
      <div><dt>Sign</dt><dd>${SIGN_GLYPH[e.signIndex]} ${esc(e.sign)}</dd></div>
      <div><dt>Degree</dt><dd>${fmtDeg(e.d, e.m)}</dd></div>
      <div><dt>House</dt><dd>${house}</dd></div>
      <div><dt>Element</dt><dd style="color:${EL_COLOR[el]}">${EL_NAME[el]} · ${MODES[e.signIndex % 3]}</dd></div>
      ${dig ? `<div><dt>Dignity</dt><dd class="${dig.strong ? 'dig-strong' : dig.weak ? 'dig-weak' : ''}">${dig.name}</dd></div>` : ''}
      </dl><p>${line}</p>
      <div class="pi-nav"><button type="button" data-pi="focus">Focus Camera</button><button type="button" data-pi="next">Next Aspect</button></div></div>`;
  }
  const card = PI.card;
  const augment = () => {
    if (!card.classList.contains('open')) return;
    const html = inspectorHTML(); if (!html) return;
    const key = html.match(/data-k="([^"]*)"/)[1];
    const have = card.querySelector('.pi-insp');
    if (have?.dataset.k === key) return;
    have?.remove();
    const head = card.querySelector('.card-head');
    head ? head.insertAdjacentHTML('afterend', html) : card.insertAdjacentHTML('afterbegin', html);
  };
  new MutationObserver(augment).observe(card, { childList: true, subtree: false, attributes: true, attributeFilter: ['class'] });
  card.addEventListener('click', ev => {
    const b = ev.target.closest('[data-pi]'); if (!b) return;
    if (b.dataset.pi === 'next') return nextAspect();
    if (PI.sel.aspect) return focusAspect(PI.sel.aspect);
    if (PI.sel.selected) PI.select(PI.sel.selected);
  });

  // ------------------------------------------------------------------ collapsible sidebar
  const hide = document.createElement('button');
  hide.id = 'hudHide'; hide.className = 'tool'; hide.type = 'button'; hide.title = 'Hide the panel'; hide.setAttribute('aria-label', 'Hide the panel');
  hide.innerHTML = '<svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 2.5 4.5 7 9 11.5"/></svg>';
  $('#menuToggle')?.before(hide);
  const show = document.createElement('button');
  show.id = 'hudShow'; show.className = 'panel'; show.type = 'button'; show.setAttribute('aria-label', 'Show the panel');
  show.innerHTML = '<svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 2.5 9.5 7 5 11.5"/></svg><span>Islands</span>';
  document.body.append(show);
  const setHud = hidden => { document.body.classList.toggle('pi-hud-hidden', hidden); (hidden ? show : hide).focus({ preventScroll: true }); try { localStorage.setItem('personality-islands.hud', hidden ? '0' : '1'); } catch {} };
  hide.addEventListener('click', () => setHud(true));
  show.addEventListener('click', () => setHud(false));
  try { if (localStorage.getItem('personality-islands.hud') === '0' && !PI.mobile()) document.body.classList.add('pi-hud-hidden'); } catch {}

  // ------------------------------------------------------------------ shareable chart card
  const share = buildShare(PI, T, V3);

  // ------------------------------------------------------------------ guided tour
  window.__PItour = buildTour(PI, V3, accentsByEl, glowMats, share, setHud);
}

// ====================================================================== share card
function buildShare(PI, T) {
  const dlg = document.createElement('dialog');
  dlg.className = 'panel pi-dlg'; dlg.id = 'shareDialog'; dlg.setAttribute('aria-labelledby', 'shareTitle');
  dlg.innerHTML = `<header><div><p class="eyebrow">Personality Islands</p><h2 id="shareTitle">Share Chart</h2></div><button type="button" class="pi-x" aria-label="Close">×</button></header>
    <div class="pi-preview"><canvas width="16" height="9" aria-label="Chart card preview"></canvas></div>
    <div class="pi-row">
      <div class="pi-seg" role="group" aria-label="Card shape"><button type="button" data-r="wide" aria-pressed="true">16:9 Widescreen</button><button type="button" data-r="tall" aria-pressed="false">4:5 Portrait</button></div>
      <div class="pi-actions"><button type="button" class="btn primary" data-a="dl">Download PNG</button><button type="button" class="btn" data-a="copy">Copy Image to Clipboard</button></div>
    </div>
    <p class="pi-note" role="status"></p>`;
  document.body.append(dlg);
  const cv = dlg.querySelector('canvas'), note = dlg.querySelector('.pi-note');
  let ratio = 'wide';

  function snapshot(w, h) {
    const r = PI.renderer, c = PI.composer, cam = PI.camera;
    const pr = r.getPixelRatio(), sz = r.getSize(new T.Vector2());
    const view = cam.view && cam.view.enabled ? { ...cam.view } : null, aspect = cam.aspect;
    const labels = PI.sel.hover;
    cam.clearViewOffset();
    r.setPixelRatio(1); r.setSize(w, h, false); c.setPixelRatio(1); c.setSize(w, h);
    cam.aspect = w / h; cam.updateProjectionMatrix();
    const out = document.createElement('canvas'); out.width = w; out.height = h;
    const g = out.getContext('2d');
    // Draw in the same task as the render, so the canvas is read before the browser clears it:
    // no preserveDrawingBuffer needed.
    PI.render(); g.drawImage(r.domElement, 0, 0, w, h);
    const px = g.getImageData(w >> 1, h >> 1, 1, 1).data, px2 = g.getImageData(w >> 2, h >> 2, 1, 1).data;
    if (px[3] === 0 && px2[3] === 0) { r.render(PI.scene, cam); g.drawImage(r.domElement, 0, 0, w, h); }
    r.setPixelRatio(pr); r.setSize(sz.x, sz.y, false); c.setPixelRatio(pr); c.setSize(sz.x, sz.y);
    cam.aspect = aspect; cam.updateProjectionMatrix();
    if (view) cam.setViewOffset(view.fullWidth, view.fullHeight, view.offsetX, view.offsetY, view.width, view.height);
    PI.render(); PI.sel.hover = labels;
    return out;
  }

  function facts() {
    const W = PI.chart || {}, q = PI.quiet, mode = PI.mode, by = PI.byId;
    const bodies = PI.islands.filter(e => isBody(e) && !e.transit && !(e.owner > 0));
    const els = { fire: 0, earth: 0, air: 0, water: 0 };
    for (const e of bodies) els[ELEMENTS[e.signIndex % 4]]++;
    const dom = Object.entries(els).sort((a, b) => b[1] - a[1])[0][0];
    const ascE = bodies.find(e => kindOf(e) === 'asc') || by.asc;
    const big = [['Sun', '☉', by.sun], ['Moon', '☽', by.moon], ['Rising', 'AC', ascE]].filter(b => b[2]);
    const asp = PI.aspects.filter(a => a.uniforms && PI.beamSets[a.set ?? 'x']?.visible && by[a.from] && by[a.to]).sort((a, b) => a.orb - b.orb).slice(0, 3);
    const modeTitle = { natal: 'Natal Chart', transits: 'Transits', prog: 'Progressed Chart', progressed: 'Progressed Chart', return: 'Solar Return', synastry: 'Synastry' }[mode] || 'Natal Chart';
    let title, sub = '';
    if (q) { title = mode === 'natal' ? 'A Private Chart' : modeTitle; }
    else {
      const nm = W.name || 'Natal chart';
      title = mode === 'synastry' && PI.synastry?.names ? PI.synastry.names.join(' × ') : mode === 'natal' ? nm : `${nm} · ${modeTitle}`;
      sub = [W.when, W.where].filter(Boolean).join('  ·  ');
    }
    return { q, title, sub, modeTitle, els, dom, big, asp, total: bodies.length };
  }

  const SERIF = '"Cormorant Garamond","Cormorant","Iowan Old Style","Palatino Linotype",Palatino,Georgia,serif';
  const SANS = 'ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif';
  const GLYPH = '"Segoe UI Symbol","Noto Sans Symbols","Noto Sans Symbols 2","Apple Symbols","DejaVu Sans",sans-serif';

  function fitText(g, text, font, size, maxW) { let s = size; do { g.font = font.replace('{s}', s); } while (g.measureText(text).width > maxW && (s -= 2) > 14); return s; }

  function ornament(g, W, H, m) {
    g.save();
    g.strokeStyle = 'rgba(222,214,245,.7)'; g.lineWidth = 2; g.strokeRect(m, m, W - 2 * m, H - 2 * m);
    g.strokeStyle = 'rgba(185,140,255,.55)'; g.lineWidth = 1; g.strokeRect(m + 10, m + 10, W - 2 * m - 20, H - 2 * m - 20);
    const corner = (x, y, sx, sy) => {
      g.save(); g.translate(x, y); g.scale(sx, sy);
      g.strokeStyle = 'rgba(232,224,255,.85)'; g.lineWidth = 1.6;
      g.beginPath(); g.arc(0, 0, 46, 0, Math.PI / 2); g.stroke();
      g.beginPath(); g.arc(0, 0, 30, 0, Math.PI / 2); g.stroke();
      g.beginPath(); g.moveTo(54, 0); g.bezierCurveTo(70, 10, 64, 28, 50, 24); g.bezierCurveTo(40, 21, 44, 10, 52, 12); g.stroke();
      g.beginPath(); g.moveTo(0, 54); g.bezierCurveTo(10, 70, 28, 64, 24, 50); g.bezierCurveTo(21, 40, 10, 44, 12, 52); g.stroke();
      g.fillStyle = 'rgba(200,160,255,.95)'; g.beginPath(); g.moveTo(16, 6); g.lineTo(22, 16); g.lineTo(16, 26); g.lineTo(10, 16); g.closePath(); g.fill();
      g.fillStyle = '#f3eeff'; g.beginPath(); g.arc(34, 34, 3, 0, 7); g.fill();
      g.restore();
    };
    corner(m, m, 1, 1); corner(W - m, m, -1, 1); corner(m, H - m, 1, -1); corner(W - m, H - m, -1, -1);
    const star = (x, y, r) => { g.save(); g.translate(x, y); g.fillStyle = '#efe6ff'; g.shadowColor = 'rgba(185,140,255,.9)'; g.shadowBlur = 12; g.beginPath();
      for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, rr = i % 2 ? r * 0.32 : r; g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } g.closePath(); g.fill(); g.restore(); };
    for (const [x, y, hz] of [[W / 2, m, 1], [W / 2, H - m, 1], [m, H / 2, 0], [W - m, H / 2, 0]]) {
      g.strokeStyle = 'rgba(222,214,245,.6)'; g.lineWidth = 1; g.beginPath();
      if (hz) { g.moveTo(x - 70, y); g.lineTo(x - 14, y); g.moveTo(x + 14, y); g.lineTo(x + 70, y); } else { g.moveTo(x, y - 70); g.lineTo(x, y - 14); g.moveTo(x, y + 14); g.lineTo(x, y + 70); }
      g.stroke(); star(x, y, 10);
    }
    g.restore();
  }

  function badge(g, x, y, r, glyph, label, sign, deg) {
    g.save();
    const grad = g.createRadialGradient(x, y - r * 0.3, r * 0.1, x, y, r);
    grad.addColorStop(0, 'rgba(120,60,220,.55)'); grad.addColorStop(1, 'rgba(14,8,28,.92)');
    g.fillStyle = grad; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    g.strokeStyle = 'rgba(226,218,250,.85)'; g.lineWidth = 2; g.stroke();
    g.strokeStyle = 'rgba(185,140,255,.6)'; g.lineWidth = 1; g.beginPath(); g.arc(x, y, r - 7, 0, 7); g.stroke();
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff';
    g.shadowColor = 'rgba(185,140,255,.9)'; g.shadowBlur = 14;
    g.font = `${Math.round(r * (glyph.length > 1 ? 0.42 : 0.62))}px ${glyph.length > 1 ? SERIF : GLYPH}`; g.fillText(glyph === 'AC' ? 'AC' : glyph + '\uFE0E', x, y - r * 0.12);
    g.shadowBlur = 0;
    g.font = `600 ${Math.round(r * 0.2)}px ${SANS}`; g.fillStyle = 'rgba(214,204,246,.85)'; g.fillText(label.toUpperCase(), x, y + r * 0.45);
    g.font = `600 ${Math.round(r * 0.36)}px ${SERIF}`; g.fillStyle = '#fff'; g.fillText(sign, x, y + r + r * 0.42);
    if (deg) { g.font = `${Math.round(r * 0.22)}px ${SANS}`; g.fillStyle = 'rgba(214,204,246,.75)'; g.fillText(deg, x, y + r + r * 0.78); }
    g.restore();
  }

  function draw() {
    const wide = ratio === 'wide', W = wide ? 1920 : 1080, H = wide ? 1080 : 1350;
    const f = facts();
    const art = snapshot(W, wide ? H : Math.round(H * 0.72));
    cv.width = W; cv.height = H;
    const g = cv.getContext('2d');
    g.fillStyle = '#07040f'; g.fillRect(0, 0, W, H);
    if (wide) g.drawImage(art, 0, 0, W, H);
    else g.drawImage(art, 0, Math.round(H * 0.1));
    // atmosphere: vignette and reading gradients
    const vg = g.createRadialGradient(W / 2, H * 0.45, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.75);
    vg.addColorStop(0, 'rgba(7,4,15,0)'); vg.addColorStop(1, 'rgba(7,4,15,.85)'); g.fillStyle = vg; g.fillRect(0, 0, W, H);
    let lg = g.createLinearGradient(0, 0, 0, H * 0.32); lg.addColorStop(0, 'rgba(7,4,15,.92)'); lg.addColorStop(1, 'rgba(7,4,15,0)'); g.fillStyle = lg; g.fillRect(0, 0, W, H * 0.32);
    const b0 = wide ? H * 0.52 : H * 0.46;
    lg = g.createLinearGradient(0, b0, 0, H); lg.addColorStop(0, 'rgba(7,4,15,0)'); lg.addColorStop(0.45, 'rgba(7,4,15,.86)'); lg.addColorStop(1, 'rgba(7,4,15,.97)'); g.fillStyle = lg; g.fillRect(0, b0, W, H - b0);

    const m = wide ? 34 : 28, pad = m + 56;
    ornament(g, W, H, m);

    // heading
    g.textBaseline = 'alphabetic'; g.textAlign = 'left';
    g.font = `600 ${wide ? 20 : 18}px ${SANS}`; g.fillStyle = 'rgba(214,204,246,.82)';
    g.fillText(`PERSONALITY ISLANDS  ·  ${f.modeTitle.toUpperCase()}`.split('').join(String.fromCharCode(8202)), pad, pad + 6);
    const ts = fitText(g, f.title, `600 {s}px ${SERIF}`, wide ? 84 : 72, W - pad * 2);
    g.font = `600 ${ts}px ${SERIF}`; g.fillStyle = '#fff'; g.shadowColor = 'rgba(155,92,255,.8)'; g.shadowBlur = 24;
    g.fillText(f.title, pad, pad + 10 + ts); g.shadowBlur = 0;
    g.font = `${wide ? 26 : 23}px ${SANS}`; g.fillStyle = 'rgba(226,218,250,.8)';
    if (f.q) { g.font = `italic ${wide ? 24 : 22}px ${SERIF}`; g.fillText('Birth details hidden', pad, pad + 26 + ts + (wide ? 30 : 26)); }
    else if (f.sub) { const ss = fitText(g, f.sub, `{s}px ${SANS}`, wide ? 26 : 23, W - pad * 2); g.font = `${ss}px ${SANS}`; g.fillText(f.sub, pad, pad + 26 + ts + (wide ? 30 : 26)); }

    // Big Three badges
    const r = wide ? 62 : 58;
    const bigY = wide ? H - pad - r * 2.05 : H - pad - 430;
    f.big.forEach(([label, glyph, e], i) => {
      const x = wide ? pad + r + i * r * 2.75 : W / 2 + (i - 1) * r * 3.1;
      badge(g, x, bigY, r, glyph, label, e.sign, f.q ? '' : fmtDeg(e.d, e.m));
    });

    // elements + aspects
    const colX = wide ? W * 0.43 : pad, colY = wide ? H - pad - 210 : H - pad - 205;
    const colW = wide ? W * 0.22 : (W - pad * 2) * 0.46;
    g.textAlign = 'left';
    g.font = `600 ${wide ? 17 : 16}px ${SANS}`; g.fillStyle = 'rgba(214,204,246,.8)'; g.fillText('ELEMENTS', colX, colY);
    g.font = `600 ${wide ? 34 : 30}px ${SERIF}`; g.fillStyle = EL_COLOR[f.dom]; g.fillText(`${EL_NAME[f.dom]} dominant`, colX, colY + 40);
    ELEMENTS.forEach((el, i) => {
      const y = colY + 70 + i * 32, n = f.els[el], bw = colW - 120;
      g.font = `${wide ? 19 : 18}px ${SANS}`; g.fillStyle = 'rgba(232,226,250,.88)'; g.fillText(EL_NAME[el], colX, y + 6);
      g.fillStyle = 'rgba(214,204,246,.14)'; g.fillRect(colX + 80, y - 4, bw, 8);
      g.fillStyle = EL_COLOR[el]; g.shadowColor = EL_COLOR[el]; g.shadowBlur = 10; g.fillRect(colX + 80, y - 4, bw * (n / Math.max(1, f.total)), 8); g.shadowBlur = 0;
      g.fillStyle = 'rgba(232,226,250,.75)'; g.fillText(String(n), colX + 90 + bw, y + 6);
    });
    const ax = wide ? W * 0.69 : W - pad - colW, ay = colY;
    g.font = `600 ${wide ? 17 : 16}px ${SANS}`; g.fillStyle = 'rgba(214,204,246,.8)'; g.fillText('KEY ASPECTS', ax, ay);
    if (!f.asp.length) { g.font = `italic 24px ${SERIF}`; g.fillStyle = 'rgba(232,226,250,.7)'; g.fillText('No beams on show', ax, ay + 40); }
    f.asp.forEach((a, i) => {
      const y = ay + 44 + i * 56, from = PI.byId[a.from], to = PI.byId[a.to];
      const ca = a.look?.a || '#c9b8ff', cb = a.look?.b || '#fff';
      const grd = g.createLinearGradient(ax, 0, ax + 26, 0); grd.addColorStop(0, ca); grd.addColorStop(1, cb);
      g.fillStyle = grd; g.shadowColor = ca; g.shadowBlur = 12; g.fillRect(ax, y - 9, 26, 4); g.shadowBlur = 0;
      const txt = `${from.name} ${ASPECT_WORD[a.type] || a.type} ${to.name}`;
      const s = fitText(g, txt, `600 {s}px ${SERIF}`, wide ? 30 : 27, (wide ? W - pad - ax : colW) - 40);
      g.font = `600 ${s}px ${SERIF}`; g.fillStyle = '#fff'; g.fillText(txt, ax + 38, y);
      g.font = `${wide ? 17 : 16}px ${SANS}`; g.fillStyle = 'rgba(214,204,246,.7)'; g.fillText(`${a.look?.name || ''} · orb ${fmtOrb(a.orb)}`, ax + 38, y + 22);
    });

    // watermark
    g.textAlign = 'right'; g.font = `italic 600 ${wide ? 30 : 26}px ${SERIF}`; g.fillStyle = 'rgba(232,224,255,.38)';
    g.fillText('✦ Personality Islands', W - pad, wide ? pad + 6 : H - m - 26);
    note.innerHTML = f.q
      ? '<b>Hide my details is on.</b> The card leaves off the name, birth date, time, place and planet degrees.'
      : 'This card includes the chart’s name, birth date, time and place. Turn on <b>Hide my details</b> to leave them off.';
  }

  const flash = (btn, text) => { const old = btn.dataset.label || (btn.dataset.label = btn.textContent); btn.textContent = text; btn.classList.add('ok'); clearTimeout(btn._t); btn._t = setTimeout(() => { btn.textContent = old; btn.classList.remove('ok'); }, 1800); };
  dlg.addEventListener('click', async ev => {
    if (ev.target === dlg || ev.target.closest('.pi-x')) return dlg.close();
    const seg = ev.target.closest('[data-r]');
    if (seg) { ratio = seg.dataset.r; for (const b of dlg.querySelectorAll('[data-r]')) b.setAttribute('aria-pressed', String(b === seg)); window.__PIaudio?.tick(); draw(); return; }
    const act = ev.target.closest('[data-a]'); if (!act) return;
    draw(); // fresh frame + current Hide my details state at the moment of export
    if (act.dataset.a === 'dl') {
      const a = document.createElement('a');
      a.download = `personality-islands-${ratio === 'wide' ? '16x9' : '4x5'}.png`; a.href = cv.toDataURL('image/png');
      document.body.append(a); a.click(); a.remove(); flash(act, 'Saved ✓'); window.__PIaudio?.chime();
    } else {
      try {
        if (!navigator.clipboard?.write || typeof ClipboardItem === 'undefined') throw new Error('unsupported');
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': new Promise(res => cv.toBlob(res, 'image/png')) })]);
        flash(act, 'Copied ✓'); window.__PIaudio?.chime();
      } catch { flash(act, 'Copy blocked'); note.textContent = 'This browser would not copy the image. Use Download PNG instead.'; }
    }
  });
  $('#quietToggle')?.addEventListener('change', () => { if (dlg.open) setTimeout(draw, 0); });
  const open = () => { dlg.showModal(); requestAnimationFrame(draw); };
  $('#cardBtn')?.addEventListener('click', open);
  return { open, draw, dialog: dlg, facts };
}

// ====================================================================== guided tour
function buildTour(PI, V3, accentsByEl, glowMats, share, setHud) {
  const cap = document.createElement('div');
  cap.className = 'panel pi-tour'; cap.setAttribute('role', 'status'); cap.setAttribute('aria-live', 'polite');
  document.body.append(cap);
  let timers = [], step = -1, active = false, glowEls = [];
  const later = (fn, ms) => timers.push(setTimeout(fn, PI.reducedMotion ? ms * 0.6 : ms));
  const clearTimers = () => { timers.forEach(clearTimeout); timers = []; };
  const unglow = () => { glowEls.forEach(e => e.classList.remove('pi-glow')); glowEls = []; };
  const glow = sel => { const e = document.querySelector(sel); if (e && !e.hidden) { e.classList.add('pi-glow'); glowEls.push(e); } };
  const clearSel = () => { PI.sel.selected = null; PI.sel.aspect = null; PI.card.classList.remove('open'); PI.label(null); PI.refreshAspects(); };
  const by = PI.byId;
  const bodies = PI.islands.filter(e => isBody(e) && !e.transit && !(e.owner > 0));
  const els = { fire: 0, earth: 0, air: 0, water: 0 };
  for (const e of bodies) els[ELEMENTS[e.signIndex % 4]]++;

  let pulseT = 0, pulseEl = null;
  PI.frame.push((t, dt) => {
    if (active && !PI.touring) stop(false);
    for (const [el, roots] of Object.entries(accentsByEl)) {
      const target = pulseEl === el ? 1.35 : 1;
      for (const r of roots) r.scale.setScalar(r.scale.x + (target - r.scale.x) * Math.min(1, dt * 4));
    }
    if (pulseEl) { pulseT += dt; for (const [m, base] of glowMats) { if ('emissiveIntensity' in m) m.emissiveIntensity = base * (1.2 + 0.5 * Math.sin(pulseT * 5)); else m.value = base * (1.2 + 0.5 * Math.sin(pulseT * 5)); } }
  });
  const resetGlow = () => { pulseEl = null; for (const [m, base] of glowMats) 'emissiveIntensity' in m ? (m.emissiveIntensity = base) : (m.value = base); };

  const STEPS = [
    { title: 'The Big Three', run() {
        const sun = by.sun, moon = by.moon, asc = by.asc;
        this.text = `Your Sun in ${sun?.sign}, your Moon in ${moon?.sign} and your Ascendant in ${asc?.sign}: identity, feeling and the face you show the night.`;
        if (sun) PI.select(sun.id, true);
        if (moon) later(() => PI.select(moon.id, true), 3200);
        if (asc) later(() => PI.select(asc.id, true), 6400);
        return 9600; } },
    { title: 'Elements across the astral sea', run() {
        clearSel(); PI.fly(V3(250, 46, 270), V3(0, -4, 0), 3.2);
        const order = ELEMENTS.filter(el => accentsByEl[el].length);
        order.forEach((el, i) => later(() => { pulseEl = el; }, 900 + i * 1600));
        later(resetGlow, 900 + order.length * 1600);
        this.text = `Fire islands raise obsidian spires and violet embers, Earth keeps velvet moss and quartz monoliths, Air turns silver astrolabes, Water glows in indigo tidepools. Your chart: ${ELEMENTS.map(el => `${EL_NAME[el]} ${els[el]}`).join(', ')}.`;
        return 1400 + order.length * 1600; } },
    { title: 'Hard aspects crackle', run() {
        const hard = PI.aspects.filter(a => a.uniforms && (a.type === 'opp' || a.type === 'sq') && PI.beamSets[a.set ?? 'x']?.visible).sort((a, b) => a.orb - b.orb)[0];
        if (hard) { PI.selectAspect(hard, true); this.text = `${by[hard.from].name} ${ASPECT_WORD[hard.type]} ${by[hard.to].name}: squares and oppositions arc across the water as magenta and crimson lightning. Trines and sextiles run as quiet silver and cyan ribbons.`; }
        else { clearSel(); const o = PI.overview(); PI.fly(o.pos, o.target, 2.4); this.text = 'No squares or oppositions are on show in this chart, so every beam here is a calm silver or cyan ribbon.'; }
        return 7600; } },
    { title: 'Travel through time', run() {
        clearSel(); const o = PI.overview(); PI.fly(o.pos, o.target, 2.6);
        setHud(false); glow('.pair-btns'); glow('#timeBar');
        this.text = 'Transits now lays today’s sky over your islands. Progressions and Solar return move your own chart forward. The scrubber reaches a week, a month, a year or ten years either side.';
        return 7600; } },
    { title: 'Share your chart', run() {
        unglow(); setHud(false); glow('#cardBtn');
        this.text = 'Share Chart frames this view as a gothic card with your Big Three, dominant element and key aspects, in widescreen or portrait. Hide my details keeps your name, birth date, time and place off it.';
        this.extra = '<button type="button" data-t="share">Open Share Chart</button>';
        return 9000; } },
  ];

  function render() {
    const s = STEPS[step];
    cap.innerHTML = `<p class="pi-step">Step ${step + 1} of ${STEPS.length}</p><h3>${esc(s.title)}</h3><p>${esc(s.text || '')}</p>
      <div class="pi-dots">${STEPS.map((_, i) => `<i class="${i <= step ? 'on' : ''}"></i>`).join('')}
      <div class="pi-tour-btns">${s.extra || ''}<button type="button" data-t="stop">Stop</button><button type="button" data-t="next">${step === STEPS.length - 1 ? 'Finish' : 'Next'}</button></div></div>`;
    cap.classList.add('show');
  }
  function go(i) {
    clearTimers(); unglow(); resetGlow();
    if (i >= STEPS.length) return stop(true);
    step = i; STEPS[i].extra = '';
    const ms = STEPS[i].run(); render();
    window.__PIaudio?.chime();
    later(() => go(step + 1), ms);
  }
  function stop(finished) {
    if (!active) return;
    active = false; clearTimers(); unglow(); resetGlow(); cap.classList.remove('show');
    if (PI.touring) PI.setTour(false);
    if (finished) { PI.home(); PI.toast('That is the tour. Click any island or beam to explore.'); }
  }
  cap.addEventListener('click', ev => {
    const b = ev.target.closest('[data-t]'); if (!b) return;
    if (b.dataset.t === 'next') go(step + 1);
    else if (b.dataset.t === 'share') { stop(false); share.open(); }
    else { stop(false); PI.home(); }
  });
  return () => { active = true; PI.setTour(true); go(0); };
}

const boot = () => { try { start(window.__PI); } catch (err) { console.error('Gothic cosmic addon failed to start', err); } };
if (window.__PI) boot(); else window.addEventListener('pi:ready', boot, { once: true });
