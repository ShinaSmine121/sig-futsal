import 'leaflet/dist/leaflet.css';
import 'leaflet-routing-machine/dist/leaflet-routing-machine.css'; // CSS untuk panel rute
import L from 'leaflet';
import 'leaflet-routing-machine'; // Plugin pembuat rute

// Fix untuk marker Leaflet di Vite
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
    iconRetinaUrl: markerIcon2x,
    iconUrl: markerIcon,
    shadowUrl: markerShadow
});

// Inisialisasi peta
const map = L.map('map').setView([-3.9905, 122.5129], 13);

L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '© OpenStreetMap contributors'
}).addTo(map);

// Variabel global untuk menyimpan lokasi user dan instance rute
let userLocation = null;
let routingControl = null;

// 1. Minta akses geolokasi saat web dimuat
map.locate({ setView: true, maxZoom: 14 });

// Jika lokasi berhasil didapatkan
map.on('locationfound', (e) => {
    userLocation = e.latlng;
    
    // Buat marker khusus berwarna merah/berbeda untuk user (menggunakan divIcon bawaan leaflet)
    const userIcon = L.divIcon({
        className: 'custom-user-icon',
        html: '<div style="background-color: red; width: 16px; height: 16px; border-radius: 50%; border: 3px solid white; box-shadow: 0 0 4px rgba(0,0,0,0.5);"></div>',
        iconSize: [22, 22],
        iconAnchor: [11, 11]
    });

    L.marker(userLocation, { icon: userIcon }).addTo(map)
        .bindPopup("📍 Lokasi Kamu Saat Ini").openPopup();

    // Load data lapangan setelah lokasi ditemukan
    loadLapanganFutsal();
});

// Jika user menolak akses lokasi atau terjadi error
map.on('locationerror', (e) => {
    alert("Gagal mengakses lokasi. Pastikan GPS aktif dan kamu mengizinkan akses lokasi di browser.");
    // Tetap tampilkan lapangan meskipun tanpa lokasi user
    loadLapanganFutsal();
});

// 2. Fungsi memuat data lapangan dan event tombol rute
async function loadLapanganFutsal() {
    try {
        const response = await fetch('http://localhost/sig-futsal/backend/public/index.php/get_lapangan');
        const result = await response.json();

        if (result.status === 'success') {
            result.data.forEach(lapangan => {
                const marker = L.marker([lapangan.latitude, lapangan.longitude]).addTo(map);

                // Tambahkan tombol action di popup
                const popupContent = `
                    <div style="font-family: sans-serif; min-width: 200px;">
                        <h3 style="margin: 0 0 8px 0; color: #1a1a1a; font-size: 16px;">${lapangan.nama}</h3>
                        <p style="margin: 0 0 4px 0; font-size: 13px; color: #555;">📍 ${lapangan.alamat}</p>
                        <p style="margin: 0 0 8px 0; font-size: 13px; color: #555;">💰 Rp ${lapangan.harga_sewa.toLocaleString('id-ID')}/jam</p>
                        <button class="btn-rute" data-lat="${lapangan.latitude}" data-lng="${lapangan.longitude}" style="width: 100%; padding: 8px; background: #28a745; color: white; border: none; border-radius: 4px; cursor: pointer; font-weight: bold;">🚗 Rute ke Sini</button>
                    </div>
                `;
                
                marker.bindPopup(popupContent);
            });

            // 3. Tangkap event klik tombol rute (Event Delegation)
            document.addEventListener('click', function(e) {
                if (e.target && e.target.classList.contains('btn-rute')) {
                    if (!userLocation) {
                        alert("Lokasimu belum terdeteksi. Izinkan akses lokasi dan refresh halaman.");
                        return;
                    }

                    const targetLat = parseFloat(e.target.getAttribute('data-lat'));
                    const targetLng = parseFloat(e.target.getAttribute('data-lng'));

                    // Hapus garis rute lama jika user mengklik lapangan lain
                    if (routingControl) {
                        map.removeControl(routingControl);
                    }

                    // Buat dan tampilkan garis rute baru
                    routingControl = L.Routing.control({
                        waypoints: [
                            L.latLng(userLocation.lat, userLocation.lng),
                            L.latLng(targetLat, targetLng)
                        ],
                        routeWhileDragging: false,
                        addWaypoints: false, // Mencegah user menambah titik rute lain di tengah jalan
                        showAlternatives: false,
                        lineOptions: {
                            styles: [{color: '#007bff', opacity: 0.8, weight: 6}]
                        }
                    }).addTo(map);
                }
            });
        }
    } catch (error) {
        console.error('Gagal melakukan fetch data:', error);
    }
}