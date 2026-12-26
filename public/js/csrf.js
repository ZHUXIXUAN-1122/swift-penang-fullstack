// Adds the CSRF token to every request that changes data.
// Load this before the other scripts on the page.
(() => {
  const originalFetch = window.fetch.bind(window);

  window.fetch = async (url, options = {}) => {
    const method = (options.method || 'GET').toUpperCase();
    if (method === 'GET' || !String(url).startsWith('/api/')) return originalFetch(url, options);

    // Fetched each time because login creates a new session and token
    const { data } = await (await originalFetch('/api/csrf-token')).json();
    const headers = new Headers(options.headers);
    headers.set('X-CSRF-Token', data.csrfToken);
    return originalFetch(url, { ...options, headers });
  };
})();
