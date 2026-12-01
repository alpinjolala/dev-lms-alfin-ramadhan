/**
 * ============================================================================
 * REST API CLIENT & SCALE-TURBO ENGINE — LMS MUH. ALFIN RAMADHAN
 * ============================================================================
 * Mematuhi:
 * - gas-pro-api: Pure fetch() dengan Content-Type: text/plain;charset=utf-8 (Bebas CORS)
 * - gas-scale-turbo & gas-instant-ux-pro:
 *   1. Deduplikasi in-flight request (_inflight + _writeEpoch)
 *   2. Idempotency key (reqId) pada setiap operasi tulis
 *   3. Retry otomatis pada gangguan sinyal seluler & AbortController timeout
 *   4. Drain antrean email non-blocking di latar belakang (notif.drain)
 *   5. Mode Sandbox Lokal 0ms otomatis saat GAS_URL belum diisi
 * ============================================================================
 */

(function () {
  const _inflight = {};
  let _writeEpoch = 0;

  const Perf = {
    mode: 'SANDBOX_0MS',
    lastServerMs: 0,
    lastTotalMs: 0,
    calls: 0
  };

  function getGasUrl() {
    const raw = (window.LMS_CONFIG && window.LMS_CONFIG.GAS_URL) || localStorage.getItem('LMS_CUSTOM_GAS_URL') || '';
    return String(raw).trim();
  }

  function isLiveMode() {
    const url = getGasUrl();
    return url.indexOf('https://script.google.com/macros/s/') === 0;
  }

  function makeReqId() {
    return 'req_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 9);
  }

  async function callApi(action, data, opts) {
    opts = opts || {};
    const isRead = /^(public\.|app\.bootstrap|doc\.list|reminder\.preview|secrets\.status)/i.test(action);

    if (!isLiveMode()) {
      Perf.mode = 'SANDBOX_0MS';
      Perf.lastServerMs = 1;
      Perf.lastTotalMs = 1;
      return executeLocalSandbox(action, data || {});
    }

    Perf.mode = 'LIVE_GAS';
    if (!isRead) {
      _writeEpoch++;
      return sendFetchWithRetry(action, data || {}, false, opts.reqId || makeReqId());
    }

    const dedupeKey = _writeEpoch + '|' + action + '|' + JSON.stringify(data || {});
    if (_inflight[dedupeKey]) return _inflight[dedupeKey];

    const promise = sendFetchWithRetry(action, data || {}, true, '');
    _inflight[dedupeKey] = promise;
    promise.then(
      function () { delete _inflight[dedupeKey]; },
      function () { delete _inflight[dedupeKey]; }
    );
    return promise;
  }

  async function sendFetchWithRetry(action, data, isRead, reqId) {
    const url = getGasUrl();
    const sess = window.LMSStore.getSession();
    const maxAttempts = isRead ? 3 : 2;
    let lastErr = null;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      const t0 = performance.now();
      const ctrl = new AbortController();
      const timeoutMs = isRead ? 25000 : 45000;
      const timer = setTimeout(function () { ctrl.abort(); }, timeoutMs);

      try {
        // WAJIB text/plain;charset=utf-8 agar tidak memicu preflight OPTIONS CORS di GAS!
        const response = await fetch(url, {
          method: 'POST',
          redirect: 'follow',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          signal: ctrl.signal,
          body: JSON.stringify({
            action: action,
            token: sess ? sess.token : '',
            reqId: reqId || undefined,
            data: data
          })
        });
        clearTimeout(timer);
        const json = await response.json();
        Perf.calls++;
        Perf.lastTotalMs = Math.round(performance.now() - t0);
        Perf.lastServerMs = Number(json.ms || 0);

        // Jika server memiliki antrean email tertunda (_NQ), kuras secara non-blocking di belakang layar
        if (json.nq && json.nq > 0 && action !== 'notif.drain') {
          setTimeout(function () {
            fetch(url, {
              method: 'POST',
              redirect: 'follow',
              headers: { 'Content-Type': 'text/plain;charset=utf-8' },
              body: JSON.stringify({ action: 'notif.drain', token: sess ? sess.token : '' })
            }).catch(function () {});
          }, 300);
        }

        return json;
      } catch (err) {
        clearTimeout(timer);
        lastErr = err;
        if (attempt < maxAttempts) {
          await new Promise(function (r) { setTimeout(r, 400 * attempt); });
        }
      }
    }

    return {
      success: false,
      message: 'Gagal terhubung ke server GAS: ' + (lastErr && lastErr.message ? lastErr.message : 'Periksa jaringan atau URL API.')
    };
  }

  // ==========================================================================
  // LOCAL SANDBOX ENGINE (0ms Instant Execution saat belum terhubung ke GAS)
  // ==========================================================================
  function executeLocalSandbox(action, data) {
    const db = window.LMSStore.loadDb();
    const sess = window.LMSStore.getSession();
    const user = sess ? sess.user : null;

    switch (action) {
      case 'auth.login': {
        const id = String(data.identifier || '').trim().toLowerCase();
        let found = null;
        if (data.demoRoleId) {
          found = db.users.find(function (u) { return u.id_user === data.demoRoleId; });
        } else {
          found = db.users.find(function (u) {
            return (
              String(u.nim_nidn || '').toLowerCase() === id ||
              String(u.email || '').toLowerCase() === id ||
              String(u.no_hp || '').toLowerCase() === id
            );
          });
        }
        if (!found) {
          return { success: false, message: 'Akun tidak ditemukan pada mode demo. Klik salah satu tombol Akun Demo UAT di bawah form.' };
        }
        window.LMSStore.setSession({ token: 'SANDBOX_HMAC_SIM', user: found });
        return {
          success: true,
          data: { token: 'SANDBOX_HMAC_SIM', user: found, bootstrap: {} },
          message: 'Selamat datang di Mode Instan, ' + found.nama_lengkap + '!'
        };
      }

      case 'auth.logout':
        window.LMSStore.setSession(null);
        return { success: true, message: 'Berhasil keluar dari sesi.' };

      case 'app.bootstrap':
        return { success: true, data: {}, message: 'OK' };

      case 'profile.update': {
        const target = db.users.find(function (u) { return u.id_user === user.id_user; });
        if (target) {
          if (data.nama_lengkap) target.nama_lengkap = data.nama_lengkap;
          if (data.email) target.email = data.email;
          if (data.no_hp) target.no_hp = data.no_hp;
          if (data.foto_url !== undefined) target.foto_url = data.foto_url;
          if (data.judul_skripsi !== undefined) target.judul_skripsi = data.judul_skripsi;
          window.LMSStore.setSession({ token: sess.token, user: target });
          window.LMSStore.saveDb();
        }
        return { success: true, message: 'Profil berhasil diperbarui.' };
      }

      case 'course.save': {
        const idMk = data.id_mk || ('MK-' + Date.now().toString().slice(-4));
        const rec = Object.assign({ id_mk: idMk }, data);
        const idx = db.courses.findIndex(function (c) { return c.id_mk === idMk; });
        if (idx > -1) db.courses[idx] = Object.assign({}, db.courses[idx], rec);
        else db.courses.push(rec);
        window.LMSStore.saveDb();
        return { success: true, data: rec, message: 'Mata kuliah berhasil disimpan.' };
      }

      case 'course.delete':
        db.courses = db.courses.filter(function (c) { return c.id_mk !== data.id_mk; });
        window.LMSStore.saveDb();
        return { success: true, message: 'Mata kuliah dihapus.' };

      case 'resource.save': {
        const idItem = data.id_item || ('RES-' + Date.now().toString().slice(-5));
        const rec = Object.assign({
          id_item: idItem,
          tanggal_upload: new Date().toISOString().slice(0, 10)
        }, data);
        const idx = db.resources.findIndex(function (r) { return r.id_item === idItem; });
        if (idx > -1) db.resources[idx] = Object.assign({}, db.resources[idx], rec);
        else db.resources.unshift(rec);
        window.LMSStore.saveDb();
        return { success: true, data: rec, message: 'Sumber belajar berhasil disimpan.' };
      }

      case 'resource.delete':
        db.resources = db.resources.filter(function (r) { return r.id_item !== data.id_item; });
        window.LMSStore.saveDb();
        return { success: true, message: 'Sumber belajar dihapus.' };

      case 'attendance.saveBulk': {
        (data.records || []).forEach(function (r) {
          const cid = data.id_mk + '_P' + data.pertemuan_ke + '_' + r.id_mahasiswa;
          const idx = db.attendance.findIndex(function (a) {
            return a.id_presensi === cid || (a.id_mk === data.id_mk && Number(a.pertemuan_ke) === Number(data.pertemuan_ke) && a.id_mahasiswa === r.id_mahasiswa);
          });
          const row = {
            id_presensi: cid,
            id_mk: data.id_mk,
            pertemuan_ke: Number(data.pertemuan_ke),
            tanggal: data.tanggal,
            id_mahasiswa: r.id_mahasiswa,
            status: r.status,
            catatan: r.catatan || ''
          };
          if (idx > -1) db.attendance[idx] = row;
          else db.attendance.push(row);
        });
        window.LMSStore.saveDb();
        return { success: true, message: 'Presensi massal berhasil disimpan!' };
      }

      case 'task.save': {
        const idTugas = data.id_tugas || ('TGS-' + Date.now().toString().slice(-5));
        const rec = {
          id_tugas: idTugas,
          id_mk: data.id_mk,
          kode_tugas: data.kode_tugas || ('K-' + Date.now().toString().slice(-3)),
          judul_tugas: data.judul_tugas,
          deskripsi: data.deskripsi || '',
          kategori_nilai: data.kategori_nilai || 'Tugas 1',
          bobot_persen: Number(data.bobot_persen || 20),
          rubrik_json: typeof data.rubrik_json === 'string' ? data.rubrik_json : JSON.stringify(data.rubrik_json || []),
          batas_waktu: data.batas_waktu,
          status_terbit: 'Aktif'
        };
        const idx = db.tasks.findIndex(function (t) { return t.id_tugas === idTugas; });
        if (idx > -1) db.tasks[idx] = rec;
        else db.tasks.push(rec);
        window.LMSStore.saveDb();
        return { success: true, data: rec, message: 'Tugas & rubrik berhasil diterbitkan.' };
      }

      case 'task.delete': {
        const hasGraded = db.submissions.some(function (s) {
          return s.id_tugas === data.id_tugas && (s.status_penilaian === 'Menunggu Penilaian' || s.status_penilaian === 'Dinilai');
        });
        if (hasGraded) return { success: false, message: 'Tidak dapat dihapus karena sudah ada kiriman mahasiswa.' };
        db.tasks = db.tasks.filter(function (t) { return t.id_tugas !== data.id_tugas; });
        window.LMSStore.saveDb();
        return { success: true, message: 'Tugas dibatalkan.' };
      }

      case 'task.submit': {
        const list = Array.isArray(data.id_tugas_list) && data.id_tugas_list.length ? data.id_tugas_list : [data.id_tugas];
        const receipt = 'TT-' + new Date().getFullYear() + '-' + String(db.submissions.length + 1).padStart(6, '0') + '.' + Math.random().toString(36).slice(2, 10).toUpperCase();
        const nowIso = new Date().toISOString();
        list.forEach(function (tid) {
          const idx = db.submissions.findIndex(function (s) { return s.id_tugas === tid && s.id_mahasiswa === user.id_user; });
          const rec = {
            id_submit: idx > -1 ? db.submissions[idx].id_submit : ('SUB-' + tid + '-' + user.id_user),
            id_tugas: tid,
            id_mahasiswa: user.id_user,
            file_jawaban_url: data.file_jawaban_url || '#',
            nama_berkas: data.nama_berkas || 'Berkas_Jawaban.pdf',
            catatan_mahasiswa: data.catatan_mahasiswa || '',
            grup_kumpul: 'GRP-' + Date.now().toString(36).toUpperCase(),
            no_tanda_terima: receipt,
            waktu_kumpul: nowIso,
            nilai_angka: idx > -1 ? db.submissions[idx].nilai_angka : '',
            detail_rubrik_json: idx > -1 ? db.submissions[idx].detail_rubrik_json : '{}',
            feedback_privat: idx > -1 ? db.submissions[idx].feedback_privat : '',
            status_penilaian: 'Menunggu Penilaian',
            tanggal_dinilai: ''
          };
          if (idx > -1) db.submissions[idx] = rec;
          else db.submissions.push(rec);
        });
        window.LMSStore.saveDb();
        return { success: true, data: { no_tanda_terima: receipt }, message: 'Tugas berhasil dikumpulkan! Bukti tanda terima ber-QR diterbitkan.' };
      }

      case 'task.grade': {
        const idx = db.submissions.findIndex(function (s) { return s.id_tugas === data.id_tugas && s.id_mahasiswa === data.id_mahasiswa; });
        const rec = {
          id_submit: idx > -1 ? db.submissions[idx].id_submit : ('SUB-' + data.id_tugas + '-' + data.id_mahasiswa),
          id_tugas: data.id_tugas,
          id_mahasiswa: data.id_mahasiswa,
          file_jawaban_url: idx > -1 ? db.submissions[idx].file_jawaban_url : '#',
          nama_berkas: idx > -1 ? db.submissions[idx].nama_berkas : 'Penilaian_Langsung',
          catatan_mahasiswa: idx > -1 ? db.submissions[idx].catatan_mahasiswa : '',
          grup_kumpul: idx > -1 ? db.submissions[idx].grup_kumpul : '',
          no_tanda_terima: idx > -1 ? db.submissions[idx].no_tanda_terima : '',
          waktu_kumpul: idx > -1 ? db.submissions[idx].waktu_kumpul : new Date().toISOString(),
          nilai_angka: Number(data.nilai_angka || 0),
          detail_rubrik_json: typeof data.detail_rubrik_json === 'string' ? data.detail_rubrik_json : JSON.stringify(data.detail_rubrik_json || {}),
          feedback_privat: data.feedback_privat || '',
          status_penilaian: 'Dinilai',
          tanggal_dinilai: new Date().toISOString()
        };
        if (idx > -1) db.submissions[idx] = rec;
        else db.submissions.push(rec);
        window.LMSStore.saveDb();
        return { success: true, data: rec, message: 'Nilai & feedback privat mahasiswa berhasil disimpan!' };
      }

      case 'task.dispensasi': {
        db.dispensasi = db.dispensasi || [];
        const rec = {
          id_dispensasi: 'DSP-' + Date.now().toString().slice(-4),
          id_mahasiswa: data.id_mahasiswa,
          berlaku_mk_atau_tugas: data.berlaku_mk_atau_tugas,
          alasan: data.alasan,
          aktif: 'Ya',
          dibuat_pada: new Date().toISOString()
        };
        db.dispensasi.push(rec);
        if (data.berlaku_mk_atau_tugas && data.berlaku_mk_atau_tugas.indexOf('TGS-') === 0) {
          const idx = db.submissions.findIndex(function (s) { return s.id_tugas === data.berlaku_mk_atau_tugas && s.id_mahasiswa === data.id_mahasiswa; });
          if (idx === -1) {
            db.submissions.push({
              id_submit: 'SUB-' + data.berlaku_mk_atau_tugas + '-' + data.id_mahasiswa,
              id_tugas: data.berlaku_mk_atau_tugas,
              id_mahasiswa: data.id_mahasiswa,
              nama_berkas: 'Dispensasi Akademik',
              catatan_mahasiswa: data.alasan,
              status_penilaian: 'Dispensasi',
              waktu_kumpul: new Date().toISOString()
            });
          }
        }
        window.LMSStore.saveDb();
        return { success: true, data: rec, message: 'Dispensasi tugas berhasil dicatat.' };
      }

      case 'reminder.preview':
      case 'reminder.run': {
        const now = Date.now();
        const mhsUsers = db.users.filter(function (u) { return u.peran === 'Mahasiswa' && u.status_aktif === 'Aktif'; });
        const detailMhs = [];
        const detailDosen = [];

        db.tasks.forEach(function (t) {
          const diffH = (new Date(t.batas_waktu).getTime() - now) / 3600000;
          if (diffH >= -24 && diffH <= 48) {
            mhsUsers.forEach(function (m) {
              const sub = db.submissions.find(function (s) { return s.id_tugas === t.id_tugas && s.id_mahasiswa === m.id_user; });
              if (!sub || sub.status_penilaian === 'Belum Kumpul') {
                let entry = detailMhs.find(function (x) { return x.id_user === m.id_user; });
                if (!entry) {
                  entry = { id_user: m.id_user, nama_lengkap: m.nama_lengkap, email: m.email, tugas: [] };
                  detailMhs.push(entry);
                }
                entry.tugas.push({ jenis: diffH > 6 ? 'H-1' : 'H-0', judul_tugas: t.judul_tugas, batas_waktu: t.batas_waktu });
              }
            });
          }
          const waiting = db.submissions.filter(function (s) { return s.id_tugas === t.id_tugas && s.status_penilaian === 'Menunggu Penilaian'; });
          if (waiting.length > 0) {
            detailDosen.push({ id_tugas: t.id_tugas, judul_tugas: t.judul_tugas, batas_waktu: t.batas_waktu, jumlah_menunggu: waiting.length });
          }
        });

        if (action === 'reminder.preview') {
          return {
            success: true,
            data: {
              jumlah_mahasiswa: detailMhs.length,
              jumlah_tugas_dosen: detailDosen.length,
              detail_mahasiswa: detailMhs,
              detail_dosen: detailDosen
            }
          };
        }
        return {
          success: true,
          data: { terkirim_mahasiswa: detailMhs.length, terkirim_dosen: detailDosen.length ? 1 : 0 },
          message: 'Simulasi pengiriman reminder selesai: ' + detailMhs.length + ' email mahasiswa & ' + (detailDosen.length ? '1 rekap penilaian dosen' : '0 rekap dosen') + ' diproses.'
        };
      }

      case 'thesis.saveLog': {
        const rec = {
          id_bimbingan: data.id_bimbingan || ('BIM-' + Date.now().toString().slice(-5)),
          id_mahasiswa: user.peran === 'Admin' && data.id_mahasiswa ? data.id_mahasiswa : user.id_user,
          tanggal_bimbingan: data.tanggal_bimbingan || new Date().toISOString().slice(0, 10),
          bab_tahap: data.bab_tahap || 'BAB I',
          topik_bab: data.topik_bab,
          catatan_mahasiswa: data.catatan_mahasiswa,
          arahan_dosen: user.peran === 'Admin' ? (data.arahan_dosen || '') : '',
          status_acc: user.peran === 'Admin' ? (data.status_acc || 'ACC') : 'Menunggu',
          file_draft_url: data.file_draft_url || ''
        };
        db.thesisLogs.unshift(rec);
        window.LMSStore.saveDb();
        return { success: true, data: rec, message: 'Catatan bimbingan skripsi berhasil ditambahkan.' };
      }

      case 'thesis.review': {
        const item = db.thesisLogs.find(function (b) { return b.id_bimbingan === data.id_bimbingan; });
        if (item) {
          item.arahan_dosen = data.arahan_dosen;
          item.status_acc = data.status_acc;
          window.LMSStore.saveDb();
        }
        return { success: true, message: 'Status bimbingan diperbarui menjadi ' + data.status_acc + '.' };
      }

      case 'gift.award': {
        const mhs = db.users.find(function (u) { return u.id_user === data.id_mahasiswa; });
        if (!mhs) return { success: false, message: 'Mahasiswa tidak ditemukan.' };
        const pts = Math.max(1, Number(data.jumlah_poin || 50));
        mhs.total_poin = Number(mhs.total_poin || 0) + pts;
        const tx = {
          id_transaksi: 'GFT-' + Date.now().toString().slice(-5),
          id_mahasiswa: mhs.id_user,
          jenis_transaksi: 'Gift_Dosen',
          jumlah_poin: pts,
          id_hadiah: '-',
          nama_hadiah: 'Apresiasi Dosen',
          info_pencairan: '-',
          keterangan: data.keterangan || 'Apresiasi aktif di perkuliahan',
          status_klaim: 'Selesai',
          tanggal: new Date().toISOString()
        };
        db.pointTransactions.unshift(tx);
        window.LMSStore.saveDb();
        return { success: true, data: tx, message: '+' + pts + ' Poin Gift diberikan ke ' + mhs.nama_lengkap + '!' };
      }

      case 'reward.saveCatalog': {
        const idH = data.id_hadiah || ('RWD-' + Date.now().toString().slice(-4));
        const rec = {
          id_hadiah: idH,
          nama_hadiah: data.nama_hadiah,
          jenis: data.jenis || 'Voucher Belanja',
          nominal_poin_dibutuhkan: Number(data.nominal_poin_dibutuhkan || 500),
          stok: Number(data.stok !== undefined ? data.stok : 10),
          deskripsi: data.deskripsi || '',
          ikon_warna: data.ikon_warna || 'primary',
          status_aktif: data.status_aktif || 'Aktif'
        };
        const idx = db.rewards.findIndex(function (r) { return r.id_hadiah === idH; });
        if (idx > -1) db.rewards[idx] = rec;
        else db.rewards.push(rec);
        window.LMSStore.saveDb();
        return { success: true, data: rec, message: 'Katalog hadiah berhasil diperbarui.' };
      }

      case 'reward.redeem': {
        const mhs = db.users.find(function (u) { return u.id_user === user.id_user; });
        const rwd = db.rewards.find(function (r) { return r.id_hadiah === data.id_hadiah; });
        if (!rwd || Number(rwd.stok) <= 0) return { success: false, message: 'Stok hadiah habis.' };
        const biaya = Number(rwd.nominal_poin_dibutuhkan || 0);
        if (Number(mhs.total_poin || 0) < biaya) return { success: false, message: 'Poin Anda belum mencukupi.' };
        mhs.total_poin = Number(mhs.total_poin) - biaya;
        rwd.stok = Number(rwd.stok) - 1;
        const tx = {
          id_transaksi: 'KLM-' + Date.now().toString().slice(-5),
          id_mahasiswa: mhs.id_user,
          jenis_transaksi: 'Tukar_Hadiah',
          jumlah_poin: -biaya,
          id_hadiah: rwd.id_hadiah,
          nama_hadiah: rwd.nama_hadiah,
          info_pencairan: data.info_pencairan || mhs.no_hp,
          keterangan: 'Penukaran ' + rwd.nama_hadiah,
          status_klaim: 'Menunggu_ACC',
          tanggal: new Date().toISOString()
        };
        db.pointTransactions.unshift(tx);
        window.LMSStore.setSession({ token: sess.token, user: mhs });
        window.LMSStore.saveDb();
        return { success: true, data: tx, message: 'Klaim hadiah berhasil diajukan! Menunggu persetujuan dosen.' };
      }

      case 'reward.verifyClaim': {
        const tx = db.pointTransactions.find(function (t) { return t.id_transaksi === data.id_transaksi; });
        if (!tx) return { success: false, message: 'Transaksi tidak ditemukan.' };
        tx.status_klaim = data.status_klaim;
        if (data.catatan_kode) tx.keterangan += ' • Kode/Info: ' + data.catatan_kode;
        if (data.status_klaim === 'Ditolak') {
          const mhs = db.users.find(function (u) { return u.id_user === tx.id_mahasiswa; });
          if (mhs) mhs.total_poin = Number(mhs.total_poin || 0) + Math.abs(Number(tx.jumlah_poin || 0));
          const rwd = db.rewards.find(function (r) { return r.id_hadiah === tx.id_hadiah; });
          if (rwd) rwd.stok = Number(rwd.stok || 0) + 1;
        }
        window.LMSStore.saveDb();
        return { success: true, message: 'Status klaim hadiah diperbarui menjadi ' + data.status_klaim + '.' };
      }

      case 'user.save': {
        const idU = data.id_user || ('USR-' + Date.now().toString().slice(-5));
        const idx = db.users.findIndex(function (u) { return u.id_user === idU; });
        const rec = Object.assign(idx > -1 ? db.users[idx] : { total_poin: 0, status_aktif: 'Aktif' }, data, { id_user: idU });
        delete rec.pin_plain;
        delete rec.enrolled_courses;
        if (idx > -1) db.users[idx] = rec;
        else db.users.push(rec);

        if (Array.isArray(data.enrolled_courses) && rec.peran === 'Mahasiswa') {
          db.enrollments = db.enrollments.filter(function (e) { return e.id_mahasiswa !== idU; });
          data.enrolled_courses.forEach(function (mk) {
            db.enrollments.push({ id_relasi: 'ENR-' + idU + '-' + mk, id_mk: mk, id_mahasiswa: idU, semester: db.settings.semester_aktif });
          });
        }
        window.LMSStore.saveDb();
        return { success: true, data: rec, message: 'Data pengguna berhasil disimpan.' };
      }

      case 'user.delete':
        db.users = db.users.filter(function (u) { return u.id_user !== data.id_user; });
        window.LMSStore.saveDb();
        return { success: true, message: 'Pengguna berhasil dihapus.' };

      case 'settings.save':
        db.settings = Object.assign({}, db.settings, data);
        window.LMSStore.saveDb();
        return { success: true, data: db.settings, message: 'Pengaturan situs berhasil diperbarui.' };

      case 'secrets.status':
        return {
          success: true,
          data: {
            secrets: {
              FONNTE_TOKEN: { ada: false, tersamar: '' },
              GOOGLE_CLIENT_ID: { ada: false, tersamar: '' },
              WEBHOOK_SECRET: { ada: true, tersamar: 'WHK9••••••2A1' },
              REPLY_TO_EMAIL: { ada: true, tersamar: 'alfi••••••.id' }
            },
            spreadsheetId: 'MODE-SANDBOX-LOKAL',
            rootFolderId: 'MODE-SANDBOX-LOKAL'
          }
        };

      case 'secrets.save':
        return { success: true, message: 'Pada mode produksi GAS, rahasia disimpan terenkripsi ke Script Properties.' };

      case 'doc.scanTemplate': {
        const regex = /\{\{\s*([A-Za-z0-9_]+)(?:\s*\|\s*([^}]+))?\s*\}\}/g;
        const sys = ['NOMOR', 'TANGGAL', 'TAHUN', 'INSTITUSI_NAMA', 'NAMA_PEJABAT_1', 'NIP_1', 'KODE_VERIFIKASI'];
        const bidang = [];
        const seen = {};
        let m;
        while ((m = regex.exec(String(data.kontenTeks || ''))) !== null) {
          const k = m[1].trim();
          if (sys.indexOf(k) > -1 || seen[k]) continue;
          seen[k] = true;
          bidang.push({ kunci: k, label: k.replace(/_/g, ' '), tipe: /JUDUL|ISI/i.test(k) ? 'textarea' : 'text', pengubah: (m[2] || '').trim() });
        }
        const tpl = {
          id: 'TPL-' + Date.now().toString().slice(-4),
          kode: (data.kode || 'DOK').toUpperCase(),
          nama: data.nama || 'Template Baru',
          modul: data.modul || 'Akademik',
          engine: 'docs',
          kontenTeks: data.kontenTeks || '',
          bidang: JSON.stringify(bidang),
          versi: 1,
          aktif: 'Ya'
        };
        db.docSummary.templates.push(tpl);
        window.LMSStore.saveDb();
        return { success: true, data: tpl, message: 'Template dipindai (' + bidang.length + ' field otomatis dibuat).' };
      }

      case 'doc.createDraft': {
        const tpl = db.docSummary.templates.find(function (t) { return t.id === data.templateId; });
        const draf = {
          id: 'DOK-' + Date.now().toString().slice(-5),
          templateId: tpl.id,
          namaTemplate: tpl.nama,
          versi: 1,
          nomor: 'DRAF',
          status: 'MENUNGGU_TTD',
          idMahasiswa: user.peran === 'Mahasiswa' ? user.id_user : (data.idMahasiswa || 'USR-MHS-01'),
          dataIsian: JSON.stringify(data.dataIsian || {}),
          kodeVerifikasi: '',
          hashPdf: '',
          dibuat: new Date().toISOString()
        };
        db.docSummary.documents.unshift(draf);
        window.LMSStore.saveDb();
        return { success: true, data: draf, message: 'Draf dokumen berhasil diajukan untuk pengesahan dosen.' };
      }

      case 'doc.approvePublish': {
        const dok = db.docSummary.documents.find(function (d) { return d.id === data.dokumenId; });
        if (!dok) return { success: false, message: 'Dokumen tidak ditemukan.' };
        const urut = String(db.docSummary.documents.length).padStart(3, '0');
        dok.nomor = urut + '/SK-LMS/ALFIN/XII/' + new Date().getFullYear();
        dok.status = 'TERBIT';
        dok.kodeVerifikasi = 'DOC' + Date.now().toString(36).toUpperCase() + '.' + Math.random().toString(36).slice(2, 10).toUpperCase();
        dok.hashPdf = 'sha256_' + Math.random().toString(16).slice(2) + Math.random().toString(16).slice(2);
        dok.terbit = new Date().toISOString();
        window.LMSStore.saveDb();
        return { success: true, data: dok, message: 'Dokumen resmi ' + dok.nomor + ' diterbitkan & dibekukan!' };
      }

      case 'doc.verify':
      case 'public.verifyReceipt':
      case 'public.verifyCard': {
        const code = String(data.kode || data.code || '').trim();
        const foundDoc = db.docSummary.documents.find(function (d) { return d.kodeVerifikasi === code; });
        if (foundDoc) {
          return { success: true, data: { tipe: 'Dokumen Resmi', nomor: foundDoc.nomor, judul: foundDoc.namaTemplate, status: foundDoc.status, waktu: foundDoc.terbit }, message: 'Dokumen Resmi Terverifikasi Asli!' };
        }
        const foundSub = db.submissions.find(function (s) { return s.no_tanda_terima === code; });
        if (foundSub) {
          return { success: true, data: { tipe: 'Tanda Terima Tugas', nomor: code.split('.')[0], judul: foundSub.nama_berkas, status: foundSub.status_penilaian, waktu: foundSub.waktu_kumpul }, message: 'Tanda Terima Pengumpulan Tugas Valid!' };
        }
        if (code.indexOf('KTM-') === 0) {
          return { success: true, data: { tipe: 'Kartu Mahasiswa Digital', nomor: code, judul: db.settings.nama_lms, status: 'Aktif Terdaftar', waktu: new Date().toISOString() }, message: 'Kartu Mahasiswa Digital Terverifikasi!' };
        }
        return { success: false, message: 'Kode verifikasi QR tidak ditemukan di database.' };
      }

      case 'migrasi.dryRun':
      case 'migrasi.execute':
        return {
          success: true,
          data: {
            dryRun: action === 'migrasi.dryRun',
            sourceName: 'DB_LMS_Semester_Lama_Simulasi',
            summary: [
              { sheet: 'Pengguna', foundInSource: true, inserted: 12, updated: 3, skipped: 30 },
              { sheet: 'Mata_Kuliah', foundInSource: true, inserted: 1, updated: 2, skipped: 0 },
              { sheet: 'Sumber_Belajar', foundInSource: true, inserted: 8, updated: 0, skipped: 7 },
              { sheet: 'Bimbingan_Skripsi', foundInSource: true, inserted: 5, updated: 1, skipped: 2 }
            ]
          },
          message: action === 'migrasi.dryRun'
            ? 'Simulasi Pindai (Dry-Run) selesai. Hubungkan GAS_URL untuk memindai Spreadsheet Google nyata.'
            : 'Simulasi Delta-Sync selesai.'
        };

      default:
        return { success: true, data: null, message: 'Aksi selesai.' };
    }
  }

  window.LMSApi = {
    call: callApi,
    isLiveMode: isLiveMode,
    getGasUrl: getGasUrl,
    Perf: Perf
  };
})();
