import { useEffect, useRef } from 'react'
import * as THREE from 'three'

export default function ThreeScene({ isDetecting }) {
  const canvasRef = useRef(null)
  const stateRef  = useRef({ isDetecting: false, alertFlash: 0 })

  useEffect(() => {
    stateRef.current.isDetecting = isDetecting
  }, [isDetecting])

  // expose alert trigger
  useEffect(() => {
    window.__vg_alert = () => { stateRef.current.alertFlash = 1 }
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false })
    renderer.setClearColor(0x060a12, 1)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))

    const scene = new THREE.Scene()
    scene.fog = new THREE.FogExp2(0x060a12, 0.022)

    const camera = new THREE.PerspectiveCamera(56, 1, 0.1, 1000)
    camera.position.set(0, 0.6, 16)

    const ambient = new THREE.AmbientLight(0x788670, 0.78)
    scene.add(ambient)

    const keyLight = new THREE.DirectionalLight(0xff4d62, 1.15)
    keyLight.position.set(10, 7, 10)
    scene.add(keyLight)

    const rimLight = new THREE.DirectionalLight(0x58ff70, 1.05)
    rimLight.position.set(-8, 2, -12)
    scene.add(rimLight)

    const fillLight = new THREE.PointLight(0xff3a4f, 0.85, 55)
    fillLight.position.set(0, -3, 5)
    scene.add(fillLight)

    const N = 1200
    const pos = new Float32Array(N * 3)
    for (let i = 0; i < N; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 90
      pos[i * 3 + 1] = (Math.random() - 0.5) * 70
      pos[i * 3 + 2] = (Math.random() - 0.5) * 55
    }

    const pgeo = new THREE.BufferGeometry()
    pgeo.setAttribute('position', new THREE.BufferAttribute(pos, 3))

    const pmat = new THREE.PointsMaterial({
      color: 0x63ff7e,
      size: 0.66,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0.34,
      depthWrite: false
    })
    const pmat2 = new THREE.PointsMaterial({
      color: 0xff475e,
      size: 0.48,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0.24,
      depthWrite: false
    })

    const pts = new THREE.Points(pgeo, pmat)
    const pts2 = new THREE.Points(pgeo, pmat2)
    pts2.rotation.y = Math.PI / 3
    scene.add(pts, pts2)

    const grid = new THREE.Mesh(
      new THREE.PlaneGeometry(85, 85, 26, 26),
      new THREE.MeshBasicMaterial({ color: 0x59ff72, wireframe: true, transparent: true, opacity: 0.08 })
    )
    grid.rotation.x = -Math.PI / 2.35
    grid.position.y = -10
    grid.position.z = -8
    scene.add(grid)

    const ringA = new THREE.Mesh(
      new THREE.TorusGeometry(8.5, 0.06, 8, 120),
      new THREE.MeshBasicMaterial({ color: 0xff5569, transparent: true, opacity: 0.22 })
    )
    ringA.rotation.x = Math.PI / 2.8
    ringA.position.z = -4
    scene.add(ringA)

    const ringB = new THREE.Mesh(
      new THREE.TorusGeometry(5.7, 0.04, 8, 120),
      new THREE.MeshBasicMaterial({ color: 0x59ff72, transparent: true, opacity: 0.16 })
    )
    ringB.rotation.x = -Math.PI / 3.5
    ringB.rotation.y = Math.PI / 6
    ringB.position.z = -4
    scene.add(ringB)

    const beamMat = new THREE.MeshBasicMaterial({ color: 0xff3a4f, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending })
    const beam = new THREE.Mesh(new THREE.PlaneGeometry(54, 0.22), beamMat)
    beam.position.z = -3
    scene.add(beam)
    let beamY = -16

    const weaponRig = new THREE.Group()
    const weaponBody = new THREE.Group()
    const steel = new THREE.MeshStandardMaterial({ color: 0x97ab88, metalness: 0.82, roughness: 0.35 })
    const dark = new THREE.MeshStandardMaterial({ color: 0x3f282c, metalness: 0.52, roughness: 0.68 })

    const receiver = new THREE.Mesh(new THREE.BoxGeometry(6.8, 1.3, 1.25), steel)
    receiver.position.set(0.2, -0.35, 0)
    weaponBody.add(receiver)

    const topRail = new THREE.Mesh(new THREE.BoxGeometry(4.9, 0.35, 0.7), dark)
    topRail.position.set(0.3, 0.55, 0)
    weaponBody.add(topRail)

    const barrel = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.45, 0.45), steel)
    barrel.position.set(5.35, -0.38, 0)
    weaponBody.add(barrel)

    const muzzle = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.7, 14), dark)
    muzzle.position.set(7.85, -0.38, 0)
    muzzle.rotation.z = Math.PI / 2
    weaponBody.add(muzzle)

    const stock = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.95, 1.05), dark)
    stock.position.set(-4, -0.38, 0)
    weaponBody.add(stock)

    const grip = new THREE.Mesh(new THREE.BoxGeometry(1.05, 2.3, 0.92), dark)
    grip.position.set(-1.3, -2.1, 0)
    grip.rotation.z = -0.42
    weaponBody.add(grip)

    const magazine = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.95, 0.8), steel)
    magazine.position.set(0.25, -2.05, 0)
    magazine.rotation.z = -0.22
    weaponBody.add(magazine)

    const scopeBase = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.3, 0.7), steel)
    scopeBase.position.set(1.0, 0.95, 0)
    weaponBody.add(scopeBase)

    const scopeTube = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 2.4, 16), dark)
    scopeTube.position.set(1.2, 1.35, 0)
    scopeTube.rotation.z = Math.PI / 2
    weaponBody.add(scopeTube)

    const triggerGuard = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.055, 6, 30), steel)
    triggerGuard.position.set(-0.62, -1.55, 0)
    triggerGuard.rotation.x = Math.PI / 2
    weaponBody.add(triggerGuard)

    const wire = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(9.4, 3.4, 1.9)),
      new THREE.LineBasicMaterial({ color: 0xff5569, transparent: true, opacity: 0.24 })
    )
    wire.position.set(0.7, -0.95, 0)
    weaponBody.add(wire)

    weaponRig.add(weaponBody)
    weaponRig.position.set(0, 1.8, -2.5)
    weaponRig.rotation.set(-0.13, -0.36, -0.05)
    scene.add(weaponRig)

    const emberGeo = new THREE.BufferGeometry()
    const emberCount = 320
    const emberPos = new Float32Array(emberCount * 3)
    for (let i = 0; i < emberCount; i++) {
      emberPos[i * 3] = (Math.random() - 0.5) * 28
      emberPos[i * 3 + 1] = -7 + Math.random() * 11
      emberPos[i * 3 + 2] = -11 + (Math.random() - 0.5) * 14
    }
    emberGeo.setAttribute('position', new THREE.BufferAttribute(emberPos, 3))
    const emberMat = new THREE.PointsMaterial({ color: 0xff4054, size: 0.22, transparent: true, opacity: 0.62, depthWrite: false })
    const embers = new THREE.Points(emberGeo, emberMat)
    scene.add(embers)

    const tacticalRig = new THREE.Group()

    const soldier = new THREE.Group()
    const vestMat = new THREE.MeshStandardMaterial({ color: 0x4c5e46, metalness: 0.24, roughness: 0.8 })
    const clothMat = new THREE.MeshStandardMaterial({ color: 0x5d3e41, metalness: 0.1, roughness: 0.92 })
    const maskMat = new THREE.MeshStandardMaterial({ color: 0x1b1d1f, metalness: 0.32, roughness: 0.52 })

    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.95, 1.8, 6, 12), vestMat)
    torso.position.set(0, 0.95, 0)
    torso.rotation.z = 0.08
    soldier.add(torso)

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.52, 16, 16), maskMat)
    head.position.set(0.35, 2.35, 0.22)
    soldier.add(head)

    const leftArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 1.45, 5, 10), clothMat)
    leftArm.position.set(0.95, 1.3, 0.38)
    leftArm.rotation.set(0.22, -0.28, -0.95)
    soldier.add(leftArm)

    const rightArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 1.35, 5, 10), clothMat)
    rightArm.position.set(-0.2, 1.15, -0.15)
    rightArm.rotation.set(-0.2, 0.6, -0.4)
    soldier.add(rightArm)

    const legL = new THREE.Mesh(new THREE.CapsuleGeometry(0.26, 1.8, 5, 10), clothMat)
    legL.position.set(0.35, -0.9, 0.3)
    legL.rotation.z = 0.08
    soldier.add(legL)

    const legR = new THREE.Mesh(new THREE.CapsuleGeometry(0.26, 1.65, 5, 10), clothMat)
    legR.position.set(-0.45, -0.9, -0.1)
    legR.rotation.set(0, 0, -0.12)
    soldier.add(legR)

    const rifle = new THREE.Group()
    const rifleMat = new THREE.MeshStandardMaterial({ color: 0x6f5d41, metalness: 0.62, roughness: 0.42 })
    const rifleCore = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.25, 0.22), rifleMat)
    rifle.add(rifleCore)
    const rifleBarrel = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.12, 0.12), rifleMat)
    rifleBarrel.position.x = 1.7
    rifle.add(rifleBarrel)
    const rifleStock = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.25, 0.22), rifleMat)
    rifleStock.position.x = -1.55
    rifle.add(rifleStock)
    rifle.position.set(1.8, 1.45, 0.72)
    rifle.rotation.set(-0.1, -0.42, -0.26)
    soldier.add(rifle)

    soldier.position.set(-2.25, -0.7, -6)
    soldier.rotation.set(0.05, 0.35, 0.04)
    tacticalRig.add(soldier)

    const k9 = new THREE.Group()
    const k9BodyMat = new THREE.MeshStandardMaterial({ color: 0x6a5b3f, metalness: 0.12, roughness: 0.84 })
    const k9GearMat = new THREE.MeshStandardMaterial({ color: 0x4c2e33, metalness: 0.44, roughness: 0.6 })

    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.55, 1.65, 6, 12), k9BodyMat)
    body.rotation.z = Math.PI / 2
    k9.add(body)

    const neck = new THREE.Mesh(new THREE.CapsuleGeometry(0.23, 0.62, 4, 8), k9BodyMat)
    neck.position.set(1.0, 0.52, 0)
    neck.rotation.z = -0.42
    k9.add(neck)

    const snout = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.52, 4, 8), k9BodyMat)
    snout.position.set(1.42, 0.47, 0)
    snout.rotation.z = -0.12
    k9.add(snout)

    const earA = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.34, 8), k9GearMat)
    earA.position.set(1.15, 0.92, 0.19)
    earA.rotation.z = -0.2
    k9.add(earA)

    const earB = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.34, 8), k9GearMat)
    earB.position.set(1.15, 0.92, -0.19)
    earB.rotation.z = -0.2
    k9.add(earB)

    const vest = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.55, 0.95), k9GearMat)
    vest.position.set(-0.1, 0.12, 0)
    k9.add(vest)

    for (let i = 0; i < 4; i++) {
      const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.85, 4, 8), k9BodyMat)
      leg.position.set(i < 2 ? 0.48 : -0.62, -0.72, i % 2 ? 0.28 : -0.28)
      k9.add(leg)
    }

    const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.58, 4, 8), k9BodyMat)
    tail.position.set(-1.12, 0.2, 0)
    tail.rotation.z = 0.8
    k9.add(tail)

    k9.position.set(2.25, -1.9, -6.35)
    k9.rotation.y = -0.55
    tacticalRig.add(k9)

    const duoWire = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(8.6, 6.8, 3.8)),
      new THREE.LineBasicMaterial({ color: 0x63ff7e, transparent: true, opacity: 0.16 })
    )
    duoWire.position.set(0.35, 0.6, -6.1)
    tacticalRig.add(duoWire)

    scene.add(tacticalRig)

    const resize = () => {
      const w = window.innerWidth
      const h = window.innerHeight
      renderer.setSize(w, h)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
    }
    resize()
    window.addEventListener('resize', resize)

    let mx = 0
    let my = 0
    const onMouse = (e) => {
      mx = (e.clientX / window.innerWidth - 0.5) * 2
      my = (e.clientY / window.innerHeight - 0.5) * 2
    }
    window.addEventListener('mousemove', onMouse)

    const clock = new THREE.Clock()
    let raf

    const animate = () => {
      raf = requestAnimationFrame(animate)
      const t = clock.getElapsedTime()
      const det = stateRef.current.isDetecting

      pts.rotation.y = t * 0.015
      pts.rotation.x = t * 0.007
      pts2.rotation.y = -t * 0.01
      pts2.rotation.x = t * 0.004

      ringA.rotation.z = det ? t * 0.18 : t * 0.06
      ringB.rotation.z = det ? -t * 0.24 : -t * 0.08

      grid.material.opacity = 0.06 + Math.sin(t * 0.7) * 0.015

      beamY += det ? 0.24 : 0.12
      if (beamY > 16) beamY = -16
      beam.position.y = beamY
      beam.material.opacity = det ? 0.2 : 0.1

      weaponRig.position.y = 1.8 + Math.sin(t * 0.95) * 0.24
      weaponRig.rotation.y = -0.36 + Math.sin(t * 0.42) * 0.22 + (det ? Math.sin(t * 2.2) * 0.06 : 0)
      weaponRig.rotation.x = -0.13 + Math.sin(t * 0.6) * 0.03

      tacticalRig.position.x = Math.sin(t * 0.28) * 0.42
      tacticalRig.position.y = Math.sin(t * 0.6) * 0.18
      tacticalRig.rotation.y = Math.sin(t * 0.36) * 0.08

      soldier.rotation.z = 0.04 + Math.sin(t * 0.9) * 0.03
      soldier.rotation.x = 0.05 + Math.sin(t * 1.2) * 0.018
      leftArm.rotation.x = 0.22 + Math.sin(t * 2.1) * 0.04
      rifle.rotation.y = -0.42 + Math.sin(t * 1.2) * 0.04

      k9.position.y = -1.9 + Math.sin(t * 1.8) * 0.06
      k9.rotation.z = Math.sin(t * 2.2) * 0.015
      tail.rotation.y = Math.sin(t * 4.4) * 0.22

      const emberPositions = emberGeo.attributes.position.array
      for (let i = 0; i < emberCount; i++) {
        const xi = i * 3
        const yi = i * 3 + 1
        emberPositions[xi] += Math.sin(t * 1.4 + i) * (det ? 0.002 : 0.001)
        emberPositions[yi] += det ? 0.031 : 0.02
        if (emberPositions[yi] > 5.6) {
          emberPositions[yi] = -7.2
          emberPositions[xi] = (Math.random() - 0.5) * 30
        }
      }
      emberGeo.attributes.position.needsUpdate = true

      if (stateRef.current.alertFlash > 0) {
        fillLight.intensity = 1.5
        pmat.opacity = 0.9 * stateRef.current.alertFlash
        pmat2.opacity = 0.6 * stateRef.current.alertFlash
        emberMat.opacity = 0.95
        stateRef.current.alertFlash -= 0.035
      } else {
        fillLight.intensity = det ? 1.05 : 0.8
        pmat.opacity = det ? 0.48 + Math.sin(t * 2.1) * 0.12 : 0.3 + Math.sin(t * 0.7) * 0.04
        pmat2.opacity = det ? 0.32 + Math.sin(t * 1.4) * 0.08 : 0.23 + Math.sin(t * 0.8) * 0.03
        emberMat.opacity = det ? 0.72 : 0.52
      }

      camera.position.x += (mx * 1.45 - camera.position.x) * 0.02
      camera.position.y += (-my * 0.9 + 0.6 - camera.position.y) * 0.02
      camera.lookAt(0, 0.4, -2)

      renderer.render(scene, camera)
    }

    animate()

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
      window.removeEventListener('mousemove', onMouse)
      renderer.dispose()
    }
  }, [])

  return <canvas id="three-canvas" ref={canvasRef} />
}
