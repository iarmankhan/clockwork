import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export const pi = Math.PI,
  tau = 2 * pi
// A procedural, camera-space strip-light studio. Local coordinates keep
// the brushed machining marks attached to the part as it spins.
function alloy(hex, polish = 1, grain = 1) {
  return new T.ShaderMaterial({
    uniforms: {
      tint: { value: new T.Color(hex).convertLinearToSRGB() },
      polish: { value: polish },
      grain: { value: grain },
    },
    vertexShader: `
      varying vec3 n,p,q;
      void main(){
        n=normalMatrix*normal; p=position;
        q=(modelViewMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*vec4(q,1.);
      }`,
    fragmentShader: `
      varying vec3 n,p,q;
      uniform vec3 tint;
      uniform float polish,grain;
      float hash(vec2 p){
        vec3 a=fract(vec3(p.xyx)*.1031);
        a+=dot(a,a.yzx+33.33);
        return fract((a.x+a.y)*a.z);
      }
      void main(){
        vec3 N=normalize(n);
        vec3 r=reflect(normalize(vec3(q.xy*.092,-1.)),N);
        float sky=dot(r,vec3(-.64,.63,.24));
        float a=atan(p.y+.00001,p.x+.00001);
        float b=length(p.xy);
        float d=dot(q.xy,vec2(.66,.32));
        float sat=.63+.30*cos(a*2.+1.15)+.09*sin(4.*a-.54)+.08*cos(6.*a);
        float brushed=(hash(vec2(floor(b*820.),0.))-.5)*.11+(hash(floor(p.xy*550.))-.5)*.09;
        float diffuse=.57+.48*max(0.,dot(N,normalize(vec3(-.56,.74,.72))));
        float band=.16+.5*max(sky,0.)+.12*cos(3.6*d+.5);
        float spec=smoothstep(.72,.76,sky)*(1.-smoothstep(.93,.99,sky))+
           smoothstep(.91,.97,abs(r.x))*.78+
           pow(max(0.,dot(r,normalize(vec3(.48,-.64,.55)))),12.)*.95;
        float face=smoothstep(.65,.97,N.z);
        float base=mix(band+.10,sat*.83+.26+.12*cos(d*2.7),face);
        vec3 c=tint*(mix(diffuse,base,polish)+brushed*grain);
        c+=polish*(spec*vec3(.98,.94,.87)*.52+pow(sat,5.)*face*.12);
        c+=vec3(.06,.08,.105)*max(0.,-sky);
        c=min(c,vec3(.78))+.22*(1.-exp(-max(c-.78,0.)*4.55));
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
  bridge = alloy(0x424e53, 0.52),
  navy = alloy(0x204675, 0.5),
  ruby = alloy(0xb10737, 0.65),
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
