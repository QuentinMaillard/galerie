// Géométrie de la transition entre une vignette et le plein écran.
// Ces fonctions sont pures : elles ne touchent ni au DOM ni à l'horloge, pour
// que l'orchestration reste testable sans navigateur.

export interface Rect {
  readonly left: number
  readonly top: number
  readonly width: number
  readonly height: number
}

// Transformation à appliquer à une boîte de base, avec un `transform-origin`
// en 0 0 : translation puis échelle non uniforme.
export interface BoxTransform {
  readonly dx: number
  readonly dy: number
  readonly scaleX: number
  readonly scaleY: number
}

export type TransitionMode = 'move' | 'fade'

export interface TransitionPlan {
  readonly mode: TransitionMode
  readonly to: Rect
}

// Part du rectangle qui doit rester dans le viewport pour que la vignette soit
// considérée comme « majoritairement » visible.
const VISIBLE_SHARE = 0.5

function emptyRect(container: Rect): Rect {
  return { left: container.left, top: container.top, width: 0, height: 0 }
}

// Rectangle occupé par une image de ratio donné (largeur / hauteur) contenue
// dans un conteneur : c'est exactement ce que fait `object-fit: contain`.
export function containRect(container: Rect, ratio: number): Rect {
  if (
    !(container.width > 0) ||
    !(container.height > 0) ||
    !Number.isFinite(ratio) ||
    ratio <= 0
  ) {
    return emptyRect(container)
  }

  const containerRatio = container.width / container.height
  if (containerRatio > ratio) {
    // Le conteneur est plus large que l'image : les hauteurs se touchent.
    const width = container.height * ratio
    return {
      left: container.left + (container.width - width) / 2,
      top: container.top,
      width,
      height: container.height
    }
  }

  // Le conteneur est plus étroit : les largeurs se touchent.
  const height = container.width / ratio
  return {
    left: container.left,
    top: container.top + (container.height - height) / 2,
    width: container.width,
    height
  }
}

// Passe d'une boîte à une autre en translation et échelle. Une dimension nulle
// ne peut pas être mise à l'échelle : on la laisse à 1 pour éviter l'infini.
export function transformBetween(from: Rect, to: Rect): BoxTransform {
  return {
    dx: to.left - from.left,
    dy: to.top - from.top,
    scaleX: from.width > 0 ? to.width / from.width : 1,
    scaleY: from.height > 0 ? to.height / from.height : 1
  }
}

// Vrai si plus de la moitié de la surface du rectangle tombe dans le viewport.
export function isMostlyVisible(rect: Rect, viewport: Rect): boolean {
  const area = rect.width * rect.height
  if (!(area > 0)) {
    return false
  }

  const left = Math.max(rect.left, viewport.left)
  const top = Math.max(rect.top, viewport.top)
  const right = Math.min(rect.left + rect.width, viewport.left + viewport.width)
  const bottom = Math.min(rect.top + rect.height, viewport.top + viewport.height)

  if (right <= left || bottom <= top) {
    return false
  }

  return ((right - left) * (bottom - top)) / area > VISIBLE_SHARE
}

// Cible de sortie : la vignette si elle est majoritairement visible, sinon un
// fondu vers le centre du viewport, à la taille affichée de l'image.
export function resolveExitTarget(
  from: Rect,
  thumb: Rect | null,
  viewport: Rect
): TransitionPlan {
  if (thumb && isMostlyVisible(thumb, viewport)) {
    return { mode: 'move', to: thumb }
  }

  return {
    mode: 'fade',
    to: {
      left: viewport.left + (viewport.width - from.width) / 2,
      top: viewport.top + (viewport.height - from.height) / 2,
      width: from.width,
      height: from.height
    }
  }
}

// --- Mesures DOM ---

export function rectOfElement(element: Element): Rect {
  const rect = element.getBoundingClientRect()
  return {
    left: rect.left,
    top: rect.top,
    width: rect.width,
    height: rect.height
  }
}

// Rectangle réellement occupé par l'image affichée, `object-fit: contain`
// compris. L'image `.artwork` occupe toute la scène : ses dimensions naturelles
// (orientation EXIF comprise) donnent le contenu utile. Si la pleine résolution
// n'est pas encore décodée, le ratio de l'entrée sert de repli.
export function displayedRectOf(
  img: HTMLImageElement,
  fallbackRatio = 0
): Rect | null {
  const box = img.getBoundingClientRect()
  if (!(box.width > 0) || !(box.height > 0)) {
    return null
  }

  const naturalRatio =
    img.naturalWidth > 0 && img.naturalHeight > 0
      ? img.naturalWidth / img.naturalHeight
      : 0
  const ratio = naturalRatio > 0 ? naturalRatio : fallbackRatio
  if (!(ratio > 0)) {
    return null
  }

  return containRect(rectOfElement(img), ratio)
}
