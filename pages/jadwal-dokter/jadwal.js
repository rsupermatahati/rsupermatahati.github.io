// GANTI DENGAN URL WEB APP APPS SCRIPT ANDA (akhiran /exec)
var JADWAL_API_URL = "https://script.google.com/macros/s/AKfycbwIgb3EZmhmZImAJd4hJWx-HdYY5tCdccongX71tg2M4ppw-4yrD9OBNcBIhMjtvhw/exec";
var JADWAL_CACHE_KEY = "jadwal_data_cache";
var JADWAL_CACHE_TIME_KEY = "jadwal_data_timestamp";
var JADWAL_CACHE_TTL = 5 * 60 * 1000; // 5 menit dalam milidetik

// Helper: baca cache jadwal dari localStorage (data + status validitas)
function readCachedJadwal() {
    try {
        var cachedData = localStorage.getItem(JADWAL_CACHE_KEY);
        if (!cachedData) return { data: null, valid: false };

        var data = JSON.parse(cachedData);
        if (!Array.isArray(data)) return { data: null, valid: false };

        var cachedTime = parseInt(localStorage.getItem(JADWAL_CACHE_TIME_KEY), 10);
        var isCacheValid = !!cachedTime && (Date.now() - cachedTime) < JADWAL_CACHE_TTL;

        return { data: data, valid: isCacheValid };
    } catch (e) {
        return { data: null, valid: false };
    }
}

// Helper: simpan jadwal + timestamp ke localStorage
function setCachedJadwal(data) {
    try {
        localStorage.setItem(JADWAL_CACHE_KEY, JSON.stringify(data));
        localStorage.setItem(JADWAL_CACHE_TIME_KEY, Date.now().toString());
    } catch (e) {
        // Abaikan jika localStorage penuh atau tidak tersedia
    }
}

function initJadwalDokter() {
    var container = document.getElementById("jadwalGroupedContainer");
    if (!container) return;

    var DAYS = ["senin", "selasa", "rabu", "kamis", "jumat", "sabtu", "minggu"];
    var ALL_DATA = [];

    var searchEl = document.getElementById("searchInput");
    var poliEl = document.getElementById("poliSelect");
    var hariEl = document.getElementById("hariSelect");
    var resetEl = document.getElementById("resetBtn");

    // 1. Ambil parameter ?dokter=... dari URL dan isi ke search box
    var urlParams = new URLSearchParams(window.location.search);
    var dokterParam = urlParams.get("dokter");
    if (dokterParam && searchEl) {
        searchEl.value = dokterParam;
    }

    tampilkanHariIni();

    if (searchEl) searchEl.addEventListener("input", renderGroupedJadwal);
    if (poliEl) poliEl.addEventListener("change", renderGroupedJadwal);
    if (hariEl) hariEl.addEventListener("change", renderGroupedJadwal);
    if (resetEl) {
        resetEl.addEventListener("click", function () {
            if (searchEl) searchEl.value = "";
            if (poliEl) poliEl.value = "";
            if (hariEl) hariEl.value = "";

            // 2. Opsional: Hapus query ?dokter= dari address bar saat di-reset
            if (window.location.search) {
                window.history.replaceState({}, document.title, window.location.pathname);
            }

            renderGroupedJadwal();
        });
    }

    loadJadwal();

    async function loadJadwal() {
        // 1. Cek cache lokal (localStorage + timestamp), sama seperti halaman poliklinik
        var cached = readCachedJadwal();

        if (cached.data && cached.valid) {
            ALL_DATA = cached.data;
            populatePoliDropdown(ALL_DATA);
            renderGroupedJadwal();
            return;
        }

        // 2. Fetch ke API jika cache kosong atau sudah expired
        try {
            var res = await fetch(JADWAL_API_URL);
            if (!res.ok) throw new Error("HTTP " + res.status);

            var json = await res.json();
            if (json.status !== "success") {
                throw new Error(json.message || "Gagal memuat data.");
            }

            ALL_DATA = Array.isArray(json.data) ? json.data : [];

            // 3. Simpan hasil fetch ke cache
            setCachedJadwal(ALL_DATA);

            populatePoliDropdown(ALL_DATA);
            renderGroupedJadwal();
        } catch (err) {
            // Fallback ke cache lama (walau sudah expired) jika fetch gagal
            if (cached.data) {
                ALL_DATA = cached.data;
                populatePoliDropdown(ALL_DATA);
                renderGroupedJadwal();
                return;
            }

            var errBox = document.getElementById("errorBox");
            if (errBox) {
                errBox.classList.remove("d-none");
                errBox.textContent = "Gagal memuat jadwal: " + (err && err.message ? err.message : err);
            }

            container.innerHTML =
                '<div class="card border-0 shadow-sm"><div class="card-body text-center py-4 text-body-secondary">Tidak dapat menampilkan jadwal.</div></div>';

            var countInfo = document.getElementById("countInfo");
            if (countInfo) countInfo.textContent = "0 dokter ditampilkan";
        }
    }

    function tampilkanHariIni() {
        var todayEl = document.getElementById("todayInfo");
        if (!todayEl) return;

        var now = new Date();
        var namaHari = ["minggu", "senin", "selasa", "rabu", "kamis", "jumat", "sabtu"];
        var hariIni = namaHari[now.getDay()];

        var tanggalLengkap = now.toLocaleDateString("id-ID", {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric"
        });

        todayEl.innerHTML =
            'Hari ini: <span>' + escapeHtml(tanggalLengkap) + "</span>";
    }

    function populatePoliDropdown(data) {
        if (!poliEl) return;
        poliEl.innerHTML = '<option value="">Semua Poliklinik</option>';

        var poliSet = {};
        data.forEach(function (item) {
            var namaPoli = (item.poli || "Tanpa Poliklinik").trim();
            poliSet[namaPoli] = true;
        });

        Object.keys(poliSet).sort().forEach(function (poli) {
            var opt = document.createElement("option");
            opt.value = poli;
            opt.textContent = poli;
            poliEl.appendChild(opt);
        });
    }

    function renderGroupedJadwal() {
        var q = searchEl ? searchEl.value.trim().toLowerCase() : "";
        var poliFilter = poliEl ? poliEl.value : "";
        var hariFilter = hariEl ? hariEl.value : "";

        // Nama hari ini (0 = Minggu) untuk highlight kolom hari ini
        var namaHari = ["minggu", "senin", "selasa", "rabu", "kamis", "jumat", "sabtu"];
        var hariIni = namaHari[new Date().getDay()];

        var filtered = ALL_DATA.filter(function (item) {
            var namaPoli = (item.poli || "Tanpa Poliklinik").trim();
            var namaDokter = (item.dokter || "").trim();

            if (poliFilter && namaPoli !== poliFilter) return false;
            if (hariFilter && (!item.jadwal || !item.jadwal[hariFilter] || item.jadwal[hariFilter].length === 0)) {
                return false;
            }
            if (q && namaDokter.toLowerCase().indexOf(q) === -1) {
                return false;
            }
            return true;
        });

        var countInfo = document.getElementById("countInfo");
        if (countInfo) {
            countInfo.textContent =
                "Menampilkan " + filtered.length + " dari " + ALL_DATA.length + " dokter";
        }

        if (filtered.length === 0) {
            container.innerHTML =
                '<div class="card border-0 shadow-sm"><div class="card-body text-center py-5 text-body-secondary">Jadwal dokter tidak ditemukan.</div></div>';
            return;
        }

        var groups = {};
        filtered.forEach(function (item) {
            var namaPoli = (item.poli || "Tanpa Poliklinik").trim();
            if (!groups[namaPoli]) groups[namaPoli] = [];
            groups[namaPoli].push(item);
        });

        var sortedPolis = Object.keys(groups).sort();

        container.innerHTML = sortedPolis.map(function (poliName) {
            var doctors = groups[poliName];

            var rowsHtml = doctors.map(function (doc) {
                var dayCols = DAYS.map(function (day) {
                    var slots = (doc.jadwal && doc.jadwal[day]) ? doc.jadwal[day] : [];
                    var isFiltered = hariFilter === day;
                    var isHariIni = hariIni === day;
                    var tdClasses = [];

                    // Sembunyikan kolom hari lain saat filter hari aktif
                    if (hariFilter && !isFiltered) tdClasses.push("d-none");

                    if (isFiltered) {
                        // Highlight dari dropdown "pilih hari"
                        tdClasses.push("bg-primary", "bg-opacity-10");
                    } else if (isHariIni) {
                        // Highlight halus untuk kolom hari ini
                        tdClasses.push("bg-success", "bg-opacity-10");
                    }

                    var tdClass = tdClasses.length ? ' class="' + tdClasses.join(" ") + '"' : "";

                    if (slots.length === 0) {
                        return "<td" + tdClass + '><span class="text-body-secondary">-</span></td>';
                    }

                    var badges = slots.map(function (slot) {
                        return '<span class="badge fw-normal bg-success-subtle text-success-emphasis border border-success-subtle lh-lg py-1 mb-1" style="font-size: 0.8rem;">' +
                            escapeHtml(slot) +
                            "</span>";
                    }).join("<br>");

                    return "<td" + tdClass + ">" + badges + "</td>";
                }).join("");

                return (
                    "<tr>" +
                    '<td class="fw-medium">' + escapeHtml(doc.dokter) + "</td>" +
                    dayCols +
                    "</tr>"
                );
            }).join("");

            return (
                '<div class="card border border-1 rounded-4 p-0 mb-4">' +
                '<div class="card-header border-0 rounded-top-4 d-flex justify-content-between align-items-center py-3">' +
                '<h2 class="h5 mb-0 fw-medium">' + escapeHtml(poliName) + "</h2>" +
                '<span class="small">' + doctors.length + " Dokter</span>" +
                "</div>" +
                '<div class="card-body overflow-hidden p-0 m-0">' +
                '<div class="w-100 overflow-auto rounded-bottom-4 p-0 m-0">' +
                '<table class="table table-jadwal p-0 m-0 rounded-bottom-4">' +
                '<thead>' +
                "<tr>" +
                '<th class="doctor-name">Dokter</th>' +
                DAYS.map(function (day) {
                    var isFiltered = hariFilter === day;
                    var isHariIni = hariIni === day;
                    var thClasses = [];

                    // Sembunyikan kolom hari lain saat filter hari aktif
                    if (hariFilter && !isFiltered) thClasses.push("d-none");

                    if (isFiltered) {
                        // Samakan dengan highlight kolom dari dropdown "pilih hari"
                        thClasses.push("bg-primary", "bg-opacity-10");
                    } else if (isHariIni) {
                        // Samakan dengan highlight kolom hari ini
                        thClasses.push("bg-success", "bg-opacity-10");
                    }

                    var thClass = thClasses.length ? ' class="th-jadwal ' + thClasses.join(" ") + '"' : "";

                    return "<th" + thClass + ">" +
                        capitalize(day) +
                        (isHariIni ? '<span class="visually-hidden"> (hari ini)</span>' : "") +
                        "</th>";
                }).join("") +
                "</tr>" +
                "</thead>" +
                "<tbody>" + rowsHtml + "</tbody>" +
                "</table>" +
                "</div>" +
                "</div>" +
                "</div>"
            );
        }).join("");

        if (window.AOS && typeof AOS.refresh === "function") {
            AOS.refresh();
        }
    }

    function capitalize(str) {
        return str ? str.charAt(0).toUpperCase() + str.slice(1) : "";
    }

    function escapeHtml(str) {
        return String(str || "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;");
    }
}