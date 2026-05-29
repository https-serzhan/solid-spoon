const DEFAULT_VARIANTS = [
  { size: 220, maxLength: 140_000, qualities: [0.8, 0.68, 0.56, 0.44] },
  { size: 180, maxLength: 100_000, qualities: [0.76, 0.62, 0.48, 0.36] },
  { size: 144, maxLength: 72_000, qualities: [0.7, 0.56, 0.42, 0.3] },
  { size: 112, maxLength: 52_000, qualities: [0.64, 0.5, 0.36, 0.26] },
] as const

const FALLBACK_VARIANTS = [
  { size: 144, maxLength: 72_000, qualities: [0.64, 0.5, 0.38, 0.28] },
  { size: 112, maxLength: 52_000, qualities: [0.58, 0.44, 0.32, 0.24] },
  { size: 96, maxLength: 40_000, qualities: [0.52, 0.38, 0.28, 0.2] },
  { size: 80, maxLength: 30_000, qualities: [0.46, 0.34, 0.24, 0.18] },
] as const

type AvatarVariant = {
  size: number
  maxLength: number
  qualities: readonly number[]
}

function loadImage(source: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image()

    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error('Unable to process the selected image.'))
    image.src = source
  })
}

function loadImageFromFile(file: File) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file)

    void loadImage(objectUrl)
      .then((image) => resolve(image))
      .catch((error) => reject(error))
      .finally(() => {
        URL.revokeObjectURL(objectUrl)
      })
  })
}

function renderAvatarDataUrl(image: HTMLImageElement, variant: AvatarVariant) {
  const canvas = document.createElement('canvas')
  canvas.width = variant.size
  canvas.height = variant.size

  const context = canvas.getContext('2d')

  if (!context) {
    throw new Error('Unable to process the selected image.')
  }

  const sourceSize = Math.min(image.naturalWidth, image.naturalHeight)
  const sourceX = (image.naturalWidth - sourceSize) / 2
  const sourceY = (image.naturalHeight - sourceSize) / 2

  context.fillStyle = '#ffffff'
  context.fillRect(0, 0, variant.size, variant.size)
  context.drawImage(
    image,
    sourceX,
    sourceY,
    sourceSize,
    sourceSize,
    0,
    0,
    variant.size,
    variant.size,
  )

  let smallestCandidate = ''

  for (const quality of variant.qualities) {
    const dataUrl = canvas.toDataURL('image/jpeg', quality)

    if (!smallestCandidate || dataUrl.length < smallestCandidate.length) {
      smallestCandidate = dataUrl
    }

    if (dataUrl.length <= variant.maxLength) {
      return dataUrl
    }
  }

  return smallestCandidate
}

function createAvatarDataUrl(image: HTMLImageElement, variants: readonly AvatarVariant[]) {
  let smallestCandidate = ''

  for (const variant of variants) {
    const dataUrl = renderAvatarDataUrl(image, variant)

    if (!smallestCandidate || dataUrl.length < smallestCandidate.length) {
      smallestCandidate = dataUrl
    }

    if (dataUrl.length <= variant.maxLength) {
      return dataUrl
    }
  }

  return smallestCandidate
}

export async function prepareAvatarForStorage(file: File) {
  if (!file.type.startsWith('image/')) {
    throw new Error('Choose an image file.')
  }

  const image = await loadImageFromFile(file)
  return createAvatarDataUrl(image, DEFAULT_VARIANTS)
}

export async function reduceAvatarForStorage(avatarUrl: string) {
  if (!avatarUrl.startsWith('data:image/')) {
    return avatarUrl
  }

  const image = await loadImage(avatarUrl)
  return createAvatarDataUrl(image, FALLBACK_VARIANTS)
}
