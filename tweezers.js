import * as T from 'three'
import { group, mesh } from './metal.js'

// Tool space: +Y runs from the tips to the welded heel, X is the grip axis and
// Z spans the blade. Both arms flex from the weld like cantilevers.
const flex = 10,
  heel = 10.9,
  elevation = 0.8,
  contact = 0.05,
  bow = 1.3
// cw_radius is a pitch radius. The jaws close on the tooth crowns beyond it.
const crown = 0.037,
  hub = 0.132
// Approach azimuths keep the jaws out of the wheels that are already meshed.
const azimuth = [0.42, 0.21, 0.35, 0.35, -0.47, 0.58, 1.15]

function track(keys, y) {
  const i = keys.findIndex(([at]) => at >= y)
  if (i < 1) return keys[i < 0 ? keys.length - 1 : 0][1]
  const [a, from] = keys[i - 1],
    [b, to] = keys[i]
  return T.MathUtils.lerp(from, to, T.MathUtils.smoothstep(y, a, b))
}
const widths = [
  [0, 0.1],
  [0.35, 0.115],
  [2.4, 0.29],
  [5.6, 0.62],
  [8.6, 0.52],
  [heel, 0.4],
]
const depths = [
  [0, 0.036],
  [0.5, 0.05],
  [2.8, 0.1],
  [heel, 0.125],
]
function section(y) {
  // Both ends are ground to a radius rather than cut square.
  const nose = Math.min(1, y / 0.055),
    tail = Math.min(1, (heel - y) / 0.2)
  const round = Math.max(0.03, Math.sqrt(1 - (1 - nose) ** 2) * Math.sqrt(1 - (1 - tail) ** 2))
  const w = (track(widths, y) / 2) * round,
    t = track(depths, y) * (0.45 + 0.55 * round),
    c = Math.min(w * 0.4, t * 0.24)
  return [
    [c, -w],
    [t - c, -w],
    [t, c - w],
    [t, w - c],
    [t - c, w],
    [c, w],
    [0, w - c],
    [0, c - w],
  ]
}
function blades() {
  const stations = [0]
  for (let i = 1; i <= 8; i++) stations.push(0.055 * (i / 8) ** 2)
  for (let i = 1; i <= 100; i++) stations.push(0.055 + (heel - 0.255) * (i / 100) ** 1.35)
  for (let i = 1; i <= 8; i++) stations.push(heel - 0.2 * (1 - i / 8) ** 2)
  const rings = stations.map(section)
  const position = [],
    side = [],
    face = [],
    index = []
  for (const s of [-1, 1])
    for (let e = 0; e < 8; e++) {
      const base = position.length / 3
      stations.forEach((y, k) => {
        for (const [end, j] of [
          [-1, e],
          [1, (e + 1) % 8],
        ]) {
          const [x, z] = rings[k][j]
          position.push(s * x, y, z)
          side.push(s)
          // Position across this facet, then facet kind: inner, edge or outer.
          face.push(end, e === 6 ? -1 : e === 2 ? 1 : 0)
        }
        if (k === 0) return
        const a = base + 2 * (k - 1)
        index.push(
          ...(s > 0 ? [a, a + 2, a + 1, a + 1, a + 2, a + 3] : [a, a + 1, a + 2, a + 1, a + 3, a + 2]),
        )
      })
    }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  geo.setAttribute('side', new T.Float32BufferAttribute(side, 1))
  geo.setAttribute('face', new T.Float32BufferAttribute(face, 2))
  geo.setIndex(index)
  geo.computeVertexNormals()
  return geo
}
// Flex real vertices, not the shader: the shadow pass overrides materials.
function flexer(geo) {
  const position = geo.attributes.position,
    normal = geo.attributes.normal,
    side = geo.attributes.side.array,
    rest = position.array.slice(),
    facing = normal.array.slice()
  let current
  return (spread) => {
    if (spread === current) return
    current = spread
    for (let i = 0; i < side.length; i++) {
      const y = rest[i * 3 + 1],
        u = Math.min(1, y / flex),
        v = 1 - u
      // A slight bow keeps the jaws parallel and the blades clear of the wheel.
      const gap = bow * u * v * v + (spread * v * v * (2 + u)) / 2,
        slope = (bow * v * (1 - 3 * u) - 1.5 * spread * v * (1 + u)) / flex
      const nx = facing[i * 3],
        ny = facing[i * 3 + 1] - side[i] * slope * nx,
        nz = facing[i * 3 + 2],
        length = Math.hypot(nx, ny, nz)
      position.setX(i, rest[i * 3] + side[i] * gap)
      normal.setXYZ(i, nx / length, ny / length, nz / length)
    }
    position.needsUpdate = normal.needsUpdate = true
  }
}
// The shared alloy brushes in circles about its origin. These blades need a
// lengthwise grain, with reflections smeared across it, under the same lights.
function brushedSteel() {
  return new T.ShaderMaterial({
    vertexShader: `
      attribute vec2 face;
      varying vec3 n,across,p,q;
      varying vec2 f;
      void main(){
        n=normalMatrix*normal;
        across=cross(n,normalMatrix*vec3(0.,1.,0.));
        p=position; f=face;
        q=(modelViewMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*vec4(q,1.);
      }`,
    fragmentShader: `
      varying vec3 n,across,p,q;
      varying vec2 f;
      float hash(vec2 p){
        vec3 a=fract(vec3(p.xyx)*.1031);
        a+=dot(a,a.yzx+33.33);
        return fract((a.x+a.y)*a.z);
      }
      float noise(vec2 p){
        vec2 i=floor(p),t=fract(p);
        t=t*t*(3.-2.*t);
        return mix(mix(hash(i),hash(i+vec2(1.,0.)),t.x),
          mix(hash(i+vec2(0.,1.)),hash(i+1.),t.x),t.y)-.5;
      }
      // Fade each grain octave before it becomes finer than a pixel.
      float grain(vec2 at,float lines,float run){
        float w=fwidth(at.x)*lines;
        return noise(vec2(at.x*lines,at.y*run))*(1.-smoothstep(.45,1.1,w));
      }
      float ridges(float y,float pitch){
        float w=fwidth(y)/pitch;
        return sin(y/pitch*6.28318)*(1.-smoothstep(.2,.5,w));
      }
      vec3 studio(vec3 r){
        float sky=dot(r,vec3(-.64,.63,.24));
        float key=smoothstep(.5,.86,sky);
        float strip=smoothstep(.72,.98,abs(r.x));
        float fill=pow(max(0.,dot(r,normalize(vec3(.48,-.64,.55)))),7.);
        vec3 c=vec3(.2,.215,.23)+vec3(.27,.275,.28)*(.5+.5*r.y);
        c+=vec3(.2)*smoothstep(.2,1.,r.z);
        c+=key*vec3(.54,.53,.5)+strip*vec3(.24,.26,.28)+fill*vec3(.42,.38,.32);
        return c;
      }
      void main(){
        vec3 N=normalize(n),A=normalize(across);
        float broad=abs(f.y),inner=max(0.,-f.y),outer=max(0.,f.y);
        vec2 at=vec2(mix(f.x*.045+7.,p.z+3.,broad),p.y);
        float brushed=grain(at,48.,.7)*.4+grain(at,130.,1.5)*.6+grain(at,310.,3.2)*.6;
        float grip=outer*smoothstep(3.5,3.56,p.y)*(1.-smoothstep(6.1,6.16,p.y))*
          (1.-smoothstep(.74,.8,abs(f.x)));
        float jaw=inner*smoothstep(.05,.09,p.y)*(1.-smoothstep(.42,.48,p.y));
        float cut=grip*ridges(p.y,.062)+jaw*ridges(p.y,.021)*.6;
        N=normalize(N+A*(f.x*broad*.13+brushed*.13)+normalize(cross(A,N))*cut*.32);
        vec3 V=normalize(vec3(q.xy*.092,-1.));
        vec3 c=vec3(0.);
        float total=0.;
        for(int i=-3;i<=3;i++){
          float k=float(i)/3.,w=exp(-k*k*1.8);
          c+=studio(reflect(V,normalize(N+A*k*.3)))*w;
          total+=w;
        }
        c=c/total*vec3(1.17,1.165,1.15)*(1.+brushed*.24-max(0.,-cut)*.2);
        // Polished chamfer nearest each broad face catches a fine highlight.
        c+=(1.-broad)*vec3(.17,.168,.16)*smoothstep(-.1,.8,N.z);
        c*=mix(1.,mix(.72,1.,smoothstep(.02,.3,p.y))*mix(1.,.45,smoothstep(7.5,10.,p.y)),inner);
        c=min(c,vec3(.78))+.22*(1.-exp(-max(c-.78,0.)*4.55));
        gl_FragColor=vec4(c,1.);
      }`,
  })
}
export function makeTweezers(parent) {
  const tool = group(parent),
    geometry = blades(),
    setSpread = flexer(geometry),
    arms = mesh(tool, geometry, brushedSteel(), 0, -contact, 0)
  // Bounds are not recomputed as the arms flex.
  arms.frustumCulled = false
  tool.visible = false
  const basis = new T.Matrix4(),
    grip = new T.Vector3(),
    axis = new T.Vector3(),
    span = new T.Vector3()
  return function pose(piece, index, radius, open = 0, lift = 0) {
    tool.visible = Boolean(piece?.visible) && lift < 6
    if (!tool.visible) return tool
    const hands = index >= 4,
      turn = azimuth[index] ?? azimuth[0],
      rise = Math.max(0, lift)
    axis.set(Math.cos(turn), Math.sin(turn), 0)
    grip.set(-axis.y, axis.x, 0)
    // Clear the part vertically, then draw back along the line of the arms.
    const back = (rise * rise) / (rise + 0.4) / Math.tan(elevation)
    tool.position.copy(piece.position)
    if (hands) tool.position.add(piece.parent.position)
    tool.position.addScaledVector(axis, back)
    tool.position.z += rise + (hands ? 0.036 : 0.031) * piece.scale.z
    axis.multiplyScalar(Math.cos(elevation)).setZ(Math.sin(elevation))
    span.crossVectors(grip, axis)
    tool.quaternion.setFromRotationMatrix(basis.makeBasis(grip, axis, span))
    tool.scale.copy(piece.scale)
    setSpread(
      (hands ? hub - (index - 4) * 0.018 : radius + crown) +
        T.MathUtils.clamp(open, 0, 1) * (hands ? 0.09 : 0.14),
    )
    return tool
  }
}
