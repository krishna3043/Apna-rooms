/* =========================================================
   Apna Rooms - Shared Utilities, Auth State, Navbar & Toasts
   ========================================================= */

const FALLBACK_ROOM_IMAGE =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='640' height='400' viewBox='0 0 640 400'%3E%3Crect width='640' height='400' fill='%23e3f2fd'/%3E%3Cpath d='M180 260l140-110 140 110v90H180z' fill='%231565c0'/%3E%3Crect x='290' y='265' width='60' height='85' fill='%23ff6f00'/%3E%3Ctext x='320' y='90' font-family='sans-serif' font-size='28' font-weight='700' text-anchor='middle' fill='%230d47a1'%3EApna Rooms%3C/text%3E%3C/svg%3E";

function escapeHtml(value) {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatINR(amount) {
  const num = Number(amount);
  if (Number.isNaN(num)) return '₹0';
  return `₹${num.toLocaleString('en-IN')}`;
}

function showToast(message, type = 'info') {
  let container = document.getElementById('toastContainer');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toastContainer';
    container.className = 'toast-container';
    document.body.appendChild(container);
  }
  const icons = {
    success: 'fa-circle-check',
    error: 'fa-circle-exclamation',
    warning: 'fa-triangle-exclamation',
    info: 'fa-circle-info',
  };
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `<i class="fa-solid ${icons[type] || icons.info}"></i><span>${escapeHtml(message)}</span>`;
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(20px)';
    toast.style.transition = 'all 0.25s ease';
    setTimeout(() => toast.remove(), 260);
  }, 3600);
}

async function apiFetch(url, options = {}) {
  const token = localStorage.getItem('apna_token');
  const headers = { ...(options.headers || {}) };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  if (!(options.body instanceof FormData) && options.body && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  const res = await fetch(url, {
    credentials: 'include',
    ...options,
    headers,
  });
  let data = {};
  try {
    data = await res.json();
  } catch (e) {
    data = { success: false, message: 'Unexpected server response.' };
  }
  if (!res.ok) {
    const err = new Error(data.message || `Request failed (${res.status})`);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

async function getCurrentUser() {
  try {
    const data = await apiFetch('/api/auth/me');
    if (data.authenticated && data.user) {
      localStorage.setItem('apna_user', JSON.stringify(data.user));
      return data.user;
    }
    localStorage.removeItem('apna_user');
    return null;
  } catch (e) {
    return null;
  }
}

async function logoutUser(redirectTo = '/index.html') {
  try {
    await apiFetch('/api/auth/logout', { method: 'POST' });
  } catch (e) {
    // ignore error
  }
  localStorage.removeItem('apna_token');
  localStorage.removeItem('apna_user');
  showToast('Logged out successfully.', 'success');
  setTimeout(() => {
    window.location.href = redirectTo;
  }, 400);
}

function renderNavbar(activePage = '') {
  const holder = document.getElementById('navbarHolder');
  if (!holder) return;

  holder.innerHTML = `
    <header class="navbar">
      <div class="container navbar-inner" id="navbarInner">
        <a href="/index.html" class="brand">
          <div class="brand-icon"><i class="fa-solid fa-house-chimney"></i></div>
          <div class="brand-text">
            Apna <span>Rooms</span>
            <span class="brand-tagline">Find Your Room, Feel at Home.</span>
          </div>
        </a>

        <button class="mobile-menu-btn" id="mobileMenuBtn" aria-label="Toggle Menu">
          <i class="fa-solid fa-bars"></i>
        </button>

        <nav class="nav-links" aria-label="Primary">
          <a href="/index.html" class="nav-link ${activePage === 'home' ? 'active' : ''}">
            <i class="fa-solid fa-house"></i> Home
          </a>
          <a href="/search.html" class="nav-link ${activePage === 'search' ? 'active' : ''}">
            <i class="fa-solid fa-magnifying-glass"></i> Find Rooms
          </a>
          <a href="/owner-auth.html?mode=register" class="nav-link ${activePage === 'owner' ? 'active' : ''}">
            <i class="fa-solid fa-building"></i> List Your Room
          </a>
        </nav>

        <div class="nav-actions" id="navActions">
          <a href="/seeker-auth.html?mode=login" class="btn btn-outline btn-sm">Login</a>
          <a href="/seeker-auth.html?mode=register" class="btn btn-accent btn-sm">Sign Up</a>
        </div>
      </div>
    </header>
  `;

  document.getElementById('mobileMenuBtn').addEventListener('click', () => {
    document.getElementById('navbarInner').classList.toggle('open');
  });

  // Update actions based on login state
  getCurrentUser().then((user) => {
    const actions = document.getElementById('navActions');
    if (!actions || !user) return;
    if (user.role === 'owner') {
      actions.innerHTML = `
        <span class="nav-user-pill"><i class="fa-solid fa-user-tie"></i> ${escapeHtml(user.fullName.split(' ')[0])}</span>
        <a href="/owner-dashboard.html" class="btn btn-primary btn-sm"><i class="fa-solid fa-gauge-high"></i> Dashboard</a>
        <button class="btn btn-ghost btn-sm" id="navLogoutBtn"><i class="fa-solid fa-right-from-bracket"></i> Logout</button>
      `;
    } else {
      actions.innerHTML = `
        <span class="nav-user-pill"><i class="fa-solid fa-user"></i> ${escapeHtml(user.fullName.split(' ')[0])}</span>
        <a href="/search.html" class="btn btn-primary btn-sm"><i class="fa-solid fa-magnifying-glass"></i> Search Rooms</a>
        <button class="btn btn-ghost btn-sm" id="navLogoutBtn"><i class="fa-solid fa-right-from-bracket"></i> Logout</button>
      `;
    }
    const logoutBtn = document.getElementById('navLogoutBtn');
    if (logoutBtn) logoutBtn.addEventListener('click', () => logoutUser('/index.html'));
  });
}

function renderFooter() {
  const holder = document.getElementById('footerHolder');
  if (!holder) return;
  holder.innerHTML = `
    <footer class="footer">
      <div class="container">
        <div class="footer-grid">
          <div>
            <a href="/index.html" class="brand" style="color:#fff;margin-bottom:0.75rem;">
              <div class="brand-icon"><i class="fa-solid fa-house-chimney"></i></div>
              <div class="brand-text">Apna <span style="color:#ff9800;">Rooms</span></div>
            </a>
            <p style="font-size:0.9rem;max-width:300px;margin-top:0.6rem;">
              Find Your Room, Feel at Home. Discover verified rooms, flats, PGs, and shared spaces directly from room owners across India.
            </p>
          </div>
          <div>
            <h3>For Room Seekers</h3>
            <ul>
              <li><a href="/search.html">Browse Available Rooms</a></li>
              <li><a href="/seeker-auth.html?mode=register">Seeker Registration</a></li>
              <li><a href="/seeker-auth.html?mode=login">Seeker Login</a></li>
              <li><a href="/search.html?roomType=PG">PG & Hostels</a></li>
            </ul>
          </div>
          <div>
            <h3>For Room Owners</h3>
            <ul>
              <li><a href="/owner-auth.html?mode=register">Register as Owner</a></li>
              <li><a href="/owner-auth.html?mode=login">Owner Login</a></li>
              <li><a href="/owner-dashboard.html">Owner Dashboard</a></li>
              <li><a href="/add-room.html">Post New Room</a></li>
            </ul>
          </div>
          <div>
            <h3>Popular Cities</h3>
            <ul>
              <li><a href="/search.html?city=Delhi">Delhi</a></li>
              <li><a href="/search.html?city=Noida">Noida</a></li>
              <li><a href="/search.html?city=Bengaluru">Bengaluru</a></li>
              <li><a href="/search.html?city=Pune">Pune</a></li>
              <li><a href="/search.html?city=Mumbai">Mumbai</a></li>
            </ul>
          </div>
        </div>
        <div class="footer-bottom">
          &copy; ${new Date().getFullYear()} Apna Rooms. All rights reserved. Find Your Room, Feel at Home.
        </div>
      </div>
    </footer>
  `;
}

function buildRoomCardHtml(room) {
  const thumb = room.thumbnailUrl || (room.photos && room.photos[0] ? room.photos[0].url : '') || FALLBACK_ROOM_IMAGE;
  const elecText =
    room.electricityBill === 'Separate'
      ? room.electricityPricePerUnit
        ? `₹${room.electricityPricePerUnit}/unit`
        : 'Elec. Separate'
      : 'Elec. Included';
  const indepText = room.independentRoom === 'Yes' ? 'Independent' : room.independentRoom === 'No' ? 'Non-Independent' : 'Flexible';

  return `
    <article class="room-card">
      <div class="room-card-img-wrap">
        <img src="${escapeHtml(thumb)}" alt="${escapeHtml(room.roomType)} in ${escapeHtml(room.area)}, ${escapeHtml(room.city)}"
             loading="lazy" onerror="this.onerror=null;this.src='${FALLBACK_ROOM_IMAGE}';" />
        <div class="badge-row">
          <span class="badge badge-blue"><i class="fa-solid fa-door-open"></i> ${escapeHtml(room.roomType)}</span>
          <span class="badge ${room.status === 'Available' ? 'badge-available' : 'badge-rented'}">
            <i class="fa-solid ${room.status === 'Available' ? 'fa-circle-check' : 'fa-ban'}"></i> ${escapeHtml(room.status)}
          </span>
        </div>
      </div>
      <div class="room-card-body">
        <div class="room-price">${formatINR(room.monthlyRent)} <span>/ month</span></div>
        <div class="room-title">${escapeHtml(room.roomType)} at ${escapeHtml(room.roomLocation)}</div>
        <div class="room-location">
          <i class="fa-solid fa-location-dot" style="color:var(--accent);"></i>
          ${escapeHtml(room.area)}, ${escapeHtml(room.city)}
        </div>
        <div class="room-meta-pills">
          
          <span class="meta-pill"><i class="fa-solid fa-bolt"></i> ${escapeHtml(elecText)}</span>
          <span class="meta-pill"><i class="fa-solid fa-key"></i> ${escapeHtml(indepText)}</span>
        </div>
        <div class="room-card-footer">
          <a href="/room-details.html?id=${encodeURIComponent(room._id)}" class="btn btn-primary btn-block btn-sm">
            <i class="fa-solid fa-eye"></i> View Details
          </a>
        </div>
      </div>
    </article>
  `;
}