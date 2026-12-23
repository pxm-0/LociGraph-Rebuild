"use client"

import { Billboard, Bounds, OrbitControls } from "@react-three/drei"
import { Canvas, useFrame, useThree } from "@react-three/fiber"
import type { ThreeEvent } from "@react-three/fiber"
import type { ReactNode, RefObject } from "react"
import { Component, useEffect, useMemo, useRef } from "react"
import { Color, PerspectiveCamera, Vector3 } from "three"
import { type Box, placeLabels } from "@/lib/labels"
import type { Mode } from "@/lib/theme"
import type { PlanetariumNode } from "@/lib/types"

// Canvas materials cannot read CSS variables, so the map keeps its own steps of the lapis hue.
const PALETTE: Record<Mode, { quiet: string; active: string; selected: string }> = {
  light: { quiet: "#9fb0ea", active: "#5570cf", selected: "#22378f" },
  dark: { quiet: "#44559b", active: "#8198ec", selected: "#e8ecfb" },
}

// shortcut: only the heaviest concepts can carry a label, raise it if large maps look bare when zoomed in.
const LABEL_LIMIT = 60
const LABEL_GAP = 4

interface ConceptMapProps {
  nodes: PlanetariumNode[]
  mode: Mode
  selectedId?: string | null
  newIds?: ReadonlySet<string>
  /** Without it the map is a picture: it turns, but nothing can be chosen. */
  onSelect?: (conceptId: string) => void
  /** Room around the planets: 1 fits them to the frame. */
  margin?: number
}

class MapBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error: Error) {
    console.error("The concept map could not be drawn", error)
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <p className="flex h-full items-center justify-center p-6 text-center text-muted">
        This browser cannot draw the map. Every concept is still in the list.
      </p>
    )
  }
}

export default function ConceptMap({
  nodes,
  mode,
  selectedId,
  newIds,
  onSelect,
  margin = 1.35,
}: ConceptMapProps) {
  const palette = PALETTE[mode]
  const layerRef = useRef<HTMLDivElement>(null)
  // The chosen concept first, then the heaviest: earlier labels win the room.
  const labelled = useMemo(
    () =>
      [...nodes]
        .sort(
          (a, b) =>
            Number(b.conceptId === selectedId) - Number(a.conceptId === selectedId) || b.mass - a.mass,
        )
        .slice(0, LABEL_LIMIT),
    [nodes, selectedId],
  )

  return (
    <MapBoundary>
      <div className="turn-sideways relative h-full overflow-hidden">
        <Canvas flat frameloop="demand" camera={{ position: [0, 0, 30], fov: 50 }}>
          <Bounds fit clip observe margin={margin}>
            {nodes.map((node) => {
              const isSelected = node.conceptId === selectedId
              const color = isSelected
                ? palette.selected
                : `#${new Color(palette.quiet)
                    .lerp(new Color(palette.active), Math.min(1, node.brightness))
                    .getHexString()}`
              return (
                <Billboard key={node.id} position={[node.x, node.y, node.z]}>
                  <mesh
                    onClick={(event: ThreeEvent<MouseEvent>) => {
                      event.stopPropagation()
                      onSelect?.(node.conceptId)
                    }}
                  >
                    <circleGeometry args={[node.radius, 48]} />
                    <meshBasicMaterial color={color} />
                  </mesh>
                </Billboard>
              )
            })}
          </Bounds>
          <OrbitControls makeDefault enablePan={false} enableZoom={onSelect !== undefined} />
          {/* Last, so it reads the camera after everything that moves it. */}
          <PlaceLabels
            nodes={nodes}
            labelled={labelled}
            selectedId={selectedId}
            newIds={newIds}
            layerRef={layerRef}
          />
        </Canvas>
        <div ref={layerRef} className="pointer-events-none absolute inset-0">
          {labelled.map((node) => (
            <MapLabel
              key={node.conceptId}
              name={node.conceptName}
              isSelected={node.conceptId === selectedId}
              isNew={newIds?.has(node.conceptId) ?? false}
              onSelect={onSelect && (() => onSelect(node.conceptId))}
            />
          ))}
        </div>
      </div>
    </MapBoundary>
  )
}

interface PlaceLabelsProps {
  nodes: PlanetariumNode[]
  /** In the same order as the layer's children. */
  labelled: PlanetariumNode[]
  selectedId?: string | null
  newIds?: ReadonlySet<string>
  layerRef: RefObject<HTMLDivElement>
}

/**
 * Sets each label under its planet on every drawn frame, and hides those without room.
 * The chosen one may also go above or beside its planet.
 */
function PlaceLabels({ nodes, labelled, selectedId, newIds, layerRef }: PlaceLabelsProps) {
  const invalidate = useThree((state) => state.invalidate)
  useEffect(() => invalidate(), [labelled, selectedId, newIds, invalidate])

  useFrame(({ camera, size }) => {
    const layer = layerRef.current
    if (layer === null || !(camera instanceof PerspectiveCamera)) return
    camera.updateMatrixWorld()
    const focal = size.height / 2 / Math.tan((camera.fov * Math.PI) / 360)
    const point = new Vector3()
    const discs = new Map(
      nodes.map((node) => {
        point.set(node.x, node.y, node.z).applyMatrix4(camera.matrixWorldInverse)
        const scale = focal / -point.z
        return [
          node.conceptId,
          {
            x: size.width / 2 + point.x * scale,
            y: size.height / 2 - point.y * scale,
            radius: node.radius * scale,
          },
        ]
      }),
    )
    const boxes = labelled.map((node, index) => {
      const { offsetWidth: width, offsetHeight: height } = layer.children[index] as HTMLElement
      const disc = discs.get(node.conceptId)!
      const at = (left: number, top: number): Box => ({
        left,
        top,
        right: left + width,
        bottom: top + height,
      })
      const reach = disc.radius + LABEL_GAP
      const centred = Math.max(0, Math.min(size.width - width, disc.x - width / 2))
      const below = at(centred, disc.y + reach)
      if (node.conceptId !== selectedId) return [below]
      const elsewhere = [
        at(centred, disc.y - reach - height),
        at(disc.x + reach, disc.y - height / 2),
        at(disc.x - reach - width, disc.y - height / 2),
      ].filter((box) => box.top >= 0 && box.left >= 0 && box.right <= size.width)
      return [below, ...elsewhere]
    })
    // The square inside each disc: a label may touch a planet's rim, not cross it.
    const obstacles = [...discs.values()].map(({ x, y, radius }) => {
      const half = radius * 0.7
      return { left: x - half, top: y - half, right: x + half, bottom: y + half }
    })
    placeLabels(boxes, obstacles).forEach((box, index) => {
      const { style } = layer.children[index] as HTMLElement
      if (box !== null) style.transform = `translate(${box.left}px, ${box.top}px)`
      style.visibility = box === null ? "hidden" : "visible"
    })
  })

  return null
}

interface MapLabelProps {
  name: string
  isSelected: boolean
  isNew: boolean
  onSelect?: () => void
}

function MapLabel({ name, isSelected, isNew, onSelect }: MapLabelProps) {
  const className = `invisible absolute left-0 top-0 max-w-44 truncate rounded-control px-1.5 text-ink ${
    isSelected ? "text-xl font-bold" : "text-sm font-semibold"
  }`
  if (!onSelect) return <span className={className}>{name}</span>
  return (
    // The concept list above the map is the keyboard path, so labels stay out of the tab order.
    <button type="button" tabIndex={-1} onClick={onSelect} className={`${className} pointer-events-auto hover:bg-surface`}>
      {name}
      {isNew && <span className="font-normal"> (new)</span>}
    </button>
  )
}
