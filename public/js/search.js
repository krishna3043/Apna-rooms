/* =========================================================
   Apna Rooms - Room Search, Filters, Sorting & Explore More
   ========================================================= */

document.addEventListener('DOMContentLoaded', () => {
  renderNavbar('search');
  renderFooter();

  const filterSidebar = document.getElementById('filterSidebar');
  const mobileFilterBtn = document.getElementById('mobileFilterBtn');
  const searchInput = document.getElementById('searchInput');
  const filterCity = document.getElementById('filterCity');
  const filterArea = document.getElementById('filterArea');
  const minRent = document.getElementById('minRent');
  const maxRent = document.getElementById('maxRent');
  const priceSlider = document.getElementById('priceSlider');
  const sliderValueLabel = document.getElementById('sliderValueLabel');
  const filterRoomType = document.getElementById('filterRoomType');
  const filterElectricity = document.getElementById('filterElectricity');
  const filterIndependent = document.getElementById('filterIndependent');
  const filterBathroom = document.getElementById('filterBathroom');
  const filterFurnishing = document.getElementById('filterFurnishing');
  const sortSelect = document.getElementById('sortSelect');
  const applyFiltersBtn = document.getElementById('applyFiltersBtn');
  const clearFiltersBtn = document.getElementById('clearFiltersBtn');
  const topSearchBtn = document.getElementById('topSearchBtn');

  const roomsGrid = document.getElementById('roomsGrid');
  const exploreGrid = document.getElementById('exploreGrid');
  const resultsCount = document.getElementById('resultsCount');
  const noMatchBanner = document.getElementById('noMatchBanner');
  const loaderWrap = document.getElementById('searchLoader');
  const cityList = document.getElementById('cityDatalist');
  const areaList = document.getElementById('areaDatalist');

  mobileFilterBtn.addEventListener('click', () => {
    filterSidebar.classList.toggle('open');
  });

  // Keep price range slider & maxRent synced
  priceSlider.addEventListener('input', () => {
    maxRent.value = priceSlider.value;
    sliderValueLabel.textContent = formatINR(priceSlider.value);
  });

  maxRent.addEventListener('input', () => {
    const val = Number(maxRent.value) || 60000;
    priceSlider.value = Math.min(60000, Math.max(2000, val));
    sliderValueLabel.textContent = formatINR(priceSlider.value);
  });

  // Hydrate initial filters from URL query params
  const params = new URLSearchParams(window.location.search);
  if (params.get('search')) searchInput.value = params.get('search');
  if (params.get('location')) searchInput.value = params.get('location');
  if (params.get('city')) filterCity.value = params.get('city');
  if (params.get('area')) filterArea.value = params.get('area');
  if (params.get('roomType')) filterRoomType.value = params.get('roomType');
  if (params.get('minRent')) minRent.value = params.get('minRent');
  if (params.get('maxRent')) {
    maxRent.value = params.get('maxRent');
    priceSlider.value = params.get('maxRent');
    sliderValueLabel.textContent = formatINR(params.get('maxRent'));
  }

  function buildQueryParams() {
    const q = new URLSearchParams();
    if (searchInput.value.trim()) q.set('search', searchInput.value.trim());
    if (filterCity.value.trim()) q.set('city', filterCity.value.trim());
    if (filterArea.value.trim()) q.set('area', filterArea.value.trim());
    if (minRent.value.trim()) q.set('minRent', minRent.value.trim());
    if (maxRent.value.trim()) q.set('maxRent', maxRent.value.trim());
    if (filterRoomType.value) q.set('roomType', filterRoomType.value);
    if (filterElectricity.value) q.set('electricity', filterElectricity.value);
    if (filterIndependent.value) q.set('independent', filterIndependent.value);
    if (filterBathroom.value) q.set('attachedBathroom', filterBathroom.value);
    if (filterFurnishing.value) q.set('furnishing', filterFurnishing.value);
    if (sortSelect.value) q.set('sort', sortSelect.value);
    return q;
  }

  async function fetchRooms() {
    loaderWrap.style.display = 'flex';
    roomsGrid.innerHTML = '';
    noMatchBanner.style.display = 'none';

    try {
      const q = buildQueryParams();
      const data = await apiFetch(`/api/rooms?${q.toString()}`);

      // Populate datalist suggestions
      if (data.meta) {
        cityList.innerHTML = (data.meta.cities || [])
          .map((c) => `<option value="${escapeHtml(c)}">`)
          .join('');
        areaList.innerHTML = (data.meta.areas || [])
          .map((a) => `<option value="${escapeHtml(a)}">`)
          .join('');
      }

      if (!data.exactMatch && data.message) {
        noMatchBanner.innerHTML = `<i class="fa-solid fa-circle-info"></i> ${escapeHtml(data.message)}`;
        noMatchBanner.style.display = 'flex';
      }

      resultsCount.textContent = `${data.total} available room${data.total === 1 ? '' : 's'}`;

      if (!data.rooms || data.rooms.length === 0) {
        roomsGrid.innerHTML = `
          <div class="empty-state" style="grid-column:1/-1;">
            <i class="fa-solid fa-house-circle-xmark"></i>
            <h3>No available rooms listed right now</h3>
            <p style="color:var(--text-muted);margin-top:0.4rem;">Check back soon or list your own property on Apna Rooms.</p>
          </div>
        `;
      } else {
        roomsGrid.innerHTML = data.rooms.map(buildRoomCardHtml).join('');
      }

      // Explore More Rooms section
      if (data.exploreMore && data.exploreMore.length > 0) {
        exploreGrid.innerHTML = data.exploreMore.map(buildRoomCardHtml).join('');
      } else {
        exploreGrid.innerHTML = '';
      }
    } catch (err) {
      showToast(err.message || 'Failed to load rooms.', 'error');
      roomsGrid.innerHTML = `<div class="empty-state" style="grid-column:1/-1;"><p>${escapeHtml(err.message)}</p></div>`;
    } finally {
      loaderWrap.style.display = 'none';
    }
  }

  function clearAllFilters() {
    searchInput.value = '';
    filterCity.value = '';
    filterArea.value = '';
    minRent.value = '';
    maxRent.value = '';
    priceSlider.value = 60000;
    sliderValueLabel.textContent = formatINR(60000);
    filterRoomType.value = '';
    filterElectricity.value = '';
    filterIndependent.value = '';
    filterBathroom.value = '';
    filterFurnishing.value = '';
    sortSelect.value = 'newest';
    window.history.replaceState({}, '', '/search.html');
    fetchRooms();
    showToast('All filters cleared.', 'info');
  }

  applyFiltersBtn.addEventListener('click', () => {
    filterSidebar.classList.remove('open');
    fetchRooms();
  });
  topSearchBtn.addEventListener('click', fetchRooms);
  clearFiltersBtn.addEventListener('click', clearAllFilters);
  sortSelect.addEventListener('change', fetchRooms);
  searchInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      fetchRooms();
    }
  });

  fetchRooms();
});