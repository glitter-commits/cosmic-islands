#!/usr/bin/env python3
"""Build index.html from the imported production bundle (src/base.html).

The original app source isn't in this repo, only its minified single-file build, so the
gothic cosmic upgrade is applied as:
  1. small, exact text patches to the minified bundle (each must match exactly once), and
  2. readable addon files (src/gothic.css, src/gothic.js) inlined into the page.

Run:  python3 tools/build.py
"""
import pathlib, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
html = (ROOT / 'src/base.html').read_text(encoding='utf-8')


def patch(old, new, count=1, last=False):
    global html
    n = html.count(old)
    if n != count:
        sys.exit(f'patch expected {count} match(es), found {n}: {old[:90]!r}')
    if last:
        i = html.rfind(old)
        html = html[:i] + new + html[i + len(old):]
    else:
        html = html.replace(old, new)


# ---------------------------------------------------------------- renderer, sky, fog
# Obsidian-violet fog / background, moodier exposure (ACES Filmic is already toneMapping=4).
patch('Ug.toneMappingExposure=1.2;var Wg=1708102,', 'Ug.toneMappingExposure=1.08;var Wg=0x0a0619,')

# Sky dome: obsidian -> royal violet gradient with a magenta/amethyst nebula band.
SKY_OLD = '''      vec3 d = normalize(vDir); float h = d.y;
      vec3 col = mix(uFogColor, vec3(0.085, 0.03, 0.2), smoothstep(-0.1, 0.2, h));
      col = mix(col, vec3(0.012, 0.008, 0.045), smoothstep(0.18, 0.9, h));
      float n = fbm(d * 2.6 + vec3(0.0, uTime * 0.004, 0.0)), n2 = fbm(d * 5.0 + 7.3);
      float above = smoothstep(-0.05, 0.35, h);
      col += vec3(0.5, 0.1, 0.6) * pow(max(n, 0.0), 3.0) * 0.9 * above;
      col += vec3(0.07, 0.22, 0.62) * pow(max(n2, 0.0), 4.0) * 0.8 * above;
      gl_FragColor = vec4(col, 1.0); }'''
SKY_NEW = '''      vec3 d = normalize(vDir); float h = d.y;
      vec3 obsidian = vec3(0.027, 0.016, 0.059), violet = vec3(0.110, 0.043, 0.212);
      vec3 col = mix(uFogColor, violet, smoothstep(-0.12, 0.16, h));
      col = mix(col, obsidian, smoothstep(0.2, 0.95, h));
      float above = smoothstep(-0.08, 0.3, h);
      vec3 bandAxis = normalize(vec3(0.35, 0.82, -0.45));
      float band = exp(-pow(dot(d, bandAxis) / 0.2, 2.0));
      float n = fbm(d * 2.4 + vec3(0.0, uTime * 0.003, 0.0)), n2 = fbm(d * 5.2 + 7.3), n3 = fbm(d * 11.0 - 3.1);
      float cloud = smoothstep(0.32, 0.95, n * 0.75 + n2 * 0.45);
      col += vec3(0.62, 0.08, 0.52) * band * cloud * 0.95 * above;
      col += vec3(0.38, 0.16, 0.78) * band * pow(n2, 2.2) * 0.9 * above;
      col += vec3(0.85, 0.55, 1.0) * band * pow(max(n3 - 0.45, 0.0), 2.0) * 1.6 * above;
      col += vec3(0.30, 0.05, 0.36) * pow(max(n, 0.0), 3.0) * 0.45 * above;
      col -= vec3(0.02, 0.012, 0.03) * smoothstep(0.55, 0.8, n3) * band;
      gl_FragColor = vec4(max(col, 0.0), 1.0); }'''
patch(SKY_OLD, SKY_NEW)

# Starfield: silver-white instead of blue.
patch('i.setHSL(.58+r()*.22,.5+r()*.4,.75).multiplyScalar(.5+r()**4*4)',
      'i.setHSL(.7+r()*.1,.08+r()*.22,.86).multiplyScalar(.45+r()**4*4.2)')

# Chasm walls: dark basalt with a deep plum lip; abyss glow toward magenta-amethyst.
patch('r=new B(854056),i=new B(4862351),a=new B;', 'r=new B(0x050309),i=new B(0x24123f),a=new B;')
patch('color:new B(6958320).multiplyScalar(.55),fog:!1,opacity:.8', 'color:new B(0x9b3cff).multiplyScalar(.5),fog:!1,opacity:.75')

# Lighting: silver moonlight key, deep plum ground bounce.
patch('Jg.add(new As(10128639,1904704,1.25));var b_=new qs(13950207,1.5);',
      'Jg.add(new As(0xb9b3dc,0x2a0d3d,1.05));var b_=new qs(0xe2e6ff,1.55);')

# Bloom: tuned to emissive runes, crystals, stars and beams. Off entirely in Lighter graphics.
patch('var $g=new ff(new R(innerWidth,innerHeight),Vg?.2:.46,Vg?.32:.6,Vg?.9:.82);',
      'var $g=new ff(new R(innerWidth,innerHeight),Vg?0:.6,Vg?.32:.52,Vg?1:.8);Vg&&($g.enabled=!1);')
patch('function OS(){if(wS)return Ug.render(Jg,Yg);', 'function OS(){if(wS||Vg)return Ug.render(Jg,Yg);')

# Drifting orbs: silver, amethyst and plum instead of candy colours.
patch('var ty=[16767050,4885759,16730682,11561727,6283386].map(', 'var ty=[0xd8d3ea,0x9b5cff,0xe04bd6,0x6f4bd8,0x3a1d70].map(')

# ---------------------------------------------------------------- aspects
# Palette: hard aspects electric magenta/crimson, soft ones silver-violet and ethereal cyan.
patch("Vm={opp:{name:`Opposition`,angle:180,a:`#ff3d3d`,b:`#ffb23f`},sq:{name:`Square`,angle:90,a:`#ff4f9a`,b:`#ff7a3d`},tri:{name:`Trine`,angle:120,a:`#5fe8ff`,b:`#ffd97a`}}",
      "Vm={opp:{name:`Opposition`,angle:180,a:`#ff2456`,b:`#ff3df2`},sq:{name:`Square`,angle:90,a:`#ff3df2`,b:`#d4123f`},tri:{name:`Trine`,angle:120,a:`#e2dcff`,b:`#a874ff`},sex:{name:`Sextile`,angle:60,a:`#7df4ff`,b:`#cbbcff`}}")
# Sextiles get a tighter orb than the majors.
patch('for(let[e,{angle:t}]of Object.entries(Vm))Math.abs(i-t)<=a&&', 'for(let[e,{angle:t}]of Object.entries(Vm))Math.abs(i-t)<=(t===60?a*.67:a)&&')
patch('for(let[e,{angle:t}]of Object.entries(Vm))Math.abs(a-t)<=o&&', 'for(let[e,{angle:t}]of Object.entries(Vm))Math.abs(a-t)<=(t===60?o*.67:o)&&')
patch('tri:0}', 'tri:0,sex:0}', count=html.count('tri:0}'))
patch('tri:`trine`}', 'tri:`trine`,sex:`sextile`}', count=html.count('tri:`trine`}'))
patch("tri:[`#1458e0`,`#00767c`]}", "tri:[`#1458e0`,`#00767c`],sex:[`#2a6fb0`,`#3b2a8a`]}")
patch("tri:[`#00f0ff`,`#a6ff00`]}", "tri:[`#00f0ff`,`#a6ff00`],sex:[`#7df4ff`,`#e0d4ff`]}")
patch("tri:(e,t)=>`${Pm(e)} and ${t} flow together easily, a natural talent that asks for little effort.`}",
      "tri:(e,t)=>`${Pm(e)} and ${t} flow together easily, a natural talent that asks for little effort.`,sex:(e,t)=>`${Pm(e)} and ${t} open a door for each other. An easy opportunity that rewards a little effort.`}")
patch("tri:(e,t)=>`${e} flows easily into ${t}. An effortless understanding that neither of you has to work at.`}",
      "tri:(e,t)=>`${e} flows easily into ${t}. An effortless understanding that neither of you has to work at.`,sex:(e,t)=>`${e} and ${t} spark easy conversation. A friendly opening you can choose to walk through.`}")
patch("tri:(e,t)=>`Transiting ${e} trines ${t}. Things move easily here for now, a good time to use what already works.`}",
      "tri:(e,t)=>`Transiting ${e} trines ${t}. Things move easily here for now, a good time to use what already works.`,sex:(e,t)=>`Transiting ${e} sextiles ${t}. A small opening: take the chance and it grows.`}")
patch("tri:`A trine sets them a third of the sky apart, so the current between them runs easily.`}",
      "tri:`A trine sets them a third of the sky apart, so the current between them runs easily.`,sex:`A sextile sets them a sixth of the sky apart, an easy opening between them.`}")
# Squares and oppositions crackle with lightning in every chart (not only transits), unless Lighter graphics.
patch('chaos:e.pal===`sky`&&(e.type===`opp`||e.type===`sq`)',
      'chaos:(e.pal===`sky`||!e.pal&&!window.PI_LITE)&&(e.type===`opp`||e.type===`sq`)')

# ---------------------------------------------------------------- hooks for the addon
patch('function yx(){if(!hx||!px)return;', 'function yx(){if(window.__PIaudio||!hx||!px)return;')
patch('mx={master:t,nodes:i,lfo:a}}', 'mx={master:t,nodes:i.concat(window.__PIaudio?.drone(e,t)||[]),lfo:a}}')
patch('function vx(){if(!mx||!px){mx=null;return}', 'function vx(){window.__PIaudio?.fade();if(!mx||!px){mx=null;return}')
patch('function Lx(e){if(!e?.uniforms)return;Px(),', 'function Lx(e,k){if(!e?.uniforms)return;k||Px(),')
patch("$(`#tourBtn`).addEventListener(`click`,()=>Mx?(Px(),Ax()):Fx());",
      "$(`#tourBtn`).addEventListener(`click`,()=>Mx?(Px(),Ax()):window.__PItour?window.__PItour():Fx());")

EXPOSE = ('window.__PI={T:{Mesh:Ei,Group:Nn,Color:B,Vector3:z,Vector2:R,ShaderMaterial:is,MeshBasicMaterial:mi,'
          'MeshStandardMaterial:os,SphereGeometry:Jo,CylinderGeometry:V,ConeGeometry:va,TorusGeometry:Yo,RingGeometry:qo,'
          'PlaneGeometry:Ko,OctahedronGeometry:Go,IcosahedronGeometry:Wo,CircleGeometry:_a,BufferGeometry:Ir,'
          'BufferAttribute:xr,Points:la,PointsMaterial:ia,LineSegments:ra,LineBasicMaterial:Gi,DirectionalLight:qs,Box3:rr},'
          'dotTex:p_,fogGLSL:s_,uTime:qg,uFog:Kg,renderer:Ug,scene:Jg,camera:Yg,controls:Xg,composer:Qg,bloom:$g,'
          'render:OS,islands:$v,byId:Pg,hq:Mg,aspects:Ng,beamSets:ay,sel:jy,frame:e_,select:Ox,selectAspect:Lx,home:Ax,'
          'fly:Cx,overview:Dx,toast:Fy,refreshAspects:Ix,label:cx,card:Dy,menu:Ey,setTour:Nx,stopTour:Px,lite:Vg,'
          'reducedMotion:Lg,mobile:Rg,signView:wm,get chart(){return W},get quiet(){return Ry},get touring(){return Mx},'
          'get soundOn(){return hx},get audio(){return px},get synastry(){return jg},get mode(){return Cg?`transits`:wg?wg.kind:Sg?`synastry`:`natal`}};'
          'window.dispatchEvent(new Event(`pi:ready`));requestAnimationFrame(MS);')
patch('requestAnimationFrame(MS);', EXPOSE, count=2, last=True)

# Written in the Stars (Reading panel): a small read-only core set up before the 3D renderer starts,
# so the 2D reading still works when WebGL can't. It reuses the bundle's chart and astronomy-engine.
CORE = ('Ug;window.__PIcore={get chart(){return W},'
        'get mode(){return Cg?`transits`:wg?wg.kind:Sg?`synastry`:`natal`},'
        'ephem:(e,t)=>km(vp(im(Lf[e],Jf(new Date(t)),!0)).elon),'
        'ramc:(e,t)=>km(lp(Jf(new Date(e)))*15+t),'
        'eps:e=>23.4392911-.0130042*Jf(new Date(e)).tt/36525};try{Ug=new Ad(')
patch('Ug;try{Ug=new Ad(', CORE)

# ---------------------------------------------------------------- markup
patch('<li><i style="--a:#ff3d3d;--b:#ffb23f;--g:#ff5a3d"></i>Opposition</li>',
      '<li><i style="--a:#ff2456;--b:#ff3df2;--g:#ff2456"></i>Opposition</li>')
patch('<li><i style="--a:#ff4f9a;--b:#ff7a3d;--g:#ff4f9a"></i>Square</li>',
      '<li><i style="--a:#ff3df2;--b:#d4123f;--g:#ff3df2"></i>Square</li>')
patch('<li><i style="--a:#5fe8ff;--b:#ffd97a;--g:#5fe8ff"></i>Trine</li>',
      '<li><i style="--a:#e2dcff;--b:#a874ff;--g:#c9b8ff"></i>Trine</li>\n'
      '        <li><i style="--a:#7df4ff;--b:#cbbcff;--g:#7df4ff"></i>Sextile</li>')
patch('<button id="tourBtn" class="syn-btn plain" type="button" aria-pressed="false">Show me around</button>',
      '<div class="pi-hud-actions"><button id="tourBtn" class="syn-btn plain" type="button" aria-pressed="false">Show me around</button>'
      '<button id="cardBtn" class="syn-btn pi-share" type="button" aria-haspopup="dialog">Share Chart</button></div>')
patch('<meta name="theme-color" content="#0b0620">', '<meta name="theme-color" content="#07040f">')

# Same lite rule as the app, available before the bundle runs (for beam crackle choices).
LITE = ("<script>try{var b=localStorage.getItem('personality-islands.lite');window.PI_LITE=b==='1'||b!=='0'&&"
        "matchMedia('(max-width: 760px), (pointer: coarse)').matches}catch(e){window.PI_LITE=false}</script>\n")
patch('<script type="module" crossorigin>', LITE + '<script type="module" crossorigin>')

css = (ROOT / 'src/gothic.css').read_text(encoding='utf-8')
patch('</head>', f'<style id="gothic-css">\n{css}\n</style>\n</head>')
js = (ROOT / 'src/gothic.js').read_text(encoding='utf-8')
patch('</body>', f'<script type="module" id="gothic-js">\n{js}\n</script>\n</body>')
stars_css = (ROOT / 'src/stars.css').read_text(encoding='utf-8')
patch('</head>', f'<style id="stars-css">\n{stars_css}\n</style>\n</head>')
stars_js = (ROOT / 'src/stars.js').read_text(encoding='utf-8')
patch('</body>', f'<script type="module" id="stars-js">\n{stars_js}\n</script>\n</body>')

(ROOT / 'index.html').write_text(html, encoding='utf-8')
print('index.html', len(html.encode('utf-8')), 'bytes')
