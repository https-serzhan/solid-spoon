interface MockApiOptions {
  minDelay?: number
  maxDelay?: number
}

function cloneValue<T>(value: T) {
  return structuredClone(value)
}

export async function resolveMock<T>(
  value: T,
  options: MockApiOptions = {},
): Promise<T> {
  const { minDelay = 220, maxDelay = 640 } = options
  const delay =
    minDelay + Math.floor(Math.random() * Math.max(maxDelay - minDelay, 1))

  await new Promise((resolve) => window.setTimeout(resolve, delay))

  return cloneValue(value)
}
