/**
 * ============================================================================
 * SPA CONTROLLER & INSTANT-UX RENDERER — LMS MUH. ALFIN RAMADHAN
 * ============================================================================
 * Perpindahan menu & tab 0ms (tanpa delay) berbasis memori Store + Optimistic UI.
 * Mencakup 3 Portal Peran: Mahasiswa, Dosen/Administrator, dan Orang Tua.
 * ============================================================================
 */

(function () {
  const UI = {
    route: 'dashboard',
    loginRoleTab: 'mahasiswa',
    globalSearch: '',
    // Filter states
    cardStudentId: '',
    resourceTab: 'Modul Ajar',
    resourceCourse: 'ALL',
    taskCat: 'ALL',
    taskStatus: 'ALL',
    attSubTab: 'presensi',
    adminAttCourse: 'MK-IF301',
    adminAttMeet: 5,
    adminAttDate: new Date().toISOString().slice(0, 10),
    adminAttDraft: {},
    gradingTaskId: 'TGS-02',
    gradingStudentIdx: 0,
    adminTaskSubTab: 'grading', // grading | tasks | reminder
    rewardFilter: 'ALL',
    parentTab: 'ringkasan',
    reportStart: new Date(Date.now() - 60 * 86400000).toISOString().slice(0, 10),
    reportEnd: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
    reportCourse: 'ALL',
    reportType: 'gabungan',
    systemTab: 'users',
    migrasiPreview: null,
    reminderPreview: null
  };

  function esc(v) {
    return String(v === undefined || v === null ? '' : v)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function fmtDate(iso) {
    if (!iso) return '-';
    const d = new Date(iso);
    if (isNaN(d.getTime())) return String(iso);
    return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
  }

  function fmtDateTime(iso) {
    if (!iso) return '-';
    const d = new Date(iso);
    if (isNaN(d.getTime())) return String(iso);
    return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  }

  function isH1Urgent(dueStr) {
    if (!dueStr) return false;
    const diffH = (new Date(dueStr).getTime() - Date.now()) / 3600000;
    return diffH > -6 && diffH <= 36;
  }

  function greetingTime() {
    const h = new Date().getHours();
    if (h < 11) return 'Selamat Pagi';
    if (h < 15) return 'Selamat Siang';
    if (h < 18) return 'Selamat Sore';
    return 'Selamat Malam';
  }

  function initials(name) {
    return String(name || 'U').split(/\s+/).slice(0, 2).map(function (w) { return w[0] || ''; }).join('').toUpperCase();
  }

  function toast(msg, icon, color) {
    const root = document.getElementById('toast-root');
    if (!root) return;
    const el = document.createElement('div');
    el.className = 'toast-item';
    el.innerHTML = '<span class="material-symbols-outlined" style="color:' + (color || '#10b981') + '">' + (icon || 'check_circle') + '</span>' +
      '<span>' + esc(msg) + '</span>';
    root.appendChild(el);
    setTimeout(function () {
      el.style.opacity = '0';
      el.style.transition = 'opacity 0.2s ease';
      setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 220);
    }, 3200);
  }

  function openModal(title, htmlContent, maxWidth) {
    const root = document.getElementById('modal-root');
    root.innerHTML =
      '<div class="modal-backdrop" onclick="if(event.target===this)LMSApp.closeModal()">' +
        '<div class="modal-panel" style="' + (maxWidth ? 'max-width:' + maxWidth + 'px' : '') + '">' +
          '<div class="modal-header">' +
            '<h3 class="text-lg font-bold">' + esc(title) + '</h3>' +
            '<button class="btn btn-sm btn-outline" onclick="LMSApp.closeModal()"><span class="material-symbols-outlined">close</span></button>' +
          '</div>' +
          '<div>' + htmlContent + '</div>' +
        '</div>' +
      '</div>';
  }

  function closeModal() {
    const root = document.getElementById('modal-root');
    if (root) root.innerHTML = '';
  }

  function navigate(route) {
    UI.route = route;
    const sb = document.querySelector('.sidebar');
    const bd = document.querySelector('.sidebar-backdrop');
    if (sb) sb.classList.remove('open');
    if (bd) bd.classList.remove('open');
    render();
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  function toggleMobileMenu() {
    const sb = document.querySelector('.sidebar');
    const bd = document.querySelector('.sidebar-backdrop');
    if (sb && bd) {
      sb.classList.toggle('open');
      bd.classList.toggle('open');
    }
  }

  // ==========================================================================
  // MASTER RENDER (0ms Synchronous DOM Update)
  // ==========================================================================
  function render() {
    const view = window.LMSStore.getScopedView();
    const root = document.getElementById('app-root');
    if (!view) {
      root.innerHTML = renderLoginScreen();
      return;
    }

    if (view.role === 'OrangTua') {
      root.innerHTML = renderParentPortal(view);
      return;
    }

    const navItems = view.role === 'Admin' ? getAdminNav(view) : getStudentNav(view);
    const validRoutes = navItems.map(function (n) { return n.id; });
    if (validRoutes.indexOf(UI.route) === -1) UI.route = 'dashboard';

    const perfLabel = window.LMSApi.isLiveMode()
      ? 'GAS Cloud • ' + (window.LMSApi.Perf.lastServerMs || '<50') + 'ms'
      : 'Mode Instan • 0ms';

    root.innerHTML =
      '<div class="app-shell">' +
        '<div class="sidebar-backdrop" onclick="LMSApp.toggleMobileMenu()"></div>' +
        '<aside class="sidebar">' +
          '<div>' +
            '<div class="sidebar-brand">' +
              '<div class="brand-icon"><span class="material-symbols-outlined">school</span></div>' +
              '<div style="min-width:0">' +
                '<div class="font-heading font-bold" style="font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(view.settings.nama_lms) + '</div>' +
                '<div class="text-xs text-muted">' + esc(view.settings.semester_aktif) + '</div>' +
              '</div>' +
            '</div>' +
            '<div class="sidebar-section-label">' + (view.role === 'Admin' ? 'Panel Dosen & Akademik' : 'Menu Perkuliahan') + '</div>' +
            '<nav class="sidebar-nav">' +
              navItems.map(function (item) {
                const active = UI.route === item.id ? ' active' : '';
                return '<button type="button" class="nav-item' + active + '" onclick="LMSApp.navigate(\'' + item.id + '\')">' +
                  '<span class="nav-item-left">' +
                    '<span class="material-symbols-outlined" style="font-size:20px">' + item.icon + '</span>' +
                    '<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(item.label) + '</span>' +
                  '</span>' +
                  (item.badge ? '<span class="nav-badge">' + esc(item.badge) + '</span>' : '') +
                '</button>';
              }).join('') +
            '</nav>' +
          '</div>' +
          '<div class="sidebar-footer">' +
            '<div class="flex items-center justify-between px-2 mb-2 text-xs text-muted">' +
              '<span class="flex items-center gap-1"><span style="width:7px;height:7px;border-radius:50%;background:#10b981;display:inline-block"></span>' + esc(perfLabel) + '</span>' +
            '</div>' +
            '<button type="button" class="btn btn-danger w-full" onclick="LMSApp.logout()">' +
              '<span class="material-symbols-outlined" style="font-size:19px">logout</span>' +
              '<span>Keluar Akun</span>' +
            '</button>' +
          '</div>' +
        '</aside>' +

        '<div class="workspace">' +
          '<header class="topbar">' +
            '<div class="flex items-center gap-3" style="flex:1;min-width:0">' +
              '<button type="button" class="btn btn-outline btn-sm mobile-menu-trigger" onclick="LMSApp.toggleMobileMenu()">' +
                '<span class="material-symbols-outlined">menu</span>' +
              '</button>' +
              '<div class="topbar-search">' +
                '<span class="material-symbols-outlined search-icon">search</span>' +
                '<input type="text" placeholder="Cari materi, tugas, mahasiswa..." value="' + esc(UI.globalSearch) + '" oninput="LMSApp.onGlobalSearch(this.value)" />' +
              '</div>' +
            '</div>' +
            '<div class="flex items-center gap-3">' +
              (view.role === 'Mahasiswa'
                ? '<button type="button" class="badge badge-amber" style="padding:7px 13px;font-size:12.5px" onclick="LMSApp.navigate(\'rewards\')">' +
                    '<span class="material-symbols-outlined icon-fill" style="font-size:17px">redeem</span>' +
                    '<span>' + Number(view.user.total_poin || 0) + ' Pts</span>' +
                  '</button>'
                : '<button type="button" class="btn btn-purple btn-sm" onclick="LMSApp.openAwardGiftModal()">' +
                    '<span class="material-symbols-outlined" style="font-size:17px">redeem</span>' +
                    '<span>+ Beri Gift</span>' +
                  '</button>') +
              '<button type="button" class="btn btn-outline btn-sm" title="Verifikasi QR Dokumen / Kartu" onclick="LMSApp.openQrVerifyModal()">' +
                '<span class="material-symbols-outlined" style="font-size:18px">qr_code_scanner</span>' +
              '</button>' +
              '<div class="flex items-center gap-2" style="cursor:pointer" onclick="LMSApp.navigate(\'' + (view.role === 'Admin' ? 'settings' : 'profile') + '\')">' +
                renderAvatar(view.user) +
                '<div style="display:flex;flex-direction:column" class="hide-sm">' +
                  '<span class="font-heading font-bold text-sm" style="line-height:1.2">' + esc(view.user.nama_lengkap.split(',')[0]) + '</span>' +
                  '<span class="text-xs text-muted">' + (view.role === 'Admin' ? 'Dosen / Admin' : 'NIM: ' + esc(view.user.nim_nidn)) + '</span>' +
                '</div>' +
              '</div>' +
            '</div>' +
          '</header>' +

          '<main class="main-container">' +
            renderActiveRoute(view) +
          '</main>' +

          renderMobileBottomNav(view, navItems) +
        '</div>' +
      '</div>';
  }

  function renderAvatar(u, sizePx) {
    const s = sizePx || 36;
    if (u && u.foto_url) {
      return '<img src="' + esc(u.foto_url) + '" alt="Avatar" class="avatar" style="width:' + s + 'px;height:' + s + 'px" />';
    }
    return '<div class="avatar" style="width:' + s + 'px;height:' + s + 'px;font-size:' + Math.round(s * 0.38) + 'px">' + esc(initials(u && u.nama_lengkap)) + '</div>';
  }

  function getStudentNav(view) {
    const urgentCount = view.tasks.filter(function (t) {
      const sub = view.submissions.find(function (s) { return s.id_tugas === t.id_tugas; });
      return (!sub || sub.status_penilaian === 'Belum Kumpul') && isH1Urgent(t.batas_waktu);
    }).length;

    return [
      { id: 'dashboard', label: 'Dashboard', icon: 'dashboard' },
      { id: 'digital-card', label: 'Kartu Mahasiswa', icon: 'badge' },
      { id: 'resources', label: 'Pusat Sumber Belajar', icon: 'auto_stories' },
      { id: 'tasks', label: 'Tugas & Nilai Rubrik', icon: 'assignment', badge: urgentCount ? String(urgentCount) : '' },
      { id: 'attendance-thesis', label: 'Presensi & Skripsi', icon: 'fact_check' },
      { id: 'rewards', label: 'Gift & Tukar Poin', icon: 'redeem' },
      { id: 'documents', label: 'Surat & Dokumen QR', icon: 'verified' },
      { id: 'profile', label: 'Edit Profil Saya', icon: 'manage_accounts' }
    ];
  }

  function getAdminNav(view) {
    const waitingGrade = view.submissions.filter(function (s) { return s.status_penilaian === 'Menunggu Penilaian'; }).length;
    const waitingClaims = view.pointTransactions.filter(function (t) { return t.status_klaim === 'Menunggu_ACC'; }).length;

    return [
      { id: 'dashboard', label: 'Dashboard Dosen', icon: 'dashboard' },
      { id: 'attendance-admin', label: 'Presensi Perkuliahan', icon: 'co_present' },
      { id: 'grading-admin', label: 'Tugas, Rubrik & H-1', icon: 'rate_review', badge: waitingGrade ? String(waitingGrade) : '' },
      { id: 'resources', label: 'Modul, Link & Template', icon: 'auto_stories' },
      { id: 'courses-admin', label: 'Mata Kuliah & Jadwal', icon: 'calendar_month' },
      { id: 'thesis-admin', label: 'Bimbingan Skripsi', icon: 'menu_book' },
      { id: 'rewards', label: 'Gift Poin & Hadiah', icon: 'redeem', badge: waitingClaims ? String(waitingClaims) : '' },
      { id: 'digital-card', label: 'Kartu Digital Kelas', icon: 'badge' },
      { id: 'documents', label: 'Mesin Dokumen QR', icon: 'verified' },
      { id: 'reports', label: 'Laporan & Ekspor', icon: 'analytics' },
      { id: 'settings', label: 'Pengguna & Situs', icon: 'settings' }
    ];
  }

  function renderMobileBottomNav(view, navItems) {
    const top4 = navItems.slice(0, 4);
    return '<nav class="mobile-bottom-nav">' +
      top4.map(function (it) {
        return '<button type="button" class="mob-nav-btn' + (UI.route === it.id ? ' active' : '') + '" onclick="LMSApp.navigate(\'' + it.id + '\')">' +
          '<span class="material-symbols-outlined" style="font-size:21px">' + it.icon + '</span>' +
          '<span>' + esc(it.label.split(' ')[0]) + '</span>' +
        '</button>';
      }).join('') +
      '<button type="button" class="mob-nav-btn" onclick="LMSApp.toggleMobileMenu()">' +
        '<span class="material-symbols-outlined" style="font-size:21px">apps</span>' +
        '<span>Lainnya</span>' +
      '</button>' +
    '</nav>';
  }

  function renderActiveRoute(view) {
    if (view.role === 'Mahasiswa') {
      switch (UI.route) {
        case 'dashboard':         return renderStudentDashboard(view);
        case 'digital-card':      return renderDigitalCardPage(view);
        case 'resources':         return renderResourcesHub(view);
        case 'tasks':             return renderStudentTasksPage(view);
        case 'attendance-thesis': return renderStudentAttendanceThesis(view);
        case 'rewards':           return renderRewardsPage(view);
        case 'documents':         return renderDocEnginePage(view);
        case 'profile':           return renderProfilePage(view);
      }
    } else {
      switch (UI.route) {
        case 'dashboard':         return renderAdminDashboard(view);
        case 'attendance-admin':  return renderAdminAttendancePage(view);
        case 'grading-admin':     return renderAdminGradingAndReminderPage(view);
        case 'resources':         return renderResourcesHub(view);
        case 'courses-admin':     return renderAdminCoursesPage(view);
        case 'thesis-admin':      return renderAdminThesisPage(view);
        case 'rewards':           return renderRewardsPage(view);
        case 'digital-card':      return renderDigitalCardPage(view);
        case 'documents':         return renderDocEnginePage(view);
        case 'reports':           return renderReportsPage(view);
        case 'settings':          return renderSystemSettingsPage(view);
      }
    }
    return renderStudentDashboard(view);
  }

  // ==========================================================================
  // 1. LOGIN SCREEN MULTI-PERAN + DEMO SANDBOX + VERIFIKASI QR PUBLIK
  // ==========================================================================
  function renderLoginScreen() {
    const db = window.LMSStore.loadDb();
    const s = db.settings;
    const roleMeta = {
      mahasiswa: { labelId: 'NIM atau Email Mahasiswa', phId: 'Contoh: 2024001', labelSec: 'PIN / Kata Sandi Mahasiswa', hint: 'Akses modul, presensi, tugas, skripsi & kartu digital', badge: 'Portal Mahasiswa' },
      dosen: { labelId: 'NIDN / NIP / Email Dosen', phId: 'Contoh: 198905202022031001', labelSec: 'Kata Sandi Pengampu / Admin', hint: 'Kelola kelas, rubrik, feedback privat, gift & laporan', badge: 'Otoritas Dosen' },
      orangtua: { labelId: 'Nomor WhatsApp / ID Wali', phId: 'Contoh: 081355556666', labelSec: 'Kode Akses Monitoring Wali', hint: 'Pantau kehadiran, ketuntasan tugas & nilai ananda', badge: 'Monitoring Wali' }
    }[UI.loginRoleTab];

    return '<div class="auth-shell">' +
      '<header class="auth-topbar">' +
        '<div class="flex items-center gap-3">' +
          '<div class="brand-icon"><span class="material-symbols-outlined">school</span></div>' +
          '<div>' +
            '<div class="font-heading font-bold">' + esc(s.nama_lms) + '</div>' +
            '<div class="text-xs text-muted">Portal Pembelajaran &amp; Akademik Terpadu</div>' +
          '</div>' +
        '</div>' +
        '<div class="flex items-center gap-2">' +
          '<button type="button" class="btn btn-outline btn-sm" onclick="LMSApp.openQrVerifyModal()">' +
            '<span class="material-symbols-outlined" style="font-size:17px">verified</span>' +
            '<span>Cek Keaslian QR</span>' +
          '</button>' +
          '<span class="badge badge-green"><span style="width:7px;height:7px;border-radius:50%;background:#10b981"></span>' + (window.LMSApi.isLiveMode() ? 'Cloud GAS Aktif' : 'Siap Pakai') + '</span>' +
        '</div>' +
      '</header>' +

      '<main class="auth-main">' +
        '<div class="auth-card">' +
          '<div style="text-align:center">' +
            '<div style="width:56px;height:56px;border-radius:16px;background:var(--primary-soft);color:var(--primary);display:inline-flex;align-items:center;justify-content:center;margin-bottom:10px">' +
              '<span class="material-symbols-outlined icon-fill" style="font-size:30px">school</span>' +
            '</div>' +
            '<h1 style="font-size:21px">' + esc(s.nama_lms) + '</h1>' +
            '<p class="text-sm text-muted mt-1">' + esc(s.semester_aktif) + ' • ' + esc(s.prodi) + '</p>' +
            '<div class="mt-2"><span class="badge badge-blue"><span class="material-symbols-outlined" style="font-size:14px">verified_user</span>Dosen: ' + esc(s.nama_dosen) + '</span></div>' +
          '</div>' +

          '<div class="role-tabs">' +
            '<button type="button" class="role-tab' + (UI.loginRoleTab === 'mahasiswa' ? ' active' : '') + '" onclick="LMSApp.setLoginTab(\'mahasiswa\')">🎓 Mahasiswa</button>' +
            '<button type="button" class="role-tab' + (UI.loginRoleTab === 'dosen' ? ' active' : '') + '" onclick="LMSApp.setLoginTab(\'dosen\')">👨‍🏫 Dosen</button>' +
            '<button type="button" class="role-tab' + (UI.loginRoleTab === 'orangtua' ? ' active' : '') + '" onclick="LMSApp.setLoginTab(\'orangtua\')">👨‍👩‍👧 Orang Tua</button>' +
          '</div>' +

          '<div class="flex items-center justify-between px-3 py-2 mb-3" style="background:var(--primary-soft);border-radius:11px">' +
            '<span class="text-xs text-primary font-semibold">' + esc(roleMeta.hint) + '</span>' +
            '<span class="badge badge-blue" style="background:#fff">' + esc(roleMeta.badge) + '</span>' +
          '</div>' +

          '<form onsubmit="LMSApp.submitLogin(event)">' +
            '<div class="form-group">' +
              '<label class="form-label">' + esc(roleMeta.labelId) + '</label>' +
              '<input id="login-id" class="form-control" type="text" placeholder="' + esc(roleMeta.phId) + '" required />' +
            '</div>' +
            '<div class="form-group">' +
              '<label class="form-label">' + esc(roleMeta.labelSec) + '</label>' +
              '<input id="login-sec" class="form-control" type="password" placeholder="Masukkan PIN atau kata sandi akun" required />' +
            '</div>' +
            '<button type="submit" class="btn btn-primary btn-lg w-full mt-2">' +
              '<span>Masuk ke Portal Akademik</span>' +
              '<span class="material-symbols-outlined" style="font-size:18px">arrow_forward</span>' +
            '</button>' +
          '</form>' +

          (!window.LMSApi.isLiveMode()
            ? '<div class="mt-4" style="background:var(--surface-low);padding:13px;border-radius:13px">' +
                '<div class="text-xs font-bold mb-2 flex items-center gap-1">' +
                  '<span class="material-symbols-outlined" style="font-size:16px;color:var(--tertiary)">bolt</span>' +
                  '<span>Akses Cepat Demo Interaktif (UAT 0ms — Klik Langsung Masuk):</span>' +
                '</div>' +
                '<div class="flex flex-col gap-2">' +
                  '<button type="button" class="btn btn-outline btn-sm w-full justify-between" onclick="LMSApp.demoLogin(\'USR-MHS-01\')">' +
                    '<span><strong class="text-primary">[Mahasiswa]</strong> Ahmad Fauzi (NIM: 2024001)</span>' +
                    '<span class="material-symbols-outlined" style="font-size:16px">login</span>' +
                  '</button>' +
                  '<button type="button" class="btn btn-outline btn-sm w-full justify-between" onclick="LMSApp.demoLogin(\'USR-ADMIN-01\')">' +
                    '<span><strong class="text-purple">[Dosen / Admin]</strong> Muh. Alfin Ramadhan, M.Kom.</span>' +
                    '<span class="material-symbols-outlined" style="font-size:16px">login</span>' +
                  '</button>' +
                  '<button type="button" class="btn btn-outline btn-sm w-full justify-between" onclick="LMSApp.demoLogin(\'USR-ORTU-01\')">' +
                    '<span><strong style="color:var(--tertiary)">[Orang Tua]</strong> Wali Mahasiswa (Ahmad Fauzi)</span>' +
                    '<span class="material-symbols-outlined" style="font-size:16px">login</span>' +
                  '</button>' +
                '</div>' +
              '</div>'
            : '') +
        '</div>' +
      '</main>' +
    '</div>';
  }

  // ==========================================================================
  // 2. STUDENT DASHBOARD (W-02)
  // ==========================================================================
  function renderStudentDashboard(view) {
    const presentCount = view.attendance.filter(function (a) { return a.status === 'Hadir'; }).length;
    const totalAtt = view.attendance.length || 1;
    const attPct = Math.round((presentCount / totalAtt) * 100);

    const gradedSubs = view.submissions.filter(function (s) { return s.status_penilaian === 'Dinilai' && s.nilai_angka !== ''; });
    const avgScore = gradedSubs.length
      ? (gradedSubs.reduce(function (acc, s) { return acc + Number(s.nilai_angka || 0); }, 0) / gradedSubs.length).toFixed(1)
      : '0.0';

    const urgentTask = view.tasks.find(function (t) {
      const sub = view.submissions.find(function (s) { return s.id_tugas === t.id_tugas; });
      return (!sub || sub.status_penilaian === 'Belum Kumpul');
    });

    return '<div class="grid-12">' +
      // KOLOM KIRI (8 Kolom)
      '<div class="col-8 flex flex-col gap-4">' +
        // Hero Banner
        '<section class="hero-banner">' +
          '<div style="max-width:540px">' +
            '<span class="badge badge-blue mb-2"><span style="width:7px;height:7px;border-radius:50%;background:var(--primary)"></span>' + esc(view.settings.semester_aktif) + '</span>' +
            '<h1 style="font-size:26px;margin-top:4px">' + greetingTime() + ', <span class="text-primary">' + esc(view.user.nama_lengkap) + '!</span> 👋</h1>' +
            '<p class="text-muted mt-2">Anda terdaftar pada <strong>' + view.courses.length + ' mata kuliah aktif</strong> di bawah bimbingan <strong>' + esc(view.settings.nama_dosen) + '</strong>.</p>' +
            '<div class="flex flex-wrap gap-2 mt-4">' +
              '<button type="button" class="btn btn-primary" onclick="LMSApp.navigate(\'resources\')">' +
                '<span>Buka Modul &amp; Materi</span><span class="material-symbols-outlined" style="font-size:18px">arrow_forward</span>' +
              '</button>' +
              '<button type="button" class="btn btn-outline" onclick="LMSApp.navigate(\'attendance-thesis\')">' +
                '<span class="material-symbols-outlined text-primary" style="font-size:18px">menu_book</span><span>Log Bimbingan Skripsi</span>' +
              '</button>' +
            '</div>' +
          '</div>' +
          '<div style="width:92px;height:92px;border-radius:24px;background:#fff;display:flex;align-items:center;justify-content:center;box-shadow:var(--shadow-md);flex-shrink:0">' +
            '<span class="material-symbols-outlined icon-fill text-primary" style="font-size:52px">auto_stories</span>' +
          '</div>' +
        '</section>' +

        // Pengingat Tugas H-1 Mendesak
        (urgentTask
          ? '<section class="card flex items-center justify-between flex-wrap gap-3" style="border-left:5px solid var(--amber)">' +
              '<div class="flex items-start gap-3">' +
                '<div style="width:46px;height:46px;border-radius:12px;background:var(--amber-soft);color:var(--tertiary);display:flex;align-items:center;justify-content:center;flex-shrink:0">' +
                  '<span class="material-symbols-outlined icon-fill">timer</span>' +
                '</div>' +
                '<div>' +
                  '<div class="flex items-center gap-2 flex-wrap">' +
                    '<span class="badge badge-amber">Pengingat H-1 Due Date ⚠️</span>' +
                    '<span class="text-xs text-muted">' + esc(urgentTask.kategori_nilai) + ' • Bobot ' + esc(urgentTask.bobot_persen) + '%</span>' +
                  '</div>' +
                  '<h3 class="mt-1" style="font-size:15.5px">' + esc(urgentTask.judul_tugas) + '</h3>' +
                  '<p class="text-xs text-crimson font-semibold mt-1">Batas Waktu: ' + esc(fmtDateTime(urgentTask.batas_waktu)) + '</p>' +
                '</div>' +
              '</div>' +
              '<button type="button" class="btn btn-primary" onclick="LMSApp.openSubmitTaskModal(\'' + urgentTask.id_tugas + '\')">' +
                '<span class="material-symbols-outlined" style="font-size:18px">upload_file</span><span>Kumpulkan Sekarang</span>' +
              '</button>' +
            '</section>'
          : '') +

        // Ringkasan Presensi & Nilai
        '<section class="card">' +
          '<div class="flex items-center justify-between mb-3">' +
            '<div>' +
              '<h2 style="font-size:17px">Ringkasan Kehadiran &amp; Capaian Nilai</h2>' +
              '<p class="text-xs text-muted">Akumulasi presensi kelas dan evaluasi rubrik tugas Anda</p>' +
            '</div>' +
            '<span class="badge badge-green">Mahasiswa Aktif</span>' +
          '</div>' +
          '<div class="grid-2">' +
            '<div style="background:var(--bg-canvas);padding:16px;border-radius:14px">' +
              '<div class="flex items-center justify-between mb-2">' +
                '<span class="font-heading font-bold">Kehadiran Perkuliahan</span>' +
                '<span class="text-xl font-bold text-emerald">' + attPct + '%</span>' +
              '</div>' +
              '<div class="progress-track mb-3"><div class="progress-fill emerald" style="width:' + attPct + '%"></div></div>' +
              '<div class="text-xs text-muted">' + presentCount + ' Hadir dari ' + view.attendance.length + ' pertemuan tercatat</div>' +
            '</div>' +
            '<div style="background:var(--bg-canvas);padding:16px;border-radius:14px">' +
              '<div class="flex items-center justify-between mb-2">' +
                '<span class="font-heading font-bold">Rata-rata Nilai Tugas</span>' +
                '<span class="text-xl font-bold text-primary">' + avgScore + ' <span class="text-xs text-muted">/ 100</span></span>' +
              '</div>' +
              '<div class="progress-track mb-3"><div class="progress-fill" style="width:' + Math.min(100, Number(avgScore)) + '%"></div></div>' +
              '<div class="text-xs text-muted">' + gradedSubs.length + ' dari ' + view.tasks.length + ' penugasan telah dinilai</div>' +
            '</div>' +
          '</div>' +
        '</section>' +

        // Daftar Mata Kuliah yang Diambil
        '<section class="card">' +
          '<div class="flex items-center justify-between mb-3">' +
            '<h2 style="font-size:17px">Mata Kuliah yang Diambil Semester Ini</h2>' +
            '<button type="button" class="text-xs text-primary font-bold" onclick="LMSApp.navigate(\'resources\')">Lihat Semua Modul →</button>' +
          '</div>' +
          '<div class="grid-2">' +
            view.courses.map(function (c) {
              return '<div style="background:var(--bg-canvas);padding:15px;border-radius:14px;border:1px solid var(--border-subtle)">' +
                '<div class="flex items-center justify-between mb-2">' +
                  '<span class="badge badge-blue">' + esc(c.kode_mk) + ' • ' + esc(c.sks) + ' SKS</span>' +
                  '<span class="text-xs text-muted">' + esc(c.kelas) + '</span>' +
                '</div>' +
                '<h3 style="font-size:15px">' + esc(c.nama_mk) + '</h3>' +
                '<p class="text-xs text-muted mt-1">' + esc(c.hari_jam) + ' • ' + esc(c.ruangan) + '</p>' +
              '</div>';
            }).join('') +
          '</div>' +
        '</section>' +
      '</div>' +

      // KOLOM KANAN (4 Kolom): Widget Kartu Digital Mahasiswa + Widget Gift Poin
      '<div class="col-4 flex flex-col gap-4">' +
        // Widget Kartu Digital (Bisa Diklik untuk Unduh PDF/JPG!)
        '<section class="card card-hover" style="cursor:pointer" onclick="LMSApp.navigate(\'digital-card\')" title="Klik untuk membuka & mengunduh Kartu Digital (PDF/JPG)">' +
          '<div class="flex items-center justify-between mb-3">' +
            '<div class="flex items-center gap-2">' +
              '<span class="material-symbols-outlined text-primary">badge</span>' +
              '<h3 style="font-size:15.5px">Kartu Digital Mahasiswa</h3>' +
            '</div>' +
            '<span class="badge badge-blue">Klik Unduh</span>' +
          '</div>' +
          '<div style="background:linear-gradient(135deg,#003ea1,#0053cd,#146bfb);color:#fff;padding:16px;border-radius:15px;box-shadow:var(--shadow-md)">' +
            '<div class="flex items-center justify-between text-xs" style="opacity:0.88;border-bottom:1px solid rgba(255,255,255,0.2);padding-bottom:8px;margin-bottom:12px">' +
              '<span>🎓 ' + esc(view.settings.nama_lms) + '</span>' +
              '<span class="font-mono">' + esc(view.settings.tahun_akademik) + '</span>' +
            '</div>' +
            '<div class="flex items-center gap-3">' +
              renderAvatar(view.user, 54) +
              '<div style="min-width:0">' +
                '<div class="font-heading font-bold" style="font-size:16px;color:#fff">' + esc(view.user.nama_lengkap) + '</div>' +
                '<div class="text-xs font-mono" style="color:#dae2ff">NIM: ' + esc(view.user.nim_nidn) + '</div>' +
                '<div class="text-xs" style="color:#dae2ff;overflow:hidden;text-overflow:ellipsis">' + esc(view.user.email) + '</div>' +
              '</div>' +
            '</div>' +
            '<div class="mt-3 pt-2" style="border-top:1px solid rgba(255,255,255,0.18)">' +
              '<div class="text-xs" style="color:#dae2ff;margin-bottom:5px">Mata Kuliah Diambil (' + view.courses.length + '):</div>' +
              '<div class="flex flex-wrap gap-1">' +
                view.courses.map(function (c) {
                  return '<span style="background:rgba(255,255,255,0.18);padding:2px 8px;border-radius:99px;font-size:10.5px;font-weight:600">' + esc(c.kode_mk) + ' ' + esc(c.nama_mk) + '</span>';
                }).join('') +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div class="flex gap-2 mt-3" onclick="event.stopPropagation()">' +
            '<button type="button" class="btn btn-primary btn-sm" style="flex:1" onclick="LMSApp.downloadCard(\'pdf\')">' +
              '<span class="material-symbols-outlined" style="font-size:16px">picture_as_pdf</span><span>PDF</span>' +
            '</button>' +
            '<button type="button" class="btn btn-soft btn-sm" style="flex:1" onclick="LMSApp.downloadCard(\'jpg\')">' +
              '<span class="material-symbols-outlined" style="font-size:16px">image</span><span>JPG</span>' +
            '</button>' +
          '</div>' +
        '</section>' +

        // Widget Gift Poin & Leaderboard
        '<section class="card">' +
          '<div class="flex items-center justify-between mb-2">' +
            '<div class="flex items-center gap-2">' +
              '<span class="material-symbols-outlined icon-fill text-purple">redeem</span>' +
              '<h3 style="font-size:15.5px">Dompet Poin &amp; Gift</h3>' +
            '</div>' +
            '<span class="badge badge-purple">' + Number(view.user.total_poin || 0) + ' Pts</span>' +
          '</div>' +
          '<p class="text-xs text-muted mb-3">Kumpulkan poin apresiasi dari dosen dan tukarkan ke Rupiah atau Voucher Indomaret!</p>' +
          '<button type="button" class="btn btn-purple w-full mb-4" onclick="LMSApp.navigate(\'rewards\')">' +
            '<span class="material-symbols-outlined" style="font-size:18px">shopping_bag</span><span>Tukar Voucher / Rupiah</span>' +
          '</button>' +
          '<div class="text-xs font-bold text-muted mb-2" style="text-transform:uppercase">Top Poin Kelas</div>' +
          '<div class="flex flex-col gap-2">' +
            view.leaderboard.slice(0, 3).map(function (m, idx) {
              return '<div class="flex items-center justify-between px-3 py-2" style="background:var(--bg-canvas);border-radius:10px">' +
                '<span class="text-sm font-semibold">#' + (idx + 1) + ' ' + esc(m.nama_lengkap) + '</span>' +
                '<span class="badge badge-amber">' + Number(m.total_poin || 0) + ' Pts</span>' +
              '</div>';
            }).join('') +
          '</div>' +
        '</section>' +
      '</div>' +
    '</div>';
  }

  // ==========================================================================
  // 3. KARTU DIGITAL MAHASISWA (W-03) — UNDUH PDF & JPG INSTAN
  // ==========================================================================
  function renderDigitalCardPage(view) {
    let targetStudent = view.user;
    let targetCourses = view.courses;

    if (view.role === 'Admin') {
      const mhsList = view.users.filter(function (u) { return u.peran === 'Mahasiswa'; });
      if (!UI.cardStudentId && mhsList.length) UI.cardStudentId = mhsList[0].id_user;
      targetStudent = mhsList.find(function (u) { return u.id_user === UI.cardStudentId; }) || mhsList[0] || view.user;
      const enrIds = view.enrollments
        .filter(function (e) { return e.id_mahasiswa === targetStudent.id_user; })
        .map(function (e) { return e.id_mk; });
      targetCourses = view.courses.filter(function (c) { return enrIds.indexOf(c.id_mk) > -1; });
    }

    const qrCodeText = 'KTM-' + targetStudent.id_user;

    return '<div style="max-width:740px;margin:0 auto">' +
      '<div class="flex items-center justify-between flex-wrap gap-3 mb-4">' +
        '<div>' +
          '<span class="badge badge-blue mb-1"><span class="material-symbols-outlined" style="font-size:14px">verified</span>Identitas Perkuliahan Terverifikasi</span>' +
          '<h1 style="font-size:23px">Kartu Digital Mahasiswa</h1>' +
          '<p class="text-sm text-muted">Memuat Nama, NIM, Email, Foto, serta daftar Mata Kuliah yang diambil.</p>' +
        '</div>' +
        (view.role === 'Admin'
          ? '<div>' +
              '<label class="form-label">Pilih Mahasiswa Kelas:</label>' +
              '<select class="form-control" onchange="LMSApp.selectCardStudent(this.value)">' +
                view.users.filter(function (u) { return u.peran === 'Mahasiswa'; }).map(function (m) {
                  return '<option value="' + esc(m.id_user) + '"' + (m.id_user === targetStudent.id_user ? ' selected' : '') + '>' + esc(m.nim_nidn) + ' — ' + esc(m.nama_lengkap) + '</option>';
                }).join('') +
              '</select>' +
            '</div>'
          : '') +
      '</div>' +

      '<div class="id-card-visual" onclick="LMSApp.downloadCard(\'pdf\', \'' + targetStudent.id_user + '\')" style="cursor:pointer" title="Klik kartu untuk langsung mengunduh PDF">' +
        '<div class="id-card-header">' +
          '<div class="flex items-center gap-3">' +
            '<div style="width:38px;height:38px;border-radius:10px;background:rgba(255,255,255,0.2);display:flex;align-items:center;justify-content:center">' +
              '<span class="material-symbols-outlined">school</span>' +
            '</div>' +
            '<div>' +
              '<div class="font-heading font-bold" style="font-size:14px;color:#fff;text-transform:uppercase">' + esc(view.settings.nama_lms) + '</div>' +
              '<div class="text-xs" style="color:#dae2ff">Kartu Peserta Mata Kuliah • ' + esc(view.settings.semester_aktif) + '</div>' +
            '</div>' +
          '</div>' +
          '<span class="badge" style="background:rgba(255,255,255,0.22);color:#fff">AKTIF</span>' +
        '</div>' +

        '<div style="padding:24px">' +
          '<div class="flex items-start gap-4 flex-wrap">' +
            '<div style="width:104px;height:126px;border-radius:14px;background:var(--surface-low);border:2px solid #b2c5ff;display:flex;align-items:center;justify-content:center;overflow:hidden;flex-shrink:0">' +
              (targetStudent.foto_url
                ? '<img src="' + esc(targetStudent.foto_url) + '" alt="Foto" style="width:100%;height:100%;object-fit:cover" />'
                : '<span class="font-heading font-bold text-primary" style="font-size:36px">' + esc(initials(targetStudent.nama_lengkap)) + '</span>') +
            '</div>' +
            '<div style="flex:1;min-width:220px">' +
              '<h2 style="font-size:21px">' + esc(targetStudent.nama_lengkap) + '</h2>' +
              '<div class="text-primary font-bold mt-1">NIM: ' + esc(targetStudent.nim_nidn) + ' • ' + esc(targetStudent.prodi_kelas) + '</div>' +
              '<div class="text-sm text-muted mt-1 flex items-center gap-1"><span class="material-symbols-outlined" style="font-size:16px">mail</span>' + esc(targetStudent.email) + '</div>' +
              '<div style="margin-top:12px;background:var(--surface-low);padding:10px 12px;border-radius:10px">' +
                '<div class="text-xs text-muted font-bold">DOSEN PENGAMPU:</div>' +
                '<div class="font-semibold text-sm">' + esc(view.settings.nama_dosen) + ' (NIDN: ' + esc(view.settings.nidn) + ')</div>' +
              '</div>' +
            '</div>' +
          '</div>' +

          '<div class="mt-4">' +
            '<div class="text-xs font-bold text-muted mb-2" style="text-transform:uppercase">Mata Kuliah yang Diambil:</div>' +
            '<div class="flex flex-wrap gap-2">' +
              (targetCourses.length
                ? targetCourses.map(function (c) {
                    return '<span class="badge badge-blue" style="padding:6px 12px;font-size:12px">' + esc(c.kode_mk) + ' — ' + esc(c.nama_mk) + ' (' + esc(c.sks) + ' SKS)</span>';
                  }).join('')
                : '<span class="text-xs text-muted">Belum ada mata kuliah tertaut.</span>') +
            '</div>' +
          '</div>' +

          '<div class="flex items-center justify-between mt-4 pt-3" style="border-top:1px solid var(--border-subtle)">' +
            '<div>' +
              '<div class="text-xs text-muted">Token Keaslian Kartu</div>' +
              '<div class="font-mono font-bold text-sm">' + esc(qrCodeText) + '</div>' +
            '</div>' +
            '<div style="padding:4px;border:1px solid var(--border-subtle);border-radius:8px;background:#fff">' +
              window.LMSExport.renderQrSvg(qrCodeText, 62) +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="id-card-stripe"></div>' +
      '</div>' +

      '<div class="flex gap-3 mt-4 justify-center flex-wrap" style="display:flex;justify-content:center">' +
        '<button type="button" class="btn btn-primary btn-lg" onclick="LMSApp.downloadCard(\'pdf\', \'' + targetStudent.id_user + '\')">' +
          '<span class="material-symbols-outlined">picture_as_pdf</span><span>Unduh Kartu Format PDF</span>' +
        '</button>' +
        '<button type="button" class="btn btn-outline btn-lg" onclick="LMSApp.downloadCard(\'jpg\', \'' + targetStudent.id_user + '\')">' +
          '<span class="material-symbols-outlined text-primary">image</span><span>Unduh Gambar (JPG Resolusi Tinggi)</span>' +
        '</button>' +
      '</div>' +
    '</div>';
  }

  // ==========================================================================
  // 4. PUSAT SUMBER BELAJAR (MODUL AJAR, LINK MATERI, TOOLS, TEMPLATE)
  // ==========================================================================
  function renderResourcesHub(view) {
    const categories = ['Modul Ajar', 'Link Materi', 'Tools', 'Template'];
    const allCourses = view.allCourses || view.courses;
    const q = UI.globalSearch.toLowerCase().trim();

    const filtered = view.resources.filter(function (r) {
      if (UI.resourceTab !== 'ALL' && r.kategori !== UI.resourceTab) return false;
      if (UI.resourceCourse !== 'ALL' && r.id_mk !== UI.resourceCourse) return false;
      if (q && (String(r.judul) + ' ' + String(r.deskripsi)).toLowerCase().indexOf(q) === -1) return false;
      return true;
    });

    return '<div class="flex flex-col gap-4">' +
      '<div class="flex items-center justify-between flex-wrap gap-3">' +
        '<div>' +
          '<h1 style="font-size:23px">Pusat Sumber Belajar &amp; Template Akademik</h1>' +
          '<p class="text-sm text-muted">Modul Ajar, Link Materi, Kumpulan Tools/Aplikasi, serta Template Pedoman KTI &amp; Skripsi.</p>' +
        '</div>' +
        (view.role === 'Admin'
          ? '<button type="button" class="btn btn-primary" onclick="LMSApp.openResourceModal()">' +
              '<span class="material-symbols-outlined">add_circle</span><span>+ Tambah Materi / Template</span>' +
            '</button>'
          : '') +
      '</div>' +

      '<div class="card flex items-center justify-between flex-wrap gap-3" style="padding:14px 18px">' +
        '<div class="pill-tabs">' +
          '<button type="button" class="pill-tab' + (UI.resourceTab === 'ALL' ? ' active' : '') + '" onclick="LMSApp.setResourceTab(\'ALL\')">Semua (' + view.resources.length + ')</button>' +
          categories.map(function (cat) {
            const cnt = view.resources.filter(function (x) { return x.kategori === cat; }).length;
            return '<button type="button" class="pill-tab' + (UI.resourceTab === cat ? ' active' : '') + '" onclick="LMSApp.setResourceTab(\'' + cat + '\')">' + esc(cat) + ' (' + cnt + ')</button>';
          }).join('') +
        '</div>' +
        '<select class="form-control" style="max-width:250px" onchange="LMSApp.setResourceCourse(this.value)">' +
          '<option value="ALL">Semua Mata Kuliah</option>' +
          allCourses.map(function (c) {
            return '<option value="' + esc(c.id_mk) + '"' + (UI.resourceCourse === c.id_mk ? ' selected' : '') + '>' + esc(c.kode_mk) + ' — ' + esc(c.nama_mk) + '</option>';
          }).join('') +
        '</select>' +
      '</div>' +

      (filtered.length === 0
        ? '<div class="card" style="text-align:center;padding:40px">' +
            '<span class="material-symbols-outlined text-muted" style="font-size:42px">folder_open</span>' +
            '<h3 class="mt-2">Belum ada item pada kategori ini</h3>' +
          '</div>'
        : '<div class="grid-3">' +
            filtered.map(function (r) {
              const badgeCls = r.kategori === 'Modul Ajar' ? 'badge-blue' : r.kategori === 'Link Materi' ? 'badge-amber' : r.kategori === 'Tools' ? 'badge-purple' : 'badge-green';
              const mk = allCourses.find(function (c) { return c.id_mk === r.id_mk; });
              return '<div class="card card-hover flex flex-col justify-between">' +
                '<div>' +
                  '<div class="flex items-center justify-between mb-2">' +
                    '<span class="badge ' + badgeCls + '">' + esc(r.kategori) + '</span>' +
                    '<span class="text-xs text-muted">' + esc(mk ? mk.kode_mk : 'Umum') + ' • ' + esc(r.pertemuan) + '</span>' +
                  '</div>' +
                  '<h3 style="font-size:16px">' + esc(r.judul) + '</h3>' +
                  '<p class="text-sm text-muted mt-2">' + esc(r.deskripsi) + '</p>' +
                '</div>' +
                '<div class="mt-4 pt-3" style="border-top:1px solid var(--border-subtle)">' +
                  '<div class="flex items-center justify-between text-xs text-muted mb-2">' +
                    '<span>' + esc(r.ukuran_label) + '</span>' +
                    '<span>' + esc(fmtDate(r.tanggal_upload)) + '</span>' +
                  '</div>' +
                  '<div class="flex gap-2">' +
                    (r.url_atau_file_id === '#dokumen-resmi'
                      ? '<button type="button" class="btn btn-soft btn-sm w-full" onclick="LMSApp.navigate(\'documents\')"><span class="material-symbols-outlined" style="font-size:16px">description</span><span>Gunakan Template</span></button>'
                      : '<a href="' + esc(r.url_atau_file_id || '#') + '" target="_blank" rel="noopener noreferrer" class="btn btn-soft btn-sm w-full"><span class="material-symbols-outlined" style="font-size:16px">open_in_new</span><span>Buka / Unduh</span></a>') +
                    (view.role === 'Admin'
                      ? '<button type="button" class="btn btn-danger btn-sm" onclick="LMSApp.deleteResource(\'' + r.id_item + '\')" title="Hapus"><span class="material-symbols-outlined" style="font-size:16px">delete</span></button>'
                      : '') +
                  '</div>' +
                '</div>' +
              '</div>';
            }).join('') +
          '</div>') +
    '</div>';
  }

  // ==========================================================================
  // 5. STUDENT TASKS, RUBRIC, PRIVATE FEEDBACK & QR RECEIPT (W-05)
  // ==========================================================================
  function renderStudentTasksPage(view) {
    const cats = ['ALL', 'Kuis', 'Tugas 1', 'Tugas 2', 'UTS', 'UAS'];
    const filtered = view.tasks.filter(function (t) {
      if (UI.taskCat !== 'ALL' && t.kategori_nilai !== UI.taskCat) return false;
      const sub = view.submissions.find(function (s) { return s.id_tugas === t.id_tugas; });
      const st = sub ? sub.status_penilaian : 'Belum Kumpul';
      if (UI.taskStatus === 'PENDING' && st !== 'Belum Kumpul') return false;
      if (UI.taskStatus === 'GRADED' && st !== 'Dinilai') return false;
      return true;
    });

    return '<div class="flex flex-col gap-4">' +
      '<div class="flex items-center justify-between flex-wrap gap-3">' +
        '<div>' +
          '<h1 style="font-size:23px">Tugas, Rubrik Penilaian &amp; Feedback Privat</h1>' +
          '<p class="text-sm text-muted">Nilai dan evaluasi dosen bersifat privat — hanya dapat dilihat oleh Anda sendiri.</p>' +
        '</div>' +
        '<button type="button" class="btn btn-primary" onclick="LMSApp.openSubmitTaskModal()">' +
          '<span class="material-symbols-outlined">upload_file</span><span>+ Kumpul Tugas (Bisa Bundel Multi-Tugas)</span>' +
        '</button>' +
      '</div>' +

      '<div class="card flex items-center justify-between flex-wrap gap-3" style="padding:14px 18px">' +
        '<div class="pill-tabs">' +
          cats.map(function (c) {
            return '<button type="button" class="pill-tab' + (UI.taskCat === c ? ' active' : '') + '" onclick="LMSApp.setTaskCat(\'' + c + '\')">' + (c === 'ALL' ? 'Semua Komponen' : esc(c)) + '</button>';
          }).join('') +
        '</div>' +
        '<div class="pill-tabs">' +
          '<button type="button" class="pill-tab' + (UI.taskStatus === 'ALL' ? ' active' : '') + '" onclick="LMSApp.setTaskStatus(\'ALL\')">Semua Status</button>' +
          '<button type="button" class="pill-tab' + (UI.taskStatus === 'PENDING' ? ' active' : '') + '" onclick="LMSApp.setTaskStatus(\'PENDING\')">Belum Kumpul</button>' +
          '<button type="button" class="pill-tab' + (UI.taskStatus === 'GRADED' ? ' active' : '') + '" onclick="LMSApp.setTaskStatus(\'GRADED\')">Selesai Dinilai</button>' +
        '</div>' +
      '</div>' +

      '<div class="flex flex-col gap-3">' +
        filtered.map(function (t) {
          const sub = view.submissions.find(function (s) { return s.id_tugas === t.id_tugas; });
          const st = sub ? sub.status_penilaian : 'Belum Kumpul';
          const urgent = st === 'Belum Kumpul' && isH1Urgent(t.batas_waktu);
          const rubrik = JSON.parse(t.rubrik_json || '[]');
          const skorDetail = sub && sub.detail_rubrik_json ? JSON.parse(sub.detail_rubrik_json || '{}') : {};
          const mk = (view.allCourses || view.courses).find(function (c) { return c.id_mk === t.id_mk; });

          return '<div class="card">' +
            '<div class="flex items-start justify-between flex-wrap gap-3">' +
              '<div>' +
                '<div class="flex items-center gap-2 flex-wrap mb-1">' +
                  '<span class="badge badge-blue">' + esc(t.kategori_nilai) + ' (' + esc(t.bobot_persen) + '%)</span>' +
                  '<span class="text-xs text-muted">' + esc(mk ? mk.kode_mk + ' ' + mk.nama_mk : t.id_mk) + '</span>' +
                  (urgent ? '<span class="badge badge-amber">⏰ Pengingat H-1 Due Date</span>' : '') +
                  (st === 'Dinilai' ? '<span class="badge badge-green">Selesai Dinilai</span>' : st === 'Menunggu Penilaian' ? '<span class="badge badge-blue">Menunggu Penilaian Dosen</span>' : st === 'Dispensasi' ? '<span class="badge badge-purple">Dispensasi Akademik</span>' : '<span class="badge badge-gray">Belum Mengumpulkan</span>') +
                '</div>' +
                '<h3 style="font-size:17px">' + esc(t.judul_tugas) + '</h3>' +
                '<p class="text-sm text-muted mt-1">' + esc(t.deskripsi) + '</p>' +
                '<div class="text-xs text-muted mt-2">Tenggat: <strong>' + esc(fmtDateTime(t.batas_waktu)) + '</strong></div>' +
              '</div>' +
              '<div class="flex items-center gap-2">' +
                (st === 'Dinilai'
                  ? '<div style="text-align:right;padding:8px 14px;background:var(--emerald-soft);border-radius:12px">' +
                      '<div class="text-xs font-bold" style="color:var(--emerald-dark)">NILAI ANDA</div>' +
                      '<div class="text-xl font-bold" style="color:var(--emerald-dark)">' + esc(sub.nilai_angka) + '<span class="text-xs">/100</span></div>' +
                    '</div>'
                  : '') +
                (st === 'Belum Kumpul'
                  ? '<button type="button" class="btn btn-primary" onclick="LMSApp.openSubmitTaskModal(\'' + t.id_tugas + '\')"><span class="material-symbols-outlined" style="font-size:18px">upload</span><span>Kumpulkan</span></button>'
                  : '') +
                (sub && sub.no_tanda_terima
                  ? '<button type="button" class="btn btn-outline btn-sm" onclick="LMSApp.printTaskReceipt(\'' + sub.id_submit + '\')"><span class="material-symbols-outlined" style="font-size:17px">receipt_long</span><span>Bukti QR</span></button>'
                  : '') +
              '</div>' +
            '</div>' +

            // Tabel Rincian Rubrik
            (rubrik.length
              ? '<div class="mt-3 pt-3" style="border-top:1px solid var(--border-subtle)">' +
                  '<div class="text-xs font-bold text-muted mb-2">RINCIAN RUBRIK PENILAIAN:</div>' +
                  '<div class="flex flex-wrap gap-2">' +
                    rubrik.map(function (r) {
                      const val = skorDetail[r.kriteria];
                      return '<span class="badge badge-gray">' + esc(r.kriteria) + ' (Maks ' + esc(r.bobot) + ')' + (val !== undefined ? ' → Skor: ' + esc(val) : '') + '</span>';
                    }).join('') +
                  '</div>' +
                '</div>'
              : '') +

            // Kotak Feedback Privat Dosen (Hanya tampil untuk mahasiswa terkait!)
            (sub && sub.feedback_privat
              ? '<div class="private-feedback-box mt-3">' +
                  '<div class="flex items-center gap-1 text-xs font-bold text-primary mb-1">' +
                    '<span class="material-symbols-outlined" style="font-size:15px">lock</span>' +
                    '<span>FEEDBACK PRIVAT DARI DOSEN (Hanya terlihat oleh Anda)</span>' +
                  '</div>' +
                  '<p class="text-sm">"' + esc(sub.feedback_privat) + '"</p>' +
                '</div>'
              : '') +
          '</div>';
        }).join('') +
      '</div>' +
    '</div>';
  }

  // ==========================================================================
  // 6. PRESENSI & BIMBINGAN SKRIPSI MAHASISWA (W-06) + CETAK PDF
  // ==========================================================================
  function renderStudentAttendanceThesis(view) {
    const hadir = view.attendance.filter(function (a) { return a.status === 'Hadir'; }).length;
    const izin = view.attendance.filter(function (a) { return a.status === 'Izin'; }).length;
    const sakit = view.attendance.filter(function (a) { return a.status === 'Sakit'; }).length;
    const alpha = view.attendance.filter(function (a) { return a.status === 'Alpha'; }).length;

    const chapters = ['BAB I', 'BAB II', 'BAB III', 'BAB IV', 'BAB V'];

    return '<div class="flex flex-col gap-4">' +
      '<div class="flex items-center justify-between flex-wrap gap-3">' +
        '<div class="pill-tabs">' +
          '<button type="button" class="pill-tab' + (UI.attSubTab === 'presensi' ? ' active' : '') + '" onclick="LMSApp.setAttSubTab(\'presensi\')">📋 Riwayat Presensi Kuliah</button>' +
          '<button type="button" class="pill-tab' + (UI.attSubTab === 'skripsi' ? ' active' : '') + '" onclick="LMSApp.setAttSubTab(\'skripsi\')">🎓 Bimbingan Skripsi &amp; Cetak Kartu</button>' +
        '</div>' +
        (UI.attSubTab === 'skripsi'
          ? '<div class="flex gap-2 flex-wrap">' +
              '<button type="button" class="btn btn-outline" onclick="LMSApp.openAddThesisModal()"><span class="material-symbols-outlined">add_circle</span><span>+ Catat Bimbingan</span></button>' +
              '<button type="button" class="btn btn-primary" onclick="LMSApp.printThesisCard()"><span class="material-symbols-outlined">print</span><span>Cetak Riwayat Bimbingan (PDF)</span></button>' +
            '</div>'
          : '') +
      '</div>' +

      (UI.attSubTab === 'presensi'
        ? '<div class="grid-kpi-4">' +
            '<div class="card"><div class="text-xs text-muted font-bold">HADIR</div><div class="text-hero text-emerald mt-1">' + hadir + '</div></div>' +
            '<div class="card"><div class="text-xs text-muted font-bold">IZIN</div><div class="text-hero text-primary mt-1">' + izin + '</div></div>' +
            '<div class="card"><div class="text-xs text-muted font-bold">SAKIT</div><div class="text-hero" style="color:var(--amber);margin-top:4px">' + sakit + '</div></div>' +
            '<div class="card"><div class="text-xs text-muted font-bold">ALPHA</div><div class="text-hero text-crimson mt-1">' + alpha + '</div></div>' +
          '</div>' +
          '<div class="card">' +
            '<h3 class="mb-3">Daftar Kehadiran per Pertemuan</h3>' +
            '<div class="table-wrap"><table class="data-table"><thead><tr><th>Pertemuan</th><th>Tanggal</th><th>Mata Kuliah</th><th>Status</th><th>Catatan</th></tr></thead><tbody>' +
              view.attendance.map(function (a) {
                const mk = (view.allCourses || view.courses).find(function (c) { return c.id_mk === a.id_mk; });
                const cls = a.status === 'Hadir' ? 'badge-green' : a.status === 'Alpha' ? 'badge-red' : 'badge-amber';
                return '<tr>' +
                  '<td class="font-bold">Pertemuan ' + esc(a.pertemuan_ke) + '</td>' +
                  '<td>' + esc(fmtDate(a.tanggal)) + '</td>' +
                  '<td>' + esc(mk ? mk.kode_mk + ' — ' + mk.nama_mk : a.id_mk) + '</td>' +
                  '<td><span class="badge ' + cls + '">' + esc(a.status) + '</span></td>' +
                  '<td class="text-muted">' + esc(a.catatan || '-') + '</td>' +
                '</tr>';
              }).join('') +
            '</tbody></table></div>' +
          '</div>'
        : // SUB-TAB SKRIPSI
          '<div class="hero-banner">' +
            '<div>' +
              '<span class="badge badge-blue mb-2">Judul Tugas Akhir / Skripsi Terdaftar</span>' +
              '<h2 style="font-size:18px">' + esc(view.user.judul_skripsi || 'Belum mengisi judul skripsi (ubah di menu Edit Profil)') + '</h2>' +
              '<p class="text-sm text-muted mt-1">Pembimbing: <strong>' + esc(view.settings.nama_dosen) + '</strong> • Total Log: ' + view.thesisLogs.length + ' Pertemuan</p>' +
            '</div>' +
          '</div>' +
          '<div class="card">' +
            '<h3 class="mb-3">Milestone Progres Bab Skripsi</h3>' +
            '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px">' +
              chapters.map(function (bab) {
                const logsBab = view.thesisLogs.filter(function (l) { return l.bab_tahap === bab; });
                const isAcc = logsBab.some(function (l) { return l.status_acc === 'ACC'; });
                const isRev = !isAcc && logsBab.length > 0;
                return '<div style="padding:12px;border-radius:12px;background:' + (isAcc ? 'var(--emerald-soft)' : isRev ? 'var(--amber-soft)' : 'var(--surface-low)') + '">' +
                  '<div class="font-heading font-bold">' + bab + '</div>' +
                  '<div class="text-xs font-semibold mt-1">' + (isAcc ? '✅ ACC Dosen' : isRev ? '📝 Proses / Revisi' : '⏳ Belum Mulai') + '</div>' +
                '</div>';
              }).join('') +
            '</div>' +
          '</div>' +
          '<div class="card">' +
            '<h3 class="mb-3">Riwayat Konsultasi &amp; Arahan Dosen Pembimbing</h3>' +
            '<div class="table-wrap"><table class="data-table"><thead><tr><th>Tanggal</th><th>Tahap</th><th>Topik &amp; Catatan Mahasiswa</th><th>Arahan Dosen</th><th>Status</th></tr></thead><tbody>' +
              (view.thesisLogs.length
                ? view.thesisLogs.map(function (b) {
                    const cls = b.status_acc === 'ACC' ? 'badge-green' : b.status_acc === 'Revisi' ? 'badge-amber' : 'badge-blue';
                    return '<tr>' +
                      '<td>' + esc(fmtDate(b.tanggal_bimbingan)) + '</td>' +
                      '<td class="font-bold">' + esc(b.bab_tahap) + '</td>' +
                      '<td><div class="font-semibold">' + esc(b.topik_bab) + '</div><div class="text-xs text-muted">' + esc(b.catatan_mahasiswa) + '</div></td>' +
                      '<td>' + esc(b.arahan_dosen || 'Menunggu arahan dosen') + '</td>' +
                      '<td><span class="badge ' + cls + '">' + esc(b.status_acc) + '</span></td>' +
                    '</tr>';
                  }).join('')
                : '<tr><td colspan="5" style="text-align:center;padding:24px" class="text-muted">Belum ada catatan bimbingan skripsi.</td></tr>') +
            '</tbody></table></div>' +
          '</div>') +
    '</div>';
  }

  // ==========================================================================
  // 7. GIFT POIN & PENUKARAN HADIAH / VOUCHER INDOMARET / RUPIAH (W-07)
  // ==========================================================================
  function renderRewardsPage(view) {
    const isAdmin = view.role === 'Admin';
    const saldo = Number(view.user.total_poin || 0);
    const filteredRewards = view.rewards.filter(function (r) {
      return UI.rewardFilter === 'ALL' || r.jenis === UI.rewardFilter;
    });

    return '<div class="flex flex-col gap-4">' +
      '<div class="hero-banner hero-purple">' +
        '<div>' +
          '<span class="badge badge-purple mb-2"><span class="material-symbols-outlined icon-fill" style="font-size:14px">redeem</span>Program Apresiasi &amp; Motivasi Akademik</span>' +
          (isAdmin
            ? '<h1 style="font-size:24px">Manajemen Gift Poin &amp; Katalog Penukaran Hadiah</h1>' +
              '<p class="text-sm text-muted mt-1">Berikan poin apresiasi ke mahasiswa aktif, kelola stok Voucher Indomaret / Rupiah, dan verifikasi klaim hadiah.</p>'
            : '<h1 style="font-size:28px">' + saldo + ' <span class="text-purple" style="font-size:18px">Poin Tersedia</span></h1>' +
              '<p class="text-sm text-muted mt-1">Tukarkan poin apresiasi dari dosen menjadi saldo Rupiah, Voucher Belanja Indomaret/Alfamart, atau Paket Data!</p>') +
        '</div>' +
        (isAdmin
          ? '<div class="flex gap-2 flex-wrap">' +
              '<button type="button" class="btn btn-purple" onclick="LMSApp.openAwardGiftModal()"><span class="material-symbols-outlined">redeem</span><span>+ Kirim Gift Poin</span></button>' +
              '<button type="button" class="btn btn-primary" onclick="LMSApp.openRewardCatalogModal()"><span class="material-symbols-outlined">add_circle</span><span>+ Tambah Hadiah</span></button>' +
            '</div>'
          : '') +
      '</div>' +

      '<div class="pill-tabs">' +
        '<button type="button" class="pill-tab' + (UI.rewardFilter === 'ALL' ? ' active' : '') + '" onclick="LMSApp.setRewardFilter(\'ALL\')">Semua Hadiah</button>' +
        '<button type="button" class="pill-tab' + (UI.rewardFilter === 'Voucher Belanja' ? ' active' : '') + '" onclick="LMSApp.setRewardFilter(\'Voucher Belanja\')">🛒 Voucher Indomaret / Belanja</button>' +
        '<button type="button" class="pill-tab' + (UI.rewardFilter === 'Rupiah' ? ' active' : '') + '" onclick="LMSApp.setRewardFilter(\'Rupiah\')">💵 Uang Tunai / Rupiah</button>' +
        '<button type="button" class="pill-tab' + (UI.rewardFilter === 'Paket Data' ? ' active' : '') + '" onclick="LMSApp.setRewardFilter(\'Paket Data\')">📶 Paket Data / Pulsa</button>' +
      '</div>' +

      '<div class="grid-3">' +
        filteredRewards.map(function (r) {
          const biaya = Number(r.nominal_poin_dibutuhkan || 0);
          const cukup = saldo >= biaya && Number(r.stok) > 0;
          const icon = r.jenis === 'Rupiah' ? 'payments' : r.jenis === 'Paket Data' ? 'cell_tower' : 'Confirmation_number';
          return '<div class="card card-hover flex flex-col justify-between">' +
            '<div>' +
              '<div class="flex items-center justify-between mb-3">' +
                '<span class="badge badge-purple"><span class="material-symbols-outlined" style="font-size:14px">' + icon.toLowerCase() + '</span>' + esc(r.jenis) + '</span>' +
                '<span class="badge ' + (Number(r.stok) > 0 ? 'badge-green' : 'badge-red') + '">Stok: ' + esc(r.stok) + '</span>' +
              '</div>' +
              '<h3 style="font-size:16.5px">' + esc(r.nama_hadiah) + '</h3>' +
              '<p class="text-sm text-muted mt-1">' + esc(r.deskripsi) + '</p>' +
            '</div>' +
            '<div class="mt-4 pt-3" style="border-top:1px solid var(--border-subtle)">' +
              '<div class="flex items-center justify-between mb-3">' +
                '<span class="text-xs text-muted">Poin Dibutuhkan</span>' +
                '<span class="font-heading font-bold text-purple" style="font-size:16px">' + biaya + ' Pts</span>' +
              '</div>' +
              (isAdmin
                ? '<button type="button" class="btn btn-outline btn-sm w-full" onclick="LMSApp.openRewardCatalogModal(\'' + r.id_hadiah + '\')">Edit Hadiah / Stok</button>'
                : cukup
                  ? '<button type="button" class="btn btn-primary w-full" onclick="LMSApp.openRedeemModal(\'' + r.id_hadiah + '\')"><span class="material-symbols-outlined" style="font-size:18px">check_circle</span><span>Tukarkan Poin</span></button>'
                  : '<button type="button" class="btn btn-outline w-full" disabled>Butuh ' + Math.max(0, biaya - saldo) + ' Pts Lagi</button>') +
            '</div>' +
          '</div>';
        }).join('') +
      '</div>' +

      '<div class="card">' +
        '<h3 class="mb-3">' + (isAdmin ? 'Antrean Klaim Hadiah &amp; Riwayat Transaksi Poin Mahasiswa' : 'Riwayat Perolehan Gift &amp; Penukaran Hadiah Saya') + '</h3>' +
        '<div class="table-wrap"><table class="data-table"><thead><tr><th>Tanggal</th>' + (isAdmin ? '<th>Mahasiswa</th>' : '') + '<th>Jenis</th><th>Rincian &amp; Tujuan Pencairan</th><th>Poin</th><th>Status</th>' + (isAdmin ? '<th>Aksi Verifikasi</th>' : '') + '</tr></thead><tbody>' +
          (view.pointTransactions.length
            ? view.pointTransactions.map(function (tx) {
                const mhs = isAdmin ? view.users.find(function (u) { return u.id_user === tx.id_mahasiswa; }) : null;
                const pos = Number(tx.jumlah_poin) > 0;
                const stCls = tx.status_klaim === 'Selesai' ? 'badge-green' : tx.status_klaim === 'Ditolak' ? 'badge-red' : 'badge-amber';
                return '<tr>' +
                  '<td>' + esc(fmtDateTime(tx.tanggal)) + '</td>' +
                  (isAdmin ? '<td class="font-semibold">' + esc(mhs ? mhs.nama_lengkap : tx.id_mahasiswa) + '</td>' : '') +
                  '<td><span class="badge ' + (pos ? 'badge-green' : 'badge-purple') + '">' + (pos ? 'Gift Dosen' : 'Tukar Hadiah') + '</span></td>' +
                  '<td><div>' + esc(tx.keterangan) + '</div>' + (tx.info_pencairan && tx.info_pencairan !== '-' ? '<div class="text-xs text-muted">Tujuan: ' + esc(tx.info_pencairan) + '</div>' : '') + '</td>' +
                  '<td class="font-bold ' + (pos ? 'text-emerald' : 'text-purple') + '">' + (pos ? '+' : '') + esc(tx.jumlah_poin) + ' Pts</td>' +
                  '<td><span class="badge ' + stCls + '">' + esc(tx.status_klaim) + '</span></td>' +
                  (isAdmin
                    ? '<td>' + (tx.status_klaim === 'Menunggu_ACC'
                        ? '<div class="flex gap-1">' +
                            '<button type="button" class="btn btn-emerald btn-sm" onclick="LMSApp.verifyClaim(\'' + tx.id_transaksi + '\', \'Selesai\')">ACC</button>' +
                            '<button type="button" class="btn btn-danger btn-sm" onclick="LMSApp.verifyClaim(\'' + tx.id_transaksi + '\', \'Ditolak\')">Tolak</button>' +
                          '</div>'
                        : '<span class="text-xs text-muted">Tuntas</span>') + '</td>'
                    : '') +
                '</tr>';
              }).join('')
            : '<tr><td colspan="7" style="text-align:center;padding:24px" class="text-muted">Belum ada transaksi poin.</td></tr>') +
        '</tbody></table></div>' +
      '</div>' +
    '</div>';
  }

  // ==========================================================================
  // 8. MESIN DOKUMEN RESMI BER-QR (SKILL: GAS-DOC-ENGINE)
  // ==========================================================================
  function renderDocEnginePage(view) {
    const isAdmin = view.role === 'Admin';
    const templates = (view.docSummary && view.docSummary.templates) || [];
    const docs = (view.docSummary && view.docSummary.documents) || [];

    return '<div class="flex flex-col gap-4">' +
      '<div class="flex items-center justify-between flex-wrap gap-3">' +
        '<div>' +
          '<span class="badge badge-blue mb-1">GAS Doc Engine • Template Scanner &amp; HMAC QR</span>' +
          '<h1 style="font-size:23px">Layanan Surat &amp; Dokumen Akademik Ber-QR</h1>' +
          '<p class="text-sm text-muted">Pemindaian placeholder <code>{{...}}</code> otomatis, pengesahan dosen, dan kode verifikasi QR ber-hash SHA-256.</p>' +
        '</div>' +
        '<div class="flex gap-2 flex-wrap">' +
          '<button type="button" class="btn btn-outline" onclick="LMSApp.openQrVerifyModal()"><span class="material-symbols-outlined">qr_code_scanner</span><span>Verifikasi Kode QR</span></button>' +
          (isAdmin
            ? '<button type="button" class="btn btn-primary" onclick="LMSApp.openScanTemplateModal()"><span class="material-symbols-outlined">document_scanner</span><span>+ Pindai Template Baru</span></button>'
            : '') +
        '</div>' +
      '</div>' +

      '<div class="grid-2">' +
        templates.map(function (tpl) {
          const fields = JSON.parse(tpl.bidang || '[]');
          return '<div class="card flex flex-col justify-between">' +
            '<div>' +
              '<div class="flex items-center justify-between mb-2">' +
                '<span class="badge badge-blue">' + esc(tpl.kode) + ' • v' + esc(tpl.versi) + '</span>' +
                '<span class="text-xs text-muted">' + fields.length + ' Field Otomatis</span>' +
              '</div>' +
              '<h3 style="font-size:16px">' + esc(tpl.nama) + '</h3>' +
              '<div class="flex flex-wrap gap-1 mt-2">' +
                fields.map(function (f) { return '<span class="badge badge-gray">{{' + esc(f.kunci) + '}}</span>'; }).join('') +
              '</div>' +
            '</div>' +
            '<button type="button" class="btn btn-soft w-full mt-4" onclick="LMSApp.openCreateDocDraftModal(\'' + tpl.id + '\')">' +
              '<span class="material-symbols-outlined" style="font-size:18px">edit_document</span><span>Isi Form &amp; Ajukan Dokumen</span>' +
            '</button>' +
          '</div>';
        }).join('') +
      '</div>' +

      '<div class="card">' +
        '<h3 class="mb-3">Daftar Dokumen &amp; Status Penerbitan</h3>' +
        '<div class="table-wrap"><table class="data-table"><thead><tr><th>Nomor Resmi</th><th>Nama Dokumen</th><th>Status</th><th>Kode Verifikasi QR</th><th>Aksi</th></tr></thead><tbody>' +
          (docs.length
            ? docs.map(function (d) {
                const terbit = d.status === 'TERBIT';
                return '<tr>' +
                  '<td class="font-mono font-bold">' + esc(d.nomor) + '</td>' +
                  '<td>' + esc(d.namaTemplate) + '</td>' +
                  '<td><span class="badge ' + (terbit ? 'badge-green' : 'badge-amber') + '">' + esc(d.status) + '</span></td>' +
                  '<td class="font-mono text-xs">' + esc(d.kodeVerifikasi || 'Menunggu TTD') + '</td>' +
                  '<td><div class="flex gap-1">' +
                    (isAdmin && !terbit
                      ? '<button type="button" class="btn btn-emerald btn-sm" onclick="LMSApp.approvePublishDoc(\'' + d.id + '\')">Sahkan &amp; Terbitkan</button>'
                      : '') +
                    (terbit
                      ? '<button type="button" class="btn btn-primary btn-sm" onclick="LMSApp.printOfficialDoc(\'' + d.id + '\')"><span class="material-symbols-outlined" style="font-size:15px">print</span><span>Cetak PDF</span></button>'
                      : '') +
                  '</div></td>' +
                '</tr>';
              }).join('')
            : '<tr><td colspan="5" style="text-align:center;padding:20px" class="text-muted">Belum ada pengajuan dokumen.</td></tr>') +
        '</tbody></table></div>' +
      '</div>' +
    '</div>';
  }

  // ==========================================================================
  // 9. PENGATURAN PROFIL MAHASISWA (W-08)
  // ==========================================================================
  function renderProfilePage(view) {
    const u = view.user;
    return '<div class="card" style="max-width:680px;margin:0 auto">' +
      '<h2 style="font-size:20px">Edit Profil &amp; Keamanan Akun</h2>' +
      '<p class="text-sm text-muted mb-4">Perbarui foto kartu mahasiswa, nomor WhatsApp aktif, email reminder H-1, dan judul skripsi.</p>' +
      '<form onsubmit="LMSApp.saveProfile(event)">' +
        '<div class="flex items-center gap-4 mb-4 p-3" style="background:var(--surface-low);border-radius:14px">' +
          '<div id="profile-avatar-preview">' + renderAvatar(u, 68) + '</div>' +
          '<div>' +
            '<label class="btn btn-outline btn-sm" style="cursor:pointer">' +
              '<span class="material-symbols-outlined" style="font-size:17px">photo_camera</span><span>Pilih Foto Baru (Maks 2MB)</span>' +
              '<input type="file" accept="image/*" style="display:none" onchange="LMSApp.handleProfilePhoto(this)" />' +
            '</label>' +
            '<input type="hidden" id="prof-foto" value="' + esc(u.foto_url || '') + '" />' +
            '<div class="text-xs text-muted mt-1">Foto otomatis tampil pada Kartu Digital Mahasiswa (PDF/JPG).</div>' +
          '</div>' +
        '</div>' +
        '<div class="grid-2">' +
          '<div class="form-group"><label class="form-label">Nama Lengkap</label><input id="prof-nama" class="form-control" value="' + esc(u.nama_lengkap) + '" required /></div>' +
          '<div class="form-group"><label class="form-label">NIM (Terkunci)</label><input class="form-control" value="' + esc(u.nim_nidn) + '" disabled style="background:#f1f5f9" /></div>' +
        '</div>' +
        '<div class="grid-2">' +
          '<div class="form-group"><label class="form-label">Email Aktif (Penerima Reminder H-1)</label><input id="prof-email" type="email" class="form-control" value="' + esc(u.email) + '" required /></div>' +
          '<div class="form-group"><label class="form-label">Nomor HP / WhatsApp</label><input id="prof-hp" class="form-control" value="' + esc(u.no_hp) + '" required /></div>' +
        '</div>' +
        '<div class="form-group"><label class="form-label">Judul Rencana Skripsi / Tugas Akhir</label><textarea id="prof-skripsi" class="form-control">' + esc(u.judul_skripsi || '') + '</textarea></div>' +
        '<div class="form-group"><label class="form-label">PIN / Kata Sandi Baru (Kosongkan jika tidak ingin mengubah)</label><input id="prof-pin" type="password" class="form-control" placeholder="Minimal 6 karakter" /></div>' +
        '<button type="submit" class="btn btn-primary btn-lg"><span class="material-symbols-outlined">save</span><span>Simpan Perubahan Profil</span></button>' +
      '</form>' +
    '</div>';
  }

  // ==========================================================================
  // 10. PORTAL MONITORING ORANG TUA MAHASISWA — READ-ONLY (W-09)
  // ==========================================================================
  function renderParentPortal(view) {
    const child = view.student || view.user;
    const hadir = view.attendance.filter(function (a) { return a.status === 'Hadir'; }).length;
    const pctHadir = Math.round((hadir / (view.attendance.length || 1)) * 100);
    const doneTasks = view.submissions.filter(function (s) { return s.status_penilaian === 'Menunggu Penilaian' || s.status_penilaian === 'Dinilai' || s.status_penilaian === 'Dispensasi'; }).length;
    const graded = view.submissions.filter(function (s) { return s.status_penilaian === 'Dinilai' && s.nilai_angka !== ''; });
    const avg = graded.length ? (graded.reduce(function (a, b) { return a + Number(b.nilai_angka || 0); }, 0) / graded.length).toFixed(1) : '-';
    const waLink = 'https://wa.me/' + String(view.settings.wa_dosen || '').replace(/\D/g, '') + '?text=' + encodeURIComponent('Assalamualaikum Pak ' + view.settings.nama_dosen + ', saya orang tua/wali dari ' + child.nama_lengkap + ' (NIM: ' + child.nim_nidn + ').');

    return '<div class="workspace no-sidebar">' +
      '<header class="topbar">' +
        '<div class="flex items-center gap-3">' +
          '<div class="brand-icon"><span class="material-symbols-outlined">family_restroom</span></div>' +
          '<div>' +
            '<div class="font-heading font-bold">' + esc(view.settings.nama_lms) + ' <span class="badge badge-blue">Portal Orang Tua</span></div>' +
            '<div class="text-xs text-muted">Memantau Ananda: <strong>' + esc(child.nama_lengkap) + ' (NIM: ' + esc(child.nim_nidn) + ')</strong></div>' +
          '</div>' +
        '</div>' +
        '<div class="flex items-center gap-2 no-print">' +
          '<a href="' + esc(waLink) + '" target="_blank" rel="noopener noreferrer" class="btn btn-emerald btn-sm"><span class="material-symbols-outlined" style="font-size:17px">chat</span><span>WA Dosen</span></a>' +
          '<button type="button" class="btn btn-outline btn-sm" onclick="window.print()"><span class="material-symbols-outlined" style="font-size:17px">print</span><span>Cetak Rapor</span></button>' +
          '<button type="button" class="btn btn-danger btn-sm" onclick="LMSApp.logout()"><span class="material-symbols-outlined" style="font-size:17px">logout</span><span>Keluar</span></button>' +
        '</div>' +
      '</header>' +

      '<main class="main-container">' +
        '<div class="hero-banner mb-4">' +
          '<div class="flex items-center gap-4 flex-wrap">' +
            renderAvatar(child, 72) +
            '<div>' +
              '<span class="badge badge-green mb-1">Mode Pantau Baca-Saja (Read-Only)</span>' +
              '<h1 style="font-size:24px">' + esc(child.nama_lengkap) + '</h1>' +
              '<p class="text-sm text-muted">NIM: <strong>' + esc(child.nim_nidn) + '</strong> • ' + esc(child.prodi_kelas) + ' • Dosen Pengampu: <strong>' + esc(view.settings.nama_dosen) + '</strong></p>' +
            '</div>' +
          '</div>' +
        '</div>' +

        '<div class="grid-3 mb-4">' +
          '<div class="card"><div class="text-xs text-muted font-bold">TINGKAT KEHADIRAN KULIAH</div><div class="text-hero text-emerald mt-1">' + pctHadir + '%</div><div class="text-xs text-muted mt-1">' + hadir + ' Hadir dari ' + view.attendance.length + ' pertemuan</div></div>' +
          '<div class="card"><div class="text-xs text-muted font-bold">KETUNTASAN TUGAS KULIAH</div><div class="text-hero text-primary mt-1">' + doneTasks + ' / ' + view.tasks.length + '</div><div class="text-xs text-muted mt-1">Tugas telah dikumpulkan</div></div>' +
          '<div class="card"><div class="text-xs text-muted font-bold">RATA-RATA NILAI KUMULATIF</div><div class="text-hero" style="color:var(--tertiary);margin-top:4px">' + avg + '</div><div class="text-xs text-muted mt-1">Poin Apresiasi: ' + Number(child.total_poin || 0) + ' Pts</div></div>' +
        '</div>' +

        '<div class="grid-12">' +
          '<div class="col-6 card">' +
            '<h3 class="mb-3">Riwayat Kehadiran Perkuliahan Ananda</h3>' +
            '<div class="table-wrap"><table class="data-table"><thead><tr><th>Pertemuan</th><th>Tanggal</th><th>Status</th><th>Keterangan</th></tr></thead><tbody>' +
              view.attendance.map(function (a) {
                const cls = a.status === 'Hadir' ? 'badge-green' : a.status === 'Alpha' ? 'badge-red' : 'badge-amber';
                return '<tr><td>Pertemuan ' + esc(a.pertemuan_ke) + '</td><td>' + esc(fmtDate(a.tanggal)) + '</td><td><span class="badge ' + cls + '">' + esc(a.status) + '</span></td><td class="text-xs text-muted">' + esc(a.catatan || '-') + '</td></tr>';
              }).join('') +
            '</tbody></table></div>' +
          '</div>' +
          '<div class="col-6 card">' +
            '<h3 class="mb-3">Status Pengumpulan Tugas &amp; Nilai</h3>' +
            '<div class="table-wrap"><table class="data-table"><thead><tr><th>Tugas</th><th>Komponen</th><th>Status</th><th>Nilai</th></tr></thead><tbody>' +
              view.tasks.map(function (t) {
                const sub = view.submissions.find(function (s) { return s.id_tugas === t.id_tugas; });
                const st = sub ? sub.status_penilaian : 'Belum Kumpul';
                const cls = st === 'Dinilai' ? 'badge-green' : st === 'Menunggu Penilaian' ? 'badge-blue' : 'badge-amber';
                return '<tr><td class="font-semibold">' + esc(t.judul_tugas) + '</td><td>' + esc(t.kategori_nilai) + '</td><td><span class="badge ' + cls + '">' + esc(st) + '</span></td><td class="font-bold">' + esc(sub && sub.nilai_angka !== '' ? sub.nilai_angka : '-') + '</td></tr>';
              }).join('') +
            '</tbody></table></div>' +
          '</div>' +
          '<div class="col-12 card">' +
            '<h3 class="mb-2">Perkembangan Bimbingan Skripsi Ananda</h3>' +
            '<p class="text-xs text-muted mb-3">Judul: <strong>' + esc(child.judul_skripsi || '-') + '</strong></p>' +
            '<div class="table-wrap"><table class="data-table"><thead><tr><th>Tanggal</th><th>Tahap</th><th>Topik Bimbingan</th><th>Arahan Dosen</th><th>Status</th></tr></thead><tbody>' +
              view.thesisLogs.map(function (b) {
                return '<tr><td>' + esc(fmtDate(b.tanggal_bimbingan)) + '</td><td class="font-bold">' + esc(b.bab_tahap) + '</td><td>' + esc(b.topik_bab) + '</td><td>' + esc(b.arahan_dosen || '-') + '</td><td><span class="badge ' + (b.status_acc === 'ACC' ? 'badge-green' : 'badge-amber') + '">' + esc(b.status_acc) + '</span></td></tr>';
              }).join('') +
            '</tbody></table></div>' +
          '</div>' +
        '</div>' +
      '</main>' +
    '</div>';
  }

  // ==========================================================================
  // 11. ADMIN / LECTURER DASHBOARD & MODULES (W-10, W-11, W-12, W-13)
  // ==========================================================================
  function renderAdminDashboard(view) {
    const mhsCount = view.users.filter(function (u) { return u.peran === 'Mahasiswa' && u.status_aktif === 'Aktif'; }).length;
    const waitGrade = view.submissions.filter(function (s) { return s.status_penilaian === 'Menunggu Penilaian'; }).length;
    const waitClaim = view.pointTransactions.filter(function (t) { return t.status_klaim === 'Menunggu_ACC'; }).length;
    const waitThesis = view.thesisLogs.filter(function (b) { return b.status_acc === 'Menunggu' || b.status_acc === 'Revisi'; }).length;

    return '<div class="flex flex-col gap-4">' +
      '<div class="hero-banner">' +
        '<div>' +
          '<span class="badge badge-blue mb-2">Panel Kendali Dosen &amp; Administrator</span>' +
          '<h1 style="font-size:25px">' + greetingTime() + ', ' + esc(view.settings.nama_dosen) + '</h1>' +
          '<p class="text-sm text-muted mt-1">Kelola perkuliahan ' + esc(view.settings.semester_aktif) + ', presensi massal, penilaian rubrik privat, bimbingan skripsi, serta sistem apresiasi poin mahasiswa.</p>' +
        '</div>' +
        '<div class="flex gap-2 flex-wrap">' +
          '<button type="button" class="btn btn-primary" onclick="LMSApp.navigate(\'attendance-admin\')"><span class="material-symbols-outlined">co_present</span><span>Input Presensi</span></button>' +
          '<button type="button" class="btn btn-soft" onclick="LMSApp.navigate(\'grading-admin\')"><span class="material-symbols-outlined">rate_review</span><span>Nilai Tugas (' + waitGrade + ')</span></button>' +
        '</div>' +
      '</div>' +

      '<div class="grid-kpi-4">' +
        '<div class="card card-hover" style="cursor:pointer" onclick="LMSApp.navigate(\'settings\')"><div class="text-xs text-muted font-bold">MAHASISWA AKTIF</div><div class="text-hero text-primary mt-1">' + mhsCount + '</div><div class="text-xs text-muted mt-1">' + view.courses.length + ' Mata Kuliah Diampu</div></div>' +
        '<div class="card card-hover" style="cursor:pointer" onclick="LMSApp.navigate(\'grading-admin\')"><div class="text-xs text-muted font-bold">MENUNGGU DINILAI</div><div class="text-hero" style="color:var(--amber);margin-top:4px">' + waitGrade + '</div><div class="text-xs text-muted mt-1">Kiriman berkas mahasiswa</div></div>' +
        '<div class="card card-hover" style="cursor:pointer" onclick="LMSApp.navigate(\'thesis-admin\')"><div class="text-xs text-muted font-bold">ANTREAN SKRIPSI</div><div class="text-hero text-emerald mt-1">' + waitThesis + '</div><div class="text-xs text-muted mt-1">Log bimbingan aktif</div></div>' +
        '<div class="card card-hover" style="cursor:pointer" onclick="LMSApp.navigate(\'rewards\')"><div class="text-xs text-muted font-bold">KLAIM HADIAH POIN</div><div class="text-hero text-purple mt-1">' + waitClaim + '</div><div class="text-xs text-muted mt-1">Menunggu persetujuan</div></div>' +
      '</div>' +

      '<div class="grid-2">' +
        '<div class="card">' +
          '<div class="flex items-center justify-between mb-3">' +
            '<h3 style="font-size:16px">Statistik Kehadiran per Mata Kuliah</h3>' +
            '<button type="button" class="text-xs text-primary font-bold" onclick="LMSApp.navigate(\'reports\')">Ekspor Laporan →</button>' +
          '</div>' +
          view.courses.map(function (c) {
            const recs = view.attendance.filter(function (a) { return a.id_mk === c.id_mk; });
            const h = recs.filter(function (a) { return a.status === 'Hadir'; }).length;
            const pct = recs.length ? Math.round((h / recs.length) * 100) : 100;
            return '<div class="mb-3">' +
              '<div class="flex justify-between text-sm mb-1"><span class="font-semibold">' + esc(c.kode_mk) + ' — ' + esc(c.nama_mk) + '</span><span class="font-bold text-emerald">' + pct + '%</span></div>' +
              '<div class="progress-track"><div class="progress-fill emerald" style="width:' + pct + '%"></div></div>' +
            '</div>';
          }).join('') +
        '</div>' +

        '<div class="card">' +
          '<div class="flex items-center justify-between mb-3">' +
            '<h3 style="font-size:16px">Pintasan Manajemen Cepat</h3>' +
          '</div>' +
          '<div class="grid-2">' +
            '<button type="button" class="btn btn-outline justify-between" onclick="LMSApp.openTaskModal()"><span>+ Buat Tugas / Rubrik</span><span class="material-symbols-outlined text-primary">add_task</span></button>' +
            '<button type="button" class="btn btn-outline justify-between" onclick="LMSApp.openResourceModal()"><span>+ Upload Modul / Template</span><span class="material-symbols-outlined text-primary">upload_file</span></button>' +
            '<button type="button" class="btn btn-outline justify-between" onclick="LMSApp.openAwardGiftModal()"><span>+ Beri Gift Poin</span><span class="material-symbols-outlined text-purple">redeem</span></button>' +
            '<button type="button" class="btn btn-outline justify-between" onclick="LMSApp.navigate(\'digital-card\')"><span>Kartu Digital Mahasiswa</span><span class="material-symbols-outlined text-emerald">badge</span></button>' +
          '</div>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  // Presensi Perkuliahan Massal (1-Klik Hadir Semua!)
  function renderAdminAttendancePage(view) {
    const enrolledIds = view.enrollments
      .filter(function (e) { return e.id_mk === UI.adminAttCourse; })
      .map(function (e) { return e.id_mahasiswa; });
    const students = view.users.filter(function (u) {
      return u.peran === 'Mahasiswa' && (!enrolledIds.length || enrolledIds.indexOf(u.id_user) > -1);
    });

    students.forEach(function (m) {
      const key = UI.adminAttCourse + '|' + UI.adminAttMeet + '|' + m.id_user;
      if (!UI.adminAttDraft[key]) {
        const saved = view.attendance.find(function (a) {
          return a.id_mk === UI.adminAttCourse && Number(a.pertemuan_ke) === Number(UI.adminAttMeet) && a.id_mahasiswa === m.id_user;
        });
        UI.adminAttDraft[key] = {
          status: saved ? saved.status : 'Hadir',
          catatan: saved ? saved.catatan : ''
        };
      }
    });

    return '<div class="flex flex-col gap-4">' +
      '<div class="flex items-center justify-between flex-wrap gap-3">' +
        '<div>' +
          '<h1 style="font-size:23px">Presensi Perkuliahan Massal</h1>' +
          '<p class="text-sm text-muted">Klik 1-Klik Hadir Semua lalu sesuaikan mahasiswa yang Izin/Sakit/Alpha tanpa delay.</p>' +
        '</div>' +
        '<div class="flex gap-2 flex-wrap">' +
          '<button type="button" class="btn btn-soft" onclick="LMSApp.markAllAttendancePresent()"><span class="material-symbols-outlined">done_all</span><span>1-Klik Hadir Semua</span></button>' +
          '<button type="button" class="btn btn-primary" onclick="LMSApp.saveBulkAttendance()"><span class="material-symbols-outlined">cloud_upload</span><span>Simpan &amp; Sinkronisasi</span></button>' +
        '</div>' +
      '</div>' +

      '<div class="card grid-3">' +
        '<div class="form-group" style="margin:0"><label class="form-label">Mata Kuliah</label>' +
          '<select class="form-control" onchange="LMSApp.setAdminAttFilter(\'course\', this.value)">' +
            view.courses.map(function (c) {
              return '<option value="' + esc(c.id_mk) + '"' + (UI.adminAttCourse === c.id_mk ? ' selected' : '') + '>' + esc(c.kode_mk) + ' — ' + esc(c.nama_mk) + '</option>';
            }).join('') +
          '</select>' +
        '</div>' +
        '<div class="form-group" style="margin:0"><label class="form-label">Pertemuan Ke-</label>' +
          '<select class="form-control" onchange="LMSApp.setAdminAttFilter(\'meet\', this.value)">' +
            Array.from({ length: 16 }, function (_, i) { return i + 1; }).map(function (n) {
              return '<option value="' + n + '"' + (Number(UI.adminAttMeet) === n ? ' selected' : '') + '>Pertemuan ' + n + '</option>';
            }).join('') +
          '</select>' +
        '</div>' +
        '<div class="form-group" style="margin:0"><label class="form-label">Tanggal Perkuliahan</label>' +
          '<input type="date" class="form-control" value="' + esc(UI.adminAttDate) + '" onchange="LMSApp.setAdminAttFilter(\'date\', this.value)" />' +
        '</div>' +
      '</div>' +

      '<div class="card">' +
        '<div class="table-wrap"><table class="data-table"><thead><tr><th>NIM</th><th>Nama Mahasiswa</th><th>Status Kehadiran</th><th>Catatan / Surat Izin</th></tr></thead><tbody>' +
          students.map(function (m) {
            const key = UI.adminAttCourse + '|' + UI.adminAttMeet + '|' + m.id_user;
            const d = UI.adminAttDraft[key];
            return '<tr>' +
              '<td class="font-mono font-bold">' + esc(m.nim_nidn) + '</td>' +
              '<td class="font-semibold">' + esc(m.nama_lengkap) + '</td>' +
              '<td><div class="att-seg">' +
                ['Hadir', 'Izin', 'Sakit', 'Alpha'].map(function (st) {
                  return '<button type="button" class="' + (d.status === st ? 'sel-' + st : '') + '" onclick="LMSApp.setDraftAtt(\'' + m.id_user + '\', \'' + st + '\')">' + st + '</button>';
                }).join('') +
              '</div></td>' +
              '<td><input class="form-control" style="min-height:34px;padding:4px 10px" placeholder="Opsional..." value="' + esc(d.catatan || '') + '" oninput="LMSApp.setDraftAttNote(\'' + m.id_user + '\', this.value)" /></td>' +
            '</tr>';
          }).join('') +
        '</tbody></table></div>' +
      '</div>' +
    '</div>';
  }

  // Penilaian Rubrik Split-Screen + Manajemen Tugas + Modul Peringatan Tugas H-1/H-0 (gas-tagihan-pembayaran)
  function renderAdminGradingAndReminderPage(view) {
    const students = view.users.filter(function (u) { return u.peran === 'Mahasiswa'; });
    if (!view.tasks.some(function (t) { return t.id_tugas === UI.gradingTaskId; }) && view.tasks.length) {
      UI.gradingTaskId = view.tasks[0].id_tugas;
    }
    const activeTask = view.tasks.find(function (t) { return t.id_tugas === UI.gradingTaskId; }) || view.tasks[0];
    if (UI.gradingStudentIdx >= students.length) UI.gradingStudentIdx = 0;
    const activeStudent = students[UI.gradingStudentIdx];

    const sub = activeTask && activeStudent
      ? view.submissions.find(function (s) { return s.id_tugas === activeTask.id_tugas && s.id_mahasiswa === activeStudent.id_user; })
      : null;
    const rubrik = activeTask ? JSON.parse(activeTask.rubrik_json || '[]') : [];
    const savedScores = sub && sub.detail_rubrik_json ? JSON.parse(sub.detail_rubrik_json || '{}') : {};

    return '<div class="flex flex-col gap-4">' +
      '<div class="flex items-center justify-between flex-wrap gap-3">' +
        '<div class="pill-tabs">' +
          '<button type="button" class="pill-tab' + (UI.adminTaskSubTab === 'grading' ? ' active' : '') + '" onclick="LMSApp.setAdminTaskSubTab(\'grading\')">✍️ Penilaian Rubrik &amp; Feedback Privat</button>' +
          '<button type="button" class="pill-tab' + (UI.adminTaskSubTab === 'tasks' ? ' active' : '') + '" onclick="LMSApp.setAdminTaskSubTab(\'tasks\')">📚 Daftar Komponen Tugas (Kuis/UTS/UAS)</button>' +
          '<button type="button" class="pill-tab' + (UI.adminTaskSubTab === 'reminder' ? ' active' : '') + '" onclick="LMSApp.setAdminTaskSubTab(\'reminder\')">⏰ Mesin Reminder H-1 &amp; Dispensasi</button>' +
        '</div>' +
        '<div class="flex gap-2">' +
          '<button type="button" class="btn btn-purple btn-sm" onclick="LMSApp.openAwardGiftModal(\'' + (activeStudent ? activeStudent.id_user : '') + '\')"><span class="material-symbols-outlined" style="font-size:17px">redeem</span><span>Beri Gift Poin</span></button>' +
          '<button type="button" class="btn btn-primary btn-sm" onclick="LMSApp.openTaskModal()"><span class="material-symbols-outlined" style="font-size:17px">add_circle</span><span>+ Buat Tugas &amp; Rubrik</span></button>' +
        '</div>' +
      '</div>' +

      (UI.adminTaskSubTab === 'grading' && activeTask && activeStudent
        ? '<div class="card flex items-center justify-between flex-wrap gap-3" style="padding:14px 18px">' +
            '<select class="form-control" style="max-width:420px" onchange="LMSApp.selectGradingTask(this.value)">' +
              view.tasks.map(function (t) {
                return '<option value="' + esc(t.id_tugas) + '"' + (t.id_tugas === activeTask.id_tugas ? ' selected' : '') + '>[' + esc(t.kategori_nilai) + '] ' + esc(t.judul_tugas) + '</option>';
              }).join('') +
            '</select>' +
            '<div class="flex items-center gap-2">' +
              '<button type="button" class="btn btn-outline btn-sm" onclick="LMSApp.stepGradingStudent(-1)">← Prev</button>' +
              '<span class="badge badge-blue" style="padding:7px 14px;font-size:13px">' + esc(activeStudent.nama_lengkap) + ' (' + esc(activeStudent.nim_nidn) + ')</span>' +
              '<button type="button" class="btn btn-outline btn-sm" onclick="LMSApp.stepGradingStudent(1)">Next →</button>' +
            '</div>' +
          '</div>' +

          '<div class="grid-12">' +
            '<div class="col-7 card">' +
              '<div class="flex items-center justify-between mb-3">' +
                '<h3 style="font-size:16px">Pratinjau Pengumpulan Mahasiswa</h3>' +
                '<span class="badge ' + (sub ? 'badge-green' : 'badge-amber') + '">' + esc(sub ? sub.status_penilaian : 'Belum Kumpul') + '</span>' +
              '</div>' +
              (sub && sub.nama_berkas
                ? '<div style="background:var(--surface-low);padding:18px;border-radius:14px">' +
                    '<div class="font-bold text-primary mb-1">📄 ' + esc(sub.nama_berkas) + '</div>' +
                    '<div class="text-xs text-muted mb-2">Waktu Kumpul: ' + esc(fmtDateTime(sub.waktu_kumpul)) + ' • Tanda Terima: <span class="font-mono">' + esc(sub.no_tanda_terima || '-') + '</span></div>' +
                    '<p class="text-sm mb-3">Catatan Mahasiswa: <em>"' + esc(sub.catatan_mahasiswa || '-') + '"</em></p>' +
                    (sub.file_jawaban_url && sub.file_jawaban_url !== '#'
                      ? '<a href="' + esc(sub.file_jawaban_url) + '" target="_blank" rel="noopener noreferrer" class="btn btn-soft btn-sm"><span class="material-symbols-outlined" style="font-size:16px">open_in_new</span><span>Buka Berkas / Repositori Mahasiswa</span></a>'
                      : '') +
                  '</div>'
                : '<div style="padding:36px;text-align:center;background:var(--bg-canvas);border-radius:14px" class="text-muted">Mahasiswa ini belum mengunggah berkas untuk tugas terpilih, namun Anda tetap dapat menginput nilai langsung.</div>') +
            '</div>' +

            '<div class="col-5 card">' +
              '<h3 style="font-size:16px" class="mb-3">Input Skor Rubrik &amp; Feedback Privat</h3>' +
              '<form onsubmit="LMSApp.submitGradeForm(event, \'' + activeTask.id_tugas + '\', \'' + activeStudent.id_user + '\')">' +
                rubrik.map(function (r, idx) {
                  const v = savedScores[r.kriteria] !== undefined ? savedScores[r.kriteria] : r.bobot;
                  return '<div class="form-group">' +
                    '<div class="flex justify-between"><label class="form-label">' + esc(r.kriteria) + '</label><span class="text-xs text-muted">Maks: ' + esc(r.bobot) + '</span></div>' +
                    '<input type="number" min="0" max="' + Number(r.bobot) + '" class="form-control rubric-score-input" data-kriteria="' + esc(r.kriteria) + '" value="' + esc(v) + '" oninput="LMSApp.recalcRubricTotal()" required />' +
                  '</div>';
                }).join('') +
                '<div class="form-group">' +
                  '<label class="form-label">Nilai Total (0–100)</label>' +
                  '<input type="number" id="grade-total-input" min="0" max="100" class="form-control font-bold text-primary" value="' + esc(sub && sub.nilai_angka !== '' ? sub.nilai_angka : 90) + '" required />' +
                '</div>' +
                '<div class="form-group">' +
                  '<label class="form-label">Feedback Privat (Hanya dilihat oleh ' + esc(activeStudent.nama_lengkap) + ')</label>' +
                  '<textarea id="grade-feedback-input" class="form-control" placeholder="Tuliskan catatan apresiasi atau saran perbaikan...">' + esc(sub ? sub.feedback_privat : '') + '</textarea>' +
                '</div>' +
                '<button type="submit" class="btn btn-primary w-full"><span class="material-symbols-outlined">save</span><span>Simpan Nilai &amp; Kirim Feedback Privat</span></button>' +
              '</form>' +
            '</div>' +
          '</div>'
        : UI.adminTaskSubTab === 'tasks'
          ? '<div class="card">' +
              '<h3 class="mb-3">Daftar Komponen Penilaian &amp; Rubrik (Kuis, Tugas, UTS, UAS)</h3>' +
              '<div class="table-wrap"><table class="data-table"><thead><tr><th>Kode</th><th>Judul Tugas</th><th>Kategori</th><th>Bobot</th><th>Batas Waktu (Due Date)</th><th>Aksi</th></tr></thead><tbody>' +
                view.tasks.map(function (t) {
                  return '<tr>' +
                    '<td class="font-mono font-bold">' + esc(t.kode_tugas) + '</td>' +
                    '<td class="font-semibold">' + esc(t.judul_tugas) + '</td>' +
                    '<td><span class="badge badge-blue">' + esc(t.kategori_nilai) + '</span></td>' +
                    '<td>' + esc(t.bobot_persen) + '%</td>' +
                    '<td>' + esc(fmtDateTime(t.batas_waktu)) + '</td>' +
                    '<td><button type="button" class="btn btn-danger btn-sm" onclick="LMSApp.deleteTask(\'' + t.id_tugas + '\')">Batal Terbit</button></td>' +
                  '</tr>';
                }).join('') +
              '</tbody></table></div>' +
            '</div>'
          : // SUB-TAB REMINDER H-1 & DISPENSASI
            '<div class="grid-2">' +
              '<div class="card">' +
                '<span class="badge badge-amber mb-2">Otomatis Harian Pukul ' + esc(view.settings.jam_reminder || '07:00') + ' + Eksekusi Manual</span>' +
                '<h3 style="font-size:17px">Mesin Pengingat Tugas H-1 Mahasiswa &amp; Penilaian Dosen</h3>' +
                '<p class="text-sm text-muted mt-1 mb-4">Mengirim 1 email terkonsolidasi ke mahasiswa yang belum mengumpulkan tugas maksimal H-1 due date, serta 1 rekap penilaian ke dosen (idempoten via <code>Reminder_Log</code>).</p>' +
                '<div class="flex gap-2 flex-wrap mb-3">' +
                  '<button type="button" class="btn btn-outline" onclick="LMSApp.previewReminders()"><span class="material-symbols-outlined">preview</span><span>Pindai Calon Penerima</span></button>' +
                  '<button type="button" class="btn btn-primary" onclick="LMSApp.runRemindersNow()"><span class="material-symbols-outlined">send</span><span>Kirim Reminder Sekarang</span></button>' +
                '</div>' +
                (UI.reminderPreview
                  ? '<div style="background:var(--surface-low);padding:14px;border-radius:12px">' +
                      '<div class="font-bold text-sm mb-1">Hasil Pindai Antrean H-1 / H-0:</div>' +
                      '<div class="text-xs">• Mahasiswa perlu diingatkan: <strong>' + UI.reminderPreview.jumlah_mahasiswa + ' mahasiswa</strong></div>' +
                      '<div class="text-xs">• Tugas menunggu dinilai dosen: <strong>' + UI.reminderPreview.jumlah_tugas_dosen + ' tugas</strong></div>' +
                    '</div>'
                  : '') +
              '</div>' +
              '<div class="card">' +
                '<span class="badge badge-purple mb-2">Dispensasi Kewajiban Tugas</span>' +
                '<h3 style="font-size:17px">Berikan Dispensasi / Izin Khusus Tugas</h3>' +
                '<form class="mt-3" onsubmit="LMSApp.saveDispensasiForm(event)">' +
                  '<div class="form-group"><label class="form-label">Mahasiswa</label>' +
                    '<select id="disp-mhs" class="form-control">' +
                      students.map(function (s) { return '<option value="' + esc(s.id_user) + '">' + esc(s.nim_nidn) + ' — ' + esc(s.nama_lengkap) + '</option>'; }).join('') +
                    '</select>' +
                  '</div>' +
                  '<div class="form-group"><label class="form-label">Tugas Terkait</label>' +
                    '<select id="disp-tugas" class="form-control">' +
                      view.tasks.map(function (t) { return '<option value="' + esc(t.id_tugas) + '">' + esc(t.judul_tugas) + '</option>'; }).join('') +
                    '</select>' +
                  '</div>' +
                  '<div class="form-group"><label class="form-label">Alasan Dispensasi</label><input id="disp-alasan" class="form-control" placeholder="Contoh: Delegasi Lomba Nasional / Rawat Inap" required /></div>' +
                  '<button type="submit" class="btn btn-soft w-full">Simpan Dispensasi Tugas</button>' +
                '</form>' +
              '</div>' +
            '</div>') +
    '</div>';
  }

  // Kelola Mata Kuliah & Jadwal (Admin)
  function renderAdminCoursesPage(view) {
    return '<div class="flex flex-col gap-4">' +
      '<div class="flex items-center justify-between flex-wrap gap-3">' +
        '<div><h1 style="font-size:23px">Kelola Mata Kuliah &amp; Jadwal Perkuliahan</h1><p class="text-sm text-muted">Daftar mata kuliah yang Anda ampu dan terhubung ke Kartu Digital Mahasiswa.</p></div>' +
        '<button type="button" class="btn btn-primary" onclick="LMSApp.openCourseModal()"><span class="material-symbols-outlined">add_circle</span><span>+ Tambah Mata Kuliah</span></button>' +
      '</div>' +
      '<div class="grid-3">' +
        view.courses.map(function (c) {
          const cnt = view.enrollments.filter(function (e) { return e.id_mk === c.id_mk; }).length;
          return '<div class="card flex flex-col justify-between">' +
            '<div>' +
              '<div class="flex justify-between mb-2"><span class="badge badge-blue">' + esc(c.kode_mk) + ' • ' + esc(c.sks) + ' SKS</span><span class="badge badge-green">' + cnt + ' Mahasiswa</span></div>' +
              '<h3 style="font-size:16.5px">' + esc(c.nama_mk) + '</h3>' +
              '<p class="text-xs text-muted mt-1">' + esc(c.kelas) + ' • ' + esc(c.hari_jam) + ' • ' + esc(c.ruangan) + '</p>' +
              '<p class="text-sm text-muted mt-2">' + esc(c.deskripsi) + '</p>' +
            '</div>' +
            '<div class="flex gap-2 mt-4">' +
              '<button type="button" class="btn btn-outline btn-sm" style="flex:1" onclick="LMSApp.openCourseModal(\'' + c.id_mk + '\')">Edit</button>' +
              '<button type="button" class="btn btn-danger btn-sm" onclick="LMSApp.deleteCourse(\'' + c.id_mk + '\')">Hapus</button>' +
            '</div>' +
          '</div>';
        }).join('') +
      '</div>' +
    '</div>';
  }

  // Review Bimbingan Skripsi (Admin)
  function renderAdminThesisPage(view) {
    return '<div class="flex flex-col gap-4">' +
      '<div class="flex items-center justify-between flex-wrap gap-3">' +
        '<div><h1 style="font-size:23px">Manajemen &amp; ACC Bimbingan Skripsi Mahasiswa</h1><p class="text-sm text-muted">Berikan arahan pembimbing, setujui (ACC) bab, atau cetak lembar bimbingan mahasiswa.</p></div>' +
        '<button type="button" class="btn btn-primary" onclick="LMSApp.openAddThesisModal()"><span class="material-symbols-outlined">add_circle</span><span>+ Catat Pertemuan Bimbingan</span></button>' +
      '</div>' +
      '<div class="card">' +
        '<div class="table-wrap"><table class="data-table"><thead><tr><th>Tanggal</th><th>Mahasiswa</th><th>Tahap</th><th>Topik &amp; Catatan</th><th>Arahan Dosen</th><th>Status</th><th>Aksi Dosen</th></tr></thead><tbody>' +
          view.thesisLogs.map(function (b) {
            const mhs = view.users.find(function (u) { return u.id_user === b.id_mahasiswa; });
            const cls = b.status_acc === 'ACC' ? 'badge-green' : b.status_acc === 'Revisi' ? 'badge-amber' : 'badge-blue';
            return '<tr>' +
              '<td>' + esc(fmtDate(b.tanggal_bimbingan)) + '</td>' +
              '<td><div class="font-bold">' + esc(mhs ? mhs.nama_lengkap : b.id_mahasiswa) + '</div><div class="text-xs text-muted">NIM: ' + esc(mhs ? mhs.nim_nidn : '-') + '</div></td>' +
              '<td class="font-bold">' + esc(b.bab_tahap) + '</td>' +
              '<td><div class="font-semibold">' + esc(b.topik_bab) + '</div><div class="text-xs text-muted">' + esc(b.catatan_mahasiswa) + '</div></td>' +
              '<td>' + esc(b.arahan_dosen || '-') + '</td>' +
              '<td><span class="badge ' + cls + '">' + esc(b.status_acc) + '</span></td>' +
              '<td><div class="flex gap-1">' +
                '<button type="button" class="btn btn-soft btn-sm" onclick="LMSApp.openReviewThesisModal(\'' + b.id_bimbingan + '\')">Beri Arahan / ACC</button>' +
                '<button type="button" class="btn btn-outline btn-sm" onclick="LMSApp.printThesisCard(\'' + b.id_mahasiswa + '\')" title="Cetak PDF"><span class="material-symbols-outlined" style="font-size:16px">print</span></button>' +
              '</div></td>' +
            '</tr>';
          }).join('') +
        '</tbody></table></div>' +
      '</div>' +
    '</div>';
  }

  // ==========================================================================
  // 12. LAPORAN STATISTIK & EKSPOR PERIODE TANGGAL KUSTOM (W-12)
  // ==========================================================================
  function buildFilteredReportRows(view) {
    const startMs = UI.reportStart ? new Date(UI.reportStart + 'T00:00:00').getTime() : 0;
    const endMs = UI.reportEnd ? new Date(UI.reportEnd + 'T23:59:59').getTime() : Infinity;
    const mhsList = view.users.filter(function (u) { return u.peran === 'Mahasiswa'; });

    if (UI.reportType === 'presensi') {
      const headers = ['Tanggal', 'Mata Kuliah', 'Pertemuan', 'NIM', 'Nama Mahasiswa', 'Status', 'Catatan'];
      const rows = view.attendance.filter(function (a) {
        const t = new Date(a.tanggal).getTime();
        const okDate = isNaN(t) || (t >= startMs && t <= endMs);
        const okCourse = UI.reportCourse === 'ALL' || a.id_mk === UI.reportCourse;
        return okDate && okCourse;
      }).map(function (a) {
        const m = mhsList.find(function (u) { return u.id_user === a.id_mahasiswa; });
        const c = view.courses.find(function (x) { return x.id_mk === a.id_mk; });
        return [a.tanggal, c ? c.kode_mk + ' ' + c.nama_mk : a.id_mk, 'P-' + a.pertemuan_ke, m ? m.nim_nidn : '-', m ? m.nama_lengkap : a.id_mahasiswa, a.status, a.catatan || '-'];
      });
      return { title: 'Laporan Presensi Perkuliahan', headers: headers, rows: rows };
    }

    if (UI.reportType === 'poin') {
      const headers = ['Tanggal', 'NIM', 'Nama Mahasiswa', 'Jenis Transaksi', 'Poin', 'Keterangan', 'Status'];
      const rows = view.pointTransactions.filter(function (p) {
        const t = new Date(p.tanggal).getTime();
        return isNaN(t) || (t >= startMs && t <= endMs);
      }).map(function (p) {
        const m = mhsList.find(function (u) { return u.id_user === p.id_mahasiswa; });
        return [fmtDate(p.tanggal), m ? m.nim_nidn : '-', m ? m.nama_lengkap : p.id_mahasiswa, p.jenis_transaksi, p.jumlah_poin, p.keterangan, p.status_klaim];
      });
      return { title: 'Laporan Transaksi Gift & Penukaran Poin', headers: headers, rows: rows };
    }

    // Default: Rekap Gabungan Akademik Mahasiswa
    const headers = ['NIM', 'Nama Mahasiswa', 'Kehadiran (%)', 'Tugas Dinilai', 'Rata-rata Nilai', 'Saldo Poin Gift', 'Log Skripsi ACC'];
    const rows = mhsList.map(function (m) {
      const att = view.attendance.filter(function (a) {
        const t = new Date(a.tanggal).getTime();
        return a.id_mahasiswa === m.id_user && (UI.reportCourse === 'ALL' || a.id_mk === UI.reportCourse) && (isNaN(t) || (t >= startMs && t <= endMs));
      });
      const pct = att.length ? Math.round((att.filter(function (x) { return x.status === 'Hadir'; }).length / att.length) * 100) + '%' : '100%';
      const subs = view.submissions.filter(function (s) {
        const t = new Date(s.waktu_kumpul).getTime();
        return s.id_mahasiswa === m.id_user && s.status_penilaian === 'Dinilai' && (isNaN(t) || (t >= startMs && t <= endMs));
      });
      const avg = subs.length ? (subs.reduce(function (a, b) { return a + Number(b.nilai_angka || 0); }, 0) / subs.length).toFixed(1) : '-';
      const accBim = view.thesisLogs.filter(function (b) { return b.id_mahasiswa === m.id_user && b.status_acc === 'ACC'; }).length;
      return [m.nim_nidn, m.nama_lengkap, pct, subs.length + ' Tugas', avg, m.total_poin + ' Pts', accBim + ' Bab'];
    });
    return { title: 'Rekapitulasi Performa Akademik Mahasiswa', headers: headers, rows: rows };
  }

  function renderReportsPage(view) {
    const rep = buildFilteredReportRows(view);
    return '<div class="flex flex-col gap-4">' +
      '<div class="flex items-center justify-between flex-wrap gap-3">' +
        '<div>' +
          '<h1 style="font-size:23px">Laporan Statistik &amp; Ekspor Periode Kustom</h1>' +
          '<p class="text-sm text-muted">Pilih rentang tanggal kustom untuk menyaring data lalu unduh ke Excel atau cetak PDF resmi.</p>' +
        '</div>' +
        '<div class="flex gap-2 flex-wrap">' +
          '<button type="button" class="btn btn-emerald" onclick="LMSApp.exportReportExcel()"><span class="material-symbols-outlined">table_view</span><span>Unduh Excel (.xls)</span></button>' +
          '<button type="button" class="btn btn-primary" onclick="LMSApp.exportReportPdf()"><span class="material-symbols-outlined">picture_as_pdf</span><span>Cetak Laporan Resmi (PDF)</span></button>' +
        '</div>' +
      '</div>' +

      '<div class="card">' +
        '<div class="flex items-center justify-between flex-wrap gap-2 mb-3">' +
          '<span class="font-heading font-bold">Filter Periode Tanggal Kustom &amp; Cakupan Data</span>' +
          '<div class="flex gap-1 flex-wrap">' +
            '<button type="button" class="btn btn-outline btn-sm" onclick="LMSApp.setReportPreset(7)">7 Hari Terakhir</button>' +
            '<button type="button" class="btn btn-outline btn-sm" onclick="LMSApp.setReportPreset(30)">30 Hari Terakhir</button>' +
            '<button type="button" class="btn btn-soft btn-sm" onclick="LMSApp.setReportPreset(180)">1 Semester Penuh</button>' +
          '</div>' +
        '</div>' +
        '<div class="grid-kpi-4">' +
          '<div class="form-group" style="margin:0"><label class="form-label">Dari Tanggal</label><input type="date" class="form-control" value="' + esc(UI.reportStart) + '" onchange="LMSApp.setReportField(\'reportStart\', this.value)" /></div>' +
          '<div class="form-group" style="margin:0"><label class="form-label">Sampai Tanggal</label><input type="date" class="form-control" value="' + esc(UI.reportEnd) + '" onchange="LMSApp.setReportField(\'reportEnd\', this.value)" /></div>' +
          '<div class="form-group" style="margin:0"><label class="form-label">Mata Kuliah</label>' +
            '<select class="form-control" onchange="LMSApp.setReportField(\'reportCourse\', this.value)">' +
              '<option value="ALL">Semua Mata Kuliah</option>' +
              view.courses.map(function (c) { return '<option value="' + esc(c.id_mk) + '"' + (UI.reportCourse === c.id_mk ? ' selected' : '') + '>' + esc(c.kode_mk) + ' — ' + esc(c.nama_mk) + '</option>'; }).join('') +
            '</select>' +
          '</div>' +
          '<div class="form-group" style="margin:0"><label class="form-label">Jenis Laporan</label>' +
            '<select class="form-control" onchange="LMSApp.setReportField(\'reportType\', this.value)">' +
              '<option value="gabungan"' + (UI.reportType === 'gabungan' ? ' selected' : '') + '>Rekap Gabungan Mahasiswa</option>' +
              '<option value="presensi"' + (UI.reportType === 'presensi' ? ' selected' : '') + '>Detail Presensi Kuliah</option>' +
              '<option value="poin"' + (UI.reportType === 'poin' ? ' selected' : '') + '>Transaksi Gift &amp; Poin</option>' +
            '</select>' +
          '</div>' +
        '</div>' +
      '</div>' +

      '<div class="card">' +
        '<div class="flex items-center justify-between mb-3">' +
          '<h3 style="font-size:16.5px">' + esc(rep.title) + ' (' + esc(UI.reportStart) + ' s.d. ' + esc(UI.reportEnd) + ')</h3>' +
          '<span class="badge badge-blue">' + rep.rows.length + ' Baris Data</span>' +
        '</div>' +
        '<div class="table-wrap"><table class="data-table"><thead><tr>' +
          rep.headers.map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('') +
        '</tr></thead><tbody>' +
          (rep.rows.length
            ? rep.rows.map(function (r) {
                return '<tr>' + r.map(function (c) { return '<td>' + esc(c) + '</td>'; }).join('') + '</tr>';
              }).join('')
            : '<tr><td colspan="' + rep.headers.length + '" style="text-align:center;padding:24px" class="text-muted">Tidak ada data pada rentang tanggal yang dipilih.</td></tr>') +
        '</tbody></table></div>' +
      '</div>' +
    '</div>';
  }

  // ==========================================================================
  // 13. KELOLA PENGGUNA, PENGATURAN SITUS, SCRIPT PROPERTIES & MIGRASI DB
  // ==========================================================================
  function renderSystemSettingsPage(view) {
    const s = view.settings;
    return '<div class="flex flex-col gap-4">' +
      '<div class="flex items-center justify-between flex-wrap gap-3">' +
        '<div>' +
          '<h1 style="font-size:23px">Kelola Pengguna, Pengaturan Situs &amp; Integrasi Database</h1>' +
          '<p class="text-sm text-muted">Manajemen RBAC, pemetaan Orang Tua–Mahasiswa, proteksi Script Properties, dan utilitas migrasi spreadsheet.</p>' +
        '</div>' +
        (UI.systemTab === 'users'
          ? '<button type="button" class="btn btn-primary" onclick="LMSApp.openUserModal()"><span class="material-symbols-outlined">person_add</span><span>+ Tambah Pengguna</span></button>'
          : '') +
      '</div>' +

      '<div class="pill-tabs">' +
        '<button type="button" class="pill-tab' + (UI.systemTab === 'users' ? ' active' : '') + '" onclick="LMSApp.setSystemTab(\'users\')">👥 Kelola Pengguna &amp; Wali</button>' +
        '<button type="button" class="pill-tab' + (UI.systemTab === 'site' ? ' active' : '') + '" onclick="LMSApp.setSystemTab(\'site\')">⚙️ Pengaturan Situs &amp; Semester</button>' +
        '<button type="button" class="pill-tab' + (UI.systemTab === 'migrasi' ? ' active' : '') + '" onclick="LMSApp.setSystemTab(\'migrasi\')">🔐 API GAS, Rahasia &amp; Migrasi DB</button>' +
      '</div>' +

      (UI.systemTab === 'users'
        ? '<div class="card">' +
            '<div class="table-wrap"><table class="data-table"><thead><tr><th>Pengguna</th><th>NIM / NIDN / ID</th><th>Peran</th><th>Kontak</th><th>Relasi / Mata Kuliah</th><th>Aksi</th></tr></thead><tbody>' +
              view.users.map(function (u) {
                const roleBadge = u.peran === 'Admin' ? 'badge-purple' : u.peran === 'OrangTua' ? 'badge-amber' : 'badge-blue';
                const enrCount = view.enrollments.filter(function (e) { return e.id_mahasiswa === u.id_user; }).length;
                const child = u.id_mahasiswa_terkait ? view.users.find(function (x) { return x.id_user === u.id_mahasiswa_terkait; }) : null;
                return '<tr>' +
                  '<td><div class="flex items-center gap-2">' + renderAvatar(u, 32) + '<span class="font-bold">' + esc(u.nama_lengkap) + '</span></div></td>' +
                  '<td class="font-mono">' + esc(u.nim_nidn) + '</td>' +
                  '<td><span class="badge ' + roleBadge + '">' + esc(u.peran) + '</span></td>' +
                  '<td class="text-xs"><div>' + esc(u.email) + '</div><div class="text-muted">' + esc(u.no_hp) + '</div></td>' +
                  '<td class="text-xs">' + (u.peran === 'Mahasiswa' ? enrCount + ' Mata Kuliah • ' + Number(u.total_poin || 0) + ' Pts' : u.peran === 'OrangTua' ? 'Wali dari: ' + esc(child ? child.nama_lengkap : '-') : 'Pengampu Utama') + '</td>' +
                  '<td><div class="flex gap-1">' +
                    '<button type="button" class="btn btn-outline btn-sm" onclick="LMSApp.openUserModal(\'' + u.id_user + '\')">Edit</button>' +
                    (u.id_user !== view.user.id_user ? '<button type="button" class="btn btn-danger btn-sm" onclick="LMSApp.deleteUser(\'' + u.id_user + '\')">Hapus</button>' : '') +
                  '</div></td>' +
                '</tr>';
              }).join('') +
            '</tbody></table></div>' +
          '</div>'
        : UI.systemTab === 'site'
          ? '<div class="card" style="max-width:740px">' +
              '<h3 class="mb-3">Konfigurasi Identitas Situs &amp; Semester Aktif</h3>' +
              '<form onsubmit="LMSApp.saveSiteSettings(event)">' +
                '<div class="grid-2">' +
                  '<div class="form-group"><label class="form-label">Nama Portal LMS</label><input id="set-nama" class="form-control" value="' + esc(s.nama_lms) + '" required /></div>' +
                  '<div class="form-group"><label class="form-label">Semester Aktif</label><input id="set-sem" class="form-control" value="' + esc(s.semester_aktif) + '" required /></div>' +
                  '<div class="form-group"><label class="form-label">Tahun Akademik</label><input id="set-thn" class="form-control" value="' + esc(s.tahun_akademik) + '" required /></div>' +
                  '<div class="form-group"><label class="form-label">Program Studi</label><input id="set-prodi" class="form-control" value="' + esc(s.prodi) + '" /></div>' +
                  '<div class="form-group"><label class="form-label">Nama Dosen Pengampu</label><input id="set-dosen" class="form-control" value="' + esc(s.nama_dosen) + '" required /></div>' +
                  '<div class="form-group"><label class="form-label">NIDN / NIP Dosen</label><input id="set-nidn" class="form-control" value="' + esc(s.nidn) + '" /></div>' +
                  '<div class="form-group"><label class="form-label">WhatsApp Konsultasi Wali (628...)</label><input id="set-wa" class="form-control" value="' + esc(s.wa_dosen) + '" /></div>' +
                  '<div class="form-group"><label class="form-label">Jam Trigger Reminder H-1</label><input id="set-jam" type="time" class="form-control" value="' + esc(s.jam_reminder || '07:00') + '" /></div>' +
                '</div>' +
                '<button type="submit" class="btn btn-primary mt-2"><span class="material-symbols-outlined">save</span><span>Simpan Pengaturan Situs</span></button>' +
              '</form>' +
            '</div>'
          : // TAB INTEGRASI GAS, SCRIPT PROPERTIES & MIGRASI DATABASE
            '<div class="grid-2">' +
              '<div class="card">' +
                '<span class="badge badge-blue mb-2">GAS-PRO-API + Script Properties</span>' +
                '<h3 style="font-size:17px">Koneksi Endpoint REST API &amp; Rahasia Server</h3>' +
                '<p class="text-xs text-muted mt-1 mb-3">Rahasia Kelas A (<code>SESSION_SECRET</code>, <code>QR_SECRET</code>, <code>FONNTE_TOKEN</code>) disimpan eksklusif di <strong>Script Properties</strong> dan tidak pernah dikirim mentah ke browser.</p>' +
                '<div class="form-group">' +
                  '<label class="form-label">URL Web App Google Apps Script (/exec)</label>' +
                  '<input id="custom-gas-url" class="form-control font-mono text-xs" placeholder="https://script.google.com/macros/s/.../exec" value="' + esc(window.LMSApi.getGasUrl()) + '" />' +
                  '<div class="text-xs text-muted mt-1">Untuk produksi GitHub Pages, tempelkan URL ini secara permanen di <code>js/config.js</code>.</div>' +
                '</div>' +
                '<div class="flex gap-2 flex-wrap">' +
                  '<button type="button" class="btn btn-primary btn-sm" onclick="LMSApp.saveCustomGasUrl()">Simpan Koneksi Uji</button>' +
                  '<button type="button" class="btn btn-outline btn-sm" onclick="LMSApp.resetSandboxData()">Reset Data Demo UAT</button>' +
                '</div>' +
              '</div>' +

              '<div class="card">' +
                '<span class="badge badge-green mb-2">Skill: gas-migrasi-database</span>' +
                '<h3 style="font-size:17px">Migrasi &amp; Delta-Sync Spreadsheet Lama</h3>' +
                '<p class="text-xs text-muted mt-1 mb-3">Pindahkan data semester/aplikasi versi lama tanpa menyentuh spreadsheet lama (pencocokan nama header + upsert idempoten).</p>' +
                '<div class="form-group">' +
                  '<label class="form-label">ID atau URL Google Spreadsheet Versi Lama</label>' +
                  '<input id="mig-source-id" class="form-control" placeholder="Masukkan ID / URL Spreadsheet sumber..." />' +
                '</div>' +
                '<div class="flex gap-2 flex-wrap mb-3">' +
                  '<button type="button" class="btn btn-outline btn-sm" onclick="LMSApp.runMigrasi(true)"><span class="material-symbols-outlined" style="font-size:16px">search</span><span>1. Pindai Simulasi (Dry-Run)</span></button>' +
                  '<button type="button" class="btn btn-emerald btn-sm" onclick="LMSApp.runMigrasi(false)"><span class="material-symbols-outlined" style="font-size:16px">sync</span><span>2. Eksekusi Delta-Sync</span></button>' +
                '</div>' +
                (UI.migrasiPreview
                  ? '<div style="background:var(--surface-low);padding:12px;border-radius:11px">' +
                      '<div class="text-xs font-bold mb-1">Hasil ' + (UI.migrasiPreview.dryRun ? 'Dry-Run' : 'Eksekusi') + ' (' + esc(UI.migrasiPreview.sourceName) + '):</div>' +
                      UI.migrasiPreview.summary.map(function (s) {
                        return '<div class="text-xs">• <strong>' + esc(s.sheet) + '</strong>: +' + s.inserted + ' baru, ~' + s.updated + ' diperbarui, ' + s.skipped + ' dilewati</div>';
                      }).join('') +
                    '</div>'
                  : '') +
              '</div>' +
            '</div>') +
    '</div>';
  }

  // ==========================================================================
  // HANDLERS & OPTIMISTIC MUTATIONS
  // ==========================================================================

  async function submitLogin(e) {
    e.preventDefault();
    const identifier = document.getElementById('login-id').value;
    const secret = document.getElementById('login-sec').value;
    const res = await window.LMSApi.call('auth.login', { identifier: identifier, secret: secret });
    if (!res.success) {
      toast(res.message || 'Gagal login', 'error', '#dc2626');
      return;
    }
    if (res.data && res.data.bootstrap) {
      window.LMSStore.applyBootstrapFromServer(res.data.bootstrap, res.data.user, res.data.token);
    }
    UI.route = 'dashboard';
    render();
    toast(res.message || 'Login berhasil!');
  }

  async function demoLogin(demoRoleId) {
    const res = await window.LMSApi.call('auth.login', { demoRoleId: demoRoleId });
    if (res.success) {
      UI.route = 'dashboard';
      render();
      toast(res.message);
    }
  }

  async function logout() {
    await window.LMSApi.call('auth.logout', {});
    window.LMSStore.setSession(null);
    render();
    toast('Anda telah keluar dari portal.', 'info', '#3b82f6');
  }

  async function downloadCard(format, explicitStudentId) {
    const view = window.LMSStore.getScopedView();
    let student = view.user;
    let courses = view.courses;
    if (view.role === 'Admin' && explicitStudentId) {
      student = view.users.find(function (u) { return u.id_user === explicitStudentId; }) || student;
      const ids = view.enrollments.filter(function (e) { return e.id_mahasiswa === student.id_user; }).map(function (e) { return e.id_mk; });
      courses = view.courses.filter(function (c) { return ids.indexOf(c.id_mk) > -1; });
    }
    toast('Menyiapkan Kartu Mahasiswa (' + format.toUpperCase() + ')...', 'downloading', '#3b82f6');
    await window.LMSExport.downloadStudentCard(format, student, courses, view.settings);
    toast('Kartu Digital Mahasiswa berhasil diunduh dalam format ' + format.toUpperCase() + '!');
  }

  function openSubmitTaskModal(preselectedTaskId) {
    const view = window.LMSStore.getScopedView();
    const pendingTasks = view.tasks.filter(function (t) {
      const sub = view.submissions.find(function (s) { return s.id_tugas === t.id_tugas; });
      return !sub || sub.status_penilaian === 'Belum Kumpul' || t.id_tugas === preselectedTaskId;
    });

    openModal('Kumpulkan Tugas Perkuliahan', '<form onsubmit="LMSApp.handleTaskSubmit(event)">' +
      '<div class="form-group"><label class="form-label">Pilih Tugas yang Dikumpulkan (Mendukung 1 Berkas untuk Beberapa Tugas):</label>' +
        '<div class="flex flex-col gap-2" style="max-height:150px;overflow-y:auto;padding:10px;background:var(--surface-low);border-radius:10px">' +
          pendingTasks.map(function (t) {
            const checked = (!preselectedTaskId && pendingTasks[0].id_tugas === t.id_tugas) || t.id_tugas === preselectedTaskId ? ' checked' : '';
            return '<label class="flex items-center gap-2 text-sm"><input type="checkbox" name="task_ids" value="' + esc(t.id_tugas) + '"' + checked + ' /><span><strong>[' + esc(t.kategori_nilai) + ']</strong> ' + esc(t.judul_tugas) + '</span></label>';
          }).join('') +
        '</div>' +
      '</div>' +
      '<div class="form-group"><label class="form-label">Unggah Berkas Jawaban (PDF/DOCX/ZIP, maks 5MB)</label><input type="file" id="sub-file-input" class="form-control" /></div>' +
      '<div class="form-group"><label class="form-label">Atau Tautan Google Drive / GitHub Repository</label><input type="url" id="sub-url-input" class="form-control" placeholder="https://github.com/... atau https://drive.google.com/..." /></div>' +
      '<div class="form-group"><label class="form-label">Catatan Pengumpulan</label><textarea id="sub-note-input" class="form-control" placeholder="Catatan singkat untuk dosen..."></textarea></div>' +
      '<button type="submit" class="btn btn-primary w-full"><span class="material-symbols-outlined">send</span><span>Kirim Tugas &amp; Terbitkan Bukti QR</span></button>' +
    '</form>');
  }

  async function handleTaskSubmit(e) {
    e.preventDefault();
    const checked = Array.from(document.querySelectorAll('input[name="task_ids"]:checked')).map(function (el) { return el.value; });
    if (!checked.length) {
      toast('Pilih minimal satu tugas!', 'warning', '#f59e0b');
      return;
    }
    const fileInput = document.getElementById('sub-file-input');
    let fileUrl = document.getElementById('sub-url-input').value.trim();
    let fileName = fileInput.files && fileInput.files[0] ? fileInput.files[0].name : (fileUrl ? 'Tautan_Proyek_Tugas' : 'Jawaban_Mahasiswa.pdf');

    if (fileInput.files && fileInput.files[0] && window.LMSApi.isLiveMode()) {
      const f = fileInput.files[0];
      const base64 = await readFileAsDataUrl(f);
      const up = await window.LMSApi.call('drive.upload', { base64: base64, fileName: f.name, mimeType: f.type, folderType: 'tugas' });
      if (up.success && up.data) fileUrl = up.data.url;
    }

    const res = await window.LMSApi.call('task.submit', {
      id_tugas_list: checked,
      file_jawaban_url: fileUrl || '#uploaded-local',
      nama_berkas: fileName,
      catatan_mahasiswa: document.getElementById('sub-note-input').value
    });
    if (res.success) {
      closeModal();
      render();
      toast(res.message);
    } else {
      toast(res.message, 'error', '#dc2626');
    }
  }

  function printTaskReceipt(idSubmit) {
    const view = window.LMSStore.getScopedView();
    const sub = view.submissions.find(function (s) { return s.id_submit === idSubmit; });
    if (!sub) return;
    const task = view.tasks.find(function (t) { return t.id_tugas === sub.id_tugas; });
    const qrSvg = window.LMSExport.renderQrSvg(sub.no_tanda_terima || sub.id_submit, 90);
    window.LMSExport.openOfficialPrintWindow('Bukti Tanda Terima Pengumpulan Tugas',
      '<div class="kop"><div><h1>' + esc(view.settings.nama_lms) + '</h1><p>Bukti Tanda Terima Pengumpulan Tugas Perkuliahan Terverifikasi HMAC</p></div><div>' + qrSvg + '</div></div>' +
      '<table>' +
        '<tr><th style="width:220px">Nomor Tanda Terima</th><td><strong>' + esc(sub.no_tanda_terima) + '</strong></td></tr>' +
        '<tr><th>Nama &amp; NIM Mahasiswa</th><td>' + esc(view.user.nama_lengkap) + ' (' + esc(view.user.nim_nidn) + ')</td></tr>' +
        '<tr><th>Judul Penugasan</th><td>' + esc(task ? task.judul_tugas : sub.id_tugas) + '</td></tr>' +
        '<tr><th>Nama Berkas / Tautan</th><td>' + esc(sub.nama_berkas) + '</td></tr>' +
        '<tr><th>Waktu Pengumpulan</th><td>' + esc(fmtDateTime(sub.waktu_kumpul)) + '</td></tr>' +
        '<tr><th>Status Verifikasi</th><td><span class="badge">' + esc(sub.status_penilaian) + '</span></td></tr>' +
      '</table>'
    );
  }

  function openAddThesisModal() {
    const view = window.LMSStore.getScopedView();
    const isAdmin = view.role === 'Admin';
    const mhsOpts = isAdmin
      ? view.users.filter(function (u) { return u.peran === 'Mahasiswa'; }).map(function (m) { return '<option value="' + esc(m.id_user) + '">' + esc(m.nim_nidn) + ' — ' + esc(m.nama_lengkap) + '</option>'; }).join('')
      : '';

    openModal('Catat Pertemuan Bimbingan Skripsi', '<form onsubmit="LMSApp.submitThesisLog(event)">' +
      (isAdmin ? '<div class="form-group"><label class="form-label">Mahasiswa Bimbingan</label><select id="bim-mhs" class="form-control">' + mhsOpts + '</select></div>' : '') +
      '<div class="grid-2">' +
        '<div class="form-group"><label class="form-label">Tanggal Bimbingan</label><input type="date" id="bim-tgl" class="form-control" value="' + new Date().toISOString().slice(0, 10) + '" required /></div>' +
        '<div class="form-group"><label class="form-label">Bab / Tahap</label><select id="bim-bab" class="form-control"><option>BAB I</option><option>BAB II</option><option>BAB III</option><option>BAB IV</option><option>BAB V</option></select></div>' +
      '</div>' +
      '<div class="form-group"><label class="form-label">Topik Konsultasi</label><input id="bim-topik" class="form-control" placeholder="Contoh: Perbaikan Kerangka Pikir & Metodologi" required /></div>' +
      '<div class="form-group"><label class="form-label">Catatan Kemajuan Mahasiswa</label><textarea id="bim-catatan" class="form-control" required></textarea></div>' +
      '<div class="form-group"><label class="form-label">Tautan Draf Google Docs / Drive (Opsional)</label><input id="bim-url" class="form-control" placeholder="https://docs.google.com/..." /></div>' +
      '<button type="submit" class="btn btn-primary w-full">Simpan Riwayat Bimbingan</button>' +
    '</form>');
  }

  async function submitThesisLog(e) {
    e.preventDefault();
    const mhsEl = document.getElementById('bim-mhs');
    const res = await window.LMSApi.call('thesis.saveLog', {
      id_mahasiswa: mhsEl ? mhsEl.value : undefined,
      tanggal_bimbingan: document.getElementById('bim-tgl').value,
      bab_tahap: document.getElementById('bim-bab').value,
      topik_bab: document.getElementById('bim-topik').value,
      catatan_mahasiswa: document.getElementById('bim-catatan').value,
      file_draft_url: document.getElementById('bim-url').value
    });
    if (res.success) {
      closeModal();
      render();
      toast(res.message);
    }
  }

  function openReviewThesisModal(idBim) {
    const view = window.LMSStore.getScopedView();
    const b = view.thesisLogs.find(function (x) { return x.id_bimbingan === idBim; });
    if (!b) return;
    openModal('Evaluasi & ACC Bimbingan Skripsi', '<form onsubmit="LMSApp.submitReviewThesis(event, \'' + idBim + '\')">' +
      '<div class="form-group"><label class="form-label">Topik Mahasiswa (' + esc(b.bab_tahap) + ')</label><div class="text-sm font-semibold">' + esc(b.topik_bab) + '</div><div class="text-xs text-muted">' + esc(b.catatan_mahasiswa) + '</div></div>' +
      '<div class="form-group"><label class="form-label">Arahan / Catatan Dosen Pembimbing</label><textarea id="rev-arahan" class="form-control" required>' + esc(b.arahan_dosen || '') + '</textarea></div>' +
      '<div class="form-group"><label class="form-label">Status Keputusan</label><select id="rev-status" class="form-control"><option value="ACC"' + (b.status_acc === 'ACC' ? ' selected' : '') + '>ACC (Disetujui Lanjut)</option><option value="Revisi"' + (b.status_acc === 'Revisi' ? ' selected' : '') + '>Revisi Perbaikan</option></select></div>' +
      '<button type="submit" class="btn btn-primary w-full">Simpan Arahan &amp; Status ACC</button>' +
    '</form>');
  }

  async function submitReviewThesis(e, idBim) {
    e.preventDefault();
    const res = await window.LMSApi.call('thesis.review', {
      id_bimbingan: idBim,
      arahan_dosen: document.getElementById('rev-arahan').value,
      status_acc: document.getElementById('rev-status').value
    });
    if (res.success) {
      closeModal();
      render();
      toast(res.message);
    }
  }

  function printThesisCard(explicitMhsId) {
    const view = window.LMSStore.getScopedView();
    const mhs = view.role === 'Admin' && explicitMhsId
      ? view.users.find(function (u) { return u.id_user === explicitMhsId; })
      : view.user;
    const logs = view.role === 'Admin' && explicitMhsId
      ? view.thesisLogs.filter(function (b) { return b.id_mahasiswa === explicitMhsId; })
      : view.thesisLogs;

    const qr = window.LMSExport.renderQrSvg('SKRIPSI-' + mhs.nim_nidn, 84);
    const rowsHtml = logs.map(function (l, i) {
      return '<tr><td>' + (i + 1) + '</td><td>' + esc(fmtDate(l.tanggal_bimbingan)) + '</td><td>' + esc(l.bab_tahap) + '</td><td><strong>' + esc(l.topik_bab) + '</strong><br/>' + esc(l.catatan_mahasiswa) + '</td><td>' + esc(l.arahan_dosen || '-') + '</td><td><strong>' + esc(l.status_acc) + '</strong></td></tr>';
    }).join('');

    window.LMSExport.openOfficialPrintWindow('Kartu Kendali Bimbingan Skripsi — ' + mhs.nama_lengkap,
      '<div class="kop"><div><h1>KARTU KENDALI RIWAYAT BIMBINGAN SKRIPSI</h1><p>' + esc(view.settings.nama_lms) + ' • ' + esc(view.settings.prodi) + ' • ' + esc(view.settings.semester_aktif) + '</p></div><div>' + qr + '</div></div>' +
      '<p><strong>Nama Mahasiswa:</strong> ' + esc(mhs.nama_lengkap) + ' &nbsp;|&nbsp; <strong>NIM:</strong> ' + esc(mhs.nim_nidn) + '<br/>' +
      '<strong>Judul Skripsi:</strong> ' + esc(mhs.judul_skripsi || '-') + '<br/>' +
      '<strong>Dosen Pembimbing:</strong> ' + esc(view.settings.nama_dosen) + ' (NIDN: ' + esc(view.settings.nidn) + ')</p>' +
      '<table><thead><tr><th>No</th><th>Tanggal</th><th>Bab</th><th>Topik &amp; Catatan</th><th>Arahan Pembimbing</th><th>Paraf / Status</th></tr></thead><tbody>' +
      (rowsHtml || '<tr><td colspan="6">Belum ada catatan bimbingan.</td></tr>') +
      '</tbody></table>' +
      '<div class="ttd-row"><div>Dicetak melalui Portal LMS pada ' + new Date().toLocaleDateString('id-ID') + '</div><div style="text-align:center">Dosen Pembimbing,<br/><br/><br/><strong><u>' + esc(view.settings.nama_dosen) + '</u></strong><br/>NIDN: ' + esc(view.settings.nidn) + '</div></div>'
    );
  }

  function markAllAttendancePresent() {
    const view = window.LMSStore.getScopedView();
    view.users.filter(function (u) { return u.peran === 'Mahasiswa'; }).forEach(function (m) {
      const key = UI.adminAttCourse + '|' + UI.adminAttMeet + '|' + m.id_user;
      UI.adminAttDraft[key] = { status: 'Hadir', catatan: (UI.adminAttDraft[key] && UI.adminAttDraft[key].catatan) || 'Hadir tepat waktu' };
    });
    render();
    toast('Seluruh mahasiswa ditandai Hadir. Klik Simpan & Sinkronisasi.');
  }

  async function saveBulkAttendance() {
    const view = window.LMSStore.getScopedView();
    const records = view.users.filter(function (u) { return u.peran === 'Mahasiswa'; }).map(function (m) {
      const key = UI.adminAttCourse + '|' + UI.adminAttMeet + '|' + m.id_user;
      const d = UI.adminAttDraft[key] || { status: 'Hadir', catatan: '' };
      return { id_mahasiswa: m.id_user, status: d.status, catatan: d.catatan };
    });
    const res = await window.LMSApi.call('attendance.saveBulk', {
      id_mk: UI.adminAttCourse,
      pertemuan_ke: UI.adminAttMeet,
      tanggal: UI.adminAttDate,
      records: records
    });
    if (res.success) {
      render();
      toast(res.message);
    }
  }

  function recalcRubricTotal() {
    let sum = 0;
    document.querySelectorAll('.rubric-score-input').forEach(function (el) {
      sum += Number(el.value || 0);
    });
    const totalEl = document.getElementById('grade-total-input');
    if (totalEl) totalEl.value = Math.min(100, sum);
  }

  async function submitGradeForm(e, idTugas, idMhs) {
    e.preventDefault();
    const detail = {};
    document.querySelectorAll('.rubric-score-input').forEach(function (el) {
      detail[el.getAttribute('data-kriteria')] = Number(el.value || 0);
    });
    const res = await window.LMSApi.call('task.grade', {
      id_tugas: idTugas,
      id_mahasiswa: idMhs,
      nilai_angka: Number(document.getElementById('grade-total-input').value || 0),
      detail_rubrik_json: detail,
      feedback_privat: document.getElementById('grade-feedback-input').value
    });
    if (res.success) {
      render();
      toast(res.message);
    }
  }

  function openAwardGiftModal(preselectMhsId) {
    const view = window.LMSStore.getScopedView();
    const mhs = view.users.filter(function (u) { return u.peran === 'Mahasiswa'; });
    openModal('Kirim Gift Poin Apresiasi ke Mahasiswa', '<form onsubmit="LMSApp.submitAwardGift(event)">' +
      '<div class="form-group"><label class="form-label">Pilih Mahasiswa</label><select id="gift-mhs" class="form-control">' +
        mhs.map(function (m) {
          return '<option value="' + esc(m.id_user) + '"' + (m.id_user === preselectMhsId ? ' selected' : '') + '>' + esc(m.nim_nidn) + ' — ' + esc(m.nama_lengkap) + ' (Saldo: ' + Number(m.total_poin || 0) + ' Pts)</option>';
        }).join('') +
      '</select></div>' +
      '<div class="form-group"><label class="form-label">Jumlah Poin Gift</label><input type="number" id="gift-pts" class="form-control" min="10" step="10" value="100" required /></div>' +
      '<div class="form-group"><label class="form-label">Pesan Apresiasi Dosen</label><input id="gift-note" class="form-control" placeholder="Contoh: Aktif menjawab diskusi & tugas sangat rapi!" required /></div>' +
      '<button type="submit" class="btn btn-purple w-full"><span class="material-symbols-outlined">redeem</span><span>Kirim Gift Poin Sekarang</span></button>' +
    '</form>');
  }

  async function submitAwardGift(e) {
    e.preventDefault();
    const res = await window.LMSApi.call('gift.award', {
      id_mahasiswa: document.getElementById('gift-mhs').value,
      jumlah_poin: Number(document.getElementById('gift-pts').value),
      keterangan: document.getElementById('gift-note').value
    });
    if (res.success) {
      closeModal();
      render();
      toast(res.message, 'redeem', '#8b5cf6');
    }
  }

  function openRedeemModal(idHadiah) {
    const view = window.LMSStore.getScopedView();
    const r = view.rewards.find(function (x) { return x.id_hadiah === idHadiah; });
    if (!r) return;
    openModal('Konfirmasi Penukaran Poin Hadiah', '<form onsubmit="LMSApp.submitRedeem(event, \'' + idHadiah + '\')">' +
      '<div style="background:var(--purple-soft);padding:14px;border-radius:12px;margin-bottom:14px">' +
        '<div class="font-bold text-purple">' + esc(r.nama_hadiah) + '</div>' +
        '<div class="text-xs mt-1">Poin dipotong: <strong>' + esc(r.nominal_poin_dibutuhkan) + ' Pts</strong> dari saldo ' + Number(view.user.total_poin || 0) + ' Pts</div>' +
      '</div>' +
      '<div class="form-group"><label class="form-label">Nomor WhatsApp / E-Wallet / Rekening Tujuan Pencairan</label><input id="redeem-dest" class="form-control" value="' + esc(view.user.no_hp || '') + '" placeholder="Contoh: GoPay/WA 0812... atau BCA 1234..." required /></div>' +
      '<button type="submit" class="btn btn-primary w-full">Ajukan Penukaran Hadiah</button>' +
    '</form>');
  }

  async function submitRedeem(e, idHadiah) {
    e.preventDefault();
    const res = await window.LMSApi.call('reward.redeem', {
      id_hadiah: idHadiah,
      info_pencairan: document.getElementById('redeem-dest').value
    });
    if (res.success) {
      closeModal();
      render();
      toast(res.message);
    } else {
      toast(res.message, 'error', '#dc2626');
    }
  }

  async function verifyClaim(idTx, status) {
    let kode = '';
    if (status === 'Selesai') {
      kode = prompt('Masukkan Kode Voucher / Nomor Referensi Transfer (opsional):', 'VCR-INDOMARET-882910') || '';
    }
    const res = await window.LMSApi.call('reward.verifyClaim', { id_transaksi: idTx, status_klaim: status, catatan_kode: kode });
    if (res.success) {
      render();
      toast(res.message);
    }
  }

  function openRewardCatalogModal(idHadiah) {
    const view = window.LMSStore.getScopedView();
    const r = idHadiah ? view.rewards.find(function (x) { return x.id_hadiah === idHadiah; }) : null;
    openModal(r ? 'Edit Item Hadiah' : 'Tambah Hadiah Penukaran Poin', '<form onsubmit="LMSApp.submitRewardCatalog(event, \'' + (idHadiah || '') + '\')">' +
      '<div class="form-group"><label class="form-label">Nama Hadiah / Voucher</label><input id="rwd-nama" class="form-control" value="' + esc(r ? r.nama_hadiah : '') + '" placeholder="Contoh: Voucher Belanja Indomaret Rp50.000" required /></div>' +
      '<div class="grid-2">' +
        '<div class="form-group"><label class="form-label">Kategori</label><select id="rwd-jenis" class="form-control"><option value="Voucher Belanja">Voucher Belanja</option><option value="Rupiah"' + (r && r.jenis === 'Rupiah' ? ' selected' : '') + '>Rupiah / E-Wallet</option><option value="Paket Data"' + (r && r.jenis === 'Paket Data' ? ' selected' : '') + '>Paket Data / Pulsa</option></select></div>' +
        '<div class="form-group"><label class="form-label">Poin Dibutuhkan</label><input type="number" id="rwd-poin" class="form-control" value="' + esc(r ? r.nominal_poin_dibutuhkan : 500) + '" required /></div>' +
      '</div>' +
      '<div class="form-group"><label class="form-label">Stok Kupon Tersedia</label><input type="number" id="rwd-stok" class="form-control" value="' + esc(r ? r.stok : 10) + '" required /></div>' +
      '<div class="form-group"><label class="form-label">Deskripsi</label><textarea id="rwd-desc" class="form-control">' + esc(r ? r.deskripsi : '') + '</textarea></div>' +
      '<button type="submit" class="btn btn-primary w-full">Simpan Katalog Hadiah</button>' +
    '</form>');
  }

  async function submitRewardCatalog(e, idHadiah) {
    e.preventDefault();
    const res = await window.LMSApi.call('reward.saveCatalog', {
      id_hadiah: idHadiah || undefined,
      nama_hadiah: document.getElementById('rwd-nama').value,
      jenis: document.getElementById('rwd-jenis').value,
      nominal_poin_dibutuhkan: Number(document.getElementById('rwd-poin').value),
      stok: Number(document.getElementById('rwd-stok').value),
      deskripsi: document.getElementById('rwd-desc').value
    });
    if (res.success) {
      closeModal();
      render();
      toast(res.message);
    }
  }

  function openTaskModal() {
    const view = window.LMSStore.getScopedView();
    const dueDefault = new Date(Date.now() + 24 * 3600000).toISOString().slice(0, 16);
    openModal('Buat Penugasan & Rubrik Penilaian Baru', '<form onsubmit="LMSApp.submitNewTask(event)">' +
      '<div class="grid-2">' +
        '<div class="form-group"><label class="form-label">Mata Kuliah</label><select id="tsk-mk" class="form-control">' + view.courses.map(function (c) { return '<option value="' + esc(c.id_mk) + '">' + esc(c.kode_mk) + ' — ' + esc(c.nama_mk) + '</option>'; }).join('') + '</select></div>' +
        '<div class="form-group"><label class="form-label">Komponen Nilai</label><select id="tsk-kat" class="form-control"><option>Kuis</option><option>Tugas 1</option><option>Tugas 2</option><option>UTS</option><option>UAS</option></select></div>' +
      '</div>' +
      '<div class="form-group"><label class="form-label">Judul Tugas</label><input id="tsk-judul" class="form-control" placeholder="Contoh: Tugas 3 — Implementasi Keamanan Sesi" required /></div>' +
      '<div class="grid-2">' +
        '<div class="form-group"><label class="form-label">Bobot Nilai (%)</label><input type="number" id="tsk-bobot" class="form-control" value="20" required /></div>' +
        '<div class="form-group"><label class="form-label">Batas Waktu (Due Date)</label><input type="datetime-local" id="tsk-due" class="form-control" value="' + dueDefault + '" required /></div>' +
      '</div>' +
      '<div class="form-group"><label class="form-label">Instruksi Tugas</label><textarea id="tsk-desc" class="form-control" required></textarea></div>' +
      '<div class="form-group"><label class="form-label">Kriteria Rubrik (Format: Nama Kriteria:Bobot per baris, total 100)</label>' +
        '<textarea id="tsk-rubrik" class="form-control">Ketepatan Solusi & Logika:40\nKerapian Kode & Dokumentasi:35\nKetepatan Waktu Kumpul:25</textarea>' +
      '</div>' +
      '<button type="submit" class="btn btn-primary w-full">Terbitkan Tugas &amp; Kewajiban Kelas</button>' +
    '</form>');
  }

  async function submitNewTask(e) {
    e.preventDefault();
    const lines = document.getElementById('tsk-rubrik').value.split('\n').filter(Boolean);
    const rubrik = lines.map(function (l) {
      const p = l.split(':');
      return { kriteria: (p[0] || 'Kriteria').trim(), bobot: Number(p[1] || 25) };
    });
    const res = await window.LMSApi.call('task.save', {
      id_mk: document.getElementById('tsk-mk').value,
      kategori_nilai: document.getElementById('tsk-kat').value,
      judul_tugas: document.getElementById('tsk-judul').value,
      bobot_persen: Number(document.getElementById('tsk-bobot').value),
      batas_waktu: document.getElementById('tsk-due').value,
      deskripsi: document.getElementById('tsk-desc').value,
      rubrik_json: rubrik
    });
    if (res.success) {
      closeModal();
      render();
      toast(res.message);
    }
  }

  async function deleteTask(idTugas) {
    const res = await window.LMSApi.call('task.delete', { id_tugas: idTugas });
    if (res.success) {
      render();
      toast(res.message);
    } else {
      toast(res.message, 'error', '#dc2626');
    }
  }

  function openResourceModal() {
    const view = window.LMSStore.getScopedView();
    openModal('Tambah Sumber Belajar / Template Akademik', '<form onsubmit="LMSApp.submitResource(event)">' +
      '<div class="grid-2">' +
        '<div class="form-group"><label class="form-label">Kategori</label><select id="res-kat" class="form-control"><option>Modul Ajar</option><option>Link Materi</option><option>Tools</option><option>Template</option></select></div>' +
        '<div class="form-group"><label class="form-label">Mata Kuliah</label><select id="res-mk" class="form-control"><option value="UMUM">Umum / Semua Kelas</option>' + view.courses.map(function (c) { return '<option value="' + esc(c.id_mk) + '">' + esc(c.kode_mk) + ' — ' + esc(c.nama_mk) + '</option>'; }).join('') + '</select></div>' +
      '</div>' +
      '<div class="form-group"><label class="form-label">Judul Materi / Tools / Pedoman</label><input id="res-judul" class="form-control" placeholder="Contoh: Pedoman Penulisan KTI & Skripsi 2026" required /></div>' +
      '<div class="form-group"><label class="form-label">Deskripsi Singkat</label><textarea id="res-desc" class="form-control" required></textarea></div>' +
      '<div class="grid-2">' +
        '<div class="form-group"><label class="form-label">Tautan URL / Google Drive</label><input id="res-url" class="form-control" placeholder="https://..." required /></div>' +
        '<div class="form-group"><label class="form-label">Label Pertemuan / Format</label><input id="res-pert" class="form-control" value="Pertemuan 1" /></div>' +
      '</div>' +
      '<button type="submit" class="btn btn-primary w-full">Simpan Sumber Belajar</button>' +
    '</form>');
  }

  async function submitResource(e) {
    e.preventDefault();
    const res = await window.LMSApi.call('resource.save', {
      kategori: document.getElementById('res-kat').value,
      id_mk: document.getElementById('res-mk').value,
      judul: document.getElementById('res-judul').value,
      deskripsi: document.getElementById('res-desc').value,
      url_atau_file_id: document.getElementById('res-url').value,
      pertemuan: document.getElementById('res-pert').value,
      ukuran_label: 'Tautan Cloud'
    });
    if (res.success) {
      closeModal();
      render();
      toast(res.message);
    }
  }

  async function deleteResource(idItem) {
    await window.LMSApi.call('resource.delete', { id_item: idItem });
    render();
    toast('Sumber belajar dihapus.');
  }

  function openCourseModal(idMk) {
    const view = window.LMSStore.getScopedView();
    const c = idMk ? view.courses.find(function (x) { return x.id_mk === idMk; }) : null;
    openModal(c ? 'Edit Mata Kuliah' : 'Tambah Mata Kuliah Baru', '<form onsubmit="LMSApp.submitCourse(event, \'' + (idMk || '') + '\')">' +
      '<div class="grid-2">' +
        '<div class="form-group"><label class="form-label">Kode MK</label><input id="mk-kode" class="form-control" value="' + esc(c ? c.kode_mk : '') + '" placeholder="IF305" required /></div>' +
        '<div class="form-group"><label class="form-label">SKS</label><input type="number" id="mk-sks" class="form-control" value="' + esc(c ? c.sks : 3) + '" required /></div>' +
      '</div>' +
      '<div class="form-group"><label class="form-label">Nama Mata Kuliah</label><input id="mk-nama" class="form-control" value="' + esc(c ? c.nama_mk : '') + '" required /></div>' +
      '<div class="grid-2">' +
        '<div class="form-group"><label class="form-label">Kelas</label><input id="mk-kelas" class="form-control" value="' + esc(c ? c.kelas : 'Kelas IF-A') + '" /></div>' +
        '<div class="form-group"><label class="form-label">Ruangan</label><input id="mk-ruang" class="form-control" value="' + esc(c ? c.ruangan : 'Lab Komputer') + '" /></div>' +
      '</div>' +
      '<div class="form-group"><label class="form-label">Hari &amp; Jam Kuliah</label><input id="mk-jam" class="form-control" value="' + esc(c ? c.hari_jam : 'Selasa, 08:00 - 10:30 WITA') + '" /></div>' +
      '<div class="form-group"><label class="form-label">Deskripsi</label><textarea id="mk-desc" class="form-control">' + esc(c ? c.deskripsi : '') + '</textarea></div>' +
      '<button type="submit" class="btn btn-primary w-full">Simpan Mata Kuliah</button>' +
    '</form>');
  }

  async function submitCourse(e, idMk) {
    e.preventDefault();
    const res = await window.LMSApi.call('course.save', {
      id_mk: idMk || undefined,
      kode_mk: document.getElementById('mk-kode').value,
      sks: Number(document.getElementById('mk-sks').value),
      nama_mk: document.getElementById('mk-nama').value,
      kelas: document.getElementById('mk-kelas').value,
      ruangan: document.getElementById('mk-ruang').value,
      hari_jam: document.getElementById('mk-jam').value,
      deskripsi: document.getElementById('mk-desc').value
    });
    if (res.success) {
      closeModal();
      render();
      toast(res.message);
    }
  }

  async function deleteCourse(idMk) {
    await window.LMSApi.call('course.delete', { id_mk: idMk });
    render();
    toast('Mata kuliah dihapus.');
  }

  function openUserModal(idUser) {
    const view = window.LMSStore.getScopedView();
    const u = idUser ? view.users.find(function (x) { return x.id_user === idUser; }) : null;
    const mhsList = view.users.filter(function (x) { return x.peran === 'Mahasiswa'; });
    const enrolledMk = u ? view.enrollments.filter(function (e) { return e.id_mahasiswa === u.id_user; }).map(function (e) { return e.id_mk; }) : view.courses.map(function (c) { return c.id_mk; });

    openModal(u ? 'Edit Akun Pengguna' : 'Tambah Pengguna Baru', '<form onsubmit="LMSApp.submitUserForm(event, \'' + (idUser || '') + '\')">' +
      '<div class="grid-2">' +
        '<div class="form-group"><label class="form-label">Peran Akun</label><select id="usr-peran" class="form-control"><option value="Mahasiswa"' + (u && u.peran === 'Mahasiswa' ? ' selected' : '') + '>Mahasiswa</option><option value="OrangTua"' + (u && u.peran === 'OrangTua' ? ' selected' : '') + '>Orang Tua / Wali</option><option value="Admin"' + (u && u.peran === 'Admin' ? ' selected' : '') + '>Dosen / Admin</option></select></div>' +
        '<div class="form-group"><label class="form-label">NIM / NIDN / ID Login</label><input id="usr-nim" class="form-control" value="' + esc(u ? u.nim_nidn : '') + '" required /></div>' +
      '</div>' +
      '<div class="form-group"><label class="form-label">Nama Lengkap</label><input id="usr-nama" class="form-control" value="' + esc(u ? u.nama_lengkap : '') + '" required /></div>' +
      '<div class="grid-2">' +
        '<div class="form-group"><label class="form-label">Email</label><input type="email" id="usr-email" class="form-control" value="' + esc(u ? u.email : '') + '" /></div>' +
        '<div class="form-group"><label class="form-label">No. HP / WhatsApp</label><input id="usr-hp" class="form-control" value="' + esc(u ? u.no_hp : '') + '" /></div>' +
      '</div>' +
      '<div class="form-group"><label class="form-label">Prodi / Kelas</label><input id="usr-prodi" class="form-control" value="' + esc(u ? u.prodi_kelas : 'S1 Teknik Informatika • Kelas IF-A') + '" /></div>' +
      '<div class="form-group"><label class="form-label">Tautkan ke Mahasiswa (Khusus Peran Orang Tua)</label><select id="usr-child" class="form-control"><option value="">— Tidak Ada —</option>' +
        mhsList.map(function (m) { return '<option value="' + esc(m.id_user) + '"' + (u && u.id_mahasiswa_terkait === m.id_user ? ' selected' : '') + '>' + esc(m.nim_nidn) + ' — ' + esc(m.nama_lengkap) + '</option>'; }).join('') +
      '</select></div>' +
      '<div class="form-group"><label class="form-label">Mata Kuliah yang Diambil (Khusus Mahasiswa — tampil di Kartu Digital)</label>' +
        '<div class="flex flex-wrap gap-2">' +
          view.courses.map(function (c) {
            const chk = enrolledMk.indexOf(c.id_mk) > -1 ? ' checked' : '';
            return '<label class="badge badge-blue" style="cursor:pointer"><input type="checkbox" name="usr_mks" value="' + esc(c.id_mk) + '"' + chk + ' /> ' + esc(c.kode_mk) + ' ' + esc(c.nama_mk) + '</label>';
          }).join('') +
        '</div>' +
      '</div>' +
      '<div class="form-group"><label class="form-label">PIN / Sandi Awal atau Reset (Disimpan sebagai Salted Hash)</label><input type="password" id="usr-pin" class="form-control" placeholder="' + (u ? 'Kosongkan jika tidak direset' : 'Minimal 6 karakter') + '" /></div>' +
      '<button type="submit" class="btn btn-primary w-full">Simpan Akun Pengguna</button>' +
    '</form>');
  }

  async function submitUserForm(e, idUser) {
    e.preventDefault();
    const mks = Array.from(document.querySelectorAll('input[name="usr_mks"]:checked')).map(function (el) { return el.value; });
    const res = await window.LMSApi.call('user.save', {
      id_user: idUser || undefined,
      peran: document.getElementById('usr-peran').value,
      nim_nidn: document.getElementById('usr-nim').value,
      nama_lengkap: document.getElementById('usr-nama').value,
      email: document.getElementById('usr-email').value,
      no_hp: document.getElementById('usr-hp').value,
      prodi_kelas: document.getElementById('usr-prodi').value,
      id_mahasiswa_terkait: document.getElementById('usr-child').value,
      pin_plain: document.getElementById('usr-pin').value,
      enrolled_courses: mks
    });
    if (res.success) {
      closeModal();
      render();
      toast(res.message);
    }
  }

  async function deleteUser(idUser) {
    const res = await window.LMSApi.call('user.delete', { id_user: idUser });
    if (res.success) {
      render();
      toast(res.message);
    }
  }

  function readFileAsDataUrl(file) {
    return new Promise(function (resolve, reject) {
      const r = new FileReader();
      r.onload = function () { resolve(r.result); };
      r.onerror = reject;
      r.readAsDataURL(file);
    });
  }

  async function handleProfilePhoto(input) {
    if (!input.files || !input.files[0]) return;
    const f = input.files[0];
    if (f.size > 2200000) {
      toast('Ukuran foto maksimal 2 MB.', 'warning', '#f59e0b');
      return;
    }
    const dataUrl = await readFileAsDataUrl(f);
    document.getElementById('prof-foto').value = dataUrl;
    document.getElementById('profile-avatar-preview').innerHTML = '<img src="' + esc(dataUrl) + '" class="avatar" style="width:68px;height:68px" />';
  }

  async function saveProfile(e) {
    e.preventDefault();
    let fotoUrl = document.getElementById('prof-foto').value;
    if (fotoUrl && fotoUrl.indexOf('data:image') === 0 && window.LMSApi.isLiveMode()) {
      const up = await window.LMSApi.call('drive.upload', { base64: fotoUrl, fileName: 'foto_profil.jpg', mimeType: 'image/jpeg', folderType: 'profil' });
      if (up.success && up.data) fotoUrl = up.data.url;
    }
    const res = await window.LMSApi.call('profile.update', {
      nama_lengkap: document.getElementById('prof-nama').value,
      email: document.getElementById('prof-email').value,
      no_hp: document.getElementById('prof-hp').value,
      foto_url: fotoUrl,
      judul_skripsi: document.getElementById('prof-skripsi').value,
      pin_baru: document.getElementById('prof-pin').value
    });
    if (res.success) {
      render();
      toast(res.message);
    }
  }

  async function saveSiteSettings(e) {
    e.preventDefault();
    const res = await window.LMSApi.call('settings.save', {
      nama_lms: document.getElementById('set-nama').value,
      semester_aktif: document.getElementById('set-sem').value,
      tahun_akademik: document.getElementById('set-thn').value,
      prodi: document.getElementById('set-prodi').value,
      nama_dosen: document.getElementById('set-dosen').value,
      nidn: document.getElementById('set-nidn').value,
      wa_dosen: document.getElementById('set-wa').value,
      jam_reminder: document.getElementById('set-jam').value
    });
    if (res.success) {
      render();
      toast(res.message);
    }
  }

  // Doc Engine Modals
  function openScanTemplateModal() {
    openModal('Pindai Template Dokumen Baru (GAS Doc Engine)', '<form onsubmit="LMSApp.submitScanTemplate(event)">' +
      '<div class="grid-2">' +
        '<div class="form-group"><label class="form-label">Kode Surat</label><input id="de-kode" class="form-control" value="SK-AKD" required /></div>' +
        '<div class="form-group"><label class="form-label">Nama Template</label><input id="de-nama" class="form-control" placeholder="Contoh: Surat Rekomendasi Lomba" required /></div>' +
      '</div>' +
      '<div class="form-group"><label class="form-label">ID File Google Docs Master (Opsional, untuk ekspor PDF Drive)</label><input id="de-fileid" class="form-control" placeholder="Kosongkan jika menggunakan naskah teks di bawah" /></div>' +
      '<div class="form-group"><label class="form-label">Naskah Template dengan Placeholder {{...}}</label>' +
        '<textarea id="de-teks" class="form-control" style="min-height:130px" required>SURAT REKOMENDASI MAHASISWA\nNomor: {{NOMOR}}\n\nYang bertanda tangan di bawah ini menerangkan bahwa:\nNama : {{NAMA_MAHASISWA | judul}}\nNIM : {{NIM}}\nKegiatan : {{NAMA_KEGIATAN}}\n\ndirekomendasikan penuh oleh {{NAMA_PEJABAT_1}} pada {{TANGGAL}}.\nVerifikasi: {{KODE_VERIFIKASI}}</textarea>' +
      '</div>' +
      '<button type="submit" class="btn btn-primary w-full">Pindai Placeholder &amp; Simpan Template</button>' +
    '</form>');
  }

  async function submitScanTemplate(e) {
    e.preventDefault();
    const res = await window.LMSApi.call('doc.scanTemplate', {
      kode: document.getElementById('de-kode').value,
      nama: document.getElementById('de-nama').value,
      fileId: document.getElementById('de-fileid').value,
      kontenTeks: document.getElementById('de-teks').value
    });
    if (res.success) {
      closeModal();
      render();
      toast(res.message);
    }
  }

  function openCreateDocDraftModal(templateId) {
    const view = window.LMSStore.getScopedView();
    const tpl = view.docSummary.templates.find(function (t) { return t.id === templateId; });
    if (!tpl) return;
    const fields = JSON.parse(tpl.bidang || '[]');
    openModal('Isi Form Otomatis: ' + tpl.nama, '<form onsubmit="LMSApp.submitDocDraft(event, \'' + templateId + '\')">' +
      fields.map(function (f) {
        const defVal = f.kunci === 'NAMA_MAHASISWA' && view.role === 'Mahasiswa' ? view.user.nama_lengkap
          : f.kunci === 'NIM' && view.role === 'Mahasiswa' ? view.user.nim_nidn
          : f.kunci === 'JUDUL_SKRIPSI' && view.role === 'Mahasiswa' ? (view.user.judul_skripsi || '') : '';
        return '<div class="form-group"><label class="form-label">' + esc(f.label) + '</label>' +
          (f.tipe === 'textarea'
            ? '<textarea class="form-control de-dyn-field" data-key="' + esc(f.kunci) + '" required>' + esc(defVal) + '</textarea>'
            : '<input type="' + esc(f.tipe || 'text') + '" class="form-control de-dyn-field" data-key="' + esc(f.kunci) + '" value="' + esc(defVal) + '" required />') +
        '</div>';
      }).join('') +
      '<button type="submit" class="btn btn-primary w-full">Ajukan Dokumen untuk Pengesahan</button>' +
    '</form>');
  }

  async function submitDocDraft(e, templateId) {
    e.preventDefault();
    const dataIsian = {};
    document.querySelectorAll('.de-dyn-field').forEach(function (el) {
      dataIsian[el.getAttribute('data-key')] = el.value;
    });
    const res = await window.LMSApi.call('doc.createDraft', { templateId: templateId, dataIsian: dataIsian });
    if (res.success) {
      closeModal();
      render();
      toast(res.message);
    }
  }

  async function approvePublishDoc(dokId) {
    const res = await window.LMSApi.call('doc.approvePublish', { dokumenId: dokId, metode: 'GOOGLE+PIN' });
    if (res.success) {
      render();
      toast(res.message);
    }
  }

  function printOfficialDoc(dokId) {
    const view = window.LMSStore.getScopedView();
    const dok = view.docSummary.documents.find(function (d) { return d.id === dokId; });
    if (!dok) return;
    const tpl = view.docSummary.templates.find(function (t) { return t.id === dok.templateId; });
    const isian = JSON.parse(dok.dataIsian || '{}');
    const qr = window.LMSExport.renderQrSvg(dok.kodeVerifikasi || dok.id, 92);

    let bodyText = tpl ? tpl.kontenTeks : '';
    const map = Object.assign({}, isian, {
      NOMOR: dok.nomor,
      TANGGAL: fmtDate(dok.terbit),
      INSTITUSI_NAMA: view.settings.nama_lms,
      NAMA_PEJABAT_1: view.settings.nama_dosen,
      NIP_1: view.settings.nidn,
      KODE_VERIFIKASI: dok.kodeVerifikasi
    });
    bodyText = bodyText.replace(/\{\{\s*([A-Za-z0-9_]+)(?:\s*\|[^}]*)?\s*\}\}/g, function (_, k) {
      return map[k] !== undefined ? map[k] : '';
    });

    window.LMSExport.openOfficialPrintWindow(dok.namaTemplate,
      '<div class="kop"><div><h1>' + esc(view.settings.nama_lms) + '</h1><p>Dokumen Akademik Resmi Ber-QR HMAC • Nomor: ' + esc(dok.nomor) + '</p></div><div>' + qr + '</div></div>' +
      '<div style="white-space:pre-line;font-size:13.5px;line-height:1.75;padding:10px 0">' + esc(bodyText) + '</div>' +
      '<div style="margin-top:28px;padding:10px;background:#f8fafc;border:1px solid #cbd5e1;font-size:11px;font-family:monospace">' +
        'KODE VERIFIKASI QR: ' + esc(dok.kodeVerifikasi) + '<br/>INTEGRITAS SHA-256: ' + esc(dok.hashPdf) +
      '</div>'
    );
  }

  function openQrVerifyModal() {
    openModal('Verifikasi Publik Keaslian QR (Kartu, Tanda Terima & Dokumen)', '<form onsubmit="LMSApp.submitQrVerify(event)">' +
      '<div class="form-group"><label class="form-label">Masukkan Kode Verifikasi / Token QR</label>' +
        '<input id="qr-verify-input" class="form-control font-mono" placeholder="Contoh: ALFINDOC2026A1.8B4E2F9C10 atau TT-2026-000001.9F3A2C1B8D" required />' +
      '</div>' +
      '<button type="submit" class="btn btn-primary w-full">Periksa Keaslian Kriptografi</button>' +
      '<div id="qr-verify-result" class="mt-3"></div>' +
    '</form>');
  }

  async function submitQrVerify(e) {
    e.preventDefault();
    const kode = document.getElementById('qr-verify-input').value.trim();
    const res = await window.LMSApi.call('doc.verify', { kode: kode });
    const box = document.getElementById('qr-verify-result');
    if (res.success) {
      box.innerHTML = '<div style="padding:14px;border-radius:12px;background:var(--emerald-soft);color:var(--emerald-dark)">' +
        '<div class="font-bold">✅ ' + esc(res.message) + '</div>' +
        '<div class="text-xs mt-1">' + esc(JSON.stringify(res.data)) + '</div>' +
      '</div>';
    } else {
      box.innerHTML = '<div style="padding:14px;border-radius:12px;background:var(--crimson-soft);color:var(--crimson-dark)">❌ ' + esc(res.message) + '</div>';
    }
  }

  // Laporan Export & Reminder & Migrasi
  function exportReportExcel() {
    const view = window.LMSStore.getScopedView();
    const rep = buildFilteredReportRows(view);
    window.LMSExport.exportReportToExcel(
      'Laporan_LMS_Alfin_' + UI.reportStart + '_' + UI.reportEnd,
      rep.title,
      view.settings.nama_lms + ' • Periode: ' + UI.reportStart + ' s.d. ' + UI.reportEnd,
      rep.headers,
      rep.rows
    );
    toast('File Excel (.xls) berhasil diunduh!');
  }

  function exportReportPdf() {
    const view = window.LMSStore.getScopedView();
    const rep = buildFilteredReportRows(view);
    const ths = rep.headers.map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('');
    const trs = rep.rows.map(function (r) {
      return '<tr>' + r.map(function (c) { return '<td>' + esc(c) + '</td>'; }).join('') + '</tr>';
    }).join('');
    window.LMSExport.openOfficialPrintWindow(rep.title,
      '<div class="kop"><div><h1>' + esc(rep.title) + '</h1><p>' + esc(view.settings.nama_lms) + ' • Periode Filter: ' + esc(UI.reportStart) + ' s.d. ' + esc(UI.reportEnd) + '</p></div></div>' +
      '<table><thead><tr>' + ths + '</tr></thead><tbody>' + trs + '</tbody></table>' +
      '<div class="ttd-row"><div>Dicetak: ' + new Date().toLocaleDateString('id-ID') + '</div><div>Dosen Pengampu,<br/><br/><br/><strong>' + esc(view.settings.nama_dosen) + '</strong></div></div>'
    );
  }

  async function previewReminders() {
    const res = await window.LMSApi.call('reminder.preview', {});
    if (res.success) {
      UI.reminderPreview = res.data;
      render();
      toast('Pindai selesai: ' + res.data.jumlah_mahasiswa + ' mahasiswa dalam antrean reminder.');
    }
  }

  async function runRemindersNow() {
    const res = await window.LMSApi.call('reminder.run', { mode: 'MANUAL' });
    if (res.success) toast(res.message);
  }

  async function saveDispensasiForm(e) {
    e.preventDefault();
    const res = await window.LMSApi.call('task.dispensasi', {
      id_mahasiswa: document.getElementById('disp-mhs').value,
      berlaku_mk_atau_tugas: document.getElementById('disp-tugas').value,
      alasan: document.getElementById('disp-alasan').value
    });
    if (res.success) {
      render();
      toast(res.message);
    }
  }

  function saveCustomGasUrl() {
    const v = document.getElementById('custom-gas-url').value.trim();
    if (v) localStorage.setItem('LMS_CUSTOM_GAS_URL', v);
    else localStorage.removeItem('LMS_CUSTOM_GAS_URL');
    render();
    toast(v ? 'URL API GAS tersimpan!' : 'Kembali ke Mode Sandbox 0ms.');
  }

  function resetSandboxData() {
    window.LMSStore.resetDemoDb();
    render();
    toast('Database demo dikembalikan ke kondisi awal.');
  }

  async function runMigrasi(dryRun) {
    const src = document.getElementById('mig-source-id').value.trim() || 'SIMULASI-ID';
    const res = await window.LMSApi.call(dryRun ? 'migrasi.dryRun' : 'migrasi.execute', { sourceSpreadsheetId: src });
    if (res.success) {
      UI.migrasiPreview = res.data;
      render();
      toast(res.message);
    } else {
      toast(res.message, 'error', '#dc2626');
    }
  }

  // Expose Public API for inline handlers
  window.LMSApp = {
    navigate: navigate,
    toggleMobileMenu: toggleMobileMenu,
    closeModal: closeModal,
    setLoginTab: function (t) { UI.loginRoleTab = t; render(); },
    submitLogin: submitLogin,
    demoLogin: demoLogin,
    logout: logout,
    onGlobalSearch: function (val) { UI.globalSearch = val; if (UI.route === 'resources') render(); },
    selectCardStudent: function (id) { UI.cardStudentId = id; render(); },
    downloadCard: downloadCard,
    setResourceTab: function (t) { UI.resourceTab = t; render(); },
    setResourceCourse: function (c) { UI.resourceCourse = c; render(); },
    openResourceModal: openResourceModal,
    submitResource: submitResource,
    deleteResource: deleteResource,
    setTaskCat: function (c) { UI.taskCat = c; render(); },
    setTaskStatus: function (s) { UI.taskStatus = s; render(); },
    openSubmitTaskModal: openSubmitTaskModal,
    handleTaskSubmit: handleTaskSubmit,
    printTaskReceipt: printTaskReceipt,
    setAttSubTab: function (t) { UI.attSubTab = t; render(); },
    openAddThesisModal: openAddThesisModal,
    submitThesisLog: submitThesisLog,
    openReviewThesisModal: openReviewThesisModal,
    submitReviewThesis: submitReviewThesis,
    printThesisCard: printThesisCard,
    setAdminAttFilter: function (k, v) {
      if (k === 'course') UI.adminAttCourse = v;
      if (k === 'meet') UI.adminAttMeet = Number(v);
      if (k === 'date') UI.adminAttDate = v;
      render();
    },
    setDraftAtt: function (idMhs, st) {
      const key = UI.adminAttCourse + '|' + UI.adminAttMeet + '|' + idMhs;
      UI.adminAttDraft[key] = Object.assign(UI.adminAttDraft[key] || {}, { status: st });
      render();
    },
    setDraftAttNote: function (idMhs, note) {
      const key = UI.adminAttCourse + '|' + UI.adminAttMeet + '|' + idMhs;
      UI.adminAttDraft[key] = Object.assign(UI.adminAttDraft[key] || { status: 'Hadir' }, { catatan: note });
    },
    markAllAttendancePresent: markAllAttendancePresent,
    saveBulkAttendance: saveBulkAttendance,
    setAdminTaskSubTab: function (t) { UI.adminTaskSubTab = t; render(); },
    selectGradingTask: function (id) { UI.gradingTaskId = id; render(); },
    stepGradingStudent: function (delta) {
      const mhs = window.LMSStore.getScopedView().users.filter(function (u) { return u.peran === 'Mahasiswa'; });
      UI.gradingStudentIdx = (UI.gradingStudentIdx + delta + mhs.length) % mhs.length;
      render();
    },
    recalcRubricTotal: recalcRubricTotal,
    submitGradeForm: submitGradeForm,
    openTaskModal: openTaskModal,
    submitNewTask: submitNewTask,
    deleteTask: deleteTask,
    previewReminders: previewReminders,
    runRemindersNow: runRemindersNow,
    saveDispensasiForm: saveDispensasiForm,
    setRewardFilter: function (f) { UI.rewardFilter = f; render(); },
    openAwardGiftModal: openAwardGiftModal,
    submitAwardGift: submitAwardGift,
    openRedeemModal: openRedeemModal,
    submitRedeem: submitRedeem,
    verifyClaim: verifyClaim,
    openRewardCatalogModal: openRewardCatalogModal,
    submitRewardCatalog: submitRewardCatalog,
    openCourseModal: openCourseModal,
    submitCourse: submitCourse,
    deleteCourse: deleteCourse,
    openScanTemplateModal: openScanTemplateModal,
    submitScanTemplate: submitScanTemplate,
    openCreateDocDraftModal: openCreateDocDraftModal,
    submitDocDraft: submitDocDraft,
    approvePublishDoc: approvePublishDoc,
    printOfficialDoc: printOfficialDoc,
    openQrVerifyModal: openQrVerifyModal,
    submitQrVerify: submitQrVerify,
    setReportPreset: function (days) {
      UI.reportStart = new Date(Date.now() - days * 86400000).toISOString().slice(0, 10);
      UI.reportEnd = new Date().toISOString().slice(0, 10);
      render();
    },
    setReportField: function (field, val) { UI[field] = val; render(); },
    exportReportExcel: exportReportExcel,
    exportReportPdf: exportReportPdf,
    setSystemTab: function (t) { UI.systemTab = t; render(); },
    openUserModal: openUserModal,
    submitUserForm: submitUserForm,
    deleteUser: deleteUser,
    handleProfilePhoto: handleProfilePhoto,
    saveProfile: saveProfile,
    saveSiteSettings: saveSiteSettings,
    saveCustomGasUrl: saveCustomGasUrl,
    resetSandboxData: resetSandboxData,
    runMigrasi: runMigrasi
  };

  // Boot instan saat DOM siap + Background SWR Revalidate jika GAS_URL aktif
  document.addEventListener('DOMContentLoaded', function () {
    render();
    const sess = window.LMSStore.getSession();
    if (sess && window.LMSApi.isLiveMode()) {
      window.LMSApi.call('app.bootstrap', {}).then(function (res) {
        if (res && res.success && res.data) {
          window.LMSStore.applyBootstrapFromServer(res.data);
          render();
        }
      });
    }
  });
})();
