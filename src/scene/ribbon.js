import * as T from 'three'

export function ribbon() {
  const shape = new T.CatmullRomCurve3(
    [
      [-290, 42, 18],
      [-213, 5, 28],
      [-158, -52, 36],
      [-107, -62, 32],
      [-65, -57, -12],
      [-9, -7, -58],
      [69, 61, -58],
      [130, 59, -45],
      [200, 13, -36],
      [285, -34, 22],
    ].map((p) => new T.Vector3(...p)),
  )
  const segments = 320
  const geometry = new T.PlaneGeometry(1, 1, segments, 24)
  const { position } = geometry.attributes
  const side = position.clone(),
    depth = position.clone()
  const axis = new T.Vector3(0, 0, 1)
  for (let column = 0; column <= segments; column++) {
    const u = column / segments
    const p = shape.getPointAt(u)
    const tangent = shape.getTangentAt(u)
    const across = new T.Vector3().crossVectors(axis, tangent).normalize()
    const normal = new T.Vector3().crossVectors(tangent, across)
    for (let i = column; i < position.count; i += segments + 1) {
      side.setXYZ(i, across.x, across.y, across.z)
      depth.setXYZ(i, normal.x, normal.y, normal.z)
      position.setXYZ(i, p.x, p.y, p.z)
    }
  }
  geometry.setAttribute('across', side)
  geometry.setAttribute('depth', depth)
  const uniforms = {
    time: { value: 0 },
    dark: { value: 0 },
    cursor: { value: new T.Vector2() },
    stretch: { value: 1 },
    reveal: { value: 0 },
  }
  const mesh = new T.Mesh(
    geometry,
    new T.ShaderMaterial({
      side: T.DoubleSide,
      uniforms,
      vertexShader: `
    attribute vec3 across, depth;
    uniform vec2 cursor;
    uniform float time,stretch,reveal;
    varying vec2 coord;
    varying vec3 pos, surface;
    varying float height;
    void main(){
      coord=uv;
      float u=uv.x, v=uv.y*2.-1.;
      float phase=u*14.+time*.54;
      float twist=13.*u-3.32+.54*sin(phase)+.48*cursor.x+.34*cursor.y;
      float width=(15.+3.*sin(18.*u+time*.4))*reveal;
      vec3 a=across*cos(twist)+depth*sin(twist);
      vec3 b=depth*cos(twist)-across*sin(twist);
      vec3 p=position + width*(v*a+(.34*v*v+.07*sin(v*4.+phase))*b);
      p.y+=3.*sin(phase)+cursor.y*3.*cos(u*8.);
      p.y*=stretch;
      p.x+=cursor.x*7.;
      vec3 dv=a+(.68*v+.28*cos(v*4.+phase))*b;
      vec3 du=cross(across,depth)+.03*v*(13.+7.56*cos(phase))*b;
      dv.y*=stretch;
      du.y*=stretch;
      surface=normalMatrix*cross(du,dv);
      height=p.y;
      vec4 mv=modelViewMatrix*vec4(p,1.);
      pos=mv.xyz;
      gl_Position=projectionMatrix*mv;
    }`,
      fragmentShader: `
    varying vec2 coord;
    varying vec3 pos, surface;
    varying float height;
    uniform float time, dark;
    void main(){
      vec3 n=normalize(surface);
      if(n.z<0.) n=-n;
      vec3 r=reflect(normalize(pos),n);
      float v=coord.y;
      float f=.5+.5*sin(5.*r.y+2.6*r.x+coord.x*12.+.4*sin(time));
      float light=.48*f+.52*n.z;
      vec3 c=mix(vec3(.006,.018,.23),vec3(.012,.24,1.),smoothstep(.07,.68,light));
      c=mix(c,vec3(.19,.6,1.),smoothstep(.68,1.,light));
      float shine=pow(max(0.,1.-abs(r.y+.4*r.x-.24)),12.);
      c+=vec3(.48,.65,.82)*shine;
      float grain=v*245.;
      c+=.072*cos(grain)*(1.-smoothstep(1.,3.,fwidth(grain)));
      float rim=abs(2.*v-1.);
      c+=vec3(.38,.6,.85)*pow(rim,38.);
      c*=1.-dark*.56*(1.-smoothstep(24.,56.,abs(height)));
      gl_FragColor=vec4(c,1.);
    }`,
    }),
  )
  return {
    mesh,
    update(t, x, y, aspect, intro, exit, dark) {
      uniforms.dark.value = dark
      uniforms.time.value = t
      uniforms.cursor.value.set(x, y)
      uniforms.stretch.value = T.MathUtils.clamp(1.41 / aspect, 1, 2.95)
      uniforms.reveal.value =
        T.MathUtils.smoothstep(intro, 0.06, 0.93) *
        (1 - T.MathUtils.smoothstep(exit, 0.4, 0.98))
      mesh.scale.setScalar(1 + exit * 0.65)
      mesh.rotation.z = exit * 0.33
      mesh.position.y = exit * 340 * uniforms.stretch.value
      mesh.visible = exit < 1
    },
  }
}
