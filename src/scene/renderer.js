import { DoubleSide } from 'three'

// Only static geometry, custom shaders and point sprites are used here.
// Three.js still owns the scene graph, camera, geometry and matrix math.
const vertexHeader = `#version 300 es
precision highp float;
#define attribute in
#define varying out
uniform mat4 projectionMatrix, modelViewMatrix;
uniform mat3 normalMatrix;
uniform vec3 cameraPosition;
in vec3 position, normal;
in vec2 uv;
`
const fragmentHeader = `#version 300 es
precision highp float;
#define varying in
out vec4 outColor;
#define gl_FragColor outColor
`

export function createRenderer(canvas) {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true })
  if (!gl) throw Error('WebGL2 unavailable')
  let programs, buffers
  function reset() {
    programs = new WeakMap()
    buffers = new WeakMap()
    gl.enable(gl.DEPTH_TEST)
    gl.depthFunc(gl.LEQUAL)
    gl.blendFuncSeparate(
      gl.SRC_ALPHA,
      gl.ONE_MINUS_SRC_ALPHA,
      gl.ONE,
      gl.ONE_MINUS_SRC_ALPHA,
    )
  }
  reset()
  canvas.addEventListener('webglcontextrestored', reset)

  function compile(material) {
    const program = gl.createProgram()
    function attach(type, code) {
      const shader = gl.createShader(type)
      gl.shaderSource(shader, code)
      gl.compileShader(shader)
      gl.attachShader(program, shader)
      gl.deleteShader(shader)
    }
    attach(gl.VERTEX_SHADER, vertexHeader + material.vertexShader)
    attach(gl.FRAGMENT_SHADER, fragmentHeader + material.fragmentShader)
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      throw Error(
        gl.getProgramInfoLog(program) +
          gl
            .getAttachedShaders(program)
            .map((s) => gl.getShaderInfoLog(s))
            .join(' '),
      )
    }
    const location = (name) => gl.getUniformLocation(program, name)
    const uniforms = Object.entries(material.uniforms).map(
      ([name, uniform]) => {
        const slot = location(name)
        if (uniform.value.isVector2)
          return () => gl.uniform2f(slot, uniform.value.x, uniform.value.y)
        if (uniform.value.isVector3)
          return () =>
            gl.uniform3f(
              slot,
              uniform.value.x,
              uniform.value.y,
              uniform.value.z,
            )
        return () => gl.uniform1f(slot, uniform.value)
      },
    )
    const pipeline = {
      program,
      uniforms,
      projection: location('projectionMatrix'),
      view: location('modelViewMatrix'),
      normal: location('normalMatrix'),
      eye: location('cameraPosition'),
    }
    programs.set(material, pipeline)
    return pipeline
  }
  function upload(mesh, program) {
    const vao = gl.createVertexArray()
    gl.bindVertexArray(vao)
    function store(target, array) {
      gl.bindBuffer(target, gl.createBuffer())
      gl.bufferData(target, array, gl.STATIC_DRAW)
    }
    const { attributes, index } = mesh.geometry
    for (const [name, attribute] of Object.entries(attributes)) {
      const slot = gl.getAttribLocation(program, name)
      if (slot < 0) continue
      store(gl.ARRAY_BUFFER, attribute.array)
      gl.enableVertexAttribArray(slot)
      gl.vertexAttribPointer(slot, attribute.itemSize, gl.FLOAT, false, 0, 0)
    }
    if (index) store(gl.ELEMENT_ARRAY_BUFFER, index.array)
    buffers.set(mesh, vao)
    return vao
  }
  return function render(scene, camera) {
    gl.viewport(0, 0, canvas.width, canvas.height)
    gl.depthMask(true)
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    scene.updateMatrixWorld()
    camera.updateMatrixWorld()
    let active
    scene.traverseVisible((mesh) => {
      if (!mesh.isMesh && !mesh.isPoints) return
      const { geometry, material, matrixWorld, modelViewMatrix, normalMatrix } =
        mesh
      const pipeline = programs.get(material) ?? compile(material)
      const { program, projection, view, normal, eye, uniforms } = pipeline
      if (active !== program) {
        active = program
        gl.useProgram(program)
        gl.uniformMatrix4fv(projection, false, camera.projectionMatrix.elements)
        if (eye)
          gl.uniform3f(
            eye,
            camera.position.x,
            camera.position.y,
            camera.position.z,
          )
        for (const set of uniforms) set()
        if (material.side === DoubleSide) gl.disable(gl.CULL_FACE)
        else gl.enable(gl.CULL_FACE)
        if (material.transparent) gl.enable(gl.BLEND)
        else gl.disable(gl.BLEND)
        gl.depthMask(material.depthWrite)
      }
      modelViewMatrix.multiplyMatrices(camera.matrixWorldInverse, matrixWorld)
      gl.uniformMatrix4fv(view, false, modelViewMatrix.elements)
      if (normal)
        gl.uniformMatrix3fv(
          normal,
          false,
          normalMatrix.getNormalMatrix(modelViewMatrix).elements,
        )
      gl.frontFace(matrixWorld.determinant() < 0 ? gl.CW : gl.CCW)
      gl.bindVertexArray(buffers.get(mesh) ?? upload(mesh, program))
      const mode = mesh.isPoints ? gl.POINTS : gl.TRIANGLES
      const index = geometry.index
      if (index)
        gl.drawElements(
          mode,
          index.count,
          index.array instanceof Uint32Array
            ? gl.UNSIGNED_INT
            : gl.UNSIGNED_SHORT,
          0,
        )
      else gl.drawArrays(mode, 0, geometry.attributes.position.count)
    })
  }
}
