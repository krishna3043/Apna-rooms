/* =========================================================
   Apna Rooms - Add / Edit Room with Interactive Map & Media
   ========================================================= */

let selectedPhotos = [];
let selectedVideo = null;
let thumbnailIndex = 0;
let map;
let marker;
let editingRoomId = null;

document.addEventListener('DOMContentLoaded', async () => {
  renderNavbar('owner');
  renderFooter();

  // Require Room Owner auth
  const user = await getCurrentUser();
  if (!user || user.role !== 'owner') {
    showToast('Only registered Room Owners can add or edit rooms.', 'warning');
    setTimeout(() => {
      window.location.href = '/owner-auth.html?mode=login';
    }, 700);
    return;
  }

  // Prefill owner name & phone
  document.getElementById('ownerName').value = user.fullName || '';
  document.getElementById('contactNumber').value = user.contactNumber || '';

  initInteractiveMap();
  initElectricityToggle();
  initMediaHandlers();

  const params = new URLSearchParams(window.location.search);
  editingRoomId = params.get('edit');
  if (editingRoomId) {
    document.getElementById('pageTitle').textContent = 'Edit Room Listing';
    document.getElementById('publishBtn').innerHTML = '<i class="fa-solid fa-floppy-disk"></i> Save Changes';
    await loadExistingRoom(editingRoomId);
  }

  document.getElementById('roomForm').addEventListener('submit', handlePublishSubmit);
});

function initInteractiveMap() {
  const defaultLat = 28.6139;
  const defaultLng = 77.209;
  map = L.map('pickerMap').setView([defaultLat, defaultLng], 12);

  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; OpenStreetMap contributors',
  }).addTo(map);

  marker = L.marker([defaultLat, defaultLng], { draggable: true }).addTo(map);
  updateCoords(defaultLat, defaultLng);

  map.on('click', (e) => {
    marker.setLatLng(e.latlng);
    updateCoords(e.latlng.lat, e.latlng.lng);
  });

  marker.on('dragend', () => {
    const pos = marker.getLatLng();
    updateCoords(pos.lat, pos.lng);
  });

  // Forward geocode via OpenStreetMap Nominatim
  document.getElementById('findOnMapBtn').addEventListener('click', async () => {
    const query = document.getElementById('mapSearchInput').value.trim();
    if (!query) return showToast('Enter an area or address to search on map.', 'warning');
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(query)}`
      );
      const results = await res.json();
      if (!results.length) {
        return showToast('Location not found. Click directly on the map instead.', 'warning');
      }
      const lat = parseFloat(results[0].lat);
      const lng = parseFloat(results[0].lon);
      map.setView([lat, lng], 15);
      marker.setLatLng([lat, lng]);
      updateCoords(lat, lng);
      showToast('Map pin moved! Adjust it precisely if needed.', 'success');
    } catch (e) {
      showToast('Could not search map right now. Click directly on the map.', 'error');
    }
  });

  // Browser Geolocation
  document.getElementById('useMyLocationBtn').addEventListener('click', () => {
    if (!navigator.geolocation) {
      return showToast('Geolocation is not supported in your browser.', 'warning');
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        map.setView([lat, lng], 16);
        marker.setLatLng([lat, lng]);
        updateCoords(lat, lng);
        showToast('Current location detected!', 'success');
      },
      () => showToast('Location permission denied. Please click on the map.', 'warning')
    );
  });
}

function updateCoords(lat, lng) {
  document.getElementById('latitude').value = Number(lat).toFixed(6);
  document.getElementById('longitude').value = Number(lng).toFixed(6);
  document.getElementById('latBadge').textContent = `Lat: ${Number(lat).toFixed(6)}`;
  document.getElementById('lngBadge').textContent = `Lng: ${Number(lng).toFixed(6)}`;
}

function initElectricityToggle() {
  const elecSelect = document.getElementById('electricityBill');
  const unitGroup = document.getElementById('electricityUnitGroup');

  function toggle() {
    unitGroup.style.display = elecSelect.value === 'Separate' ? 'flex' : 'none';
  }
  elecSelect.addEventListener('change', toggle);
  toggle();
}

function initMediaHandlers() {
  const photoInput = document.getElementById('photoInput');
  const videoInput = document.getElementById('videoInput');

  photoInput.addEventListener('change', () => {
    const incoming = Array.from(photoInput.files);
    for (const file of incoming) {
      if (selectedPhotos.length >= 10) {
        showToast('Maximum 10 photos allowed per room.', 'warning');
        break;
      }
      if (file.size > 5 * 1024 * 1024) {
        showToast(`"${file.name}" exceeds 5MB limit and was skipped.`, 'error');
        continue;
      }
      selectedPhotos.push(file);
    }
    photoInput.value = '';
    renderPhotoPreviews();
  });

  videoInput.addEventListener('change', () => {
    const file = videoInput.files[0];
    if (!file) return;
    if (file.size > 50 * 1024 * 1024) {
      showToast('Video exceeds 50MB limit.', 'error');
      videoInput.value = '';
      return;
    }
    selectedVideo = file;
    videoInput.value = '';
    renderVideoPreview();
  });
}

function renderPhotoPreviews() {
  const grid = document.getElementById('photoPreviewGrid');
  if (thumbnailIndex >= selectedPhotos.length) thumbnailIndex = 0;

  grid.innerHTML = selectedPhotos
    .map((file, idx) => {
      const objUrl = URL.createObjectURL(file);
      const isThumb = idx === thumbnailIndex;
      return `
        <div class="media-preview-item ${isThumb ? 'is-thumb' : ''}">
          <img src="${objUrl}" alt="Preview ${idx + 1}" />
          <div class="media-preview-actions">
            <button type="button" class="media-chip-btn thumb-btn ${isThumb ? 'active' : ''}" onclick="chooseThumb(${idx})">
              ${isThumb ? '★ Main' : 'Set Main'}
            </button>
            <button type="button" class="media-chip-btn remove-btn" onclick="removeSelectedPhoto(${idx})">
              <i class="fa-solid fa-xmark"></i>
            </button>
          </div>
        </div>
      `;
    })
    .join('');
}

window.chooseThumb = (idx) => {
  thumbnailIndex = idx;
  renderPhotoPreviews();
};

window.removeSelectedPhoto = (idx) => {
  selectedPhotos.splice(idx, 1);
  if (thumbnailIndex >= selectedPhotos.length) thumbnailIndex = 0;
  renderPhotoPreviews();
};

function renderVideoPreview() {
  const wrap = document.getElementById('videoPreviewWrap');
  if (!selectedVideo) {
    wrap.innerHTML = '';
    return;
  }
  const objUrl = URL.createObjectURL(selectedVideo);
  wrap.innerHTML = `
    <div class="video-preview-box">
      <video controls src="${objUrl}"></video>
    </div>
    <div style="margin-top:0.5rem;display:flex;align-items:center;gap:0.75rem;">
      <span style="font-size:0.85rem;color:var(--text-muted);">${escapeHtml(selectedVideo.name)}</span>
      <button type="button" class="btn btn-danger btn-sm" onclick="removeSelectedVideo()">
        <i class="fa-solid fa-trash"></i> Remove Video
      </button>
    </div>
  `;
}

window.removeSelectedVideo = () => {
  selectedVideo = null;
  renderVideoPreview();
};

async function loadExistingRoom(roomId) {
  try {
    const data = await apiFetch(`/api/rooms/${encodeURIComponent(roomId)}`);
    const room = data.room;
    document.getElementById('ownerName').value = room.ownerName || '';
    document.getElementById('contactNumber').value = room.contactNumber || '';
    document.getElementById('roomLocation').value = room.roomLocation || '';
    document.getElementById('city').value = room.city || '';
    document.getElementById('area').value = room.area || '';
    document.getElementById('address').value = room.address || '';
    document.getElementById('roomType').value = room.roomType || '';
  
    document.getElementById('monthlyRent').value = room.monthlyRent || '';
    document.getElementById('electricityBill').value = room.electricityBill || 'Included in Rent';
    document.getElementById('electricityPricePerUnit').value = room.electricityPricePerUnit || '';
    document.getElementById('electricityUnitGroup').style.display =
      room.electricityBill === 'Separate' ? 'flex' : 'none';
    document.getElementById('independentRoom').value = room.independentRoom || '';
    document.getElementById('attachedBathroom').value = room.attachedBathroom || '';
    document.getElementById('kitchen').value = room.kitchen || '';
    document.getElementById('furnishing').value = room.furnishing || '';
    document.getElementById('description').value = room.description || '';

    const lat = Number(room.latitude) || 28.6139;
    const lng = Number(room.longitude) || 77.209;
    map.setView([lat, lng], 15);
    marker.setLatLng([lat, lng]);
    updateCoords(lat, lng);

    const existingFac = room.facilities || [];
    const presetCheckboxes = Array.from(document.querySelectorAll('input[name="facilities"]'));
    const presetValues = presetCheckboxes.map((cb) => cb.value);
    presetCheckboxes.forEach((cb) => {
      cb.checked = existingFac.includes(cb.value);
    });
    const customFac = existingFac.filter((f) => !presetValues.includes(f));
    document.getElementById('customFacilities').value = customFac.join(', ');

    if (room.photos && room.photos.length) {
      const existingBox = document.getElementById('existingMediaNote');
      existingBox.style.display = 'block';
      existingBox.innerHTML = `<i class="fa-solid fa-images"></i> Currently uploaded: ${room.photos.length} photo(s)${
        room.video ? ' & 1 video' : ''
      }. Uploading new files below will add photos or replace the video.`;
    }
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function handlePublishSubmit(e) {
  e.preventDefault();
  const alertEl = document.getElementById('formAlert');
  alertEl.className = 'alert';

  const contact = document.getElementById('contactNumber').value.trim();
  if (!/^[6-9]\d{9}$/.test(contact)) {
    alertEl.textContent = 'Please enter a valid 10-digit Indian contact number.';
    alertEl.className = 'alert show alert-error';
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }

  const fd = new FormData();
  fd.append('ownerName', document.getElementById('ownerName').value.trim());
  fd.append('contactNumber', contact);
  fd.append('roomLocation', document.getElementById('roomLocation').value.trim());
  fd.append('city', document.getElementById('city').value.trim());
  fd.append('area', document.getElementById('area').value.trim());
  fd.append('address', document.getElementById('address').value.trim());
  fd.append('latitude', document.getElementById('latitude').value);
  fd.append('longitude', document.getElementById('longitude').value);
  fd.append('roomType', document.getElementById('roomType').value);

  fd.append('monthlyRent', document.getElementById('monthlyRent').value);

  // Optional fields
  fd.append('electricityBill', document.getElementById('electricityBill').value);
  fd.append('electricityPricePerUnit', document.getElementById('electricityPricePerUnit').value);
  fd.append('independentRoom', document.getElementById('independentRoom').value);
  fd.append('attachedBathroom', document.getElementById('attachedBathroom').value);
  fd.append('kitchen', document.getElementById('kitchen').value);
  fd.append('furnishing', document.getElementById('furnishing').value);
  fd.append('description', document.getElementById('description').value.trim());

  const checkedFacilities = Array.from(document.querySelectorAll('input[name="facilities"]:checked')).map(
    (cb) => cb.value
  );
  const customFacilities = document
    .getElementById('customFacilities')
    .value.split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  fd.append('facilities', JSON.stringify([...new Set([...checkedFacilities, ...customFacilities])]));

  fd.append('thumbnailIndex', String(thumbnailIndex));
  selectedPhotos.forEach((file) => fd.append('photos', file));
  if (selectedVideo) fd.append('video', selectedVideo);

  const btn = document.getElementById('publishBtn');
  btn.disabled = true;
  const oldHtml = btn.innerHTML;
  btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Publishing...';

  try {
    const url = editingRoomId ? `/api/rooms/${editingRoomId}` : '/api/rooms';
    const method = editingRoomId ? 'PUT' : 'POST';
    const data = await apiFetch(url, { method, body: fd });
    showToast(data.message, 'success');
    alertEl.textContent = data.message;
    alertEl.className = 'alert show alert-success';
    setTimeout(() => {
      window.location.href = '/owner-dashboard.html';
    }, 900);
  } catch (err) {
    alertEl.textContent = err.message;
    alertEl.className = 'alert show alert-error';
    showToast(err.message, 'error');
    btn.disabled = false;
    btn.innerHTML = oldHtml;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}