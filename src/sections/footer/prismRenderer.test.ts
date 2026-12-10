import { describe, expect, it } from 'vitest'
import { CASING, CRT } from './prismLogic'
import { FRAGMENT, VERTEX, createPrismRenderer } from './prismRenderer'

describe('prism WebGL1 shaders', () => {
  it('guards fragment float precision and uses the spectral dispersion curve', () => {
    expect(FRAGMENT).toContain('#ifdef GL_FRAGMENT_PRECISION_HIGH')
    expect(FRAGMENT).toContain('spectral_zucconi6')
    expect(FRAGMENT).toContain('u_artMap')
  })

  it('keeps casing and CRT geometry in sync with prismLogic', () => {
    expect(FRAGMENT).toContain(
      `vec2(${CASING.cx.toFixed(1)}, ${CASING.cy.toFixed(1)})`,
    )
    expect(FRAGMENT).toContain(
      `vec2(${CASING.hx.toFixed(1)}, ${CASING.hy.toFixed(1)})`,
    )
    expect(FRAGMENT).toContain(
      `vec2(${CRT.cx.toFixed(1)}, ${CRT.cy.toFixed(1)})`,
    )
    expect(FRAGMENT).toContain(
      `vec2(${CRT.hx.toFixed(1)}, ${CRT.hy.toFixed(1)})`,
    )
  })

  it('keeps vertex uniforms out of the fragment shader', () => {
    const names = [...VERTEX.matchAll(/uniform\s+\w+\s+(\w+)/g)].map(
      (m) => m[1],
    )
    for (const name of names) {
      expect(FRAGMENT).not.toMatch(
        new RegExp(String.raw`uniform\s+\w+\s+${name}\b`),
      )
    }
  })

  it('keeps fragment uniforms within WebGL1 guaranteed minimum (16 vectors)', () => {
    const uniforms = [...FRAGMENT.matchAll(/uniform\s+\w+\s+(\w+)/g)]
    expect(uniforms.length).toBeLessThanOrEqual(16)
  })

  it('separates unpremultiplied Day chromatic hue from opacity to avoid dark fringes', () => {
    expect(FRAGMENT).toContain('vec3 pure = totalLight / max(peak, 0.0001);')
    expect(FRAGMENT).not.toContain('gl_FragColor = vec4(col * alpha, alpha);')
  })

  it('includes illuminated dust motes, sharp CRT bevel caustics, airy Day grass blending, and pow(0,y) guards', () => {
    expect(FRAGMENT).toContain('moteLayer(')
    expect(FRAGMENT).toContain('sharpRim')
    expect(FRAGMENT).toContain('grassSoft')
    expect(FRAGMENT).toContain('pow(max(abs(v), 0.0001), 2.35)')
    expect(FRAGMENT).not.toMatch(/pow\s*\(\s*abs\s*\(/)
    // GLSL ES 1.00 §8.3: smoothstep(edge0, edge1, x) is undefined when edge0 >= edge1
    expect(FRAGMENT).not.toContain('smoothstep(1440.0, 1120.0')
    expect(FRAGMENT).not.toContain('smoothstep(rad + 2.4, rad * 0.2')
    expect(FRAGMENT).not.toContain('smoothstep(rad + 6.0, rad - 8.0')
  })
})

describe('createPrismRenderer context and fallback', () => {
  it('returns null cleanly when WebGL context creation fails', () => {
    const fakeCanvas = {
      getContext: () => null,
    } as unknown as HTMLCanvasElement
    expect(createPrismRenderer(fakeCanvas, () => {})).toBeNull()
  })

  it('requests a lean WebGL1 context without unused MSAA or depth/stencil buffers', () => {
    let seenOpts: WebGLContextAttributes | undefined
    const fakeCanvas = {
      getContext: (_id: string, opts?: WebGLContextAttributes) => {
        seenOpts = opts
        return null
      },
    } as unknown as HTMLCanvasElement
    createPrismRenderer(fakeCanvas, () => {})
    expect(seenOpts).toEqual({
      alpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      premultipliedAlpha: true,
    })
  })

  it('sizes WebGL viewport to drawingBufferWidth/Height when clamped by GPU', () => {
    let viewportArgs: number[] | null = null
    const stubGl = {
      VERTEX_SHADER: 1,
      FRAGMENT_SHADER: 2,
      COMPILE_STATUS: 3,
      LINK_STATUS: 4,
      ARRAY_BUFFER: 5,
      STATIC_DRAW: 6,
      FLOAT: 7,
      COLOR_BUFFER_BIT: 8,
      drawingBufferWidth: 1024,
      drawingBufferHeight: 768,
      createShader: () => ({}),
      shaderSource: () => {},
      compileShader: () => {},
      getShaderParameter: () => true,
      deleteShader: () => {},
      createProgram: () => ({}),
      attachShader: () => {},
      bindAttribLocation: () => {},
      linkProgram: () => {},
      getProgramParameter: () => true,
      deleteProgram: () => {},
      createBuffer: () => ({}),
      bindBuffer: () => {},
      bufferData: () => {},
      deleteBuffer: () => {},
      useProgram: () => {},
      enableVertexAttribArray: () => {},
      vertexAttribPointer: () => {},
      clearColor: () => {},
      clear: () => {},
      isContextLost: () => false,
      getUniformLocation: () => ({}),
      viewport: (...args: number[]) => {
        viewportArgs = args
      },
    }
    const fakeCanvas = {
      width: 0,
      height: 0,
      getContext: () => stubGl,
      addEventListener: () => {},
      removeEventListener: () => {},
    } as unknown as HTMLCanvasElement

    const renderer = createPrismRenderer(fakeCanvas, () => {})
    expect(renderer).not.toBeNull()
    renderer?.resize(1440, 900, 2)
    expect(fakeCanvas.width).toBe(2880)
    expect(fakeCanvas.height).toBe(1800)
    expect(viewportArgs).toEqual([0, 0, 1024, 768])
    renderer?.destroy()
  })
})
