import { terrain } from './palette'
import { Canvas, useFrame } from '@react-three/fiber'
import { Line, OrbitControls } from '@react-three/drei'
import { BufferGeometry, Float32BufferAttribute, Color, DoubleSide } from 'three'
import { useEffect, useMemo, useRef, useState } from 'react'
import { tracks } from './tracks'
function mesh(heights) {
  const geo = new BufferGeometry(),
    positions = [],
    colors = [],
    faces = []
  const size = 140,
    depth = 127
  const base = new Color(terrain.forest),
    rock = new Color(terrain.rock),
    snow = new Color(terrain.snow)
  for (let z = 0; z < depth; z++)
    for (let x = 0; x < size; x++) {
      const i = z * size + x,
        h = heights[i]
      positions.push((x - 70) / 15, (h - 2100) / 535, (z - 63) / 15)
      const color = base
        .clone()
        .lerp(rock, Math.min(1, Math.max(0, (h - 1650) / 1350)))
        .lerp(snow, Math.min(1, Math.max(0, (h - 2720) / 560)))
      colors.push(...color.toArray())
      if (x && z) faces.push(i - size - 1, i - 1, i, i - size - 1, i, i - size)
    }
  function wall(a, b) {
    const i = positions.length / 3
    for (const k of [a, b]) {
      positions.push(positions[k * 3], -1.7, positions[k * 3 + 2])
      colors.push(...new Color(terrain.base).toArray())
    }
    faces.push(a, b, i, b, i + 1, i)
  }
  for (let x = 1; x < size; x++) {
    wall(x - 1, x)
    wall(depth * size - x, depth * size - x - 1)
  }
  for (let z = 1; z < depth; z++) {
    wall(z * size, (z - 1) * size)
    wall(z * size - 1, (z + 1) * size - 1)
  }
  geo.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geo.setAttribute('color', new Float32BufferAttribute(colors, 3))
  geo.setIndex(faces)
  geo.computeVertexNormals()
  return geo
}
function Terrain({ heights, scroll }) {
  const group = useRef(),
    geo = useMemo(() => mesh(heights), [heights])
  useFrame(({ clock, pointer }) => {
    const time = clock.elapsedTime
    group.current.rotation.y = 0.36 + Math.sin(time * 0.15) * 0.085 + pointer.x * 0.035
    group.current.rotation.x = 0.04 + Math.min(0.16, scroll.current / 2800)
  })
  return (
    <group ref={group}>
      <mesh geometry={geo}>
        <meshStandardMaterial vertexColors flatShading side={DoubleSide} />
      </mesh>
      {tracks.slice(0, 3).map(({ id, line }, i) => {
        const points = line.map(([x, y, h]) => [
          (((x - 77.046) / 0.101) * 139 - 70) / 15,
          (h - 2100) / 535 + 0.085,
          (((43.185 - y) / 0.066) * 126 - 63) / 15,
        ])
        return (
          <group key={id}>
            {!i && <Line points={points} lineWidth={2.5} color={terrain.route} />}
            <mesh position={points.at(-1)}>
              <sphereGeometry args={[0.105, 18, 18]} />
              <meshBasicMaterial color={terrain.marker} />
            </mesh>
            <mesh position={points.at(-1)}>
              <sphereGeometry args={[0.2, 18, 18]} />
              <meshBasicMaterial color={terrain.glow} transparent opacity={0.45} />
            </mesh>
          </group>
        )
      })}
    </group>
  )
}
export default function Relief({ scroll, ready }) {
  const [heights, save] = useState(null)
  useEffect(() => {
    fetch('/relief.bin')
      .then((r) => r.arrayBuffer())
      .then((b) => save(new Uint16Array(b)))
      .catch(() => {})
  }, [])
  if (!heights) return null
  return (
    <Canvas
      dpr={[1, 1.5]}
      camera={{ position: [0, 7.8, -14.8], fov: 40 }}
      onCreated={ready}
      gl={{ alpha: true, antialias: true }}
    >
      <hemisphereLight intensity={1.6} color={terrain.sky} groundColor={terrain.ground} />
      <directionalLight position={[7, 6, -2]} intensity={2.25} />
      <Terrain heights={heights} scroll={scroll} />
      <OrbitControls enablePan={false} enableZoom={false} minPolarAngle={0.35} maxPolarAngle={1.35} />
    </Canvas>
  )
}
