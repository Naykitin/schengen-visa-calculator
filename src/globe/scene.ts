import * as THREE from 'three'
import type { CountryKind, Stop, WorldData } from './data'
import { RING_DAYS } from './data'
import { listenPinch } from './pinch'

export interface GlobeCallbacks {
  onSelect: (code: string | null) => void
  onHover: (code: string | null, x: number, y: number) => void
  onLeg: (from: Stop, to: Stop) => void
  onPlaying: (playing: boolean) => void
  /** The device cannot keep up, or the browser dropped the WebGL context */
  onFail: (reason: 'slow' | 'lost') => void
}

export interface GlobeHandle {
  setKinds: (kinds: Record<string, CountryKind>) => void
  setStops: (stops: Stop[]) => void
  setRing: (days: boolean[] | null) => void
  focus: (lat: number, lon: number) => void
  zoomBy: (factor: number) => void
  setPlaying: (playing: boolean) => void
  dispose: () => void
}

interface Leg {
  from: Stop
  to: Stop
  curve: FlightCurve
  mesh: THREE.Mesh<THREE.TubeGeometry, THREE.ShaderMaterial>
  seconds: number
}

const { Vector3 } = THREE
const RAD = Math.PI / 180
const RED = 0xff5b3d
const SKY = 0x8fd8f5
const MIN_ZOOM = 0.9
const MAX_ZOOM = 3.2
const FOV = 32
// The view switch with the legend and the control bar lie over the canvas
const TOP_HEIGHT = 76
const BOTTOM_HEIGHT = 64
const KIND_ID: Record<CountryKind, number> = { visited: 1, planned: 2, home: 3, current: 4 }

const onSphere = (lat: number, lon: number, r = 1) =>
  new Vector3(
    r * Math.cos(lat * RAD) * Math.sin(lon * RAD),
    r * Math.sin(lat * RAD),
    r * Math.cos(lat * RAD) * Math.cos(lon * RAD)
  )
const samePoint = (a?: Stop, b?: Stop) => Boolean(a && b && a.lat === b.lat && a.lon === b.lon)
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))
const shortest = (deg: number) => ((((deg + 180) % 360) + 360) % 360) - 180

class FlightCurve extends THREE.Curve<THREE.Vector3> {
  readonly angle: number
  private a: THREE.Vector3
  private b: THREE.Vector3
  constructor(from: Stop, to: Stop) {
    super()
    this.a = onSphere(from.lat, from.lon)
    this.b = onSphere(to.lat, to.lon)
    this.angle = Math.max(1e-4, this.a.angleTo(this.b))
  }
  getPoint(t: number, out = new Vector3()) {
    const s = Math.sin(this.angle)
    return out
      .copy(this.a)
      .multiplyScalar(Math.sin((1 - t) * this.angle) / s)
      .addScaledVector(this.b, Math.sin(t * this.angle) / s)
      .multiplyScalar(1.012 + Math.sin(Math.PI * t) * (Math.min(0.03, this.angle * 0.3) + this.angle * 0.3))
  }
}

const RIM_VERTEX = `varying vec3 n,p;
void main(){n=normalize(normalMatrix*normal);vec4 q=modelViewMatrix*vec4(position,1.);p=normalize(-q.xyz);gl_Position=projectionMatrix*q;}`

/** Country state texture: x = kind now, y = kind before, z = time of the change */
const KIND_GLSL = `uniform sampler2D s;uniform float t;
vec3 col(float k){return k<.5?vec3(.2,.43,.44):k<1.5?vec3(1.,.36,.24):k<2.5?vec3(.56,.85,.96):k<3.5?vec3(.93,.96,.94):vec3(.36,.87,.55);}`

export function createGlobe(
  canvas: HTMLCanvasElement,
  labels: HTMLElement,
  world: WorldData,
  reducedMotion: boolean,
  callbacks: GlobeCallbacks
): GlobeHandle {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 60)
  const globe = new THREE.Group()
  scene.add(globe)
  scene.add(new THREE.HemisphereLight(0xdff6ff, 0x27484c, 2.2))
  const sun = new THREE.DirectionalLight(0xffffff, 2.6)
  sun.position.set(-3, 4, 5)
  scene.add(sun)

  // ---------- Ocean and atmosphere
  globe.add(
    new THREE.Mesh(
      new THREE.SphereGeometry(0.997, 96, 64),
      new THREE.ShaderMaterial({
        vertexShader: RIM_VERTEX,
        fragmentShader: `varying vec3 n,p;void main(){float l=max(dot(n,normalize(vec3(-.5,.6,.7))),0.);float f=pow(1.-max(dot(n,p),0.),3.);
          gl_FragColor=vec4(mix(vec3(.012,.085,.1),vec3(.03,.2,.225),l)+vec3(.2,.55,.58)*f*(.25+.75*l),1.);}`,
      })
    )
  )
  scene.add(
    new THREE.Mesh(
      new THREE.SphereGeometry(1.16, 64, 48),
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexShader: RIM_VERTEX,
        fragmentShader: `varying vec3 n,p;void main(){float d=max(-dot(n,p),0.);
          gl_FragColor=vec4(.25,.7,.72,1.)*pow(d,2.6)*1.5*(.55+.45*dot(n,normalize(vec3(-.5,.6,.2))));}`,
      })
    )
  )

  // ---------- Countries: land dots and borders, coloured by the state texture
  const state = new Float32Array(256 * 4)
  const stateTexture = new THREE.DataTexture(state, 256, 1, THREE.RGBAFormat, THREE.FloatType)
  stateTexture.needsUpdate = true
  const uniforms = { s: { value: stateTexture }, t: { value: 0 } }

  const { dots } = world
  const dotCount = dots.length / 4
  const dotPosition = new Float32Array(dotCount * 3)
  const dotInfo = new Float32Array(dotCount * 3) // country, distance from its centre, radius
  const centres = world.c.map((c) => onSphere(c[1], c[2]))
  const v = new Vector3()
  for (let i = 0; i < dotCount; i++) {
    const country = dots[i * 4 + 2]
    v.copy(onSphere(dots[i * 4 + 1] / 100, dots[i * 4] / 100)).toArray(dotPosition, i * 3)
    dotInfo[i * 3] = country
    dotInfo[i * 3 + 1] = Math.min(0.6, v.angleTo(centres[country]))
    dotInfo[i * 3 + 2] = dots[i * 4 + 3] ? 0.0052 : 0.0031
  }
  const disc = new THREE.CircleGeometry(1, 7)
  const dotGeometry = new THREE.InstancedBufferGeometry()
  dotGeometry.index = disc.index
  dotGeometry.setAttribute('position', disc.attributes.position)
  dotGeometry.setAttribute('at', new THREE.InstancedBufferAttribute(dotPosition, 3))
  dotGeometry.setAttribute('inf', new THREE.InstancedBufferAttribute(dotInfo, 3))
  dotGeometry.instanceCount = dotCount
  const dotMesh = new THREE.Mesh(
    dotGeometry,
    new THREE.ShaderMaterial({
      uniforms,
      vertexShader: `${KIND_GLSL}
        attribute vec3 at,inf;varying vec3 c;
        void main(){vec4 q=texelFetch(s,ivec2(int(inf.x+.5),0),0);float a=t-q.z-inf.y*4.;float k=smoothstep(0.,.45,a);float on=step(.5,q.x),was=step(.5,q.y);
        float bump=on*smoothstep(0.,.18,a)*(1.-smoothstep(.18,.9,a));
        c=mix(col(q.y),col(q.x),k)+bump*.5;
        float raised=mix(was,on,k);float lift=raised*.008+bump*.05;float z=inf.z*(1.+.25*raised+bump*.5);
        vec3 u=normalize(cross(vec3(0.,1.,0.),at)),w=cross(at,u);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(at*(1.001+lift)+(u*position.x+w*position.y)*z,1.);}`,
      fragmentShader: 'varying vec3 c;void main(){gl_FragColor=vec4(c,1.);}',
    })
  )
  dotMesh.frustumCulled = false
  globe.add(dotMesh)

  const linePoints: number[] = []
  const lineCountry: number[] = []
  for (const [country, k] of world.lines) {
    for (let j = 0; j < k.length - 2; j += 2) {
      linePoints.push(...onSphere(k[j + 1] / 100, k[j] / 100, 1.0015), ...onSphere(k[j + 3] / 100, k[j + 2] / 100, 1.0015))
      lineCountry.push(country, country)
    }
  }
  const lineGeometry = new THREE.BufferGeometry()
  lineGeometry.setAttribute('position', new THREE.Float32BufferAttribute(linePoints, 3))
  lineGeometry.setAttribute('ci', new THREE.Float32BufferAttribute(lineCountry, 1))
  globe.add(
    new THREE.LineSegments(
      lineGeometry,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms,
        vertexShader: `${KIND_GLSL}
          attribute float ci;varying vec4 c;
          void main(){vec4 q=texelFetch(s,ivec2(int(ci+.5),0),0);float k=smoothstep(0.,.8,t-q.z);
          c=vec4(mix(col(q.y),col(q.x),k),mix(q.y>.5?.9:.42,q.x>.5?.9:.42,k));gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader: 'varying vec4 c;void main(){gl_FragColor=c;}',
      })
    )
  )

  // ---------- Ring with the last 180 days
  const ring = new THREE.Group()
  ring.rotation.set(0.42, 0, -0.16)
  ring.visible = false
  scene.add(ring)
  const tickMaterial = new THREE.MeshBasicMaterial({ transparent: true })
  const ticks = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), tickMaterial, RING_DAYS)
  ticks.frustumCulled = false
  ring.add(ticks)
  let ringDays: boolean[] | null = null
  let ringStart = 0
  let ringDone = false
  const matrix = new THREE.Matrix4()
  const quaternion = new THREE.Quaternion()
  const UP = new Vector3(0, 1, 0)
  const drawRing = () => {
    if (!ringDays || ringDone) return
    const progress = reducedMotion ? 2 : (time - ringStart) * 0.8
    ringDone = progress >= 2
    for (let i = 0; i < RING_DAYS; i++) {
      const today = i === RING_DAYS - 1
      const angle = ((i - RING_DAYS + 1) / RING_DAYS) * Math.PI * 2
      const grow = 1 - (1 - clamp(progress * 2.5 - i / 120, 0, 1)) ** 3
      const height = (today ? 0.13 : ringDays[i] ? 0.085 : 0.03) * grow + 1e-4
      quaternion.setFromAxisAngle(UP, angle)
      matrix.compose(new Vector3(Math.sin(angle) * 1.24, height / 2, Math.cos(angle) * 1.24), quaternion, v.set(0.013, height, 0.013))
      ticks.setMatrixAt(i, matrix)
    }
    ticks.instanceMatrix.needsUpdate = true
  }

  // ---------- Plane: nose towards +z, up +y
  const plane = new THREE.Group()
  plane.visible = false
  globe.add(plane)
  const paint = (color: number, roughness: number) =>
    new THREE.MeshStandardMaterial({ color, roughness, side: THREE.DoubleSide })
  const white = paint(0xf6faf7, 0.45)
  const red = paint(RED, 0.5)
  const dark = paint(0x12363b, 0.3)
  const part = (geometry: THREE.BufferGeometry, material: THREE.Material, x = 0, y = 0, z = 0) => {
    const mesh = new THREE.Mesh(geometry, material)
    mesh.position.set(x, y, z)
    plane.add(mesh)
    return mesh
  }
  const outline = (points: number[][]) => new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)))
  const slab = (points: number[][], depth: number) =>
    new THREE.ExtrudeGeometry(outline(points), { depth, bevelEnabled: false }).rotateX(Math.PI / 2)
  const fuselage = [[0, -1.05], [0.05, -1], [0.1, -0.75], [0.145, -0.4], [0.15, 0.55], [0.13, 0.78], [0.075, 0.95], [0, 1.02]]
  part(new THREE.LatheGeometry(fuselage.map(([x, y]) => new THREE.Vector2(x, y)), 20).rotateX(Math.PI / 2), white)
  for (const s of [1, -1]) {
    part(slab([[s * 0.08, 0.34], [s * 1.05, -0.3], [s * 1.05, -0.44], [s * 0.08, -0.14]], 0.03), white, 0, -0.03).rotation.z = s * 0.07
    part(slab([[s * 0.86, -0.175], [s * 1.055, -0.3], [s * 1.055, -0.45], [s * 0.86, -0.38]], 0.036), red, 0, -0.026).rotation.z = s * 0.07
    part(slab([[s * 0.05, -0.72], [s * 0.42, -0.93], [s * 0.42, -1.02], [s * 0.05, -0.95]], 0.025), white, 0, 0.06)
    part(new THREE.CapsuleGeometry(0.055, 0.2, 4, 12).rotateX(Math.PI / 2), dark, s * 0.4, -0.1, 0.08)
  }
  const fin = outline([[-0.62, 0.08], [-0.92, 0.5], [-1.05, 0.5], [-1, 0.05]])
  part(new THREE.ExtrudeGeometry(fin, { depth: 0.03, bevelEnabled: false }).rotateY(-Math.PI / 2), red, 0.015)
  part(new THREE.SphereGeometry(0.09, 14, 10).scale(1, 0.6, 1), dark, 0, 0.075, 0.72)

  // ---------- Route
  const route = new THREE.Group()
  globe.add(route)
  let stops: Stop[] = []
  let legs: Leg[] = []
  let pins: Array<{ stop: Stop; group: THREE.Group; ring: THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>; label: HTMLElement }> = []
  let current = 0
  let progress = 0
  let pause = 0
  let playing = false
  let lastLeg = 0 // the flight ends after this leg

  const release = (object: THREE.Object3D) =>
    object.traverse((child) => {
      const mesh = child as THREE.Mesh
      mesh.geometry?.dispose()
      if (mesh.material) [mesh.material].flat().forEach((m) => m.dispose())
    })

  const setLeg = (index: number, start: number) => {
    current = index
    progress = start
    legs.forEach((leg, i) => {
      leg.mesh.material.uniforms.p.value = i < index || (i === index && start >= 1) ? 1 : 0
      leg.mesh.material.uniforms.hot.value = i === index && playing ? 1 : 0
    })
    const leg = legs[index]
    if (leg) callbacks.onLeg(leg.from, leg.to)
  }

  /** Leaves the plane at the latest stop that is not a plan */
  const park = () => {
    playing = false
    if (legs.length) {
      const last = legs.map((leg) => leg.to.planned).lastIndexOf(false)
      if (last >= 0) setLeg(last, 1)
      else setLeg(0, 0)
    }
    callbacks.onPlaying(false)
    wake()
  }

  const fly = (from: number, to: number) => {
    playing = true
    hold = 0
    lastLeg = to
    setLeg(from, 0)
    pause = 0.35
    callbacks.onPlaying(true)
    wake()
  }

  // ---------- Camera and frame loop
  let width = 1
  let height = 1
  let base = 5
  let lat = 30
  let lon = reducedMotion ? 12 : -50
  let targetLat = 44
  let targetLon = 12
  let zoom = reducedMotion ? 1 : 0.65
  let targetZoom = 1
  let spin = 0
  let hold = 0 // seconds during which the camera ignores the plane
  let time = 0
  let awakeUntil = 0
  let frameId = 0
  let lastFrame = 0
  let onScreen = true
  let disposed = false
  let pinching = false
  let drag: { x: number; y: number; moved: number } | null = null

  function wake(seconds = 1.5) {
    awakeUntil = Math.max(awakeUntil, time + seconds)
    if (!frameId && !disposed && onScreen) {
      lastFrame = performance.now()
      frameId = requestAnimationFrame(frame)
    }
  }

  const fit = () => {
    width = Math.max(1, canvas.clientWidth)
    height = Math.max(1, canvas.clientHeight)
    // Setting the size clears the canvas even when nothing has changed
    const ratio = renderer.getPixelRatio()
    if (canvas.width !== Math.floor(width * ratio) || canvas.height !== Math.floor(height * ratio)) {
      renderer.setSize(width, height, false)
    }
    camera.aspect = width / height
    // Centre the globe in the free area between the controls
    camera.setViewOffset(width, height, 0, (BOTTOM_HEIGHT - TOP_HEIGHT) / 2, width, height)
    const half = Math.tan((FOV / 2) * RAD)
    const free = Math.max(0.5, 1 - (TOP_HEIGHT + BOTTOM_HEIGHT) / height)
    const [h, w] = ringDays ? [1.14, 1.3] : [1.08, 1.1]
    base = 1 + Math.max(h / (half * free), w / (half * camera.aspect))
    camera.updateProjectionMatrix()
    // Redraw before the browser paints, otherwise the cleared canvas flashes
    camera.position.set(0, 0, 1 + (base - 1) / zoom)
    camera.updateMatrixWorld()
    renderer.render(scene, camera)
    wake()
  }

  const goTo = (toLat: number, toLon: number) => {
    targetLat = clamp(toLat, -60, 66)
    targetLon = lon + shortest(toLon - lon)
    spin = 0
    wake()
  }

  // Speed check on the first seconds of real rendering
  let samples = 0
  let sampleTime = 0
  let checkingSpeed = true
  const checkSpeed = (ms: number) => {
    if (!checkingSpeed || ms > 1000) return
    if (++samples > 10) sampleTime += ms
    if (samples < 60) return
    if (sampleTime / 50 <= 45) checkingSpeed = false
    else if (renderer.getPixelRatio() > 1) {
      renderer.setPixelRatio(1)
      fit()
    } else {
      checkingSpeed = false
      callbacks.onFail('slow')
    }
    samples = sampleTime = 0
  }

  const point = new Vector3()
  const forward = new Vector3()
  const side = new Vector3()
  const up = new Vector3()
  const projected = new Vector3()

  const placePlane = () => {
    const leg = legs[current]
    plane.visible = Boolean(leg)
    if (!leg) return
    const s = progress * progress * (3 - 2 * progress)
    leg.mesh.material.uniforms.p.value = s
    leg.curve.getPoint(s, point)
    if (s > 0.99) forward.subVectors(point, leg.curve.getPoint(s - 0.01, side))
    else forward.subVectors(leg.curve.getPoint(s + 0.01, side), point)
    forward.normalize()
    up.copy(point).normalize()
    side.crossVectors(up, forward).normalize()
    up.crossVectors(forward, side)
    plane.position.copy(point)
    plane.quaternion.setFromRotationMatrix(matrix.makeBasis(side, up, forward))
    plane.rotateZ(Math.sin(s * Math.PI * 2) * 0.35)
    plane.scale.setScalar((0.092 / Math.sqrt(zoom)) * (0.55 + 0.45 * Math.min(1, Math.sin(Math.PI * s) * 4)))
  }

  function frame(now: number) {
    frameId = 0
    if (disposed) return
    const raw = now - lastFrame
    lastFrame = now
    checkSpeed(raw)
    const dt = clamp(raw / 1000, 0, 0.05)
    time += dt
    uniforms.t.value = time
    hold = Math.max(0, hold - dt)

    if (playing && legs[current]) {
      if (pause > 0) pause -= dt
      else if (progress < 1) {
        progress = Math.min(1, progress + dt / legs[current].seconds)
        if (progress >= 1) pause = 0.8
      } else if (current < lastLeg) {
        setLeg(current + 1, 0)
        pause = 0.35
      } else park()
    }
    placePlane()

    if (playing && !hold && !drag) {
      targetLat = clamp((Math.asin(point.y / point.length()) / RAD) * 0.6 + 17, -40, 60)
      targetLon = lon + shortest(Math.atan2(point.x, point.z) / RAD - lon)
    }
    if (!drag && Math.abs(spin) > 0.01) {
      lon += spin
      targetLon = lon
      spin *= 0.94
    }
    const ease = reducedMotion ? 1 : 1 - Math.exp(-dt * 2.4)
    if (!drag) {
      lat += (targetLat - lat) * ease
      lon += (targetLon - lon) * ease
    }
    zoom += (targetZoom - zoom) * ease
    globe.rotation.set(lat * RAD, -lon * RAD, 0)
    camera.position.set(0, 0, 1 + (base - 1) / zoom)
    scene.updateMatrixWorld()
    camera.updateMatrixWorld()

    tickMaterial.opacity = clamp((1.6 - zoom) * 4, 0, 1)
    ring.visible = Boolean(ringDays) && tickMaterial.opacity > 0
    drawRing()

    const leg = legs[current]
    const pulse = (time * 0.6) % 1
    let targetLabel: { x: number; y: number } | null = null
    // The destination goes first: a label that would cover it is hidden
    for (const pin of [...pins].sort((a, b) => Number(samePoint(b.stop, leg?.to)) - Number(samePoint(a.stop, leg?.to)))) {
      const isTarget = playing && samePoint(pin.stop, leg?.to)
      pin.ring.scale.setScalar(0.012 + (isTarget ? pulse : 0.35) * 0.04)
      pin.ring.material.opacity = isTarget ? 1 - pulse : 0.5
      pin.group.getWorldPosition(projected)
      const facing = projected.z > 1 / camera.position.z + 0.05
      const show = facing && (pins.length === 1 || samePoint(pin.stop, leg?.to) || (playing && samePoint(pin.stop, leg?.from)))
      projected.project(camera)
      const x = ((projected.x + 1) / 2) * width
      const y = ((1 - projected.y) / 2) * height
      const covers = targetLabel && Math.abs(targetLabel.x - x) < 90 && Math.abs(targetLabel.y - y) < 22
      if (show && samePoint(pin.stop, leg?.to)) targetLabel = { x, y }
      pin.label.style.opacity = show && !covers ? '1' : '0'
      pin.label.style.transform = `translate(${x > width - 120 ? `calc(${x - 12}px - 100%)` : `${x + 12}px`}, ${y - 12}px)`
    }
    renderer.render(scene, camera)

    const moving =
      playing || drag || Math.abs(spin) > 0.01 || Math.abs(targetLat - lat) + Math.abs(targetLon - lon) > 0.02 || Math.abs(targetZoom - zoom) > 0.002
    if (onScreen && (moving || time < awakeUntil)) frameId = requestAnimationFrame(frame)
  }

  // ---------- Pointer
  const raycaster = new THREE.Raycaster()
  const ball = new THREE.Sphere(new Vector3(), 1)
  const hit = new Vector3()
  const countryAt = (event: PointerEvent): string | null => {
    const box = canvas.getBoundingClientRect()
    raycaster.setFromCamera(
      new THREE.Vector2(((event.clientX - box.left) / box.width) * 2 - 1, 1 - ((event.clientY - box.top) / box.height) * 2),
      camera
    )
    if (!raycaster.ray.intersectSphere(ball, hit)) return null
    globe.worldToLocal(hit)
    let best = 0.99965
    let found = -1
    for (let i = 0; i < dotCount; i++) {
      const d = hit.x * dotPosition[i * 3] + hit.y * dotPosition[i * 3 + 1] + hit.z * dotPosition[i * 3 + 2]
      if (d > best) {
        best = d
        found = dotInfo[i * 3]
      }
    }
    return found < 0 ? null : world.c[found][0]
  }

  let lastHover = 0
  const controller = new AbortController()
  const listen = <K extends keyof HTMLElementEventMap>(type: K, handler: (e: HTMLElementEventMap[K]) => void) =>
    canvas.addEventListener(type, handler as EventListener, { signal: controller.signal })
  listen('pointerdown', (e) => {
    drag = { x: e.clientX, y: e.clientY, moved: 0 }
    canvas.setPointerCapture(e.pointerId)
    wake()
  })
  listen('pointermove', (e) => {
    if (pinching) return
    if (drag) {
      const dx = e.clientX - drag.x
      const dy = e.clientY - drag.y
      drag = { x: e.clientX, y: e.clientY, moved: drag.moved + Math.abs(dx) + Math.abs(dy) }
      if (drag.moved <= 5) return
      const k = (0.2 / zoom) * (700 / height)
      lon -= dx * k
      targetLon = lon
      spin = reducedMotion ? 0 : -dx * k
      // On touch screens a vertical move scrolls the page
      if (e.pointerType !== 'touch') {
        lat = clamp(lat + dy * k, -70, 80)
        targetLat = lat
      }
      hold = 5
      callbacks.onHover(null, 0, 0)
      return
    }
    if (e.pointerType === 'touch' || performance.now() - lastHover < 50) return
    lastHover = performance.now()
    const box = canvas.getBoundingClientRect()
    callbacks.onHover(countryAt(e), e.clientX - box.left, e.clientY - box.top)
  })
  listen('pointerup', (e) => {
    if (!pinching && drag && drag.moved <= 5) callbacks.onSelect(countryAt(e))
    drag = null
    wake()
  })
  listen('pointercancel', () => {
    drag = null
  })
  const stopPinch = listenPinch(
    canvas,
    ({ scale, dx, dy }) => {
      zoom = targetZoom = clamp(zoom * scale, MIN_ZOOM, MAX_ZOOM)
      const k = (0.2 / zoom) * (700 / height)
      lon -= dx * k
      lat = clamp(lat + dy * k, -70, 80)
      targetLon = lon
      targetLat = lat
      hold = 5
      wake()
    },
    (active) => {
      pinching = active
      drag = null
      spin = 0
      // Lifting the second finger must not count as a tap or start a rotation
      if (!active) hold = 5
    }
  )
  listen('pointerleave', () => callbacks.onHover(null, 0, 0))
  canvas.addEventListener(
    'webglcontextlost',
    (e) => {
      e.preventDefault()
      if (!disposed) callbacks.onFail('lost')
    },
    { signal: controller.signal }
  )

  const resizeObserver = new ResizeObserver(fit)
  resizeObserver.observe(canvas)
  const visibilityObserver = new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting
    if (onScreen) wake()
  })
  visibilityObserver.observe(canvas)
  fit()
  wake(3)

  return {
    setKinds(kinds) {
      let delay = 0.2
      world.c.forEach(([code], i) => {
        const next = kinds[code] ? KIND_ID[kinds[code]] : 0
        if (state[i * 4] === next) return
        state[i * 4 + 1] = state[i * 4]
        state[i * 4] = next
        state[i * 4 + 2] = reducedMotion ? -99 : time + delay
        delay = Math.min(1.5, delay + 0.06)
      })
      stateTexture.needsUpdate = true
      wake(5)
    },
    setStops(next) {
      const firstRoute = stops.length === 0
      const same = (a?: Stop, b?: Stop) => a && b && a.lat === b.lat && a.lon === b.lon && a.planned === b.planned && a.label === b.label && a.start === b.start
      const firstNew = next.findIndex((stop, i) => !same(stop, stops[i]))
      release(route)
      route.clear()
      pins.forEach((pin) => pin.label.remove())
      stops = next

      const pairs = next.flatMap((to, i) => (i && !to.start ? [{ from: next[i - 1], to, index: i }] : []))
      legs = pairs.map(({ from, to }) => {
        const curve = new FlightCurve(from, to)
        const material = new THREE.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          uniforms: { p: { value: 0 }, d: { value: to.planned ? 1 : 0 }, hot: { value: 0 } },
          vertexShader: 'varying float x;void main(){x=uv.x;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
          fragmentShader: `uniform float p,d,hot;varying float x;
            void main(){bool gone=x>p;if(d>.5&&fract(x*22.)>.55)discard;vec3 c=d>.5?vec3(.56,.85,.96):vec3(1.,.42,.3);
            float tail=smoothstep(p-.35,p,x)*hot;gl_FragColor=vec4(mix(c,vec3(1.),tail*.8),gone?(d>.5?.35:.12):.55+.45*tail);}`,
        })
        const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 64, 0.0034, 6), material)
        route.add(mesh)
        return { from, to, curve, mesh, seconds: 2.2 + curve.angle * 4 }
      })
      const pinned = next.filter((stop, i) => next.findIndex((other) => samePoint(stop, other)) === i)
      pins = pinned.map((stop) => {
        const color = stop.planned ? SKY : RED
        const group = new THREE.Group()
        const normal = onSphere(stop.lat, stop.lon)
        group.position.copy(normal).multiplyScalar(1.012)
        group.quaternion.setFromUnitVectors(new Vector3(0, 0, 1), normal)
        group.add(new THREE.Mesh(new THREE.SphereGeometry(0.0095, 16, 12), new THREE.MeshBasicMaterial({ color })))
        const halo = new THREE.Mesh(
          new THREE.RingGeometry(0.85, 1, 40),
          new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false })
        )
        group.add(halo)
        route.add(group)
        const label = document.createElement('span')
        label.className = 'globe-label'
        label.style.opacity = '0'
        label.textContent = stop.label
        labels.append(label)
        return { stop, group, ring: halo, label }
      })

      if (!legs.length || reducedMotion) {
        park()
        const last = next[next.length - 1]
        if (last) goTo(last.lat * 0.6 + 17, last.lon)
      } else if (firstRoute || firstNew === 0) fly(0, legs.length - 1)
      else if (firstNew > 0) {
        const leg = pairs.findIndex((pair) => pair.index >= firstNew)
        if (leg >= 0) fly(leg, leg)
        else park()
      }
      else park()
    },
    setRing(days) {
      const appeared = Boolean(days) !== Boolean(ringDays)
      ringDays = days
      if (days) {
        days.forEach((inside, i) =>
          ticks.setColorAt(i, new THREE.Color(i === RING_DAYS - 1 ? 0xffffff : inside ? RED : 0x2f6266))
        )
        if (ticks.instanceColor) ticks.instanceColor.needsUpdate = true
        if (appeared) ringStart = time
        ringDone = false
      }
      if (appeared) fit()
      wake(3)
    },
    focus(toLat, toLon) {
      hold = 6
      targetZoom = clamp(targetZoom, 1.3, 2)
      goTo(toLat, toLon)
    },
    zoomBy(factor) {
      targetZoom = clamp(targetZoom * factor, MIN_ZOOM, MAX_ZOOM)
      wake()
    },
    setPlaying(next) {
      if (!legs.length) return
      if (!next) {
        playing = false
        callbacks.onPlaying(false)
      } else if (progress > 0 && progress < 1) {
        playing = true
        hold = 0
        legs[current].mesh.material.uniforms.hot.value = 1
        callbacks.onPlaying(true)
      } else fly(0, legs.length - 1)
      wake()
    },
    dispose() {
      disposed = true
      cancelAnimationFrame(frameId)
      controller.abort()
      stopPinch()
      resizeObserver.disconnect()
      visibilityObserver.disconnect()
      pins.forEach((pin) => pin.label.remove())
      release(scene)
      stateTexture.dispose()
      renderer.dispose()
    },
  }
}
