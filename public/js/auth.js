/* =========================================================
   Apna Rooms - Room Owner & Room Seeker Authentication
   ========================================================= */

function initAuthPage(role) {
  renderNavbar(role === 'owner' ? 'owner' : '');
  renderFooter();

  const loginTab = document.getElementById('loginTab');
  const registerTab = document.getElementById('registerTab');
  const loginForm = document.getElementById('loginForm');
  const registerForm = document.getElementById('registerForm');
  const authAlert = document.getElementById('authAlert');

  function showAlert(msg, type = 'error') {
    authAlert.textContent = msg;
    authAlert.className = `alert show ${type === 'success' ? 'alert-success' : 'alert-error'}`;
  }

  function clearAlert() {
    authAlert.className = 'alert';
    authAlert.textContent = '';
  }

  function switchMode(mode) {
    clearAlert();
    if (mode === 'register') {
      registerTab.classList.add('active');
      loginTab.classList.remove('active');
      registerForm.style.display = 'block';
      loginForm.style.display = 'none';
    } else {
      loginTab.classList.add('active');
      registerTab.classList.remove('active');
      loginForm.style.display = 'block';
      registerForm.style.display = 'none';
    }
  }

  const params = new URLSearchParams(window.location.search);
  const initialMode = params.get('mode') === 'login' ? 'login' : 'register';
  switchMode(initialMode);

  loginTab.addEventListener('click', () => switchMode('login'));
  registerTab.addEventListener('click', () => switchMode('register'));

  // Handle Login Submit
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearAlert();
    const btn = loginForm.querySelector('button[type="submit"]');
    const email = document.getElementById('loginEmail').value.trim();
    const password = document.getElementById('loginPassword').value;

    if (!email || !password) {
      return showAlert('Please enter your email and password.');
    }

    btn.disabled = true;
    const oldText = btn.innerHTML;
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Logging in...';

    try {
      const endpoint = role === 'owner' ? '/api/auth/owner/login' : '/api/auth/seeker/login';
      const data = await apiFetch(endpoint, {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });

      localStorage.setItem('apna_token', data.token);
      localStorage.setItem('apna_user', JSON.stringify(data.user));
      showToast(data.message, 'success');
      showAlert(data.message, 'success');

      const nextUrl = params.get('next');
      const target =
        nextUrl && nextUrl.startsWith('/')
          ? nextUrl
          : role === 'owner'
          ? '/owner-dashboard.html'
          : '/search.html';

      setTimeout(() => {
        window.location.href = target;
      }, 600);
    } catch (err) {
      showAlert(err.message);
      showToast(err.message, 'error');
      btn.disabled = false;
      btn.innerHTML = oldText;
    }
  });

  // Handle Register Submit
  registerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearAlert();
    const btn = registerForm.querySelector('button[type="submit"]');

    const payload = {
      fullName: document.getElementById('regName').value.trim(),
      contactNumber: document.getElementById('regPhone').value.trim(),
      email: document.getElementById('regEmail').value.trim(),
      password: document.getElementById('regPassword').value,
    };

    if (!/^[6-9]\d{9}$/.test(payload.contactNumber)) {
      return showAlert('Please enter a valid 10-digit Indian mobile number starting with 6-9.');
    }
    if (payload.password.length < 6) {
      return showAlert('Password must be at least 6 characters long.');
    }

    if (role === 'seeker') {
      payload.preferredLocation = document.getElementById('regPreferredLocation').value.trim();
      payload.city = document.getElementById('regCity').value.trim();
      if (!payload.preferredLocation || !payload.city) {
        return showAlert('Please enter your preferred location and city.');
      }
    }

    btn.disabled = true;
    const oldText = btn.innerHTML;
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Creating account...';

    try {
      const endpoint = role === 'owner' ? '/api/auth/owner/register' : '/api/auth/seeker/register';
      const data = await apiFetch(endpoint, {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      localStorage.setItem('apna_token', data.token);
      localStorage.setItem('apna_user', JSON.stringify(data.user));
      showToast(data.message, 'success');
      showAlert(data.message, 'success');

      const target =
        role === 'owner'
          ? '/owner-dashboard.html'
          : `/search.html?search=${encodeURIComponent(payload.preferredLocation || '')}`;

      setTimeout(() => {
        window.location.href = target;
      }, 700);
    } catch (err) {
      showAlert(err.message);
      showToast(err.message, 'error');
      btn.disabled = false;
      btn.innerHTML = oldText;
    }
  });
}