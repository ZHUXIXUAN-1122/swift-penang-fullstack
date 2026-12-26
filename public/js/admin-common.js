// Log out and CSV export links for the admin menu
(() => {
  const menu = document.querySelector('.nav-admin');
  const link = (text, href) => {
    const a = document.createElement('a');
    a.textContent = text;
    a.href = href;
    menu.append(a);
    return a;
  };
  const exports = { 'admin-feedback.html': 'feedback', 'admin-briefings.html': 'registrations' };
  const type = exports[location.pathname.split('/').pop()];
  if (type) {
    const button = document.createElement('a');
    button.textContent = 'Export CSV';
    button.href = `/api/admin/export.csv?type=${type}`;
    button.className = 'export';
    document.getElementById('list').before(button);
  }
  const logout = link('Log out', '#');
  logout.className = 'logout';
  logout.onclick = async (e) => {
    e.preventDefault();
    const token = await (await fetch('/api/csrf-token')).json();
    await fetch('/api/auth/logout', { method: 'POST', headers: { 'X-CSRF-Token': token.data.csrfToken } });
    location.href = 'admin-updates.html';
  };
})();
