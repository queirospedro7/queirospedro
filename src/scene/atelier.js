import * as T from 'three'

// One grid, three surfaces. Each dot keeps its coordinates during the morph.
export function atelier() {
  const root = new T.Group()
  const grid = new T.BufferGeometry()
  const vertices = new Float32Array(320 * 164 * 3)
  let index = 0
  for (let i = 0; i < 320; i++)
    for (let j = 0; j < 164; j++) {
      vertices[index++] = (i + Math.random() * 0.32) / 320
      vertices[index++] = (j + Math.random() * 0.32) / 164
      vertices[index++] = Math.random()
    }
  grid.setAttribute('position', new T.BufferAttribute(vertices, 3))
  const uniforms = {
    phase: { value: 0 },
    clock: { value: 0 },
    night: { value: 0 },
    density: { value: 1 },
    pointer: { value: new T.Vector2(5, 5) },
    hit: { value: new T.Vector2() },
    elapsed: { value: 20 },
    aspect: { value: 1 },
  }
  let hitTime = -20,
    inside = false
  const studio = document.querySelector('.studio')
  function point(e) {
    const u = (e.clientX / innerWidth) * 2 - 1,
      v = 1 - (e.clientY / innerHeight) * 2
    uniforms.pointer.value.set(u, v)
    inside = true
  }
  studio.addEventListener('pointermove', point)
  studio.addEventListener('pointerup', (e) => {
    if (e.pointerType === 'touch') inside = false
  })
  studio.addEventListener('pointerleave', () => {
    inside = false
  })
  studio.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button')) return
    point(e)
    uniforms.hit.value.copy(uniforms.pointer.value)
    hitTime = uniforms.clock.value
  })
  const dust = new T.Points(
    grid,
    new T.ShaderMaterial({
      uniforms,
      depthWrite: false,
      transparent: true,
      vertexShader: `
  uniform float phase,clock,density,aspect,elapsed;
  uniform vec2 pointer,hit;
  varying float intensity,alpha;
  void main(){
   float u=position.x,v=position.y,seed=position.z;
   float t=clock*.53;
   float tau=6.2831853;
   float a=tau*u+t*.54;
   float b=acos(1.-2.*v);
   float radius=63.+2.6*sin(b*9.+a*4.+t)+1.4*cos(a*7.-t*3.)+pow(seed,14.)*13.;
   vec3 sphere=radius*vec3(sin(b)*cos(a),cos(b),sin(b)*sin(a));
   float twist=3.*a+t*.66;
   float r=56.+18.*cos(twist+(v-.5)*1.3)+sin(5.*a+t);
   vec3 ribbon=vec3(r*cos(a),r*sin(a),31.*sin(twist+v*1.9)+(v-.5)*28.);
   ribbon+=(seed-.5)*vec3(3.,4.,5.);
   float xx=(u-.5)*146.,zz=(v-.5)*125.;
   float h=12.*sin(.073*xx+t*2.+sin(zz*.07))+9.*cos(zz*.12+t*1.45)+5.*sin(.13*xx+.082*zz-t*3.);
   vec3 wave=vec3(xx,h,zz);
   float first=smoothstep(.04,.46,phase);
   float last=smoothstep(.54,.96,phase);
   float turbulence=pow(sin(phase*tau),4.);
   vec3 p=mix(mix(sphere,ribbon,first),wave,last);
   p+=turbulence*seed*seed*vec3(20.*sin(seed*93.+t),20.*cos(seed*42.+t),30.*sin(a+b));
   vec4 mv=modelViewMatrix*vec4(p,1.);
   vec4 clip=projectionMatrix*mv;
   vec2 screen=clip.xy/clip.w;
   vec2 ratio=vec2(aspect,1.)/min(aspect,1.);
   float nearMouse=exp(-dot((pointer-screen)*ratio,(pointer-screen)*ratio)*21.);
   clip.xy+=(pointer-screen)*nearMouse*(1.-first)*.82*clip.w;
   float d=distance(screen*ratio,hit*ratio)-elapsed*.51;
   float ripple=sin(d*39.)*exp(-d*d*42.)*exp(-elapsed*.97)*last;
   clip.y+=ripple*.125*clip.w/ratio.y;
   gl_Position=clip;
   float front=smoothstep(-60.,75.,mv.z+length(cameraPosition));
   intensity=clamp(.24+.27*sin(a*2.+v*6.+t)+.38*front+.18*seed+nearMouse*.29+.4*abs(ripple),0.,1.);
   gl_PointSize=density*(.82+seed*1.01+front*.7+nearMouse*.57);
   alpha=(.2+.63*front)*(.45+.55*seed);
  }`,
      fragmentShader: `
  varying float intensity,alpha;
  uniform float night;
  void main(){
   float edge=1.-smoothstep(.15,.5,length(gl_PointCoord-.5));
   vec3 ink=mix(vec3(.006,.026,.13),vec3(.02,.31,.98),intensity);
   vec3 light=mix(vec3(.08,.27,1.),vec3(.56,.91,1.),intensity);
   gl_FragColor=vec4(mix(ink,light,night),alpha*edge);
  }`,
    }),
  )
  dust.frustumCulled = false
  root.add(dust)
  return {
    root,
    update(t, p, x, y, aspect, span) {
      const mobile = aspect <= 1
      uniforms.phase.value = p
      uniforms.clock.value = t
      uniforms.elapsed.value = t - hitTime
      uniforms.night.value = Number(
        document.documentElement.dataset.theme === 'dark',
      )
      uniforms.density.value = mobile ? 1.25 : 1.79
      uniforms.aspect.value = aspect
      if (!inside) uniforms.pointer.value.set(5, 5)
      root.position.set(
        mobile ? 0 : span * 0.219,
        ((mobile ? 0.154 : -0.015) * span) / aspect,
        0,
      )
      root.scale.setScalar(
        Math.min(
          span * (mobile ? 0.00435 : 0.00265),
          (span / aspect) * (mobile ? 0.00244 : 0.004),
        ),
      )
      const wave = T.MathUtils.smoothstep(p, 0.54, 1)
      root.rotation.set(
        -0.28 + y * 0.19 - wave * 0.24,
        0.18 * Math.sin(t * 0.38) + x * 0.46,
        -0.24 + 0.19 * Math.sin(t * 0.31) + 0.23 * wave,
      )
    },
  }
}
