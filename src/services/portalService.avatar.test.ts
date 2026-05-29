import { beforeEach, describe, expect, it, vi } from 'vitest'

import { getDefaultPortalDataset } from '@/services/portalRepository'
import { updateStudentAvatar } from '@/services/portalService'
import { reduceAvatarForStorage } from '@/utils/avatar'

vi.mock('@/utils/avatar', () => ({
  reduceAvatarForStorage: vi.fn(async (avatarUrl: string) => avatarUrl),
}))

describe('updateStudentAvatar', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    vi.mocked(reduceAvatarForStorage).mockImplementation(async (avatarUrl: string) => avatarUrl)
    window.localStorage.clear()
    window.localStorage.setItem(
      'kundelik-portal-dataset',
      JSON.stringify(getDefaultPortalDataset()),
    )
  })

  it('surfaces a user-facing storage error when avatar persistence exceeds local storage quota', async () => {
    const originalSetItem = Storage.prototype.setItem

    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, key, value) {
      if (key === 'kundelik-portal-dataset') {
        throw new DOMException('Quota exceeded', 'QuotaExceededError')
      }

      return originalSetItem.call(this, key, value)
    })

    await expect(
      updateStudentAvatar({ avatarUrl: 'data:image/png;base64,oversized' }),
    ).rejects.toThrow(
      'The profile photo is too large to save locally. Choose a smaller image.',
    )
  })

  it('retries with a smaller avatar when the original image exceeds storage capacity', async () => {
    const originalSetItem = Storage.prototype.setItem

    vi.mocked(reduceAvatarForStorage).mockResolvedValueOnce('data:image/jpeg;base64,smaller')

    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, key, value) {
      if (key === 'kundelik-portal-dataset' && value.includes('oversized')) {
        throw new DOMException('Quota exceeded', 'QuotaExceededError')
      }

      return originalSetItem.call(this, key, value)
    })

    const updatedStudent = await updateStudentAvatar({
      avatarUrl: 'data:image/png;base64,oversized',
    })

    expect(updatedStudent.avatarUrl).toBe('data:image/jpeg;base64,smaller')
  })
})
