/* =========================================================
   Apna Rooms - Room Details Gallery, Video, Map & Contact
   ========================================================= */

document.addEventListener('DOMContentLoaded', async () => {
  renderNavbar('search');
  renderFooter();

  const loader = document.getElementById('detailsLoader');
  const content = document.getElementById('detailsContent');
  const params = new URLSearchParams(window.location.search);
  const roomId = params.get('id');

  if (!roomId) {
    loader.innerHTML = `<div class="empty-state"><h3>Missing Room ID</h3><a href="/search.html" class="btn btn-primary" style="margin-top:1rem;">Back to Search</a></div>`;
    return;
  }

  try {
    const data = await apiFetch(`/api/rooms/${encodeURIComponent(roomId)}`);
    const room = data.room;
    const isAuthenticated = data.isAuthenticated;

    document.title = `${room.roomType} in ${room.area}, ${room.city} | Apna Rooms`;

    const photos =
      room.photos && room.photos.length > 0
        ? room.photos.map((p) => p.url)
        : [room.thumbnailUrl || FALLBACK_ROOM_IMAGE];

    let activeIdx = 0;

    // Header
    document.getElementById('detailHeading').textContent = `${room.roomType} at ${room.roomLocation}`;
    document.getElementById('detailSubLocation').textContent = `${room.area}, ${room.city}`;
    document.getElementById('detailRent').textContent = formatINR(room.monthlyRent);

    const statusBadge = document.getElementById('detailStatusBadge');
    statusBadge.textContent = room.status;
    statusBadge.className = `badge ${room.status === 'Available' ? 'badge-available' : 'badge-rented'}`;

    // Photo Gallery
    const mainImg = document.getElementById('galleryMainImg');
    const thumbsWrap = document.getElementById('galleryThumbs');
    const prevBtn = document.getElementById('galleryPrev');
    const nextBtn = document.getElementById('galleryNext');

    function setPhoto(index) {
      activeIdx = (index + photos.length) % photos.length;
      mainImg.src = photos[activeIdx];
      document.querySelectorAll('.gallery-thumb').forEach((el, i) => {
        el.classList.toggle('active', i === activeIdx);
      });
    }

    mainImg.onerror = () => {
      mainImg.src = FALLBACK_ROOM_IMAGE;
    };

    thumbsWrap.innerHTML = photos
      .map(
        (url, i) => `
        <div class="gallery-thumb ${i === 0 ? 'active' : ''}" data-idx="${i}">
          <img src="${escapeHtml(url)}" alt="Photo ${i + 1}" onerror="this.onerror=null;this.src='${FALLBACK_ROOM_IMAGE}';" />
        </div>
      `
      )
      .join('');

    thumbsWrap.querySelectorAll('.gallery-thumb').forEach((thumb) => {
      thumb.addEventListener('click', () => setPhoto(Number(thumb.dataset.idx)));
    });

    if (photos.length > 1) {
      prevBtn.style.display = 'flex';
      nextBtn.style.display = 'flex';
      prevBtn.addEventListener('click', () => setPhoto(activeIdx - 1));
      nextBtn.addEventListener('click', () => setPhoto(activeIdx + 1));
    } else {
      prevBtn.style.display = 'none';
      nextBtn.style.display = 'none';
    }
    setPhoto(0);

    // Room Video Player
    const videoCard = document.getElementById('videoCard');
    if (room.video && room.video.url) {
      videoCard.style.display = 'block';
      document.getElementById('roomVideoPlayer').src = room.video.url;
    } else {
      videoCard.style.display = 'none';
    }

    // Specifications
    const electricityText =
      room.electricityBill === 'Separate'
        ? room.electricityPricePerUnit
          ? `Separate (₹${room.electricityPricePerUnit} / unit)`
          : 'Separate (Per Meter)'
        : 'Included in Rent';

    document.getElementById('specsGrid').innerHTML = `
      <div class="spec-item"><div class="spec-label">Room Type</div><div class="spec-value">${escapeHtml(room.roomType)}</div></div>
     
      <div class="spec-item"><div class="spec-label">Electricity Bill</div><div class="spec-value">${escapeHtml(electricityText)}</div></div>
      <div class="spec-item"><div class="spec-label">Independent Room</div><div class="spec-value">${escapeHtml(room.independentRoom || 'Not specified')}</div></div>
      <div class="spec-item"><div class="spec-label">Attached Bathroom</div><div class="spec-value">${escapeHtml(room.attachedBathroom || 'Not specified')}</div></div>
      <div class="spec-item"><div class="spec-label">Kitchen</div><div class="spec-value">${escapeHtml(room.kitchen || 'Not specified')}</div></div>
      <div class="spec-item"><div class="spec-label">Furnishing</div><div class="spec-value">${escapeHtml(room.furnishing || 'Not specified')}</div></div>
      <div class="spec-item"><div class="spec-label">Availability</div><div class="spec-value">${escapeHtml(room.status)}</div></div>
    `;

    document.getElementById('fullAddress').textContent = room.address;
    document.getElementById('roomDescription').textContent =
      room.description || 'No additional description provided by the owner.';

    // Facilities
    const facilitiesWrap = document.getElementById('facilitiesWrap');
    if (room.facilities && room.facilities.length > 0) {
      facilitiesWrap.innerHTML = room.facilities
        .map((f) => `<span class="facility-chip"><i class="fa-solid fa-check"></i> ${escapeHtml(f)}</span>`)
        .join('');
    } else {
      facilitiesWrap.innerHTML = `<span style="color:var(--text-muted);font-size:0.9rem;">No extra facilities listed.</span>`;
    }

    // Owner Contact (Strictly gated to logged-in users)
    document.getElementById('ownerNameDisplay').textContent = room.ownerName;
    const contactArea = document.getElementById('contactArea');
    const contactBtn = document.getElementById('contactOwnerBtn');
    const callBtn = document.getElementById('callOwnerBtn');
    const contactModal = document.getElementById('contactModal');
    const contactModalBody = document.getElementById('contactModalBody');

    if (isAuthenticated && room.contactNumber) {
      contactArea.innerHTML = `
        <div class="contact-info-box">
          <div style="font-weight:700;color:#11623d;margin-bottom:0.25rem;">
            <i class="fa-solid fa-unlock"></i> Verified Contact Details
          </div>
          <div><strong>Phone:</strong> +91 ${escapeHtml(room.contactNumber)}</div>
          ${room.ownerEmail ? `<div><strong>Email:</strong> ${escapeHtml(room.ownerEmail)}</div>` : ''}
        </div>
      `;
      callBtn.href = `tel:+91${room.contactNumber}`;
      contactBtn.addEventListener('click', () => {
        contactModalBody.innerHTML = `
          <p style="margin-bottom:0.75rem;">You can directly reach out to the room owner for a visit or booking details:</p>
          <div class="spec-item" style="margin-bottom:0.65rem;">
            <div class="spec-label">Owner Name</div>
            <div class="spec-value">${escapeHtml(room.ownerName)}</div>
          </div>
          <div class="spec-item" style="margin-bottom:0.65rem;">
            <div class="spec-label">Mobile Number</div>
            <div class="spec-value">+91 ${escapeHtml(room.contactNumber)}</div>
          </div>
          ${
            room.ownerEmail
              ? `<div class="spec-item"><div class="spec-label">Email Address</div><div class="spec-value">${escapeHtml(room.ownerEmail)}</div></div>`
              : ''
          }
          <div style="margin-top:1.1rem;display:flex;gap:0.65rem;flex-wrap:wrap;">
            <a href="tel:+91${encodeURIComponent(room.contactNumber)}" class="btn btn-accent">
              <i class="fa-solid fa-phone"></i> Call Now
            </a>
            <button type="button" class="btn btn-outline" id="copyPhoneBtn">
              <i class="fa-solid fa-copy"></i> Copy Number
            </button>
          </div>
        `;
        contactModal.classList.add('open');
        document.getElementById('copyPhoneBtn').addEventListener('click', () => {
          navigator.clipboard?.writeText(room.contactNumber);
          showToast('Phone number copied!', 'success');
        });
      });
    } else {
      const loginUrl = `/seeker-auth.html?mode=login&next=${encodeURIComponent(window.location.pathname + window.location.search)}`;
      contactArea.innerHTML = `
        <div class="contact-locked-box">
          <i class="fa-solid fa-lock"></i> <strong>Contact details are hidden.</strong>
          Please log in to view the owner's phone number and call directly.
        </div>
      `;
      contactBtn.innerHTML = '<i class="fa-solid fa-right-to-bracket"></i> Login to Contact Owner';
      contactBtn.addEventListener('click', () => {
        window.location.href = loginUrl;
      });
      callBtn.href = loginUrl;
      callBtn.innerHTML = '<i class="fa-solid fa-lock"></i> Login to Call Owner';
    }

    document.getElementById('closeContactModal').addEventListener('click', () => {
      contactModal.classList.remove('open');
    });

    // Show content before initializing Leaflet so tiles size correctly
    loader.style.display = 'none';
    content.style.display = 'block';

    // Initialize Leaflet Map
    const lat = Number(room.latitude) || 28.6139;
    const lng = Number(room.longitude) || 77.209;
    const map = L.map('detailsMap').setView([lat, lng], 15);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);
    L.marker([lat, lng])
      .addTo(map)
      .bindPopup(`<strong>${escapeHtml(room.roomType)}</strong><br>${escapeHtml(room.area)}, ${escapeHtml(room.city)}`)
      .openPopup();
    setTimeout(() => map.invalidateSize(), 200);
  } catch (err) {
    loader.innerHTML = `
      <div class="empty-state">
        <i class="fa-solid fa-triangle-exclamation"></i>
        <h3>Unable to load room details</h3>
        <p style="color:var(--text-muted);margin:0.5rem 0 1rem;">${escapeHtml(err.message)}</p>
        <a href="/search.html" class="btn btn-primary">Back to Search</a>
      </div>
    `;
  }
});