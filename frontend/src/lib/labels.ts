export interface Box {
  left: number
  top: number
  right: number
  bottom: number
}

const overlaps = (a: Box, b: Box) =>
  a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom

/**
 * Gives each label the first of its possible places that is free, or `null`. Labels are
 * placed in order, so the most important comes first, and the first is never left out.
 */
export function placeLabels(labels: Box[][], obstacles: Box[]): (Box | null)[] {
  return labels.reduce<(Box | null)[]>((placed, places, index) => {
    const taken = [...obstacles, ...placed.filter((box) => box !== null)]
    const free = places.find((box) => !taken.some((other) => overlaps(box, other)))
    return [...placed, free ?? (index === 0 ? places[0] : null)]
  }, [])
}
