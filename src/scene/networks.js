import * as T from 'three'
import networks from './networks.json'

const count = 44000
// Sample filled paths once. All three silhouettes share the same particle IDs.
function sample(path, size) {
  const sheet = document.createElement('canvas')
  sheet.width = sheet.height = 256
  const ctx = sheet.getContext('2d')
  ctx.scale(256 / size, 256 / size)
  ctx.fill(new Path2D(path), 'evenodd')
  const pixels = ctx.getImageData(0, 0, 256, 256).data,
    inside = []
  for (let i = 0; i < 65536; i++) if (pixels[4 * i + 3] > 128) inside.push(i)
  const positions = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) {
    const id = inside[Math.floor(Math.random() * inside.length)]
    const x = ((id % 256) + Math.random()) / 256 - 0.5
    const y = 0.5 - (Math.floor(id / 256) + Math.random()) / 256
    positions[3 * i] = x
    positions[3 * i + 1] = y
    positions[3 * i + 2] =
      (Math.random() - 0.5) * 0.11 + 0.024 * Math.sin(9 * x + 6 * y)
  }
  return new T.BufferAttribute(positions, 3)
}

export function networksScene() {
  const root = new T.Group(),
    geo = new T.BufferGeometry()
  networks.forEach((net, i) =>
    geo.setAttribute(i === 0 ? 'position' : 'target' + i, sample(net.path, 24)),
  )
  const uniforms = {
    weights: { value: new T.Vector3(1, 0, 0) },
    clock: { value: 0 },
    cursor: { value: new T.Vector2() },
    dark: { value: 0 },

    density: { value: 1 },
    energy: { value: 0 },
  }
  const points = new T.Points(
    geo,
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: `
  attribute vec3 target1,target2;
  uniform vec3 weights;
  uniform float clock,density,energy;
  uniform vec2 cursor;
  varying float opacity,heat; varying vec2 uvLogo;
  float hash(vec2 p){return fract(sin(dot(p,vec2(23.37,81.79)))*32873.59);}
  void main(){
   uvLogo=target2.xy; float seed=hash(position.xy),j=hash(position.yz),u=hash(position.zx);
   float halo=pow(seed,7.);
   vec3 base=position*weights.x+target1*weights.y+target2*weights.z;
   float scatter=energy;
   float t=clock*.58;
   float angle=j*6.283+t*(.4+seed);
   float wind=halo*(.04+.14*u)+scatter*(.25+.9*u);
   float twist=wind*4.+.01*sin(t+base.x*12.);
   base.xy=mat2(cos(twist),sin(twist),-sin(twist),cos(twist))*base.xy;
   base+=wind*vec3(cos(angle),sin(angle),sin(angle*3.1));
   base+=.007*vec3(sin(10.*base.y+t),cos(base.x*12.+t),sin(t+u));
   vec4 clip=projectionMatrix*modelViewMatrix*vec4(base,1.);
   vec2 delta=clip.xy/clip.w-cursor;
   float field=exp(-dot(delta,delta)*44.);
   clip.xy+=delta*field*clip.w*(.55+seed*.8);
   gl_Position=clip;
   gl_PointSize=density*(1.1+1.15*u+halo+field);
   heat=clamp(scatter*.96+halo*.52+field*.8+.29*sin(t+base.y*5.)+.27*j,0.,1.);
   opacity=(.39+.5*j)*(1.-halo*.6);
  }`,
      fragmentShader: `
  uniform float dark; uniform vec3 weights;
  varying float opacity,heat; varying vec2 uvLogo;
  void main(){
   float mask=1.-smoothstep(.15,.5,length(gl_PointCoord-.5));
   vec3 github=mix(vec3(.055,.065,.08),vec3(.97),dark);
   vec3 linkedin=mix(vec3(.039,.4,.76),vec3(.19,.62,1.),dark);
   float distanceToGlow=length(uvLogo-vec2(-.3,-.55));
   vec3 instagram=mix(vec3(1.,.69,.06),vec3(.98,.04,.32),smoothstep(.07,.62,distanceToGlow));
   instagram=mix(instagram,vec3(.47,.13,.92),smoothstep(.53,1.14,distanceToGlow));
   vec3 color=github*weights.x+linkedin*weights.y+instagram*weights.z;
   color=mix(color,vec3(1.),heat*mix(.19,.27,dark));
   gl_FragColor=vec4(color,opacity*mask);
  }`,
    }),
  )
  points.frustumCulled = false
  root.add(points)
  const next = new T.Vector3()
  let last = -1
  return {
    root,
    update(t, p, x, y, aspect, span) {
      const mobile = aspect <= 1
      const delta = t - last
      last = t
      const w = uniforms.weights.value
      next.set(0, 0, 0).setComponent(Math.round(p), 1)
      w.lerp(
        next,
        t === 0 || delta > 0.65 ? 1 : 1 - Math.exp(-Math.max(0, delta) * 6.8),
      )
      uniforms.energy.value = Math.min(0.91, 1.58 * (1 - w.lengthSq()))
      uniforms.clock.value = t

      uniforms.dark.value = Number(
        document.documentElement.dataset.theme === 'dark',
      )
      uniforms.cursor.value.set(x, -y)
      uniforms.density.value = mobile ? 1.31 : 1.88
      const size = Math.min(
        span * (mobile ? 0.51 : 0.33),
        (span / aspect) * (mobile ? 0.265 : 0.54),
      )
      root.scale.setScalar(size)
      root.position.set(
        mobile ? 0 : span * 0.209,
        (span / aspect) * (mobile ? 0.168 : 0),
        0,
      )
      root.rotation.set(
        0.08 * Math.sin(t * 0.6) + y * 0.17,
        x * 0.32 + 0.19 * Math.sin(t * 0.48),
        -0.03 * Math.cos(t * 0.56),
      )
    },
  }
}
