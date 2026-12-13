export const OWNER_TAB_STORAGE_KEY = "portfolio_owner_tab_id";
export const OWNER_TAB_HEADER = "x-owner-tab-id";

export function getOwnerTabId(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.sessionStorage.getItem(OWNER_TAB_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setOwnerTabId(tabId: string): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(OWNER_TAB_STORAGE_KEY, tabId);
  } catch {
    // Ignore storage failures in restricted modes.
  }
}

export function clearOwnerTabId(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(OWNER_TAB_STORAGE_KEY);
  } catch {
    // Ignore storage failures in restricted modes.
  }
}

export function getOwnerAuthHeaders(): Record<string, string> {
  const tabId = getOwnerTabId();
  return tabId ? { [OWNER_TAB_HEADER]: tabId } : {};
}

export async function fetchOwnerSession(): Promise<{
  authenticated: boolean;
  email?: string;
}> {
  const tabId = getOwnerTabId();
  if (!tabId) {
    return { authenticated: false };
  }

  try {
    const response = await fetch("/api/auth/session", {
      method: "GET",
      headers: { [OWNER_TAB_HEADER]: tabId },
      cache: "no-store",
    });
    if (!response.ok) return { authenticated: false };
    return (await response.json()) as {
      authenticated: boolean;
      email?: string;
    };
  } catch {
    return { authenticated: false };
  }
}

export async function performOwnerLogout(): Promise<void> {
  clearOwnerTabId();
  try {
    await fetch("/api/auth/logout", {
      method: "POST",
      cache: "no-store",
    });
  } catch {
    // Cookie cleared best-effort; tab token is already removed.
  }
}
