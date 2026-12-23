import * as T from 'three'
import {
  group,
  mesh,
  block,
  disc,
  wire,
  ring,
  batch,
  paint,
  pi,
  tau,
  steel,
  navy,
  gold,
  bevel,
  bronze,
  black,
  milk,
  silver,
  dark,
  extrude,
  screw,
} from './metal.js'

// Matching maker and jewel inscriptions, read left to right on opposite arcs.
export function inscription(c, text, side) {
  const step = side * 0.048
  c.save()
  c.font = '.09px "IBM Plex Mono"'
  c.textAlign = 'center'
  c.fillStyle = '#ded9be'
  c.rotate(-((text.length - 1) * step) / 2)
  for (const ch of text) {
    c.fillText(ch, 0, -side * 2.284)
    c.rotate(step)
  }
  c.restore()
}

// Padded calfskin, formed around the two spring bars. The thread runs
// through paired awl holes on each side of the folded edge.
export function straps(g) {
  const leather = new T.ShaderMaterial({
    vertexShader: `varying vec3 p;varying vec3 n;
    void main(){p=position;n=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    fragmentShader: `
    varying vec3 p;varying vec3 n;
    float hash(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
    float noise(vec2 p){
      vec2 f=fract(p);vec2 i=floor(p);
      f=f*f*(3.-2.*f);
      return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
    }
    void main(){
      vec2 q=vec2(p.x*35.,p.y*59.);
      float pores=noise(q)+.45*noise(q*2.7)+.3*noise(q*5.4);
      float side=abs(p.x);
      float seam=smoothstep(.90,1.00,side);
      float lip=smoothstep(1.09,1.15,side);
      float light=.48+.58*max(.0,dot(normalize(n),normalize(vec3(-.6,.24,.8))));
      float crease=1.-.44*seam+.22*lip-.43*smoothstep(1.28,1.34,side);
      vec3 c=vec3(.33,.155,.078)*light*crease*(.69+.38*pores+.13*noise(q*.1));
      c+=vec3(.23,.179,.153)*pow(max(.0,pores-.59),3.)*light;
      gl_FragColor=vec4(c,1.);
    }`,
  })
  for (const sign of [-1, 1]) {
    const strap = group(g, 0, sign * 3.13, -0.3)
    if (sign < 0) strap.rotation.z = pi
    const shape = new T.Shape()
    shape.moveTo(-1.27, 0)
    shape.lineTo(-1.27, 0.55)
    shape.lineTo(-1.11, 6)
    shape.lineTo(1.11, 6)
    shape.lineTo(1.27, 0.55)
    shape.lineTo(1.27, 0)
    extrude(strap, shape, -0.098, 0.18, leather, 0.082)
    for (const side of [-1, 1]) {
      const row = group(strap, side * 1.078, 0, 0.181)
      row.rotation.z = side * 0.028
      for (let j = 0; j < 20; j++) {
        const y = 0.18 + 0.208 * j
        block(row, 0.063, 0.071, 0.02, black, 0, y, 0.001, 0.009)
        block(row, 0.034, 0.18, 0.027, milk, 0, y + 0.105, 0.015, 0.013).rotation.z = side * 0.082
      }
      batch(row)
    }
  }
}

export function fittings(w) {
  const bezel = group(w)
  // Rehaut and applied, split-facet hour batons.
  ring(bezel, 3.126, 3.048, 0.385, 0.186, steel, 0.016)
  wire(bezel, 3.103, 0.578, 0.021, silver)
  wire(bezel, 3.037, 0.551, 0.015, bronze)
  for (let i = 0; i < 12; i++) {
    const a = group(bezel)
    a.rotation.z = (i * pi) / 6
    for (const dx of i === 0 ? [-0.046, 0.046] : [0]) {
      const width = i === 0 ? 0.073 : 0.098
      block(a, width, 0.194, 0.043, gold, dx, 2.878, 0.449, 0.012)
      block(a, width * 0.58, 0.155, 0.018, milk, dx, 2.88, 0.476, 0.006)
    }
  }
  batch(bezel)
  // A low domed crystal. Only the studio highlights and grazing reflections
  // are visible face-on, leaving the movement legible through the glass.
  const geometry = new T.SphereGeometry(3.045, 112, 28, 0, tau, 0, pi / 2)
  geometry.rotateX(pi / 2)
  // Mask in crystal-local coordinates so the frosted lettering follows the dome.
  const label = document.createElement('canvas')
  label.width = 1024
  label.height = 256
  const ink = label.getContext('2d')
  ink.translate(512, 128)
  ink.scale(640, 640)
  ink.translate(0, 2.284)
  inscription(ink, 'PLIXY.TECH', 1)
  const etch = new T.CanvasTexture(label)
  etch.anisotropy = 4
  const glass = mesh(
    w,
    geometry,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { etch: { value: etch }, reveal: { value: 1 } },
      vertexShader: `varying vec3 N,P; varying vec2 mark;
      void main(){mark=(position.xy-vec2(0.,2.284))/vec2(1.6,.4)+.5;N=normalMatrix*normal;P=(modelViewMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*vec4(P,1.);}`,
      fragmentShader: `varying vec3 N,P; varying vec2 mark; uniform float reveal; uniform sampler2D etch;
      void main(){
        vec3 n=normalize(N);
        vec3 v=normalize(vec3(P.xy*.082,-1.));
        vec3 r=reflect(v,n);
        float d=r.x*.71+r.y*.7;
        float strip=smoothstep(.12,.22,d)*(1.-smoothstep(.42,.445,d));
        float fine=smoothstep(.455,.46,d)*(1.-smoothstep(.479,.49,d));
        float fres=pow(1.-max(0.,dot(n,-v)),2.);
        float letters=texture2D(etch,mark).a;
        float reflection=.019+.075*strip+.11*fine+.42*fres;
        gl_FragColor=vec4(mix(vec3(.71,.836,.96),vec3(222.,217.,190.)/255.,smoothstep(0.,.12,letters)),
                          reveal*max(reflection,letters));
      }`,
    }),
    0,
    0,
    0.565,
  )
  glass.scale.z = 0.104
  glass.renderOrder = 8
  return glass
}

export function ratchet(g) {
  const gear = group(g, 0, 0, 0.113)
  disc(gear, 0.31, 0.009, 0.025, steel)
  wire(gear, 0.306, 0.025, 0.009, silver)
  for (let j = 0; j < 32; j++) {
    const t = group(gear)
    t.rotation.z = (j * pi) / 16
    block(t, 0.039, 0.065, 0.028, silver, 0, 0.313, 0.008, 0.003).rotation.z = 0.22
  }
  for (let j = 0; j < 6; j++) {
    const a = (j * pi) / 3
    disc(gear, 0.036, 0.023, 0.005, black, 0.23 * Math.cos(a), 0.23 * Math.sin(a))
    wire(gear, 0.036, 0.029, 0.004, bevel, 0.23 * Math.cos(a), 0.23 * Math.sin(a))
  }
  screw(gear, 0, 0, 0.025, 0.147)
  batch(gear)
  return gear
}
