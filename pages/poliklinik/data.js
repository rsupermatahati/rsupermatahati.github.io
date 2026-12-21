async function initPoli() {
  const mainContainer = document.getElementById("all-poli-container");
  if (!mainContainer) return; // Guard clause jika elemen tidak ada di halaman

  const WEB_APP_URL = "https://script.google.com/macros/s/AKfycbxF4EsRS-DwlN6BVxjkFZCBdokBvRH_3neDZ_RZ_dvimeRRv3x4VOShAFVPv9JU3H4e6w/exec";
  
  // Konfigurasi Cache
  const CACHE_KEY = "poli_data_cache";
  const CACHE_TIME_KEY = "poli_data_timestamp";
  const CACHE_DURATION = 5 * 60 * 1000; // Durasi cache: 5 Menit (dalam milidetik)

  // 1. CEK CACHE LOKAL
  const cachedData = localStorage.getItem(CACHE_KEY);
  const cachedTime = localStorage.getItem(CACHE_TIME_KEY);
  const isCacheValid = cachedTime && (Date.now() - parseInt(cachedTime, 10) < CACHE_DURATION);

  if (cachedData && isCacheValid) {
    // Jika cache masih valid, langsung render tanpa fetch!
    renderPoli(JSON.parse(cachedData), mainContainer);
    return;
  }

  // 2. JIKA CACHE TIDAK ADA / EXPIRED, FETCH DARI API
  try {
    const response = await fetch(WEB_APP_URL);
    if (!response.ok) {
      throw new Error(`Gagal mengambil data: ${response.status}`);
    }

    const rawData = await response.json();

    // Simpan hasil fetch baru ke LocalStorage
    localStorage.setItem(CACHE_KEY, JSON.stringify(rawData));
    localStorage.setItem(CACHE_TIME_KEY, Date.now().toString());

    // Render ke halaman
    renderPoli(rawData, mainContainer);

  } catch (error) {
    console.error(error);
    
    // Jika fetch gagal tetapi ada cache lama, gunakan cache lama sebagai fallback
    if (cachedData) {
      renderPoli(JSON.parse(cachedData), mainContainer);
    } else {
      mainContainer.innerHTML = `<p class="text-danger text-center">Gagal memuat data poliklinik dan dokter.</p>`;
    }
  }
}

// Helper: ambil nama dokter tanpa gelar depan/belakang untuk parameter pencarian jadwal.
// Contoh: "dr. I.G.K Darmita, Sp. PD" -> "I.G.K Darmita"
function getDoctorSearchName(nama) {
  const tanpaGelarDepan = String(nama || "").replace(/^\s*(?:drg?|Ns|Bdn|Apt)\.?\s+/i, "");
  return tanpaGelarDepan.split(",")[0].trim();
}

// Helper Function: Khusus untuk memproses & merender data menjadi HTML
function renderPoli(rawData, mainContainer) {
  // Grouping data datar berdasarkan kolom 'poli'
  const poliMap = {};

  rawData.forEach(item => {
    const namaPoli = item.poli; 
    if (!namaPoli) return;

    if (!poliMap[namaPoli]) {
      poliMap[namaPoli] = {
        nama: namaPoli,
        deskripsi: item.deskripsi || "",
        dokter: []
      };
    }

    if (item.nama_dokter) {
      poliMap[namaPoli].dokter.push({
        nama: item.nama_dokter,
        spesialis: item.spesialis || "",
        foto: item.foto || "/assets/images/image-placeholder.svg"
      });
    }
  });

  let navTabsHTML = "";
  let tabPanesHTML = "";

  // Loop Mengubah Data Grouping Menjadi Tab Vertikal & Kartu Dokter Bootstrap
  Object.values(poliMap).forEach((poli, index) => {
    const tabId = `poli-tab-${index}`;
    const paneId = `poli-pane-${index}`;
    const isActive = index === 0;
    const activeButtonClass = isActive ? " active" : "";
    const activePaneClass = isActive ? " active" : "";
    const ariaSelected = isActive ? "true" : "false";

    navTabsHTML += `
      <button class="nav-link${activeButtonClass} text-start px-3 border rounded-pill"
        id="${tabId}"
        data-bs-toggle="pill"
        data-bs-target="#${paneId}"
        type="button"
        role="tab"
        aria-controls="${paneId}"
        aria-selected="${ariaSelected}">
        ${escapeHtml(poli.nama)}
      </button>
    `;

    let doctorCardsHTML = "";

    poli.dokter.forEach((dokter) => {
      doctorCardsHTML += `
        <div class="col">
          <a href="/pages/jadwal-dokter/?dokter=${encodeURIComponent(getDoctorSearchName(dokter.nama))}" class="text-decoration-none text-body">
            <div class="card h-100 border rounded-4 bg-body-tertiary">
              <img src="${safeUrl(dokter.foto, '/assets/images/image-placeholder.svg')}" 
                  loading="lazy" 
                  decoding="async" 
                  onerror="this.onerror=null; this.src='/assets/images/image-placeholder.svg';" 
                  class="card-img-top rounded-top-4" 
                  alt="${escapeHtml(dokter.nama)}" 
                  style="width: 100%; aspect-ratio: 3/4; object-fit: cover; object-position: top center;">
              <div class="card-body text-center">
                <h3 class="h6 card-title">${escapeHtml(dokter.nama)}</h3>
                <p class="card-text text-muted mb-0">${escapeHtml(dokter.spesialis)}</p>
              </div>
            </div>
          </a>
        </div>
      `;
    });

    tabPanesHTML += `
      <div class="tab-pane${activePaneClass}"
        id="${paneId}"
        role="tabpanel"
        aria-labelledby="${tabId}"
        tabindex="0">
        <div class="border-bottom mb-3 pb-2">
          <h2 class="h5 text-body mb-1">${escapeHtml(poli.nama)}</h2>
          <p class="h6 text-muted small mb-0">${escapeHtml(poli.deskripsi)}</p>
        </div>
        <div class="row row-cols-2 row-cols-lg-3 row-cols-xl-4 g-3">
          ${doctorCardsHTML}
        </div>
      </div>
    `;
  });

  const masterHTML = `
    <div class="row g-3 g-lg-4">
      <div class="col-12 col-lg-3 col-xxl-2">
        <div class="nav flex-row flex-lg-column nav-pills gap-2 poli-tabs"
          id="poli-tab"
          role="tablist"
          aria-orientation="vertical">
          ${navTabsHTML}
        </div>
      </div>
      <div class="col-12 col-lg-9 col-xxl-10">
        <div class="tab-content" id="poli-tab-content">
          ${tabPanesHTML}
        </div>
      </div>
    </div>
  `;

  // Masukkan ke dalam DOM
  mainContainer.innerHTML = masterHTML;
}