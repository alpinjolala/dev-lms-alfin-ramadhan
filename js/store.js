/**
 * ============================================================================
 * STORE & SWR CACHE ENGINE — LMS MUH. ALFIN RAMADHAN
 * ============================================================================
 * Menyimpan state di memori untuk perpindahan antarmuka 0ms (tanpa delay),
 * disinkronkan dengan LocalStorage (SWR) dan REST API Google Apps Script.
 * ============================================================================
 */

(function () {
  const STORAGE_KEY = 'LMS_ALFIN_STORE_V2';
  const SESSION_KEY = 'LMS_ALFIN_SESSION_V2';

  function besokIso() {
    const d = new Date(Date.now() + 22 * 3600000);
    return d.toISOString().slice(0, 16);
  }
  function lusaIso(hari) {
    const d = new Date(Date.now() + hari * 86400000);
    return d.toISOString().slice(0, 16);
  }
  function hariLalu(hari) {
    const d = new Date(Date.now() - hari * 86400000);
    return d.toISOString().slice(0, 10);
  }

  function createSeedDatabase() {
    return {
      settings: {
        nama_lms: 'LMS Muh. Alfin Ramadhan',
        semester_aktif: 'Semester Gasal 2026/2027',
        tahun_akademik: '2026/2027',
        nama_dosen: 'Muh. Alfin Ramadhan, M.Kom.',
        nidn: '198905202022031001',
        prodi: 'S1 Teknik Informatika',
        wa_dosen: '6281234567890',
        jam_reminder: '07:00',
        tema_warna: '#0053cd'
      },
      users: [
        {
          id_user: 'USR-ADMIN-01',
          nim_nidn: '198905202022031001',
          nama_lengkap: 'Muh. Alfin Ramadhan, M.Kom.',
          peran: 'Admin',
          email: 'alfin.ramadhan@kampus.ac.id',
          no_hp: '081234567890',
          prodi_kelas: 'Dosen Pengampu & Pembimbing',
          foto_url: '',
          id_mahasiswa_terkait: '',
          total_poin: 0,
          judul_skripsi: '',
          status_aktif: 'Aktif'
        },
        {
          id_user: 'USR-MHS-01',
          nim_nidn: '2024001',
          nama_lengkap: 'Ahmad Fauzi',
          peran: 'Mahasiswa',
          email: 'ahmad.fauzi@student.ac.id',
          no_hp: '081298765432',
          prodi_kelas: 'S1 Teknik Informatika • Kelas IF-A',
          foto_url: '',
          id_mahasiswa_terkait: '',
          total_poin: 750,
          judul_skripsi: 'Rancang Bangun Sistem Informasi Manajemen Pembelajaran Terintegrasi Cloud & Gamifikasi Berbasis Web App',
          status_aktif: 'Aktif'
        },
        {
          id_user: 'USR-MHS-02',
          nim_nidn: '2024002',
          nama_lengkap: 'Siti Nurhaliza Putri',
          peran: 'Mahasiswa',
          email: 'siti.nurhaliza@student.ac.id',
          no_hp: '081344556677',
          prodi_kelas: 'S1 Teknik Informatika • Kelas IF-A',
          foto_url: '',
          id_mahasiswa_terkait: '',
          total_poin: 920,
          judul_skripsi: 'Implementasi Progressive Web App pada Sistem Monitoring Akademik Mahasiswa Real-Time',
          status_aktif: 'Aktif'
        },
        {
          id_user: 'USR-MHS-03',
          nim_nidn: '2024003',
          nama_lengkap: 'Budi Santoso Pratama',
          peran: 'Mahasiswa',
          email: 'budi.santoso@student.ac.id',
          no_hp: '081377889900',
          prodi_kelas: 'S1 Teknik Informatika • Kelas IF-A',
          foto_url: '',
          id_mahasiswa_terkait: '',
          total_poin: 430,
          judul_skripsi: 'Optimasi Caching Berlapis pada Aplikasi Akademik Berbasis Google Workspace',
          status_aktif: 'Aktif'
        },
        {
          id_user: 'USR-ORTU-01',
          nim_nidn: 'WALI-2024001',
          nama_lengkap: 'Bpk. H. Sulaiman (Wali Ahmad Fauzi)',
          peran: 'OrangTua',
          email: 'sulaiman.wali@gmail.com',
          no_hp: '081355556666',
          prodi_kelas: 'Orang Tua / Wali Mahasiswa',
          foto_url: '',
          id_mahasiswa_terkait: 'USR-MHS-01',
          total_poin: 0,
          judul_skripsi: '',
          status_aktif: 'Aktif'
        }
      ],
      courses: [
        {
          id_mk: 'MK-IF301',
          kode_mk: 'IF301',
          nama_mk: 'Pemrograman Web Lanjut',
          semester: 'Semester Gasal 2026/2027',
          sks: 3,
          kelas: 'Kelas IF-A',
          hari_jam: 'Senin, 08:00 - 10:30 WITA',
          ruangan: 'Lab Rekayasa Web R.302',
          deskripsi: 'Arsitektur SPA, REST API decoupled, optimasi UX tanpa delay, dan keamanan sesi.'
        },
        {
          id_mk: 'MK-IF204',
          kode_mk: 'IF204',
          nama_mk: 'Struktur Data & Algoritma',
          semester: 'Semester Gasal 2026/2027',
          sks: 3,
          kelas: 'Kelas IF-A',
          hari_jam: 'Kamis, 13:00 - 15:30 WITA',
          ruangan: 'Gedung B Ruang 204',
          deskripsi: 'Struktur pohon, graf, tabel hash, dan analisis kompleksitas algoritma.'
        },
        {
          id_mk: 'MK-IF401',
          kode_mk: 'IF401',
          nama_mk: 'Metodologi Penelitian & Skripsi',
          semester: 'Semester Gasal 2026/2027',
          sks: 2,
          kelas: 'Kelas Reguler',
          hari_jam: 'Jumat, 09:00 - 10:40 WITA',
          ruangan: 'Ruang Seminar D-102',
          deskripsi: 'Penyusunan proposal KTI/Skripsi, sitasi ilmiah, dan metodologi rekayasa perangkat lunak.'
        }
      ],
      enrollments: [
        { id_relasi: 'ENR-1', id_mk: 'MK-IF301', id_mahasiswa: 'USR-MHS-01', semester: 'Semester Gasal 2026/2027' },
        { id_relasi: 'ENR-2', id_mk: 'MK-IF204', id_mahasiswa: 'USR-MHS-01', semester: 'Semester Gasal 2026/2027' },
        { id_relasi: 'ENR-3', id_mk: 'MK-IF401', id_mahasiswa: 'USR-MHS-01', semester: 'Semester Gasal 2026/2027' },
        { id_relasi: 'ENR-4', id_mk: 'MK-IF301', id_mahasiswa: 'USR-MHS-02', semester: 'Semester Gasal 2026/2027' },
        { id_relasi: 'ENR-5', id_mk: 'MK-IF204', id_mahasiswa: 'USR-MHS-02', semester: 'Semester Gasal 2026/2027' },
        { id_relasi: 'ENR-6', id_mk: 'MK-IF301', id_mahasiswa: 'USR-MHS-03', semester: 'Semester Gasal 2026/2027' }
      ],
      resources: [
        {
          id_item: 'RES-01',
          id_mk: 'MK-IF301',
          kategori: 'Modul Ajar',
          judul: 'Modul Praktikum 1-8: Arsitektur Web Modern & REST API',
          deskripsi: 'Panduan lengkap membangun aplikasi web responsif terintegrasi cloud database.',
          url_atau_file_id: 'https://developer.mozilla.org/en-US/docs/Web',
          ukuran_label: 'PDF • 4.8 MB',
          pertemuan: 'Pertemuan 1-8',
          wajib_unduh: 'Ya',
          tanggal_upload: hariLalu(10)
        },
        {
          id_item: 'RES-02',
          id_mk: 'MK-IF204',
          kategori: 'Modul Ajar',
          judul: 'Diktat Struktur Data: Hash Table, Tree & Graph Traversal',
          deskripsi: 'Materi lengkap beserta studi kasus efisiensi memori dan pencarian cepat.',
          url_atau_file_id: 'https://visualgo.net/en',
          ukuran_label: 'PDF • 3.2 MB',
          pertemuan: 'Pertemuan 1-7',
          wajib_unduh: 'Ya',
          tanggal_upload: hariLalu(8)
        },
        {
          id_item: 'RES-03',
          id_mk: 'MK-IF301',
          kategori: 'Link Materi',
          judul: 'Rekaman Kuliah & Live Coding: Fetch API Tanpa Masalah CORS',
          deskripsi: 'Video penjelasan arsitektur frontend statis GitHub Pages ke Google Apps Script.',
          url_atau_file_id: 'https://developers.google.com/apps-script/guides/content',
          ukuran_label: 'Tautan Eksternal',
          pertemuan: 'Pertemuan 6',
          wajib_unduh: 'Tidak',
          tanggal_upload: hariLalu(5)
        },
        {
          id_item: 'RES-04',
          id_mk: 'MK-IF301',
          kategori: 'Tools',
          judul: 'VS Code + Git SCM + Postman API Starter Pack',
          deskripsi: 'Kumpulan aplikasi wajib praktikum pemrograman web dan pengujian endpoint REST.',
          url_atau_file_id: 'https://code.visualstudio.com/',
          ukuran_label: 'Aplikasi / DevTools',
          pertemuan: 'Umum',
          wajib_unduh: 'Ya',
          tanggal_upload: hariLalu(15)
        },
        {
          id_item: 'RES-05',
          id_mk: 'MK-IF401',
          kategori: 'Tools',
          judul: 'Mendeley & Zotero Reference Manager Akademik',
          deskripsi: 'Aplikasi manajemen sitasi otomatis IEEE dan APA Style untuk penulisan KTI & Skripsi.',
          url_atau_file_id: 'https://www.zotero.org/',
          ukuran_label: 'Aplikasi Riset',
          pertemuan: 'Umum',
          wajib_unduh: 'Tidak',
          tanggal_upload: hariLalu(14)
        },
        {
          id_item: 'RES-06',
          id_mk: 'MK-IF401',
          kategori: 'Template',
          judul: 'Pedoman & Template Resmi Skripsi (DOCX Standar Prodi 2026)',
          deskripsi: 'Format margin, heading otomatis, daftar pustaka, dan lembar persetujuan pembimbing.',
          url_atau_file_id: '#dokumen-resmi',
          ukuran_label: 'DOCX / PDF • 1.4 MB',
          pertemuan: 'Template Resmi',
          wajib_unduh: 'Ya',
          tanggal_upload: hariLalu(20)
        },
        {
          id_item: 'RES-07',
          id_mk: 'MK-IF401',
          kategori: 'Template',
          judul: 'Pedoman Karya Tulis Ilmiah (KTI) & Artikel Jurnal SINTA',
          deskripsi: 'Template penulisan makalah ilmiah dua kolom siap submit publikasi mahasiswa.',
          url_atau_file_id: '#dokumen-resmi',
          ukuran_label: 'DOCX • 980 KB',
          pertemuan: 'Template KTI',
          wajib_unduh: 'Ya',
          tanggal_upload: hariLalu(18)
        }
      ],
      attendance: [
        { id_presensi: 'MK-IF301_P1_USR-MHS-01', id_mk: 'MK-IF301', pertemuan_ke: 1, tanggal: hariLalu(28), id_mahasiswa: 'USR-MHS-01', status: 'Hadir', catatan: 'Hadir tepat waktu' },
        { id_presensi: 'MK-IF301_P2_USR-MHS-01', id_mk: 'MK-IF301', pertemuan_ke: 2, tanggal: hariLalu(21), id_mahasiswa: 'USR-MHS-01', status: 'Hadir', catatan: 'Aktif bertanya di kelas' },
        { id_presensi: 'MK-IF301_P3_USR-MHS-01', id_mk: 'MK-IF301', pertemuan_ke: 3, tanggal: hariLalu(14), id_mahasiswa: 'USR-MHS-01', status: 'Izin', catatan: 'Delegasi lomba kampus' },
        { id_presensi: 'MK-IF301_P4_USR-MHS-01', id_mk: 'MK-IF301', pertemuan_ke: 4, tanggal: hariLalu(7), id_mahasiswa: 'USR-MHS-01', status: 'Hadir', catatan: 'Hadir tepat waktu' },
        { id_presensi: 'MK-IF204_P1_USR-MHS-01', id_mk: 'MK-IF204', pertemuan_ke: 1, tanggal: hariLalu(25), id_mahasiswa: 'USR-MHS-01', status: 'Hadir', catatan: 'Hadir praktikum' },
        { id_presensi: 'MK-IF204_P2_USR-MHS-01', id_mk: 'MK-IF204', pertemuan_ke: 2, tanggal: hariLalu(11), id_mahasiswa: 'USR-MHS-01', status: 'Hadir', catatan: 'Hadir tepat waktu' },
        { id_presensi: 'MK-IF301_P4_USR-MHS-02', id_mk: 'MK-IF301', pertemuan_ke: 4, tanggal: hariLalu(7), id_mahasiswa: 'USR-MHS-02', status: 'Hadir', catatan: 'Hadir' },
        { id_presensi: 'MK-IF301_P4_USR-MHS-03', id_mk: 'MK-IF301', pertemuan_ke: 4, tanggal: hariLalu(7), id_mahasiswa: 'USR-MHS-03', status: 'Sakit', catatan: 'Surat dokter klinik' }
      ],
      tasks: [
        {
          id_tugas: 'TGS-01',
          id_mk: 'MK-IF301',
          kode_tugas: 'KUIS-01',
          judul_tugas: 'Kuis 1: Konsep HTTP, JSON & Arsitektur REST',
          deskripsi: 'Analisis perbedaan request GET dan POST serta penanganan CORS pada web statis.',
          kategori_nilai: 'Kuis',
          bobot_persen: 15,
          rubrik_json: JSON.stringify([
            { kriteria: 'Ketepatan Konsep Dasar', bobot: 50 },
            { kriteria: 'Contoh Kasus & Analisis', bobot: 50 }
          ]),
          batas_waktu: lusaIso(-10),
          status_terbit: 'Aktif'
        },
        {
          id_tugas: 'TGS-02',
          id_mk: 'MK-IF301',
          kode_tugas: 'TGS-WEB-01',
          judul_tugas: 'Tugas 1: Rancang Antarmuka Dashboard Akademik Responsif',
          deskripsi: 'Buat halaman dashboard yang nyaman dibuka di laptop maupun ponsel.',
          kategori_nilai: 'Tugas 1',
          bobot_persen: 20,
          rubrik_json: JSON.stringify([
            { kriteria: 'Struktur Grid & Responsivitas Mobile', bobot: 40 },
            { kriteria: 'Kerapian Kode & Konsistensi Warna', bobot: 35 },
            { kriteria: 'Ketepatan Waktu Pengumpulan', bobot: 25 }
          ]),
          batas_waktu: lusaIso(-4),
          status_terbit: 'Aktif'
        },
        {
          id_tugas: 'TGS-03',
          id_mk: 'MK-IF301',
          kode_tugas: 'TGS-WEB-02',
          judul_tugas: 'Tugas 2: Integrasi Fetch API & Optimistic UI Tanpa Delay',
          deskripsi: 'Hubungkan form frontend dengan penyimpanan cloud menggunakan teknik optimistic update.',
          kategori_nilai: 'Tugas 2',
          bobot_persen: 25,
          rubrik_json: JSON.stringify([
            { kriteria: 'Kecepatan Respons UI & State Lokal', bobot: 40 },
            { kriteria: 'Validasi Form & Penanganan Error', bobot: 35 },
            { kriteria: 'Dokumentasi Repositori GitHub', bobot: 25 }
          ]),
          batas_waktu: besokIso(),
          status_terbit: 'Aktif'
        },
        {
          id_tugas: 'TGS-04',
          id_mk: 'MK-IF204',
          kode_tugas: 'UTS-SD-01',
          judul_tugas: 'UTS Praktikum: Implementasi Pencarian Cepat Berbasis Hash',
          deskripsi: 'Bandingkan waktu eksekusi pencarian linear O(n) vs indeks objek O(1).',
          kategori_nilai: 'UTS',
          bobot_persen: 40,
          rubrik_json: JSON.stringify([
            { kriteria: 'Kebenaran Algoritma & Kompleksitas', bobot: 50 },
            { kriteria: 'Uji Benchmark & Laporan Analisis', bobot: 50 }
          ]),
          batas_waktu: lusaIso(5),
          status_terbit: 'Aktif'
        }
      ],
      submissions: [
        {
          id_submit: 'SUB-TGS-01-USR-MHS-01',
          id_tugas: 'TGS-01',
          id_mahasiswa: 'USR-MHS-01',
          file_jawaban_url: 'https://github.com/ahmadfauzi/kuis1-rest-api',
          nama_berkas: 'Jawaban_Kuis1_AhmadFauzi_2024001.pdf',
          catatan_mahasiswa: 'Sudah dilengkapi diagram alur request-response.',
          grup_kumpul: 'GRP-A101',
          no_tanda_terima: 'TT-2026-000001.9F3A2C1B8D',
          waktu_kumpul: hariLalu(11) + 'T19:30:00Z',
          nilai_angka: 92,
          detail_rubrik_json: JSON.stringify({ 'Ketepatan Konsep Dasar': 47, 'Contoh Kasus & Analisis': 45 }),
          feedback_privat: 'Sangat bagus Ahmad! Penjelasan tentang preflight OPTIONS dan alasan memakai text/plain sangat tepat. Pertahankan!',
          status_penilaian: 'Dinilai',
          tanggal_dinilai: hariLalu(9) + 'T10:15:00Z'
        },
        {
          id_submit: 'SUB-TGS-02-USR-MHS-01',
          id_tugas: 'TGS-02',
          id_mahasiswa: 'USR-MHS-01',
          file_jawaban_url: 'https://github.com/ahmadfauzi/dashboard-edtech',
          nama_berkas: 'Laporan_Tugas1_AhmadFauzi_2024001.pdf',
          catatan_mahasiswa: 'Sudah diuji di layar iPhone & Android 375px.',
          grup_kumpul: 'GRP-A102',
          no_tanda_terima: 'TT-2026-000002.4D8E7A2C91',
          waktu_kumpul: hariLalu(5) + 'T20:10:00Z',
          nilai_angka: 89,
          detail_rubrik_json: JSON.stringify({ 'Struktur Grid & Responsivitas Mobile': 36, 'Kerapian Kode & Konsistensi Warna': 30, 'Ketepatan Waktu Pengumpulan': 23 }),
          feedback_privat: 'Tata letak kartu dan navigasi bawah ponsel sangat rapi. Sedikit saran: tingkatkan kontras teks abu pada footer kartu.',
          status_penilaian: 'Dinilai',
          tanggal_dinilai: hariLalu(3) + 'T14:00:00Z'
        },
        {
          id_submit: 'SUB-TGS-02-USR-MHS-02',
          id_tugas: 'TGS-02',
          id_mahasiswa: 'USR-MHS-02',
          file_jawaban_url: 'https://github.com/sitinurhaliza/lms-grid-ui',
          nama_berkas: 'Tugas1_SitiNurhaliza_2024002.pdf',
          catatan_mahasiswa: 'Mohon koreksinya Pak.',
          grup_kumpul: 'GRP-B201',
          no_tanda_terima: 'TT-2026-000003.7C1B5E8F20',
          waktu_kumpul: hariLalu(4) + 'T21:00:00Z',
          nilai_angka: '',
          detail_rubrik_json: '{}',
          feedback_privat: '',
          status_penilaian: 'Menunggu Penilaian',
          tanggal_dinilai: ''
        }
      ],
      thesisLogs: [
        {
          id_bimbingan: 'BIM-01',
          id_mahasiswa: 'USR-MHS-01',
          tanggal_bimbingan: hariLalu(24),
          bab_tahap: 'BAB I',
          topik_bab: 'Rumusan Masalah, Batasan Sistem & Tujuan Penelitian',
          catatan_mahasiswa: 'Mengajukan draf latar belakang masalah manajemen kelas dan monitoring wali.',
          arahan_dosen: 'Rumusan masalah sudah tajam. Tambahkan metrik uji kecepatan respons antarmuka pada tujuan penelitian. ACC lanjut BAB II.',
          status_acc: 'ACC',
          file_draft_url: 'https://docs.google.com/'
        },
        {
          id_bimbingan: 'BIM-02',
          id_mahasiswa: 'USR-MHS-01',
          tanggal_bimbingan: hariLalu(12),
          bab_tahap: 'BAB II',
          topik_bab: 'Tinjauan Pustaka, Gamifikasi Akademik & Studi Literatur',
          catatan_mahasiswa: 'Menambahkan 12 referensi jurnal 5 tahun terakhir terkait gamifikasi poin.',
          arahan_dosen: 'Sitasi sudah sesuai standar. Lengkapi tabel perbandingan penelitian terdahulu lalu lanjutkan ke perancangan arsitektur BAB III.',
          status_acc: 'ACC',
          file_draft_url: 'https://docs.google.com/'
        },
        {
          id_bimbingan: 'BIM-03',
          id_mahasiswa: 'USR-MHS-01',
          tanggal_bimbingan: hariLalu(3),
          bab_tahap: 'BAB III',
          topik_bab: 'Perancangan Skema Database & Arsitektur REST API',
          catatan_mahasiswa: 'Melampirkan diagram alur data, RBAC 3 peran, dan rancangan kartu digital.',
          arahan_dosen: 'Perjelas skema keamanan token HMAC pada subbab 3.4 sebelum di-ACC penuh.',
          status_acc: 'Revisi',
          file_draft_url: 'https://docs.google.com/'
        }
      ],
      rewards: [
        {
          id_hadiah: 'RWD-IDM25',
          nama_hadiah: 'Voucher Belanja Indomaret Rp25.000',
          jenis: 'Voucher Belanja',
          nominal_poin_dibutuhkan: 500,
          stok: 12,
          deskripsi: 'Kode voucher belanja digital yang dapat digunakan di seluruh gerai Indomaret.',
          ikon_warna: 'primary',
          status_aktif: 'Aktif'
        },
        {
          id_hadiah: 'RWD-TUNAI50',
          nama_hadiah: 'Transfer Rupiah / E-Wallet Rp50.000',
          jenis: 'Rupiah',
          nominal_poin_dibutuhkan: 1000,
          stok: 8,
          deskripsi: 'Pencairan apresiasi ke rekening bank atau dompet digital (GoPay, DANA, OVO) mahasiswa.',
          ikon_warna: 'secondary',
          status_aktif: 'Aktif'
        },
        {
          id_hadiah: 'RWD-ALFA25',
          nama_hadiah: 'Voucher Belanja Alfamart Rp25.000',
          jenis: 'Voucher Belanja',
          nominal_poin_dibutuhkan: 500,
          stok: 10,
          deskripsi: 'Kupon digital belanja kebutuhan harian mahasiswa di seluruh gerai Alfamart.',
          ikon_warna: 'primary',
          status_aktif: 'Aktif'
        },
        {
          id_hadiah: 'RWD-DATA20',
          nama_hadiah: 'Paket Data / Pulsa Belajar Rp20.000',
          jenis: 'Paket Data',
          nominal_poin_dibutuhkan: 400,
          stok: 15,
          deskripsi: 'Tambahan kuota internet praktikum untuk semua operator seluler.',
          ikon_warna: 'emerald',
          status_aktif: 'Aktif'
        }
      ],
      pointTransactions: [
        {
          id_transaksi: 'GFT-101',
          id_mahasiswa: 'USR-MHS-01',
          jenis_transaksi: 'Gift_Dosen',
          jumlah_poin: 500,
          id_hadiah: '-',
          nama_hadiah: 'Apresiasi Dosen',
          info_pencairan: '-',
          keterangan: 'Presentasi proyek web terbaik & membantu rekan sekelas',
          status_klaim: 'Selesai',
          tanggal: hariLalu(15) + 'T09:00:00Z'
        },
        {
          id_transaksi: 'GFT-102',
          id_mahasiswa: 'USR-MHS-01',
          jenis_transaksi: 'Gift_Dosen',
          jumlah_poin: 250,
          id_hadiah: '-',
          nama_hadiah: 'Apresiasi Dosen',
          info_pencairan: '-',
          keterangan: 'Pengumpulan Kuis 1 paling awal dengan skor di atas 90',
          status_klaim: 'Selesai',
          tanggal: hariLalu(9) + 'T10:20:00Z'
        },
        {
          id_transaksi: 'KLM-201',
          id_mahasiswa: 'USR-MHS-02',
          jenis_transaksi: 'Tukar_Hadiah',
          jumlah_poin: -500,
          id_hadiah: 'RWD-IDM25',
          nama_hadiah: 'Voucher Belanja Indomaret Rp25.000',
          info_pencairan: 'WA: 081344556677',
          keterangan: 'Penukaran Voucher Belanja Indomaret Rp25.000',
          status_klaim: 'Menunggu_ACC',
          tanggal: hariLalu(1) + 'T16:40:00Z'
        }
      ],
      docSummary: {
        templates: [
          {
            id: 'TPL-SK-AKTIF',
            kode: 'SK-KULIAH',
            nama: 'Surat Keterangan Mengikuti Perkuliahan',
            modul: 'Akademik',
            engine: 'docs',
            kontenTeks: 'SURAT KETERANGAN AKTIF PERKULIAHAN\nNomor: {{NOMOR}}\n\nDosen Pengampu {{INSTITUSI_NAMA}} menerangkan bahwa:\nNama Mahasiswa : {{NAMA_MAHASISWA | judul}}\nNIM : {{NIM}}\nMata Kuliah : {{MATA_KULIAH}}\nKeperluan : {{KEPERLUAN | bawaan:Administrasi Akademik}}\n\nDiterbitkan pada {{TANGGAL}} oleh {{NAMA_PEJABAT_1}} ({{NIP_1}}).\nKode Verifikasi QR: {{KODE_VERIFIKASI}}',
            bidang: JSON.stringify([
              { kunci: 'NAMA_MAHASISWA', label: 'NAMA MAHASISWA', tipe: 'text', pengubah: 'judul' },
              { kunci: 'NIM', label: 'NIM', tipe: 'text', pengubah: '' },
              { kunci: 'MATA_KULIAH', label: 'MATA KULIAH', tipe: 'text', pengubah: '' },
              { kunci: 'KEPERLUAN', label: 'KEPERLUAN', tipe: 'text', pengubah: 'bawaan:Administrasi Akademik' }
            ]),
            versi: 1,
            aktif: 'Ya'
          },
          {
            id: 'TPL-SK-SEMPRO',
            kode: 'SK-SKRIPSI',
            nama: 'Lembar Rekomendasi Layak Seminar Proposal Skripsi',
            modul: 'Skripsi',
            engine: 'docs',
            kontenTeks: 'REKOMENDASI SEMINAR PROPOSAL SKRIPSI\nNomor: {{NOMOR}}\n\nBerdasarkan riwayat bimbingan di {{INSTITUSI_NAMA}}, mahasiswa:\nNama : {{NAMA_MAHASISWA | kapital}}\nNIM : {{NIM}}\nJudul Skripsi : {{JUDUL_SKRIPSI}}\nJumlah Pertemuan ACC : {{JUMLAH_PERTEMUAN}} Sesi\n\ndinyatakan LAYAK maju Seminar Proposal pada {{TANGGAL}}.\nPembimbing: {{NAMA_PEJABAT_1}} ({{NIP_1}})\nVerifikasi QR: {{KODE_VERIFIKASI}}',
            bidang: JSON.stringify([
              { kunci: 'NAMA_MAHASISWA', label: 'NAMA MAHASISWA', tipe: 'text', pengubah: 'kapital' },
              { kunci: 'NIM', label: 'NIM', tipe: 'text', pengubah: '' },
              { kunci: 'JUDUL_SKRIPSI', label: 'JUDUL SKRIPSI', tipe: 'textarea', pengubah: '' },
              { kunci: 'JUMLAH_PERTEMUAN', label: 'JUMLAH PERTEMUAN', tipe: 'number', pengubah: '' }
            ]),
            versi: 1,
            aktif: 'Ya'
          }
        ],
        documents: [
          {
            id: 'DOK-DEMO01',
            templateId: 'TPL-SK-AKTIF',
            namaTemplate: 'Surat Keterangan Mengikuti Perkuliahan',
            versi: 1,
            nomor: '001/SK-KULIAH/LMS-ALFIN/XII/2026',
            status: 'TERBIT',
            idMahasiswa: 'USR-MHS-01',
            dataIsian: JSON.stringify({
              NAMA_MAHASISWA: 'Ahmad Fauzi',
              NIM: '2024001',
              MATA_KULIAH: 'IF301 Pemrograman Web Lanjut',
              KEPERLUAN: 'Syarat Beasiswa Prestasi Akademik'
            }),
            kodeVerifikasi: 'ALFINDOC2026A1.8B4E2F9C10',
            hashPdf: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
            berkasUrl: '',
            dibuat: hariLalu(6) + 'T08:00:00Z',
            terbit: hariLalu(6) + 'T09:15:00Z',
            oleh: 'USR-MHS-01'
          }
        ]
      },
      dispensasi: [],
      reminderLogs: [],
      auditLogs: [
        { id_log: 'LOG-01', waktu: new Date().toISOString(), id_user: 'SYSTEM', peran: 'SYSTEM', aksi: 'BOOT_READY', detail_tersamar: '{"engine":"Scale-Turbo V2","cache":"Aktif"}' }
      ]
    };
  }

  let _db = null;
  let _session = null;

  function loadDb() {
    if (_db) return _db;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        _db = JSON.parse(raw);
        return _db;
      }
    } catch (e) {}
    _db = createSeedDatabase();
    saveDb();
    return _db;
  }

  function saveDb() {
    try {
      if (_db) localStorage.setItem(STORAGE_KEY, JSON.stringify(_db));
    } catch (e) {}
  }

  function resetDemoDb() {
    _db = createSeedDatabase();
    saveDb();
    return _db;
  }

  function getSession() {
    if (_session) return _session;
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      if (raw) _session = JSON.parse(raw);
    } catch (e) {}
    return _session;
  }

  function setSession(sessObj) {
    _session = sessObj;
    try {
      if (sessObj) localStorage.setItem(SESSION_KEY, JSON.stringify(sessObj));
      else localStorage.removeItem(SESSION_KEY);
    } catch (e) {}
  }

  function applyBootstrapFromServer(boot, user, token) {
    const db = loadDb();
    if (boot.settings) db.settings = Object.assign({}, db.settings, boot.settings);
    if (Array.isArray(boot.users)) db.users = boot.users;
    if (Array.isArray(boot.courses)) db.courses = boot.courses;
    if (Array.isArray(boot.enrollments)) db.enrollments = boot.enrollments;
    if (Array.isArray(boot.resources)) db.resources = boot.resources;
    if (Array.isArray(boot.attendance)) db.attendance = boot.attendance;
    if (Array.isArray(boot.tasks)) db.tasks = boot.tasks;
    if (Array.isArray(boot.submissions)) db.submissions = boot.submissions;
    if (Array.isArray(boot.thesisLogs)) db.thesisLogs = boot.thesisLogs;
    if (Array.isArray(boot.rewards)) db.rewards = boot.rewards;
    if (Array.isArray(boot.pointTransactions)) db.pointTransactions = boot.pointTransactions;
    if (boot.docSummary) db.docSummary = boot.docSummary;
    if (Array.isArray(boot.auditLogs)) db.auditLogs = boot.auditLogs;
    if (boot.linkedStudent) db.linkedStudent = boot.linkedStudent;
    if (Array.isArray(boot.leaderboard)) db.leaderboard = boot.leaderboard;
    saveDb();

    if (user) {
      setSession({
        token: token || (_session && _session.token) || 'LOCAL_DEMO_SESSION',
        user: user
      });
    }
  }

  /**
   * Menghasilkan tampilan state yang sudah terisolasi ketat sesuai peran login (RBAC)
   * sehingga feedback privat mahasiswa lain tidak pernah bocor.
   */
  function getScopedView() {
    const db = loadDb();
    const sess = getSession();
    if (!sess || !sess.user) return null;

    const currentUser = db.users.find(function (u) { return u.id_user === sess.user.id_user; }) || sess.user;
    const role = currentUser.peran;

    const leaderboard = (db.leaderboard && db.leaderboard.length ? db.leaderboard : db.users
      .filter(function (u) { return u.peran === 'Mahasiswa' && u.status_aktif === 'Aktif'; })
      .sort(function (a, b) { return Number(b.total_poin || 0) - Number(a.total_poin || 0); }));

    if (role === 'Admin') {
      return {
        role: role,
        user: currentUser,
        settings: db.settings,
        users: db.users,
        courses: db.courses,
        enrollments: db.enrollments,
        resources: db.resources,
        attendance: db.attendance,
        tasks: db.tasks,
        submissions: db.submissions,
        thesisLogs: db.thesisLogs,
        rewards: db.rewards,
        pointTransactions: db.pointTransactions,
        docSummary: db.docSummary,
        dispensasi: db.dispensasi || [],
        auditLogs: db.auditLogs || [],
        leaderboard: leaderboard
      };
    }

    const targetId = role === 'OrangTua' ? currentUser.id_mahasiswa_terkait : currentUser.id_user;
    const linkedStudent = db.linkedStudent || db.users.find(function (u) { return u.id_user === targetId; }) || currentUser;
    const myEnr = db.enrollments.filter(function (e) { return e.id_mahasiswa === targetId; });
    const myCourseIds = myEnr.map(function (e) { return e.id_mk; });

    return {
      role: role,
      user: currentUser,
      student: linkedStudent,
      settings: db.settings,
      courses: myCourseIds.length ? db.courses.filter(function (c) { return myCourseIds.indexOf(c.id_mk) > -1; }) : db.courses,
      allCourses: db.courses,
      enrollments: myEnr,
      resources: db.resources,
      attendance: db.attendance.filter(function (a) { return a.id_mahasiswa === targetId; }),
      tasks: db.tasks.filter(function (t) { return !myCourseIds.length || myCourseIds.indexOf(t.id_mk) > -1; }),
      submissions: db.submissions.filter(function (s) { return s.id_mahasiswa === targetId; }),
      thesisLogs: db.thesisLogs.filter(function (b) { return b.id_mahasiswa === targetId; }),
      rewards: db.rewards.filter(function (r) { return r.status_aktif === 'Aktif'; }),
      pointTransactions: db.pointTransactions.filter(function (p) { return p.id_mahasiswa === targetId; }),
      docSummary: {
        templates: (db.docSummary && db.docSummary.templates) || [],
        documents: ((db.docSummary && db.docSummary.documents) || []).filter(function (d) { return d.idMahasiswa === targetId; })
      },
      leaderboard: leaderboard
    };
  }

  window.LMSStore = {
    loadDb: loadDb,
    saveDb: saveDb,
    resetDemoDb: resetDemoDb,
    getSession: getSession,
    setSession: setSession,
    applyBootstrapFromServer: applyBootstrapFromServer,
    getScopedView: getScopedView
  };
})();
