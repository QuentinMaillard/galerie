<script lang="ts">
  import type { ImageEntry } from '../../shared/types'
  import type { Rect, TransitionMode } from './viewer/transition'
  import { transformBetween } from './viewer/transition'
  import {
    DUR_MOVE_MS,
    DUR_UI_MS,
    EASE_LEAVE,
    EASE_SETTLE,
    motionDuration
  } from './motion'

  let {
    image,
    from,
    to,
    mode,
    onfinished
  }: {
    image: ImageEntry
    from: Rect
    to: Rect | null
    mode: TransitionMode
    onfinished: () => void
  } = $props()

  // Même geste à l'entrée et à la sortie : `move` se pose, le fondu de repli
  // s'efface plus vite. La réduction de mouvement ramène les deux à zéro.
  let ghostEl: HTMLDivElement | undefined = $state()
  let animation: Animation | null = null
  let settled = false
  let endTransform = ''
  let endOpacity: number | null = null

  function settle(): void {
    if (settled) {
      return
    }
    settled = true
    // Fige l'état final avant d'annuler : si le démontage glisse d'une frame,
    // le ghost ne revient pas à sa position de départ.
    if (ghostEl && endTransform) {
      ghostEl.style.transform = endTransform
      if (endOpacity !== null) {
        ghostEl.style.opacity = `${endOpacity}`
      }
    }
    animation?.cancel()
    animation = null
    onfinished()
  }

  function play(target: Rect): void {
    if (!ghostEl || settled) {
      return
    }
    animation?.cancel()

    const box = transformBetween(from, target)
    endTransform = `translate(${box.dx}px, ${box.dy}px) scale(${box.scaleX}, ${box.scaleY})`
    endOpacity = mode === 'fade' ? 0 : null

    const keyframes: Keyframe[] =
      mode === 'fade'
        ? [
            { transform: 'translate(0px, 0px) scale(1, 1)', opacity: 1 },
            { transform: endTransform, opacity: endOpacity ?? 0 }
          ]
        : [
            { transform: 'translate(0px, 0px) scale(1, 1)' },
            { transform: endTransform }
          ]

    animation = ghostEl.animate(keyframes, {
      duration: motionDuration(mode === 'fade' ? DUR_UI_MS : DUR_MOVE_MS),
      easing: mode === 'fade' ? EASE_LEAVE : EASE_SETTLE,
      fill: 'forwards'
    })
    animation.finished.then(
      () => settle(),
      () => {
        // Annulation volontaire : le nettoyage a déjà eu lieu.
      }
    )
  }

  $effect(() => {
    const target = to
    if (!target) {
      return
    }
    play(target)
    return () => {
      animation?.cancel()
      animation = null
    }
  })

  $effect(() => {
    // Un redimensionnement invalide les mesures : on conclut sans rejouer.
    function onResize(): void {
      settle()
    }
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  })
</script>

<div class="layer" aria-hidden="true">
  <div
    bind:this={ghostEl}
    class="ghost"
    style:left={`${from.left}px`}
    style:top={`${from.top}px`}
    style:width={`${from.width}px`}
    style:height={`${from.height}px`}
  >
    <img
      src={image.thumbUrl}
      alt=""
      draggable="false"
      onerror={() => settle()}
    />
  </div>
</div>

<style>
  .layer {
    position: fixed;
    inset: 0;
    /* Au-dessus de la visionneuse (5), sous la bannière d'échec d'écriture
       (10) : la transition ne masque jamais un avertissement. */
    z-index: 6;
    pointer-events: none;
  }

  .ghost {
    position: absolute;
    overflow: hidden;
    background: var(--paper);
    transform-origin: 0 0;
    will-change: transform;
  }

  .ghost img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: contain;
    background: var(--paper);
  }
</style>
