/* =========================================================
   Apna Rooms - Protected Room Owner Dashboard
   ========================================================= */

let ownerRooms = [];
let activeRoomId = null;
let locMap = null;
let locMarker = null;

document.addEventListener('DOMContentLoaded', async () => {
  renderNavbar('owner');

  // Protect dashboard from unauthorized access
  const user = await getCurrentUser();
  if (!user || user.role !== 'owner') {
    showToast('Please log in as a Room Owner to access the dashboard.', 'warning');
    setTimeout(() => {
      window.location.href = '/owner-auth.html?mode=login';
    }, 600);
    return;
  }

  document.getElementById('sidebarOwnerName').textContent = user.fullName;
  document.getElementById('sidebarOwnerEmail').textContent = user.email;
  document.getElementById('sidebarLogoutBtn').addEventListener('click', () => logoutUser('/index.html'));

  // Sidebar view filter buttons
  document.querySelectorAll('[data-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-filter]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      renderOwnerRooms(btn.dataset.filter);
    });
  });

  setupModals();
  await loadMyRooms();
});

async function loadMyRooms() {
  const loader = document.getElementById('dashboardLoader');
  const grid = document.getElementById('ownerRoomsGrid');
  loader.style.display = 'flex';
  grid.innerHTML = '';

  try {
    const data = await apiFetch('/api/rooms/owner/my-rooms');
    ownerRooms = data.rooms || [];
    document.getElementById('statTotal').textContent = data.stats.total;
    document.getElementById('statAvailable').textContent = data.stats.available;
    document.getElementById('statRented').textContent = data.stats.rented;
    renderOwnerRooms('all');
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    loader.style.display = 'none';
  }
}

function renderOwnerRooms(filter) {
  const grid = document.getElementById('ownerRoomsGrid');
  let list = ownerRooms;
  if (filter === 'Available') list = ownerRooms.filter((r) => r.status === 'Available');
  if (filter === 'Rented') list = ownerRooms.filter((r) => r.status === 'Rented');

  if (!list.length) {
    grid.innerHTML = `
      <div class="empty-state" style="grid-column:1/-1;">
        <i class="fa-solid fa-building-circle-plus"></i>
        <h3>No rooms found in this view</h3>
        <p style="color:var(--text-muted);margin:0.4rem 0 1rem;">Add your first room listing to start receiving inquiries.</p>
        <a href="/add-room.html" class="btn btn-accent"><i class="fa-solid fa-plus"></i> Add New Room</a>
      </div>
    `;
    return;
  }

  grid.innerHTML = list
    .map((room) => {
      const thumb = room.thumbnailUrl || (room.photos && room.photos[0] ? room.photos[0].url : '') || FALLBACK_ROOM_IMAGE;
      const isAvailable = room.status === 'Available';
      return `
        <article class="room-card">
          <div class="room-card-img-wrap">
            <img src="${escapeHtml(thumb)}" alt="${escapeHtml(room.roomType)}"
                 onerror="this.onerror=null;this.src='${FALLBACK_ROOM_IMAGE}';" />
            <div class="badge-row">
              <span class="badge badge-blue">${escapeHtml(room.roomType)}</span>
              <span class="badge ${isAvailable ? 'badge-available' : 'badge-rented'}">${escapeHtml(room.status)}</span>
            </div>
          </div>
          <div class="room-card-body">
            <div class="room-price">${formatINR(room.monthlyRent)} <span>/ month</span></div>
            <div class="room-title">${escapeHtml(room.roomType)} at ${escapeHtml(room.roomLocation)}</div>
            <div class="room-location"><i class="fa-solid fa-location-dot" style="color:var(--accent);"></i> ${escapeHtml(room.area)}, ${escapeHtml(room.city)}</div>
            <div class="room-meta-pills">
           
              <span class="meta-pill"><i class="fa-solid fa-images"></i> ${(room.photos || []).length} photos</span>
              ${room.video ? `<span class="meta-pill"><i class="fa-solid fa-video"></i> Video</span>` : ''}
            </div>
            <div class="owner-room-actions">
              <a href="/add-room.html?edit=${encodeURIComponent(room._id)}" class="btn btn-primary btn-sm">
                <i class="fa-solid fa-pen"></i> Edit
              </a>
              <button class="btn btn-outline btn-sm" onclick="openRentModal('${room._id}')">
                <i class="fa-solid fa-indian-rupee-sign"></i> Rent
              </button>
              <button class="btn btn-outline btn-sm" onclick="openLocationModal('${room._id}')">
                <i class="fa-solid fa-map-pin"></i> Location
              </button>
              <button class="btn btn-outline btn-sm" onclick="openMediaModal('${room._id}')">
                <i class="fa-solid fa-photo-film"></i> Media
              </button>
              <button class="btn ${isAvailable ? 'btn-accent' : 'btn-success'} btn-sm"
                      onclick="toggleRoomStatus('${room._id}', '${isAvailable ? 'Rented' : 'Available'}')">
                <i class="fa-solid ${isAvailable ? 'fa-handshake' : 'fa-circle-check'}"></i>
                ${isAvailable ? 'Mark Rented' : 'Mark Available'}
              </button>
              <button class="btn btn-danger btn-sm" onclick="openDeleteModal('${room._id}')">
                <i class="fa-solid fa-trash"></i> Delete
              </button>
            </div>
          </div>
        </article>
      `;
    })
    .join('');
}

function setupModals() {
  document.querySelectorAll('[data-close-modal]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.getElementById(btn.dataset.closeModal).classList.remove('open');
    });
  });

  // Update Rent submit
  document.getElementById('rentForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const newRent = document.getElementById('quickRentInput').value;
    try {
      const data = await apiFetch(`/api/rooms/${activeRoomId}/rent`, {
        method: 'PATCH',
        body: JSON.stringify({ monthlyRent: Number(newRent) }),
      });
      showToast(data.message, 'success');
      document.getElementById('rentModal').classList.remove('open');
      await loadMyRooms();
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  // Update Location submit
  document.getElementById('locationForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = {
      roomLocation: document.getElementById('locRoomLocation').value.trim(),
      city: document.getElementById('locCity').value.trim(),
      area: document.getElementById('locArea').value.trim(),
      address: document.getElementById('locAddress').value.trim(),
      latitude: Number(document.getElementById('locLat').value),
      longitude: Number(document.getElementById('locLng').value),
    };
    try {
      const data = await apiFetch(`/api/rooms/${activeRoomId}/location`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
      showToast(data.message, 'success');
      document.getElementById('locationModal').classList.remove('open');
      await loadMyRooms();
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  // Confirm Delete
  document.getElementById('confirmDeleteBtn').addEventListener('click', async () => {
    try {
      const data = await apiFetch(`/api/rooms/${activeRoomId}`, { method: 'DELETE' });
      showToast(data.message, 'success');
      document.getElementById('deleteModal').classList.remove('open');
      await loadMyRooms();
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  // Upload new Media in modal
  document.getElementById('mediaUploadForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const photoInput = document.getElementById('modalPhotoInput');
    const videoInput = document.getElementById('modalVideoInput');
    if (!photoInput.files.length && !videoInput.files.length) {
      return showToast('Select at least one photo or video to upload.', 'warning');
    }
    const fd = new FormData();
    Array.from(photoInput.files).forEach((f) => fd.append('photos', f));
    if (videoInput.files[0]) fd.append('video', videoInput.files[0]);

    try {
      const data = await apiFetch(`/api/rooms/${activeRoomId}`, { method: 'PUT', body: fd });
      showToast('Media updated successfully!', 'success');
      photoInput.value = '';
      videoInput.value = '';
      await loadMyRooms();
      renderModalMediaList(data.room);
    } catch (err) {
      showToast(err.message, 'error');
    }
  });
}

window.openRentModal = (roomId) => {
  const room = ownerRooms.find((r) => r._id === roomId);
  if (!room) return;
  activeRoomId = roomId;
  document.getElementById('quickRentInput').value = room.monthlyRent;
  document.getElementById('rentModal').classList.add('open');
};

window.openLocationModal = (roomId) => {
  const room = ownerRooms.find((r) => r._id === roomId);
  if (!room) return;
  activeRoomId = roomId;
  document.getElementById('locRoomLocation').value = room.roomLocation;
  document.getElementById('locCity').value = room.city;
  document.getElementById('locArea').value = room.area;
  document.getElementById('locAddress').value = room.address;
  const lat = Number(room.latitude) || 28.6139;
  const lng = Number(room.longitude) || 77.209;
  document.getElementById('locLat').value = lat.toFixed(6);
  document.getElementById('locLng').value = lng.toFixed(6);

  document.getElementById('locationModal').classList.add('open');
  setTimeout(() => {
    if (!locMap) {
      locMap = L.map('modalLocMap').setView([lat, lng], 14);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; OpenStreetMap',
      }).addTo(locMap);
      locMarker = L.marker([lat, lng], { draggable: true }).addTo(locMap);
      locMarker.on('dragend', () => {
        const p = locMarker.getLatLng();
        document.getElementById('locLat').value = p.lat.toFixed(6);
        document.getElementById('locLng').value = p.lng.toFixed(6);
      });
      locMap.on('click', (ev) => {
        locMarker.setLatLng(ev.latlng);
        document.getElementById('locLat').value = ev.latlng.lat.toFixed(6);
        document.getElementById('locLng').value = ev.latlng.lng.toFixed(6);
      });
    } else {
      locMap.setView([lat, lng], 14);
      locMarker.setLatLng([lat, lng]);
    }
    locMap.invalidateSize();
  }, 200);
};

window.openMediaModal = (roomId) => {
  const room = ownerRooms.find((r) => r._id === roomId);
  if (!room) return;
  activeRoomId = roomId;
  renderModalMediaList(room);
  document.getElementById('mediaModal').classList.add('open');
};

function renderModalMediaList(room) {
  const wrap = document.getElementById('existingMediaList');
  const photos = room.photos || [];
  let html = '';
  if (photos.length) {
    html += `<div class="media-preview-grid">`;
    html += photos
      .map(
        (p) => `
      <div class="media-preview-item ${p.isThumbnail ? 'is-thumb' : ''}">
        <img src="${escapeHtml(p.url)}" alt="Photo" onerror="this.onerror=null;this.src='${FALLBACK_ROOM_IMAGE}';" />
        <div class="media-preview-actions">
          <button type="button" class="media-chip-btn thumb-btn ${p.isThumbnail ? 'active' : ''}"
                  onclick="setRoomThumbnail('${room._id}', '${p._id}')">
            ${p.isThumbnail ? 'Main' : 'Set Main'}
          </button>
          <button type="button" class="media-chip-btn remove-btn"
                  onclick="deleteRoomMedia('${room._id}', '${p._id}')">
            <i class="fa-solid fa-trash"></i>
          </button>
        </div>
      </div>
    `
      )
      .join('');
    html += `</div>`;
  } else {
    html += `<p style="color:var(--text-muted);font-size:0.9rem;">No photos uploaded yet.</p>`;
  }

  if (room.video && room.video.url) {
    html += `
      <div class="video-preview-box" style="margin-top:1rem;">
        <video controls src="${escapeHtml(room.video.url)}"></video>
      </div>
      <button type="button" class="btn btn-danger btn-sm" style="margin-top:0.5rem;"
              onclick="deleteRoomMedia('${room._id}', '${room.video._id}')">
        <i class="fa-solid fa-trash"></i> Remove Video
      </button>
    `;
  }
  wrap.innerHTML = html;
}

window.setRoomThumbnail = async (roomId, mediaId) => {
  try {
    const data = await apiFetch(`/api/rooms/${roomId}/thumbnail/${mediaId}`, { method: 'PATCH' });
    showToast(data.message, 'success');
    renderModalMediaList(data.room);
    await loadMyRooms();
  } catch (err) {
    showToast(err.message, 'error');
  }
};

window.deleteRoomMedia = async (roomId, mediaId) => {
  try {
    const data = await apiFetch(`/api/rooms/${roomId}/media/${mediaId}`, { method: 'DELETE' });
    showToast(data.message, 'success');
    renderModalMediaList(data.room);
    await loadMyRooms();
  } catch (err) {
    showToast(err.message, 'error');
  }
};

window.toggleRoomStatus = async (roomId, nextStatus) => {
  try {
    const data = await apiFetch(`/api/rooms/${roomId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status: nextStatus }),
    });
    showToast(data.message, 'success');
    await loadMyRooms();
  } catch (err) {
    showToast(err.message, 'error');
  }
};

window.openDeleteModal = (roomId) => {
  activeRoomId = roomId;
  document.getElementById('deleteModal').classList.add('open');
};