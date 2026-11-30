export async function apiFetch<T>(
  path: string,
  token: string | null,
  options: RequestInit = {}
): Promise<T> {
  const headers = new Headers(options.headers || {});
  headers.set('Content-Type', 'application/json');
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const res = await fetch(path, {
    ...options,
    headers,
  });

  const contentType = res.headers.get('content-type') || '';
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    if (contentType.includes('application/json')) {
      const errData = (await res.json()) as { message?: string; error?: string };
      message = errData.message || errData.error || message;
    } else {
      const txt = await res.text();
      if (txt) message = txt;
    }
    throw new Error(message);
  }

  return (await res.json()) as T;
}
