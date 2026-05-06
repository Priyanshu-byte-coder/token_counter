import keytar from 'keytar'

const SERVICE = 'tokenscope'

export async function storeKey(platformId: string, apiKey: string): Promise<void> {
  await keytar.setPassword(SERVICE, platformId, apiKey)
}

export async function getKey(platformId: string): Promise<string | null> {
  return keytar.getPassword(SERVICE, platformId)
}

export async function deleteKey(platformId: string): Promise<void> {
  await keytar.deletePassword(SERVICE, platformId)
}

export async function hasKey(platformId: string): Promise<boolean> {
  const key = await keytar.getPassword(SERVICE, platformId)
  return key !== null
}

export async function listStoredPlatforms(): Promise<string[]> {
  const creds = await keytar.findCredentials(SERVICE)
  return creds.map((c) => c.account)
}
