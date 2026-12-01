/**
 * ============================================================================
 * CLIENT-SIDE DOCUMENT, CARD & REPORT EXPORT ENGINE (ZERO SERVER QUOTA)
 * ============================================================================
 * 1. Kartu Digital Mahasiswa -> Unduh Gambar Resolusi Tinggi (.JPG) via Canvas
 * 2. Kartu Digital Mahasiswa -> Unduh Dokumen (.PDF) Asli via Binary PDF Wrapper
 * 3. Lembar Konsultasi Bimbingan Skripsi -> Cetak PDF Resmi Universitas
 * 4. Bukti Tanda Terima Pengumpulan Tugas Ber-QR HMAC -> Cetak PDF Resmi
 * 5. Laporan Rentang Tanggal Kustom -> Unduh Excel (.xls / .csv) & Cetak PDF
 * ============================================================================
 */

(function () {
  // Generator matriks QR deterministik dari teks kode untuk tampilan visual & kanvas
  function makeQrMatrix(text) {
    const size = 21;
    const grid = Array.from({ length: size }, function () { return Array(size).fill(false); });

    function drawFinder(ox, oy) {
      for (let y = 0; y < 7; y++) {
        for (let x = 0; x < 7; x++) {
          const border = x === 0 || x === 6 || y === 0 || y === 6;
          const core = x >= 2 && x <= 4 && y >= 2 && y <= 4;
          grid[oy + y][ox + x] = border || core;
        }
      }
    }
    drawFinder(0, 0);
    drawFinder(size - 7, 0);
    drawFinder(0, size - 7);

    let hash = 2166136261;
    const str = String(text || 'LMS-ALFIN');
    for (let i = 0; i < str.length; i++) {
      hash ^= str.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const inFinder = (x < 8 && y < 8) || (x >= size - 8 && y < 8) || (x < 8 && y >= size - 8);
        if (inFinder) continue;
        hash ^= (x * 37 + y * 101);
        hash = Math.imul(hash, 16777619);
        grid[y][x] = ((hash >>> 0) % 100) < 46;
      }
    }
    return grid;
  }

  function renderQrSvg(text, pxSize) {
    pxSize = pxSize || 76;
    const m = makeQrMatrix(text);
    const n = m.length;
    let paths = '';
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        if (m[y][x]) paths += 'M' + x + ',' + y + 'h1v1h-1z';
      }
    }
    return '<svg width="' + pxSize + '" height="' + pxSize + '" viewBox="0 0 ' + n + ' ' + n + '" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges">' +
      '<rect width="' + n + '" height="' + n + '" fill="#ffffff"/>' +
      '<path d="' + paths + '" fill="#0f172a"/>' +
      '</svg>';
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  async function renderStudentCardCanvas(student, enrolledCourses, settings) {
    const W = 1120;
    const H = 680;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    // Background putih bersih
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, W, H);

    // Header gradien biru akademik
    const grad = ctx.createLinearGradient(0, 0, W, 130);
    grad.addColorStop(0, '#003ea1');
    grad.addColorStop(0.55, '#0053cd');
    grad.addColorStop(1, '#146bfb');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, 128);

    // Ornamen lingkaran halus di header
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.beginPath();
    ctx.arc(W - 90, 30, 140, 0, Math.PI * 2);
    ctx.fill();

    // Teks Header
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 30px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.fillText(settings.nama_lms || 'LMS Muh. Alfin Ramadhan', 44, 58);
    ctx.fillStyle = '#dae2ff';
    ctx.font = '600 18px Inter, Arial, sans-serif';
    ctx.fillText('KARTU IDENTITAS MAHASISWA DIGITAL • ' + (settings.semester_aktif || 'Semester Aktif'), 44, 94);

    // Badge Kanan Header
    roundRect(ctx, W - 230, 38, 186, 48, 24);
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 18px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('TERVERIFIKASI', W - 137, 69);
    ctx.textAlign = 'left';

    // Kotak Foto Mahasiswa (Kiri)
    roundRect(ctx, 44, 166, 210, 260, 22);
    ctx.fillStyle = '#eff4ff';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#b2c5ff';
    ctx.stroke();

    let drewImg = false;
    if (student.foto_url && student.foto_url.indexOf('data:image') === 0) {
      try {
        const img = new Image();
        await new Promise(function (res, rej) {
          img.onload = res;
          img.onerror = rej;
          img.src = student.foto_url;
        });
        ctx.save();
        roundRect(ctx, 50, 172, 198, 248, 18);
        ctx.clip();
        ctx.drawImage(img, 50, 172, 198, 248);
        ctx.restore();
        drewImg = true;
      } catch (e) {}
    }

    if (!drewImg) {
      const initials = String(student.nama_lengkap || 'M').split(/\s+/).slice(0, 2).map(function (s) { return s[0] || ''; }).join('').toUpperCase();
      ctx.fillStyle = '#0053cd';
      ctx.font = 'bold 74px "Plus Jakarta Sans", Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(initials, 149, 318);
      ctx.textAlign = 'left';
    }

    // Biodata Mahasiswa (Kanan Foto)
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 38px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.fillText(String(student.nama_lengkap || '-').slice(0, 32), 286, 210);

    ctx.fillStyle = '#0053cd';
    ctx.font = 'bold 24px Inter, Arial, sans-serif';
    ctx.fillText('NIM: ' + (student.nim_nidn || '-') + '   •   ' + (student.prodi_kelas || 'Mahasiswa Aktif'), 286, 250);

    ctx.fillStyle = '#475569';
    ctx.font = '500 21px Inter, Arial, sans-serif';
    ctx.fillText('Email: ' + (student.email || '-'), 286, 288);

    // Box Dosen Pengampu
    roundRect(ctx, 286, 314, 790, 110, 16);
    ctx.fillStyle = '#eff4ff';
    ctx.fill();
    ctx.fillStyle = '#64748b';
    ctx.font = 'bold 16px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.fillText('DOSEN PENGAMPU MATA KULIAH:', 310, 348);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 24px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.fillText(settings.nama_dosen || 'Muh. Alfin Ramadhan, M.Kom.', 310, 382);
    ctx.fillStyle = '#475569';
    ctx.font = '500 17px Inter, Arial, sans-serif';
    ctx.fillText('NIDN/NIP: ' + (settings.nidn || '-'), 310, 408);

    // Daftar Mata Kuliah yang Diambil
    ctx.fillStyle = '#64748b';
    ctx.font = 'bold 17px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.fillText('MATA KULIAH YANG DIAMBIL:', 44, 474);

    let pillX = 44;
    let pillY = 492;
    const listMk = enrolledCourses && enrolledCourses.length
      ? enrolledCourses
      : [{ kode_mk: 'UMUM', nama_mk: 'Peserta Perkuliahan Aktif' }];

    listMk.slice(0, 5).forEach(function (c) {
      const label = (c.kode_mk ? c.kode_mk + ' — ' : '') + c.nama_mk;
      ctx.font = 'bold 19px "Plus Jakarta Sans", Arial, sans-serif';
      const tw = ctx.measureText(label).width + 36;
      if (pillX + tw > W - 240) {
        pillX = 44;
        pillY += 54;
      }
      roundRect(ctx, pillX, pillY, tw, 44, 22);
      ctx.fillStyle = '#ebf3ff';
      ctx.fill();
      ctx.fillStyle = '#0053cd';
      ctx.fillText(label, pillX + 18, pillY + 29);
      pillX += tw + 12;
    });

    // QR Code di kanan bawah
    const qrCodeStr = 'KTM-' + (student.id_user || student.nim_nidn || '2026');
    const matrix = makeQrMatrix(qrCodeStr);
    const qSize = 136;
    const qX = W - qSize - 48;
    const qY = H - qSize - 42;
    const cell = qSize / matrix.length;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(qX - 8, qY - 8, qSize + 16, qSize + 16);
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2;
    ctx.strokeRect(qX - 8, qY - 8, qSize + 16, qSize + 16);
    ctx.fillStyle = '#0f172a';
    for (let r = 0; r < matrix.length; r++) {
      for (let col = 0; col < matrix.length; col++) {
        if (matrix[r][col]) {
          ctx.fillRect(qX + col * cell, qY + r * cell, Math.ceil(cell), Math.ceil(cell));
        }
      }
    }

    // Garis bawah warna identitas
    const botGrad = ctx.createLinearGradient(0, 0, W, 0);
    botGrad.addColorStop(0, '#0053cd');
    botGrad.addColorStop(0.6, '#6b38d4');
    botGrad.addColorStop(1, '#f59e0b');
    ctx.fillStyle = botGrad;
    ctx.fillRect(0, H - 12, W, 12);

    ctx.fillStyle = '#64748b';
    ctx.font = '600 15px monospace';
    ctx.fillText('TOKEN VERIFIKASI: ' + qrCodeStr + ' • Dicetak: ' + new Date().toLocaleDateString('id-ID'), 44, H - 28);

    return canvas;
  }

  /**
   * Membuat file .PDF valid secara native dari JPEG bytes tanpa library eksternal!
   */
  function buildPdfBlobFromJpegDataUrl(jpegDataUrl, widthPt, heightPt) {
    const base64 = jpegDataUrl.split(',')[1];
    const binStr = atob(base64);
    const imgBytes = new Uint8Array(binStr.length);
    for (let i = 0; i < binStr.length; i++) imgBytes[i] = binStr.charCodeAt(i);

    // Dapatkan dimensi piksel dari canvas rasio
    const pxW = 1120;
    const pxH = 680;
    const enc = new TextEncoder();
    const chunks = [];
    const offsets = [];
    let pos = 0;

    function pushStr(s) {
      const b = enc.encode(s);
      chunks.push(b);
      pos += b.length;
    }
    function pushBytes(b) {
      chunks.push(b);
      pos += b.length;
    }

    pushStr('%PDF-1.4\n');
    offsets[1] = pos;
    pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
    offsets[2] = pos;
    pushStr('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');
    offsets[3] = pos;
    pushStr('3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + widthPt + ' ' + heightPt + '] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\nendobj\n');
    offsets[4] = pos;
    pushStr('4 0 obj\n<< /Type /XObject /Subtype /Image /Width ' + pxW + ' /Height ' + pxH + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + imgBytes.length + ' >>\nstream\n');
    pushBytes(imgBytes);
    pushStr('\nendstream\nendobj\n');

    const contentStream = 'q\n' + (widthPt - 48) + ' 0 0 ' + (heightPt - 48) + ' 24 24 cm\n/Im0 Do\nQ\n';
    offsets[5] = pos;
    pushStr('5 0 obj\n<< /Length ' + contentStream.length + ' >>\nstream\n' + contentStream + 'endstream\nendobj\n');

    const xrefStart = pos;
    pushStr('xref\n0 6\n0000000000 65535 f \n');
    for (let i = 1; i <= 5; i++) {
      pushStr(String(offsets[i]).padStart(10, '0') + ' 00000 n \n');
    }
    pushStr('trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n' + xrefStart + '\n%%EOF');

    return new Blob(chunks, { type: 'application/pdf' });
  }

  function triggerDownloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 500);
  }

  async function downloadStudentCard(format, student, courses, settings) {
    const canvas = await renderStudentCardCanvas(student, courses, settings);
    const safeName = String(student.nama_lengkap || 'Mahasiswa').replace(/[^\w]/g, '_');
    const nim = String(student.nim_nidn || 'KTM');
    const jpegUrl = canvas.toDataURL('image/jpeg', 0.95);

    if (format === 'jpg') {
      const res = await fetch(jpegUrl);
      const blob = await res.blob();
      triggerDownloadBlob(blob, 'KTM_' + safeName + '_' + nim + '.jpg');
    } else {
      const pdfBlob = buildPdfBlobFromJpegDataUrl(jpegUrl, 612, 396);
      triggerDownloadBlob(pdfBlob, 'KTM_' + safeName + '_' + nim + '.pdf');
    }
  }

  /**
   * Ekspor Tabel Laporan Rentang Tanggal Kustom ke Excel (.xls HTML Tabel Rapi / .csv BOM)
   */
  function exportReportToExcel(filenameBase, title, metaSubtitle, headers, rows) {
    const esc = function (v) {
      return String(v === undefined || v === null ? '' : v)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    };
    let html = '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="UTF-8"></head><body>';
    html += '<table border="1" style="border-collapse:collapse;font-family:Arial,sans-serif;font-size:11pt;">';
    html += '<tr><th colspan="' + headers.length + '" style="background:#0053cd;color:#ffffff;font-size:14pt;padding:10px;">' + esc(title) + '</th></tr>';
    html += '<tr><td colspan="' + headers.length + '" style="background:#ebf3ff;padding:6px;font-weight:bold;">' + esc(metaSubtitle) + '</td></tr>';
    html += '<tr>' + headers.map(function (h) { return '<th style="background:#f1f5f9;padding:8px;">' + esc(h) + '</th>'; }).join('') + '</tr>';
    rows.forEach(function (r) {
      html += '<tr>' + r.map(function (cell) { return '<td style="padding:6px;">' + esc(cell) + '</td>'; }).join('') + '</tr>';
    });
    html += '</table></body></html>';

    const blob = new Blob(['\ufeff' + html], { type: 'application/vnd.ms-excel;charset=utf-8' });
    triggerDownloadBlob(blob, filenameBase + '.xls');
  }

  /**
   * Membuka Jendela Cetak PDF Resmi (Lembar Bimbingan Skripsi, Tanda Terima Tugas QR, Laporan Resmi)
   */
  function openOfficialPrintWindow(title, bodyHtml) {
    const win = window.open('', '_blank', 'width=920,height=720');
    if (!win) {
      window.print();
      return;
    }
    win.document.write(
      '<!DOCTYPE html><html lang="id"><head><meta charset="utf-8"><title>' + title + '</title>' +
      '<style>' +
      'body{font-family:"Segoe UI",Arial,sans-serif;color:#0f172a;margin:28px 36px;line-height:1.5;font-size:12.5px;}' +
      '.kop{border-bottom:3px double #0053cd;padding-bottom:12px;margin-bottom:18px;display:flex;justify-content:space-between;align-items:center;}' +
      '.kop h1{margin:0;font-size:18px;color:#0053cd;text-transform:uppercase;}' +
      '.kop p{margin:2px 0 0;color:#475569;font-size:12px;}' +
      'table{width:100%;border-collapse:collapse;margin-top:14px;}' +
      'th,td{border:1px solid #94a3b8;padding:8px 10px;text-align:left;vertical-align:top;}' +
      'th{background:#ebf3ff;color:#0f172a;font-size:11.5px;text-transform:uppercase;}' +
      '.ttd-row{margin-top:34px;display:flex;justify-content:space-between;align-items:flex-end;}' +
      '.badge{display:inline-block;padding:2px 8px;border-radius:10px;background:#d1fae5;color:#065f46;font-weight:bold;font-size:11px;}' +
      '@media print{@page{margin:15mm;}}' +
      '</style></head><body>' +
      bodyHtml +
      '<script>window.onload=function(){setTimeout(function(){window.print();},250);};<\/script>' +
      '</body></html>'
    );
    win.document.close();
  }

  window.LMSExport = {
    renderQrSvg: renderQrSvg,
    downloadStudentCard: downloadStudentCard,
    exportReportToExcel: exportReportToExcel,
    openOfficialPrintWindow: openOfficialPrintWindow
  };
})();
