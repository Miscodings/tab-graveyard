const VISITS_KEY = 'tabGraveyardVisits';

export async function getTabVisits(): Promise<Record<string, number>> {
  const result = await chrome.storage.local.get(VISITS_KEY);
  return (result[VISITS_KEY] as Record<string, number>) ?? {};
}

export async function touchTab(tabId: number): Promise<void> {
  const visits = await getTabVisits();
  visits[String(tabId)] = Date.now();
  await chrome.storage.local.set({ [VISITS_KEY]: visits });
}

export async function removeTab(tabId: number): Promise<void> {
  const visits = await getTabVisits();
  delete visits[String(tabId)];
  await chrome.storage.local.set({ [VISITS_KEY]: visits });
}

export async function clearAllVisits(): Promise<void> {
  await chrome.storage.local.remove(VISITS_KEY);
}
