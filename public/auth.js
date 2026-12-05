(() => {
  const role = document.body.dataset.requiredProfile;
  if (!role) return;
  const request = new XMLHttpRequest();
  try {
    request.open('GET', '/api/session', false);
    request.send();
    const user = JSON.parse(request.responseText);
    if (request.status !== 200 || user.profile !== role) throw new Error('Sessão inválida');
    sessionStorage.setItem('userProfile', user.profile);
    sessionStorage.setItem('username', user.username);
  } catch {
    sessionStorage.clear();
    window.location.replace('/login');
  }
})();
