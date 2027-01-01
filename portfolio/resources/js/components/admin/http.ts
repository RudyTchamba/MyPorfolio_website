/** For the two calls made outside Inertia: listing and uploading media. */
function token(): string {
    const match = document.cookie.match(/(?:^|; )XSRF-TOKEN=([^;]+)/);
    return match ? decodeURIComponent(match[1]) : '';
}

export async function request<T>(url: string, init: RequestInit = {}): Promise<T> {
    const response = await fetch(url, {
        ...init,
        headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest', 'X-XSRF-TOKEN': token() },
    });
    if (!response.ok) {
        const body = await response.json().catch(() => null);
        const first = body?.errors ? (Object.values(body.errors)[0] as string[])[0] : body?.message;
        throw new Error(first || `Request failed (${response.status}).`);
    }
    return response.json() as Promise<T>;
}
