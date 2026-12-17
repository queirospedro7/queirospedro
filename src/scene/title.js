import * as T from 'three'
import paths from './letters.json'
import fragmentShader from './metal.frag?raw'
import { ribbon } from './ribbon'
const { sin } = Math
const smooth = T.MathUtils.smoothstep

// The seven local glyphs contain only absolute moves, lines and quadratic curves.
function glyphShapes(outline) {
  const path = new T.ShapePath()
  path.userData.style = { fillRule: 'evenodd' }
  for (const [, command, coords] of outline.matchAll(
    /([A-Za-z])([^A-Za-z]*)/g,
  )) {
    const values = coords.match(/-?\d+(?:\.\d+)?/g)?.map(Number)
    switch (command) {
      case 'M':
        path.moveTo(...values)
        break
      case 'L':
        path.lineTo(...values)
        break
      case 'Q':
        path.quadraticCurveTo(...values)
        break
      case 'Z':
        path.currentPath.autoClose = true
        break
      default:
        throw Error('Unsupported glyph command ' + command)
    }
  }
  return path.toShapes()
}

export function titleScene() {
  const root = new T.Group(),
    word = new T.Group(),
    silk = ribbon()
  root.add(word, silk.mesh)
  const dark = { value: 0 },
    entry = { value: 0 },
    time = { value: 0 }
  const ink = new T.ShaderMaterial({
    uniforms: { entry, time, dark },
    vertexShader: `varying vec3 N,P;
    void main(){
      vec4 mv=modelViewMatrix*vec4(position,1.);
      P=mv.xyz;N=normalMatrix*normal;
      gl_Position=projectionMatrix*mv;
    }`,
    fragmentShader,
  })
  const offsets = [-3.5, 67, 121, 173.3, 191.5, 229, 285]
  const letters = paths.map((path, i) => {
    const shapes = glyphShapes(path)
    const geo = new T.ExtrudeGeometry(shapes, {
      depth: 13,
      bevelThickness: 0.9,
      bevelSize: 0.42,
      bevelSegments: 5,
      curveSegments: 18,
    })
    geo.computeBoundingBox()
    const center = geo.boundingBox.getCenter(new T.Vector3())
    geo.center()
    const mesh = new T.Mesh(geo, ink)
    mesh.scale.y = -1
    word.add(mesh)
    return { mesh, x: center.x + offsets[i] - 170, y: -center.y - 30 }
  })
  return {
    root,
    update(t, s, x, y, aspect, span, intro) {
      const exit = smooth(s, 0.025, 0.59)
      dark.value = Number(document.documentElement.dataset.theme === 'dark')
      entry.value = intro
      time.value = t
      root.scale.setScalar(Math.min(span / 385, span / aspect / 220))
      word.position.y = exit * (span / aspect / root.scale.y) * 0.94
      word.visible = exit < 1
      root.position.y = (span / aspect) * 0.005 * intro
      word.rotation.set(
        (0.16 + y * 0.14) * intro + exit * 0.14,
        0.085 * x * intro + exit * 0.08,
        (0.018 + x * 0.035) * intro,
      )
      letters.forEach(({ mesh, x: px, y: py }, i) => {
        const d = px / 168
        const rise = smooth(intro, i * 0.041, 0.75 + i * 0.041)
        const lift = smooth(s, 0.025 + i * 0.015, 0.49 + i * 0.016)
        const hover = Math.exp(-((x * 207 - px) ** 2) / 2400 - y * y * 9)
        const curve = 7 - 13 * d * d + hover * 2 + sin(t * 0.72 + i * 0.5) * 0.8
        // At entry the front faces coincide with the flat SVG, then bend into place.
        mesh.position.set(
          px,
          py + curve * rise + lift * 46,
          hover * 4 * rise + lift * 8 - (1 - rise) * 7.4,
        )
        mesh.rotation.set(
          lift * 0.62 + 0.24 * sin(rise * Math.PI),
          -0.08 * d * rise,
          -0.155 * d * rise + lift * 0.28,
        )
      })
      silk.update(t, x, y, aspect, intro, exit, dark.value)
    },
  }
}
