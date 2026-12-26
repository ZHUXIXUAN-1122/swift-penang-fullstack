const $ = (id) => document.getElementById(id);
const form = $('accountForm');
let mode = 'login';

async function api(url, body) {
  const options = body
    ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }
    : {};
  const response = await fetch(url, options);
  return response.json();
}

// textContent (not innerHTML) keeps user-supplied names safe from XSS
function show(user) {
  $('signedIn').hidden = !user;
  $('signedOut').hidden = !!user;
  $('who').textContent = user ? `Signed in as ${user.name} (${user.role})` : '';

  // Export links are shown to admins; the server checks the role again
  $('exportLinks')?.remove();
  document.body.classList.toggle('is-admin', user?.role === 'admin');
  if (user && user.role === 'admin') {
    const box = document.createElement('p');
    box.id = 'exportLinks';
    const add = (parent, text, href) => {
      const link = document.createElement('a');
      link.textContent = text;
      link.href = href;
      parent.appendChild(link);
      return link;
    };
    add(box, 'Open admin dashboard', 'admin-updates.html').className = 'main';
    const row = document.createElement('div');
    row.className = 'row';
    add(row, 'Export feedback', '/api/admin/export.csv?type=feedback');
    add(row, 'Export registrations', '/api/admin/export.csv?type=registrations');
    box.appendChild(row);
    $('logoutButton').before(box);
  }
}

function setMode(next) {
  mode = next;
  const registering = mode === 'register';
  $('nameField').hidden = !registering;
  form.elements.name.required = registering;
  $('submitButton').textContent = registering ? 'Create account' : 'Log in';
  $('loginTab').classList.toggle('active', !registering);
  $('registerTab').classList.toggle('active', registering);
  $('message').textContent = '';
}

$('loginTab').addEventListener('click', () => setMode('login'));
$('registerTab').addEventListener('click', () => setMode('register'));

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  try {
    const result = await api(`/api/auth/${mode}`, Object.fromEntries(new FormData(form)));
    if (!result.success) {
      $('message').textContent = result.error;
      return;
    }
    $('message').textContent = '';
    form.reset();
    show(result.data);
  } catch {
    $('message').textContent = 'Cannot reach the server';
  }
});

$('logoutButton').addEventListener('click', async () => {
  await api('/api/auth/logout', {});
  show(null);
});

api('/api/auth/me').then((result) => show(result.success ? result.data : null));
