import * as T from 'three'

// Render from the light before the beauty pass. Shadow coordinates remain
// attached to the bench as the macro camera travels around the movement.
export const studio = {
  shadow: { value: null },
  fromLight: { value: new T.Matrix4() },
  texel: { value: 1 / 1536 },
}
export function studioLight(rig, film) {
  const size = film ? 2048 : 1280
  const depth = new T.DepthTexture(size, size, T.UnsignedIntType)
  const target = new T.WebGLRenderTarget(size, size, { depthTexture: depth })
  const key = new T.OrthographicCamera(-4.4, 4.4, 4.4, -4.4, 1, 29)
  const shadowMat = new T.MeshDepthMaterial({ side: T.DoubleSide, colorWrite: false })
  const shadePosition = new T.Vector3(-6, 7, 12)
  const centre = new T.Vector3()
  const transparent = []
  rig.traverse((m) => {
    if (m.material?.transparent) transparent.push(m)
  })
  studio.texel.value = 1 / size
  return (renderer, scene) => {
    rig.updateWorldMatrix(true, true)
    centre.setFromMatrixPosition(rig.matrixWorld)
    key.position
      .copy(shadePosition)
      .multiplyScalar(rig.scale.x)
      .applyQuaternion(rig.quaternion)
      .add(centre)
    key.far = 30 * rig.scale.x
    key.zoom = 1 / rig.scale.x
    key.updateProjectionMatrix()
    key.up.set(0, 1, 0).applyQuaternion(rig.quaternion)
    key.lookAt(centre)
    key.updateMatrixWorld()
    studio.fromLight.value.multiplyMatrices(key.projectionMatrix, key.matrixWorldInverse)
    const hidden = transparent.filter((m) => m.visible)
    for (const m of hidden) m.visible = false
    scene.overrideMaterial = shadowMat
    renderer.setRenderTarget(target)
    renderer.render(scene, key)
    renderer.setRenderTarget(null)
    scene.overrideMaterial = null
    for (const m of hidden) m.visible = true
    studio.shadow.value = depth
  }
}

// A spiral aperture sample pattern, with the circle of confusion based on view depth.
// Far samples never bleed onto an in-focus edge.
export function macroLens(renderer, w, h) {
  const target = new T.WebGLRenderTarget(w, h, { depthTexture: new T.DepthTexture(w, h), samples: 4 })
  const post = new T.Scene(),
    flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const mat = new T.ShaderMaterial({
    uniforms: {
      image: { value: target.texture },
      depth: { value: target.depthTexture },
      size: { value: new T.Vector2(w, h) },
      focus: { value: 0 },
      aperture: { value: 0 },
      dialToClip: { value: new T.Matrix4() },
      clipToDial: { value: new T.Matrix4() },
      arc: { value: 0 },
    },
    vertexShader: `varying vec2 v;void main(){v=uv; gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `
      varying vec2 v;
      uniform sampler2D image,depth;
      uniform vec2 size;
      uniform float aperture,focus,arc;
      uniform mat4 dialToClip,clipToDial;
      // Integrate the angular travel during the exposure. Reject samples
      // occluded by the fixed bridge, regulator, hairspring or hands.
      vec4 balanceExposure(float z,vec4 centre){
        if(abs(arc)<.008)return centre;
        vec3 pt=(clipToDial*vec4(vec3(v,z)*2.-1.,1.)).xyz;
        vec2 hub=vec2(-1.15,-1.05);
        vec2 d=pt.xy-hub;
        if(pt.z>.348 || dot(d,d)>.79 || dot(d,d)<.02)return centre;
        float weight=1.;
        vec4 sum=centre;
        for(int i=-10;i<=10;i++){
          if(i==0)continue;
          float a=float(i)*arc*.05;
          vec2 off=mat2(cos(a),sin(a),-sin(a),cos(a))*d;
          vec2 uv=(dialToClip*vec4(hub+off,.254,1.)).xy*.5+.5;
          float sampleZ=texture2D(depth,uv).r;
          vec3 q=(clipToDial*vec4(vec3(uv,sampleZ)*2.-1.,1.)).xyz;
          if(q.z>.348)continue;
          float k=1.-.52*abs(float(i)*.1);
          sum+=texture2D(image,uv)*k;weight+=k;
        }
        return sum/weight;
      }
      void main(){
        float z=texture2D(depth,v).x;
        float radius=min(0.012,aperture*max(0.,abs(z-focus)-.002));
        vec4 c=balanceExposure(z,texture2D(image,v));
        vec4 moving=c;
        if(radius*size.y>.5){
          float weight=1.;
          vec2 dir=vec2(0.,1.);
          for(int i=1;i<=26;i++){
            dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
            vec2 uv=v+dir*sqrt(float(i)/26.)*radius*vec2(size.y/size.x,1.);
            float a=smoothstep(.0,.004,texture2D(depth,uv).x-z+.007);
            c+=texture2D(image,uv)*a;weight+=a;
          }
          c/=weight;
          c=mix(moving,c,smoothstep(.00045,.003,radius));
        }
        c.rgb*=1.025-.58*dot(v-.5,v-.5);
        gl_FragColor=c;
      }`,
  })
  post.add(new T.Mesh(new T.PlaneGeometry(2, 2), mat))
  return (scene, camera, focus, aperture, rig, arc) => {
    const matrix = mat.uniforms.dialToClip.value
    camera.updateMatrixWorld()
    matrix
      .multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
      .multiply(rig.matrixWorld)
    mat.uniforms.clipToDial.value.copy(matrix).invert()
    mat.uniforms.arc.value = arc
    mat.uniforms.focus.value = (camera.position.z - focus - camera.near) / (camera.far - camera.near)
    mat.uniforms.aperture.value = aperture
    renderer.setRenderTarget(target)
    renderer.render(scene, camera)
    renderer.setRenderTarget(null)
    renderer.render(post, flat)
  }
}
