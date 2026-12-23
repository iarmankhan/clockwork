import * as T from 'three'
import {
  group,
  mesh,
  batch,
  wire,
  disc,
  ring,
  screw,
  block,
  pi,
  steel,
  silver,
  black,
  gold,
  navy,
  bronze,
} from './metal.js'

// The work surface is fixed in the same coordinate system as the watch.
// The shadow pass sees every tool and the case, but skips the mat itself.
export function bench(rig, studio) {
  const desk = group(rig, 0, 0, -0.655)
  const mat = new T.ShaderMaterial({
    uniforms: studio,
    vertexShader: `
      varying vec3 local,light;
      uniform mat4 fromLight;
      void main(){
        local=position;light=(fromLight*modelMatrix*vec4(position,1.)).xyz*.5+.5;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec3 local,light;
      uniform sampler2D shadow;
      float hash(vec2 p){
        vec3 a=fract(vec3(p.xyx)*.1031);
        a+=dot(a,a.yzx+33.33);
        return fract((a.x+a.y)*a.z);
      }
      void main(){
        vec2 p=local.xy;
        float g=hash(floor(p*163.))*.115+hash(floor(p*297.))*.11;
        float falloff=1.-.040*length(p+vec2(2.,-3.));
        vec3 c=vec3(.143,.247,.213)*falloff*(.89+g);
        vec2 d=abs(fract(p*1.6)-.5);
        c+=.027*(1.-smoothstep(.003,.017,min(d.x,d.y)));
        float shade=0.;
        if(max(abs(light.x-.5),abs(light.y-.5))<.493){
          for(int i=0;i<12;i++){
            float a=float(i)*2.39996;
            vec2 uv=light.xy+vec2(cos(a),sin(a))*.003*sqrt(float(i));
            shade+=step(texture2D(shadow,uv).r+.004,light.z);
          }
        }
        c*=1.-.04*shade;
        gl_FragColor=vec4(c,1.);
      }`,
  })
  mesh(desk, new T.PlaneGeometry(60, 60), mat)
  const driver = group(desk, 3.54, 3.76, 0.165)
  driver.rotation.set(-pi / 2, 0, -0.27, 'ZXY')
  disc(driver, 0.042, -1.7, 1.05, steel)
  block(driver, 0.105, 0.018, 0.175, silver, 0, 0, -2.305)
  disc(driver, 0.093, -1.23, 0.3, black)
  disc(driver, 0.152, 0.3, 2.95, steel)
  for (let i = 0; i < 48; i++) wire(driver, 0.15, -1.12 + 0.043 * i, 0.009, silver)
  disc(driver, 0.163, 0.84, 0.35, navy)
  disc(driver, 0.26, 1.96, 0.29, bronze)
  disc(driver, 0.243, 2.11, 0.048, gold)
  wire(driver, 0.24, 1.836, 0.024, gold)
  batch(driver)
  const spare = group(desk, -3.39, 3.36, 0.018)
  for (const [x, y, r] of [
    [-0.25, 0.29, 0.145],
    [0.06, -0.06, 0.105],
    [0.32, 0.42, 0.129],
    [-0.33, -0.25, 0.085],
  ]) {
    disc(spare, r * 0.47, 0.055, 0.11, steel, x, y)
    screw(spare, x, y, 0.113, r)
  }
  ring(spare, 0.435, 0.387, 0.01, 0.067, gold).position.set(0.38, 1.19, 0.01)
  wire(spare, 0.428, 0.079, 0.011, silver, 0.38, 1.19)
  batch(spare)
}
