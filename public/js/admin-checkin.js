const form = document.getElementById('checkForm');
const result = document.getElementById('result');

const show = (text, color) => {
  result.textContent = text;
  result.style.color = color;
};

form.onsubmit = async (e) => {
  e.preventDefault();
  show('', '');
  try {
    const token = await (await fetch('/api/csrf-token')).json();
    const response = await fetch('/api/admin/checkin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': token.data.csrfToken },
      body: JSON.stringify(Object.fromEntries(new FormData(form)))
    });
    if (response.status === 401) location.href = 'admin-updates.html'; // log in there first
    const reply = await response.json();
    if (!reply.success) return show(reply.error, '#c0392b');
    show(`✓ Checked in: ${reply.data.name} · ${reply.data.session} · ${reply.data.checked_in}`, '#1e7e4f');
    form.reset();
  } catch {
    show('Could not reach the server. Try again.', '#c0392b');
  }
};
