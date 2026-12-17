import { createRenderer } from './renderer'
import { titleScene } from './title'
import { networksScene } from './networks'
import { atelier } from './atelier'
import * as T from 'three'
const { PI } = Math
export function createWorld(canvas) {
  const render = createRenderer(canvas)
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(14, 1, 10, 12500)
  const sculpture = titleScene()
  scene.add(sculpture.root)
  let width, height, piece, social, aspect, span
  return (t, s, x, y, progress, intro = 1) => {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    if (width !== w || height !== h) {
      width = w
      height = h
      const ratio = Math.min(2, Math.max(1.45, devicePixelRatio), 2400 / w)
      canvas.width = Math.floor(w * ratio)
      canvas.height = Math.floor(h * ratio)
      aspect = w / h
      span = Math.max(428, 226 * aspect)
      camera.position.z = span / (2 * aspect * Math.tan((7 * PI) / 180))
      camera.aspect = aspect
      camera.updateProjectionMatrix()
    }
    sculpture.root.visible = progress == null
    if (social) social.root.visible = progress >= 2
    if (piece) piece.root.visible = progress != null && progress < 2
    if (progress >= 2) {
      if (!social) {
        social = networksScene()
        scene.add(social.root)
      }
      social.update(t, progress - 2, x, y, aspect, span)
    } else if (progress != null) {
      if (!piece) {
        piece = atelier()
        scene.add(piece.root)
      }
      piece.update(t, progress, x, y, aspect, span)
    } else {
      sculpture.update(t, s, x, y, aspect, span, intro)
    }
    render(scene, camera)
  }
}
