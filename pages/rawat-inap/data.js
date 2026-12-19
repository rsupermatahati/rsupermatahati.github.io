// Data Kamar Rawat Inap
const rooms = [
    {
        name: "Presiden Suite",
        capacity: "Satu kamar untuk satu pasien",
        facilities: "Bed Pasien, Bed Penunggu, Telpon, AC, Meja Kerja LCD TV 32 inci (Saluran lokal), Exclusive Nakas, Lemari Pakaian, Kursi Sofa Tamu, Work Desk, View (Kota dan Laut). Kamar Mandi : Washtafel, Shower Air Panas / Dingin, Luas kamar : 28.25 m2, Ventilasi tekanan negatif.",
        classType: "Presiden Suite",
        beds: "1 Bed",
        image: "images/presiden-suite.jpg",
        gallery: "images/berlian.jpg,images/emerald.jpg,images/intan.jpg,images/mirah.jpg,images/ruby.jpg,images/suite.jpg"
    },
    {
        name: "Suite",
        capacity: "Satu kamar untuk satu pasien",
        facilities: "Bed Pasien, Bed Penunggu, Telpon, AC, Meja Kerja LCD TV 32 inci (Saluran lokal), Exclusive Nakas, Lemari Pakaian, Kursi Sofa Tamu, Work Desk, View (Kota dan Laut). Kamar Mandi : Washtafel, Shower Air Panas / Dingin, Luas kamar : 24.25 m2, Ventilasi tekanan negatif.",
        classType: "Suite",
        beds: "1 Bed",
        image: "images/suite.jpg",
        gallery: "images/berlian.jpg,images/emerald.jpg,images/intan.jpg,images/mirah.jpg,images/ruby.jpg,images/suite.jpg"
    },
    {
        name: "Emerald",
        capacity: "Satu kamar untuk satu pasien",
        facilities: "Bed Pasien, Bed Penunggu, Telpon, AC, Meja Kerja LCD TV 32 inci (Saluran lokal), Exclusive Nakas, Lemari Pakaian, Kursi Sofa. Kamar Mandi : Washtafel, Shower Air Panas / Dingin, Luas kamar : 19.25 m2, Ventilasi tekanan negatif.",
        classType: "VVIP",
        beds: "1 Bed",
        image: "images/emerald.jpg",
        gallery: "images/berlian.jpg,images/emerald.jpg,images/intan.jpg,images/mirah.jpg,images/ruby.jpg,images/suite.jpg"
    },
    {
        name: "Berlian",
        capacity: "Satu kamar untuk satu pasien",
        facilities: "Bed Pasien, Bed Penunggu, Telpon, AC, LCD TV 32 inci (Saluran lokal), Exclusive Nakas, Lemari Pakaian, Kursi Sofa. Kamar Mandi : Washtafel, Shower Air Panas / Dingin, Luas kamar : 15.20 m2, Ventilasi tekanan negatif.",
        classType: "VIP",
        beds: "1 Bed",
        image: "images/berlian.jpg",
        gallery: "images/berlian.jpg,images/emerald.jpg,images/intan.jpg,images/mirah.jpg,images/ruby.jpg,images/suite.jpg"
    },
    {
        name: "Intan",
        capacity: "Satu kamar untuk dua pasien",
        facilities: "Bed Pasien, AC, Exlusive Nakas, Kursi Penunggu. Kamar Mandi : Washtafel, Shower Dingin, Luas kamar : 14.45 m2, Ventilasi tekanan negatif.",
        classType: "Kelas 1",
        beds: "1 Bed",
        image: "images/intan.jpg",
        gallery: "images/berlian.jpg,images/emerald.jpg,images/intan.jpg,images/mirah.jpg,images/ruby.jpg,images/suite.jpg"
    },
    {
        name: "Mirah",
        capacity: "Satu kamar untuk empat pasien",
        facilities: "Bed Pasien, AC, Exlusive Nakas, Kursi Penunggu. Kamar Mandi : Washtafel, Shower Dingin, Luas kamar : 30.10 m2, Ventilasi tekanan negatif.",
        classType: "Kelas 3",
        beds: "4 Bed",
        image: "images/mirah.jpg",
        gallery: "images/berlian.jpg,images/emerald.jpg,images/intan.jpg,images/mirah.jpg,images/ruby.jpg,images/suite.jpg"
    }
];

// Fungsi untuk merender daftar kamar
function renderRooms() {
    const container = document.getElementById('room-container');
    if (!container) return;

    container.innerHTML = rooms.map(room => {
        // Pecah string gallery menjadi array URL gambar
        // Jika room.gallery kosong, fallback ke [room.image]
        const galleryImages = room.gallery
            ? room.gallery.split(',').map(url => url.trim())
            : [room.image];

        return `
        <div class="col">
            <div class="card h-100 border-0 bg-body p-0" data-aos="fade-up" data-aos-offset="1" data-aos-duration="500">
                <div class="card-body p-0 m-0">
                    <div class="row gy-2">
                        <div class="col-12 col-lg-4 col-xxl-3">
                            <!-- Pembungkus Galeri -->
                            <div class="overflow-hidden bg-body-tertiary border rounded-4 position-relative viewerjs-room-gallery">
                                <!-- 1 Thumbnail Utama yang Tampil (Trigger) -->
                                <img src="${room.image}" 
                                    class="card-img-top rounded-4 gallery-trigger" 
                                    alt="${room.name}" 
                                    style="aspect-ratio: 4/3; object-fit: cover; cursor: pointer;" 
                                    onerror="this.onerror=null;this.src='/assets/images/image-placeholder.svg';">
                                
                                <!-- Badge indikator jumlah foto (Opsional) -->
                                ${galleryImages.length > 1 ? `
                                <span class="badge bg-dark bg-opacity-75 position-absolute bottom-0 end-0 m-2" style="pointer-events: none;">
                                    +${galleryImages.length} Foto
                                </span>` : ''}

                                <!-- Daftar Gambar Slide (Tersembunyi) -->
                                <div class="gallery-list d-none">
                                    ${galleryImages.map((imgUrl, index) => `
                                        <img src="${imgUrl}" alt="${room.name} - Foto ${index + 1}" onerror="this.onerror=null;this.src='/assets/images/image-placeholder.svg';">
                                    `).join('')}
                                </div>
                            </div>
                        </div>
                        <div class="col-12 col-lg-8 col-xxl-9">
                            <div class="text-success fw-bold fs-3">${room.name}</div>
                            <div class="fw-bold fs-6">${room.capacity}</div>
                            <div class="mb-3 mt-2">
                                <span class="fw-bold fst-italic">Fasilitas: </span><br>
                                <span>${room.facilities}</span>
                            </div>
                            <div class="d-flex flex-wrap gap-3 m-0 p-0">
                                <span class="text-muted small fw-medium bg-body-tertiary border px-3 py-1 rounded-pill">
                                    Kelas: ${room.classType}
                                </span>
                                <span class="text-muted small fw-medium bg-body-tertiary border px-3 py-1 rounded-pill">
                                    Jumlah Bed Pasien: ${room.beds}
                                </span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
        `;
    }).join('');

    // Inisialisasi Viewer.js setelah elemen kamar selesai dirender ke DOM
    initRoomGalleries();
}

// Fungsi khusus inisialisasi Viewer.js untuk galeri kamar
function initRoomGalleries() {
    const galleries = document.querySelectorAll('.viewerjs-room-gallery');

    galleries.forEach(gallery => {
        const trigger = gallery.querySelector('.gallery-trigger');
        const list = gallery.querySelector('.gallery-list');

        if (trigger && list) {
            const viewer = new Viewer(list, {
                navbar: true,    
                toolbar: false,  
                navigation: true,
                title: true,    
                tooltip: false,
                loop: true,
            });

            trigger.addEventListener('click', () => {
                viewer.show();
            });
        }
    });
}