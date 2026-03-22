let isRefreshing = false;
let refreshSubscribers: Array<(ok: boolean) => void> = [];

function onRefreshed(ok: boolean) {
  refreshSubscribers.forEach((cb) => cb(ok));
  refreshSubscribers = [];
}

async function tryRefresh(): Promise<boolean> {
  if (isRefreshing) {
    return new Promise((resolve) => {
      refreshSubscribers.push(resolve);
    });
  }

  isRefreshing = true;
  try {
    const res = await fetch('/api/auth/refresh', {
      method: 'POST',
      credentials: 'include',
    });
    const ok = res.ok;
    onRefreshed(ok);
    return ok;
  } catch {
    onRefreshed(false);
    return false;
  } finally {
    isRefreshing = false;
  }
}

/**
 * Drop-in replacement for fetch() that automatically:
 * 1. Retries with a token refresh on 401 responses
 * 2. Clears local storage and redirects to /login if refresh fails
 *
 * Usage: replace `fetch(url, options)` with `fetchWithAuth(url, options)`
 */
export async function fetchWithAuth(
  input: RequestInfo | URL,
  init: RequestInit = {}
): Promise<Response> {
  const options: RequestInit = {
    ...init,
    credentials: 'include', // Always send cookies
  };

  const response = await fetch(input, options);

  if (response.status !== 401) {
    return response;
  }

  // Token expired — attempt refresh
  const refreshed = await tryRefresh();

  if (!refreshed) {
    // Refresh token also expired: clear session and redirect
    localStorage.removeItem('user');
    window.location.href = '/login';
    // Return the original 401 so calling code doesn't hang
    return response;
  }

  // Retry the original request with the new cookie
  return fetch(input, options);
}