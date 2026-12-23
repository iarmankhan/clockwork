import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export const pi = Math.PI,
  tau = 2 * pi
import { studio } from './studio.js'
// Reflected strip lights, dark flags and a warm bounce card. Machining
// marks live in object space and use pixel derivatives for distant shots.
export function alloy(hex, polish = 1, grain = 1, finish = 0) {
  return new T.ShaderMaterial({
    uniforms: {
      ...studio,
      tint: { value: new T.Color(hex).convertLinearToSRGB() },
      polish: { value: polish },
      grain: { value: grain },
      finish: { value: finish },
    },
    vertexShader: `
      varying vec3 n,p,q,light;
      uniform mat4 fromLight;
      void main(){
        n=normalMatrix*normal;p=position;q=(modelViewMatrix*vec4(position,1.)).xyz;
        light=(fromLight*modelMatrix*vec4(position,1.)).xyz*.5+.5;
        gl_Position=projectionMatrix*vec4(q,1.);
      }`,
    fragmentShader: `
      varying vec3 n,p,q,light;
      uniform vec3 tint;
      uniform float polish,grain,finish,texel;
      uniform sampler2D shadow;
      float hash(vec2 p){
        vec3 a=fract(vec3(p.xyx)*.1031);
        a+=dot(a,a.yzx+33.33);
        return fract((a.x+a.y)*a.z);
      }
      float visibility(){
        if(max(abs(light.x-.5),abs(light.y-.5))>.498)return 1.;
        float bias=.00026+min(.0006,fwidth(light.z)*.65);
        float dz=max(0.,light.z-texture2D(shadow,light.xy).r);
        float width=texel*1.35+min(.006,dz*.26);
        float total=0.;
        vec2 dir=vec2(.6,.8);
        for(int i=0;i<16;i++){
          dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
          vec2 uv=light.xy+dir*width*sqrt(float(i)/16.);
          total+=smoothstep(-.00026,.00018,texture2D(shadow,uv).r-light.z+bias);
        }
        return total/16.;
      }
      float strip(float x,float edge,float blur){
        return 1.-smoothstep(edge-blur,edge+blur,abs(x));
      }
      void main(){
        vec3 N=normalize(n);
        vec3 r=reflect(normalize(vec3(q.xy*.106,-1.)),N);
        vec2 brush=p.xy;
        float sat=1.;
        float fine=0.;
        float pattern=0.;
        if(finish==1.){
          // Côtes de Genève on the bridges, cut in overlapping passes.
          vec2 pt=mat2(.91,-.415,.415,.91)*p.xy;
          float band=fract(pt.x*3.47);
          brush=vec2(band-.5,1.15+fract(pt.y*17.)*.03);
          pattern=.19*band+.08*sin(band*4.8)-.09;
          fine=sin((pt.y+brush.x*brush.x*.04)*690.)*.045;
        }else if(finish==2.){
          vec2 pt=p.xy*5.2;
          pt.x+=mod(floor(pt.y),2.)*.5;
          brush=fract(pt)-.5;
          pattern=.075*cos(atan(brush.y,brush.x)*2.0+.6)-.04;
        }
        float a=atan(brush.y+.00001,brush.x+.00001);
        float b=length(brush);
        float direction=atan(r.y+.43,r.x-.56);
        sat=.38+.52*pow(abs(cos(a-direction)),3.)+.10*cos(a*4.+.9);
        float radial=hash(vec2(floor(b*630.),0.))-.5;
        float brushed=fine+radial*.115/(1.+fwidth(b)*170.)+(hash(floor(p.xy*580.))-.5)*.045;
        float lit=visibility();
        float front=max(0.,dot(N,normalize(vec3(-.48,.65,.64))));
        float d=r.x*.89+r.y*.45;
        float shine=strip(d+.32,.106,.10)*.77+strip(d-.46,.08,.07)*.39+
          strip(r.y-.67,.18,.11)*.48+strip(r.y+.76,.08,.06)*.58;
        float hard=strip(r.x*.52-r.y*.85+.52,.075,.026)+strip(d-.29,.028,.012)*.51;
        float face=smoothstep(.58,.98,N.z);
        vec3 ambient=vec3(.09,.128,.145)*max(-r.x,0.)+vec3(.16,.095,.044)*max(r.x,0.);
        float base=mix(.14+.27*front,.36+sat*.46+.22*front,face);
        base+=.32*shine+.25*hard;
        vec3 c=tint*(mix(.50+.49*front,base,polish)+brushed*grain+pattern);
        c+=polish*(ambient+vec3(1.,.945,.84)*(.25*shine+.245*hard+.15*pow(sat,5.)*face));
        c*=mix(vec3(.37,.41,.49),vec3(1.),lit);
        if(finish==3.)c+=vec3(.48,.015,.07)*pow(1.-abs(N.z),.56)+vec3(.93)*pow(max(0.,dot(r,normalize(vec3(-.33,.5,.74)))),30.);
        c=min(c,vec3(.80))+.20*(1.-exp(-max(c-.80,0.)*4.7));
        gl_FragColor=vec4(c,1.);
      }`,
  })
}
export const silver = alloy(0xd2d4d0),
  steel = alloy(0x909ca4, 0.86),
  gold = alloy(0xe4ac52, 0.91),
  bevel = alloy(0xffda8c),
  bronze = alloy(0xa06226, 0.75),
  dark = alloy(0x1d252b, 0.2),
  black = alloy(0x0b1214, 0.04),
  bridge = alloy(0x596066, 0.63, 1, 1),
  perlage = alloy(0x46525b, 0.38, 1, 2),
  navy = alloy(0x204675, 0.5),
  ruby = alloy(0x930329, 0.75, 0.1, 3),
  milk = alloy(0xfff0cc, 0.18),
  red = alloy(0xe64924, 0.38)
export function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  parent.add(g)
  g.position.set(x, y, z)
  return g
}
export function mesh(parent, geo, mat, x = 0, y = 0, z = 0) {
  const m = new T.Mesh(geo, mat)
  parent.add(m)
  m.position.set(x, y, z)
  return m
}
export function disc(g, r, z, h, m, x = 0, y = 0) {
  return mesh(g, new T.CylinderGeometry(r, r, h, r > 0.7 ? 120 : 48).rotateX(pi / 2), m, x, y, z)
}
export function wire(g, r, z, w, m, x = 0, y = 0) {
  return mesh(g, new T.TorusGeometry(r, w, 8, Math.max(32, Math.ceil(r * 58))), m, x, y, z)
}
export function block(g, w, h, d, m, x, y, z, r = 0.012) {
  return mesh(g, new RoundedBoxGeometry(w, h, d, 1, r), m, x, y, z)
}
export function extrude(g, s, z, h, m, b = 0.009) {
  return mesh(
    g,
    new T.ExtrudeGeometry(s, {
      depth: h,
      curveSegments: 18,
      bevelSegments: 1,
      bevelEnabled: b > 0,
      bevelSize: b,
      bevelThickness: b,
    }),
    m,
    0,
    0,
    z,
  )
}
export function ring(g, outer, inner, z, h, m, b = 0.01) {
  const s = new T.Shape()
  s.absarc(0, 0, outer, 0, tau, false)
  const hole = new T.Path()
  hole.absarc(0, 0, inner, 0, tau, true)
  s.holes.push(hole)
  return mesh(
    g,
    new T.ExtrudeGeometry(s, {
      depth: h,
      curveSegments: outer > 1 ? 96 : 40,
      bevelSegments: 2,
      bevelSize: b,
      bevelThickness: b,
    }),
    m,
    0,
    0,
    z,
  )
}
export function jewel(g, x, y, z, r = 0.09) {
  const a = group(g, x, y, z)
  disc(a, r * 1.35, 0, 0.03, black)
  wire(a, r, 0.027, r * 0.19, bevel)
  mesh(a, new T.SphereGeometry(r * 0.81, 18, 10), ruby, 0, 0, 0.028).scale.z = 0.57
  disc(a, r * 0.24, 0.08, 0.015, navy)
  return a
}
export function screw(g, x, y, z, r = 0.085) {
  const a = group(g, x, y, z)
  disc(a, r * 1.21, 0, 0.02, black)
  disc(a, r, 0.018, 0.036, steel)
  wire(a, r * 0.93, 0.033, 0.006, silver)
  block(a, r * 1.76, 0.021, 0.01, black, 0, 0, 0.037, 0.003).rotation.z = x * 3 + y * 2
  return a
}
// Batch static geometry by material. Rotating assemblies keep their own origins.
export function batch(g) {
  g.updateWorldMatrix(true, true)
  const inv = g.matrixWorld.clone().invert(),
    sets = new Map()
  g.traverse((a) => {
    if (!a.isMesh) return
    const geo = a.geometry.index ? a.geometry.toNonIndexed() : a.geometry.clone()
    geo.applyMatrix4(new T.Matrix4().multiplyMatrices(inv, a.matrixWorld))
    if (!sets.has(a.material)) sets.set(a.material, [])
    sets.get(a.material).push(geo)
  })
  g.clear()
  for (const [mat, geos] of sets) mesh(g, mergeGeometries(geos), mat)
}
export function paint(g, w, h, z, draw, x = 0, y = 0, res = 1024) {
  const canvas = document.createElement('canvas')
  canvas.width = res
  canvas.height = Math.round((res * h) / w)
  const ctx = canvas.getContext('2d')
  ctx.translate(canvas.width / 2, canvas.height / 2)
  ctx.scale(res / w, res / w)
  draw(ctx)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return mesh(
    g,
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
    x,
    y,
    z,
  )
}
export function shade(g, x, y, z, r, alpha = 0.84, aspect = 1) {
  const plane = paint(
    g,
    r * 2,
    r * 2,
    z,
    (c) => {
      const f = c.createRadialGradient(0, 0, 0, 0, 0, r)
      f.addColorStop(0, 'rgba(0,0,0,' + alpha + ')')
      f.addColorStop(0.71, 'rgba(0,0,0,' + alpha * 0.83 + ')')
      f.addColorStop(1, 'rgba(0,0,0,0)')
      c.fillStyle = f
      c.fillRect(-r, -r, r * 2, r * 2)
    },
    x,
    y,
    128,
  )
  plane.scale.set(1, aspect, 1)
  return plane
}
