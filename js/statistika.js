/* =====================================================================
    statistika.js — Logika & UI Halaman Statistika Deskriptif (Soal 1)
    Bagian 1: modul Statistik (fungsi murni tanpa DOM, bisa diuji di Node)
    Bagian 2: UI halaman (navigasi, header menempel, detail interaktif);
              dulu skrip sebaris di statistika.html
    Bagian 3: kalkulator (penghubung ke statistika.html + visualisasi
              interaktif: histogram, boxplot, tabel frekuensi)
    Bagian 4: fitur tambahan (rekomendasi, peta pagar Tukey, animasi,
              langkah penyelesaian matematis)
    Gaya semua bagian ada di css/statistika.css.
    ===================================================================== */

/* =====================================================================
   BAGIAN 1 — MODUL STATISTIK (tanpa DOM)
   ===================================================================== */
const Statistik = (() => {
  'use strict';

  const POLA_ANGKA = /^[-+]?(\d+(\.\d*)?|\.\d+)([eE][-+]?\d+)?$/;
  const NAMA_NOMOR = /^(no\.?|nomor|id|index|indeks|urut|nim)$/i;

  function keAngka(teks) {
    const t = String(teks).replace(/\u2212/g, '-').trim().replace(/^["']|["']$/g, '').trim();
    if (!POLA_ANGKA.test(t)) return null;
    const x = Number(t);
    return Number.isFinite(x) ? x : null;
  }

  /* Input manual: pemisah boleh koma, titik koma, spasi, atau baris baru.
    Koma tunggal di dalam angka dibaca sebagai desimal (3,5 -> 3.5). */
  function bacaManual(teks) {
    const mentah = String(teks).replace(/\r/g, '').replace(/\u2212/g, '-');
    const potongan = mentah.split(/[;\s]+/).filter((t) => t !== '');
    const adaTitikKoma = mentah.indexOf(';') !== -1;
    const komaPemisah =
      !adaTitikKoma &&
      potongan.some((t) => /^,|,$/.test(t) || (t.match(/,/g) || []).length >= 2);

    const angka = [];
    let diabaikan = 0;
    potongan.forEach((t) => {
      const bagian = komaPemisah ? t.split(',') : [t.replace(',', '.')];
      bagian.forEach((b) => {
        if (b === '') return;
        const x = keAngka(b);
        if (x === null) diabaikan++;
        else angka.push(x);
      });
    });
    return { angka, diabaikan };
  }

  function pecahBaris(baris, pemisah) {
    const hasil = [];
    let sel = '';
    let dalamKutip = false;
    for (let i = 0; i < baris.length; i++) {
      const c = baris[i];
      if (c === '"') dalamKutip = !dalamKutip;
      else if (!dalamKutip && (c === pemisah || c === '\t')) {
        hasil.push(sel);
        sel = '';
      } else sel += c;
    }
    hasil.push(sel);
    return hasil;
  }

  const jumlahKoma = (b) => (b.match(/,/g) || []).length;

  /* CSV: mengambil SATU kolom numerik (kolom nomor/ID dilewati bila ada kolom lain). */
  function bacaCSV(teks) {
    const isi = String(teks).replace(/^\uFEFF/, '').replace(/\r/g, '').replace(/\u2212/g, '-');
    const baris = isi.split('\n').filter((b) => b.trim() !== '');
    if (!baris.length) return { angka: [], diabaikan: 0, kolom: null, jumlahKolom: 0 };

    const angkaDari = (s) => keAngka(s.replace(',', '.'));
    let pemisah = null;
    if (isi.indexOf(';') !== -1) pemisah = ';';
    else if (isi.indexOf('\t') !== -1) pemisah = '\t';
    else if (
      jumlahKoma(baris[0]) > 0 &&
      pecahBaris(baris[0], ',').some((s) => s.trim() !== '' && angkaDari(s.trim()) === null)
    ) pemisah = ',';
    else if (baris.some((b) => jumlahKoma(b) >= 2)) pemisah = ',';

    const sel = baris.map((b) => (pemisah ? pecahBaris(b, pemisah) : [b]).map((s) => s.trim()));
    const adaHeader = sel[0].some((s) => s !== '') && sel[0].every((s) => s === '' || angkaDari(s) === null);
    const header = adaHeader ? sel[0] : [];
    const data = adaHeader ? sel.slice(1) : sel;

    const lebar = sel.reduce((m, r) => Math.max(m, r.length), 0);
    const banyakAngka = new Array(lebar).fill(0);
    data.forEach((r) => r.forEach((s, j) => {
      if (s !== '' && angkaDari(s) !== null) banyakAngka[j]++;
    }));
    const numerik = banyakAngka.map((c, j) => (c > 0 ? j : -1)).filter((j) => j >= 0);
    if (!numerik.length) return { angka: [], diabaikan: 0, kolom: null, jumlahKolom: 0 };

    const layak = numerik.filter((j) => !NAMA_NOMOR.test(header[j] || ''));
    const calon = layak.length ? layak : numerik;
    const dipilih = calon.reduce((b, j) => (banyakAngka[j] > banyakAngka[b] ? j : b), calon[0]);

    const angka = [];
    let diabaikan = 0;
    data.forEach((r) => {
      const s = r[dipilih];
      if (s === undefined || s === '') return;
      const x = angkaDari(s);
      if (x === null) diabaikan++;
      else angka.push(x);
    });
    return {
      angka,
      diabaikan,
      kolom: header[dipilih] || (lebar > 1 ? 'kolom ' + (dipilih + 1) : null),
      jumlahKolom: numerik.length,
    };
  }

  /* Penjumlahan Neumaier: mengurangi galat pembulatan pada data besar */
  function jumlahkan(arr) {
    let s = 0;
    let c = 0;
    for (let i = 0; i < arr.length; i++) {
      const x = arr[i];
      const t = s + x;
      if (Math.abs(s) >= Math.abs(x)) c += s - t + x;
      else c += x - t + s;
      s = t;
    }
    return s + c;
  }

  function medianDari(s) {
    const n = s.length;
    if (n === 0) return null;
    const m = Math.floor(n / 2);
    return n % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
  }

  function cariModus(s) {
    const frek = new Map();
    let maks = 0;
    s.forEach((x) => {
      const f = (frek.get(x) || 0) + 1;
      frek.set(x, f);
      if (f > maks) maks = f;
    });
    const nilai = [];
    let semuaSama = true;
    frek.forEach((f, x) => {
      if (f === maks) nilai.push(x);
      else semuaSama = false;
    });
    const ada = maks > 1 && !(frek.size > 1 && semuaSama);
    return { ada, nilai: ada ? nilai : [], frekuensi: ada ? maks : 0, banyak: ada ? nilai.length : 0 };
  }

  function persenLinear(s, p) {
    const h = (s.length - 1) * p;
    const lo = Math.floor(h);
    const f = h - lo;
    return lo + 1 < s.length ? s[lo] + f * (s[lo + 1] - s[lo]) : s[lo];
  }

  function persenLetak(s, p) {
    const n = s.length;
    const pos = p * (n + 1);
    if (pos <= 1) return s[0];
    if (pos >= n) return s[n - 1];
    const lo = Math.floor(pos);
    return s[lo - 1] + (pos - lo) * (s[lo] - s[lo - 1]);
  }

  function kuartil(s, metode) {
    const n = s.length;
    if (n === 1) return { q1: s[0], q3: s[0] };
    if (metode === 'halves') {
      const m = Math.floor(n / 2);
      return { q1: medianDari(s.slice(0, m)), q3: medianDari(s.slice(n % 2 ? m + 1 : m)) };
    }
    if (metode === 'letak') return { q1: persenLetak(s, 0.25), q3: persenLetak(s, 0.75) };
    return { q1: persenLinear(s, 0.25), q3: persenLinear(s, 0.75) };
  }

  function hitungStatistik(data, opsi = {}) {
    const jenis = opsi.jenis === 'population' ? 'population' : 'sample';
    const metode = opsi.kuartil || 'linear';
    const s = data.slice().sort((a, b) => a - b);
    const n = s.length;
    if (n === 0) return null;

    const jumlah = jumlahkan(s);
    const mean = jumlah / n;

    const ssd = jumlahkan(s.map((x) => (x - mean) ** 2));
    const variansPopulasi = ssd / n;
    const variansSampel = n > 1 ? ssd / (n - 1) : null;
    const sdPopulasi = Math.sqrt(variansPopulasi);
    const sdSampel = variansSampel === null ? null : Math.sqrt(variansSampel);

    const { q1, q3 } = kuartil(s, metode);
    const iqr = q3 - q1;
    const pagarBawah = q1 - 1.5 * iqr;
    const pagarAtas = q3 + 1.5 * iqr;
    const outlier = s.filter((x) => x < pagarBawah || x > pagarAtas);

    return {
      n, jumlah, mean,
      median: medianDari(s),
      modus: cariModus(s),
      min: s[0],
      max: s[n - 1],
      range: s[n - 1] - s[0],
      jenis,
      varians: jenis === 'sample' ? variansSampel : variansPopulasi,
      sd: jenis === 'sample' ? sdSampel : sdPopulasi,
      variansSampel, variansPopulasi, sdSampel, sdPopulasi,
      q1, q3, iqr, pagarBawah, pagarAtas, outlier,
      metodeKuartil: metode,
      terurut: s,
    };
  }

  function langkahBagus(mentah) {
    const p = Math.pow(10, Math.floor(Math.log10(mentah)));
    const f = mentah / p;
    const nf = f <= 1 + 1e-9 ? 1 : f <= 2 + 1e-9 ? 2 : f <= 2.5 + 1e-9 ? 2.5 : f <= 5 + 1e-9 ? 5 : 10;
    return Number((nf * p).toPrecision(12));
  }

  const bulatkan = (x) => Number(x.toPrecision(12));

  function buatHistogram(terurut) {
    const n = terurut.length;
    const min = terurut[0];
    const max = terurut[n - 1];
    if (min === max) {
      return { batas: [min - 0.5, min + 0.5], frekuensi: [n], lebar: 1, kelasSturges: 1 };
    }
    const kelasSturges = Math.ceil(Math.log2(n) + 1);
    const lebar = langkahBagus((max - min) / kelasSturges);
    const awal = Math.floor(min / lebar + 1e-9) * lebar;

    const batas = [bulatkan(awal)];
    let i = 0;
    // Batas i < 10000: jaga-jaga agar data berskala ekstrem tidak membuat perulangan tak berujung
    while (batas[batas.length - 1] <= max && i < 10000) {
      i++;
      batas.push(bulatkan(awal + i * lebar));
    }
    const frekuensi = new Array(batas.length - 1).fill(0);
    terurut.forEach((x) => {
      let idx = Math.floor((x - awal) / lebar + 1e-9);
      if (idx < 0) idx = 0;
      if (idx > frekuensi.length - 1) idx = frekuensi.length - 1;
      frekuensi[idx]++;
    });
    return { batas, frekuensi, lebar, kelasSturges };
  }

  function dataBoxplot(h) {
    const s = h.terurut;
    let kumisBawah = s[0];
    let kumisAtas = s[s.length - 1];
    for (let i = 0; i < s.length; i++) {
      if (s[i] >= h.pagarBawah) { kumisBawah = s[i]; break; }
    }
    for (let i = s.length - 1; i >= 0; i--) {
      if (s[i] <= h.pagarAtas) { kumisAtas = s[i]; break; }
    }
    return { kumisBawah, kumisAtas, q1: h.q1, median: h.median, q3: h.q3, mean: h.mean, outlier: h.outlier };
  }

  const pemformatBawaan =
    typeof Intl !== 'undefined' ? new Intl.NumberFormat('id-ID', { maximumFractionDigits: 4 }) : null;

  function formatAngka(x, desimalMaks) {
    if (typeof x !== 'number' || !Number.isFinite(x)) return '–';
    if (x === 0) x = 0;
    if (x !== 0 && Math.abs(x) < 0.0001) return x.toExponential(2).replace('.', ',');
    let pemformat = pemformatBawaan;
    if (desimalMaks !== undefined && typeof Intl !== 'undefined') {
      pemformat = new Intl.NumberFormat('id-ID', { maximumFractionDigits: desimalMaks });
    }
    return pemformat ? pemformat.format(x) : String(x).replace('.', ',');
  }

  return { bacaManual, bacaCSV, hitungStatistik, buatHistogram, dataBoxplot, langkahBagus, formatAngka };
})();

/* =====================================================================
   BAGIAN 2–4 — UI (hanya berjalan di browser; di Node cukup modul Statistik)
   Dibungkus IIFE supaya `$`, `siap`, dst. tidak bocor ke lingkup global
   dan tidak bentrok dengan js/app.js.
   ===================================================================== */
(() => {
  'use strict';
  if (typeof document === 'undefined' || typeof matchMedia === 'undefined') return;

  const $ = (id) => document.getElementById(id);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const KURANGI = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const siap = (fn) => (document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', fn) : fn());
  const ulang = (el, k) => { el.classList.remove(k); void el.offsetWidth; el.classList.add(k); };
  const pantau = (el, fn, o) => { if (el) new MutationObserver(fn).observe(el, o || { childList: true, characterData: true, subtree: true }); };

  /* Penyiar hasil: kalkulator mengirim objek hasil terbaru (atau null saat dibersihkan),
     lalu rekomendasi, peta pagar, & langkah penyelesaian membacanya langsung. */
  const HasilBus = (() => {
    let terakhir = null;
    const pelanggan = [];
    return {
      kirim(h) { terakhir = h; pelanggan.forEach((f) => f(h)); },
      langgan(f) { pelanggan.push(f); f(terakhir); },
    };
  })();

  /* =====================================================================
     BAGIAN 2 — UI HALAMAN: navigasi, header menempel, detail interaktif
     ===================================================================== */
  function initHalaman() {
    /* ===== 1. Navigasi: satu sumber data untuk desktop & mobile ===== */
    const NAV = [
      // Halaman aktif memakai "#top" agar mengklik labelnya tidak memuat ulang dan menghapus data
      {
        t: 'Statistik Deskriptif', ic: 'chart-line-up', href: '#top', active: true, items: [
          ['#card-input', 'Input data manual &amp; CSV'], ['#hasil-area', '14 ukuran statistik'],
          ['#card-outlier', 'Deteksi outlier (Tukey fences)'],
          ['#langkah-area', 'Langkah penyelesaian matematis'],
          ['#card-visualisasi', 'Histogram, boxplot &amp; tabel']]
      },
      {
        t: 'Probabilitas &amp; Distribusi', ic: 'dice-five', href: 'probabilitas.html', items: [
          ['probabilitas.html#dasar', 'Probabilitas klasik &amp; komplemen'],
          ['probabilitas.html#bersyarat', 'Probabilitas bersyarat P(A|B)'],
          ['probabilitas.html#bayes', 'Kalkulator teorema Bayes'],
          ['probabilitas.html#binomial', 'Peluang distribusi binomial'],
          ['probabilitas.html#poisson', 'Peluang distribusi Poisson'],
          ['probabilitas.html#simulasi', 'Simulasi koin &amp; dadu']]
      }
    ];
    // Tautan sub-menu desktop: teks di kiri, panah ">" di kanan pada SEMUA item (bergeser saat di-hover/fokus)
    // Indeks j dipakai CSS untuk animasi muncul berurutan (--j)
    const dLink = (i, j) => `<a href="${i[0]}" style="--j:${j}" class="dropdown-item group/d${i[2] ? ' !font-semibold !text-primary' : ''}">
                <span>${i[1]}</span>
                <i class="ph ph-caret-right shrink-0 text-sm ${i[2] ? 'text-primary' : 'text-slate-500'} transition duration-300 ease-out group-hover/d:translate-x-1 group-hover/d:text-primary group-focus-visible/d:translate-x-1 group-focus-visible/d:text-primary" aria-hidden="true"></i></a>`;
    // Tautan sub-menu mobile: pola yang sama (teks di kiri, panah ">" di kanan)
    const mLink = (i, j) => `<a href="${i[0]}" style="--j:${j}" class="mobile-nav-link group/m flex min-h-[44px] items-center justify-between gap-3 rounded-lg px-3 py-3 text-sm ${i[2] ? 'font-semibold text-primary' : 'font-medium text-slate-600'} transition-colors hover:bg-teal-50/70 hover:text-primary active:bg-teal-50">
                <span>${i[1]}</span>
                <i class="ph ph-caret-right text-sm ${i[2] ? 'text-primary' : 'text-slate-500'} transition duration-300 ease-out group-hover/m:translate-x-1 group-hover/m:text-primary group-active/m:translate-x-1.5" aria-hidden="true"></i></a>`;

    $('nav-desktop').innerHTML = NAV.map((g, k) => `
                <div class="nav-dropdown relative${g.active ? ' is-active' : ''}" data-open="false">
                    <div class="nav-split">
                        <a href="${g.href}" class="nav-link"${g.active ? ' aria-current="page"' : ''}><i class="nav-ico ph ph-${g.ic}" aria-hidden="true"></i><span>${g.t}</span></a>
                        <button type="button" class="nav-caret" aria-expanded="false" aria-controls="nav-panel-${k}" aria-label="Submenu ${g.t}">
                            <i class="chev ph ph-caret-down text-sm" aria-hidden="true"></i></button>
                    </div>
                    <div id="nav-panel-${k}" class="nav-panel"><div class="nav-panel-box">
                        ${g.items.map(dLink).join('')}</div></div>
                </div>`).join('');

    // Mobile: akordeon dengan tinggi yang beranimasi (.acc-collapse > .acc-inner), bukan lagi atribut hidden
    $('nav-mobile').innerHTML = NAV.map((g, k) => `
                <div class="acc-group overflow-hidden rounded-xl border ${g.active ? 'border-teal-200' : 'border-slate-200'} bg-white" data-open="${!!g.active}" style="--g:${k}">
                    <button type="button" data-acc="m${k}" aria-controls="m${k}" aria-expanded="${!!g.active}"
                        class="acc-btn flex min-h-[48px] w-full items-center justify-between rounded-t-xl px-4 py-3 text-left text-sm font-semibold ${g.active ? 'bg-primary text-white' : 'text-slate-700 hover:bg-slate-50'}">
                        <span class="flex items-center gap-2.5"><i class="ph ph-${g.ic} text-lg" aria-hidden="true"></i>${g.t}</span><i class="chev ph ph-caret-down text-base" aria-hidden="true"></i></button>
                    <div id="m${k}" class="acc-collapse"${g.active ? '' : ' inert'}>
                        <div class="acc-inner">
                            <div class="acc-panel divide-y divide-slate-100 border-t border-slate-100 bg-slate-50/60 p-2">
                                ${g.items.map(mLink).join('')}</div>
                        </div>
                    </div>
                </div>`).join('');

    const root = document.documentElement;
    const hdr = document.querySelector('header');
    const rowTop = hdr.querySelector('.hdr-top');
    const infoBar = hdr.querySelector('.hdr-bar');
    const desktop = matchMedia('(min-width: 1024px)');

    /* ----- Dropdown desktop: maksimal satu panel terbuka ----- */
    const dropdowns = $$('.nav-dropdown');
    let current = null, byHover = false, leaveTimer = 0, openedAtY = 0;
    const caretOf = (dd) => dd.querySelector('.nav-caret');
    const itemsOf = (dd) => [...dd.querySelectorAll('.dropdown-item')];

    const closeMenu = () => {
      clearTimeout(leaveTimer);
      if (!current) return;
      const dd = current;
      current = null;
      // Jangan biarkan fokus tertinggal di panel yang disembunyikan
      if (dd.querySelector('.nav-panel').contains(document.activeElement)) caretOf(dd).focus({ preventScroll: true });
      dd.dataset.open = 'false';
      caretOf(dd).setAttribute('aria-expanded', 'false');
    };
    const openMenu = (dd, hover = false) => {
      clearTimeout(leaveTimer);
      if (current === dd) return;
      closeMenu();
      current = dd;
      byHover = hover;
      openedAtY = window.scrollY;
      dd.dataset.open = 'true';
      caretOf(dd).setAttribute('aria-expanded', 'true');
      // Geser panel ke kiri bila akan terpotong tepi layar
      const panel = dd.querySelector('.nav-panel');
      panel.style.left = '';
      const over = dd.getBoundingClientRect().left + panel.offsetWidth - root.clientWidth + 8;
      if (over > 0) panel.style.left = -over + 'px';
    };

    dropdowns.forEach((dd) => {
      const caret = caretOf(dd);
      dd.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') openMenu(dd, true); });
      dd.addEventListener('pointerleave', (e) => {
        if (e.pointerType !== 'mouse' || current !== dd) return;
        clearTimeout(leaveTimer);
        leaveTimer = setTimeout(closeMenu, 150);
      });
      caret.addEventListener('click', (e) => {
        if (e.detail === 0) { // Enter atau Spasi
          if (current === dd && !byHover) return closeMenu();
          openMenu(dd);
          byHover = false;
          itemsOf(dd)[0].focus();
        } else if (current === dd && byHover) {
          byHover = false; // klik pertama setelah hover: panel tetap terbuka
        } else if (current === dd) {
          closeMenu();
        } else {
          openMenu(dd);
        }
      });
      dd.addEventListener('keydown', (e) => {
        if (e.altKey || e.ctrlKey || e.metaKey) return;
        const items = itemsOf(dd), i = items.indexOf(document.activeElement);
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
          e.preventDefault();
          const step = e.key === 'ArrowDown' ? 1 : -1;
          openMenu(dd);
          byHover = false;
          const next = i < 0 ? (step > 0 ? 0 : items.length - 1) : (i + step + items.length) % items.length;
          items[next].focus();
        } else if ((e.key === 'Home' || e.key === 'End') && i >= 0) {
          e.preventDefault();
          items[e.key === 'Home' ? 0 : items.length - 1].focus();
        }
      });
      dd.addEventListener('focusout', (e) => {
        if (current !== dd || dd.contains(e.relatedTarget)) return;
        if (!e.relatedTarget && dd.matches(':hover')) return; // Safari tidak memfokuskan tautan saat diklik
        closeMenu();
      });
      dd.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => { a.blur(); closeMenu(); }));
    });
    document.addEventListener('pointerdown', (e) => { if (current && !current.contains(e.target)) closeMenu(); });

    /* ----- Menu mobile ----- */
    const btnMobile = $('btn-toggle-mobile-menu'), menuMobile = $('mobile-dropdown-menu'), backdrop = $('mobile-menu-backdrop');
    const behindMenu = [$('main'), $('footer-kontak'), $('btn-top')];
    let mobileOpen = false, hideTimer = 0;
    const setMobileMenu = (open, restoreFocus = true) => {
      if (open === mobileOpen) return;
      mobileOpen = open;
      clearTimeout(hideTimer);
      root.classList.toggle('menu-open', open); // kunci gulir halaman
      behindMenu.forEach((el) => { el.inert = open; });
      btnMobile.setAttribute('aria-expanded', String(open));
      btnMobile.setAttribute('aria-label', open ? 'Tutup menu navigasi' : 'Buka menu navigasi');
      if (open) {
        menuMobile.hidden = backdrop.hidden = false;
        void menuMobile.offsetWidth; // reflow agar transisi berjalan
        menuMobile.dataset.open = backdrop.dataset.open = 'true';
        menuMobile.scrollTop = 0;
        menuMobile.querySelector('button, a').focus({ preventScroll: true });
      } else {
        menuMobile.dataset.open = backdrop.dataset.open = 'false';
        if (restoreFocus) btnMobile.focus({ preventScroll: true });
        const hide = () => { menuMobile.hidden = backdrop.hidden = true; };
        if (desktop.matches) hide(); else hideTimer = setTimeout(hide, 320);
      }
    };
    btnMobile.addEventListener('click', () => setMobileMenu(!mobileOpen));
    backdrop.addEventListener('click', () => setMobileMenu(false));
    $$('.mobile-nav-link').forEach((a) => a.addEventListener('click', () => setMobileMenu(false)));
    $$('[data-acc]').forEach((btn) => btn.addEventListener('click', () => {
      const group = btn.closest('.acc-group');
      const buka = group.dataset.open !== 'true';
      group.dataset.open = String(buka); // CSS menganimasikan tinggi panel dan memutar chevron
      $(btn.dataset.acc).inert = !buka;  // panel tertutup tidak bisa difokuskan lewat keyboard
      btn.setAttribute('aria-expanded', String(buka));
    }));
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      if (current) {
        const dd = current, hadFocus = dd.contains(document.activeElement);
        closeMenu();
        if (hadFocus) caretOf(dd).focus({ preventScroll: true });
      } else {
        setMobileMenu(false);
      }
    });
    desktop.addEventListener('change', (e) => { if (e.matches) setMobileMenu(false, false); else closeMenu(); });

    /* ----- Scroll-spy: tandai bagian yang sedang dibaca ----- */
    const spyIds = NAV[0].items.map((i) => i[0].slice(1));
    const spyLinks = $$('.dropdown-item[href^="#"], .mobile-nav-link[href^="#"]');
    const pageEnd = $('footer-kontak').querySelector('p');
    let observers = [], resizeTimer = 0, refreshSpy = () => { };
    const startSpy = () => {
      observers.forEach((o) => o.disconnect());
      const inBand = new Set();
      let atEnd = false;
      const mark = () => {
        let now = spyIds.filter((id) => inBand.has(id)).pop();
        // Di ujung halaman, bagian terbawah tidak selalu bisa mencapai garis atas
        if (atEnd && window.scrollY > 0) {
          const target = location.hash.slice(1);
          now = spyIds.includes(target) && $(target).getBoundingClientRect().top >= 0 ? target : spyIds[spyIds.length - 1];
        }
        spyLinks.forEach((a) => {
          if (a.getAttribute('href') === '#' + now) a.setAttribute('aria-current', 'location');
          else a.removeAttribute('aria-current');
        });
      };
      // Pita deteksi 40px tepat di bawah baris logo + menu yang menempel (strip info sudah tergulir pergi)
      const line = rowTop.offsetHeight;
      const sections = new IntersectionObserver((entries) => {
        entries.forEach((en) => inBand[en.isIntersecting ? 'add' : 'delete'](en.target.id));
        mark();
      }, { rootMargin: `-${line}px 0px -${Math.max(0, window.innerHeight - line - 40)}px 0px` });
      spyIds.forEach((id) => { const el = $(id); if (el) sections.observe(el); });
      const end = new IntersectionObserver(([en]) => { atEnd = en.isIntersecting; mark(); });
      end.observe(pageEnd);
      observers = [sections, end];
      refreshSpy = mark;
    };
    window.addEventListener('hashchange', () => refreshSpy());
    window.addEventListener('load', startSpy);
    // Skrip ini dimuat dengan defer; bila halaman sudah selesai dimuat saat ini dijalankan, mulai langsung
    if (document.readyState === 'complete') startSpy();
    window.addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(startSpy, 150); });

    /* ===== 2. Progres gulir, status header menempel & tombol kembali ke atas ===== */
    const btnTop = $('btn-top');
    const bar = $('scroll-progress');
    const onScroll = () => {
      const y = window.scrollY, max = root.scrollHeight - window.innerHeight;
      bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, y / max) : 0) + ')';
      // Bayangan muncul begitu header benar-benar menempel (di desktop: setelah strip info tergulir pergi)
      hdr.classList.toggle('is-stuck', y > Math.max(8, infoBar.offsetHeight - 1));
      btnTop.classList.toggle('is-visible', y > 500);
      if (current && Math.abs(y - openedAtY) > 4) closeMenu();
    };
    window.addEventListener('resize', onScroll);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('load', onScroll);
    onScroll();

    /* ===== 3. Detail interaktif ===== */
    // Indikator geser pada kontrol segmen (jenis data: sampel/populasi)
    $$('.seg').forEach((seg) => {
      const ind = document.createElement('span');
      ind.className = 'seg-ind';
      ind.style.transition = 'none';
      seg.prepend(ind);
      const place = () => {
        const on = seg.querySelector('[aria-selected="true"]') || seg.querySelector('input:checked')?.parentElement;
        if (!on || !on.offsetWidth) return;
        ind.style.width = on.offsetWidth + 'px';
        ind.style.transform = 'translateX(' + on.offsetLeft + 'px)';
        seg.dataset.ready = '1';
      };
      place();
      requestAnimationFrame(() => requestAnimationFrame(() => { ind.style.transition = ''; }));
      seg.addEventListener('change', place);
      new MutationObserver(place).observe(seg, { attributes: true, attributeFilter: ['aria-selected'], subtree: true });
      new ResizeObserver(place).observe(seg);
      window.addEventListener('resize', place);
      document.fonts?.ready.then(place);
    });

    // Nilai hasil "muncul" kembali setiap kali diperbarui
    const flashObs = new MutationObserver((list) => list.forEach((m) => {
      const el = m.target.nodeType === 1 ? m.target : m.target.parentElement;
      if (!el) return;
      el.classList.remove('flash');
      void el.offsetWidth;
      el.classList.add('flash');
    }));
    $$('.cv, #fence-low, #fence-high, #outlier-list').forEach((el) =>
      flashObs.observe(el, { childList: true, characterData: true, subtree: true }));

    // Lencana jumlah data berwarna saat ada angka terbaca
    const cnt = $('info-count');
    const syncCnt = () => { cnt.dataset.on = String(!/^0\s/.test(cnt.textContent.trim())); };
    pantau(cnt, syncCnt);
    syncCnt();
  }

  /* =====================================================================
     BAGIAN 4a — CATATAN & REKOMENDASI (membaca hasil dari HasilBus)
     ===================================================================== */
  function initRekomendasi() {
    const rek = $('card-rekomendasi');
    if (!rek) return;
    const fmt1 = (x) => Statistik.formatAngka(x, 1);
    const TONE = {
      ok: 'bg-teal-50 text-primary ring-teal-100',
      info: 'bg-slate-100 text-slate-600 ring-slate-200',
      warn: 'bg-amber-50 text-amber-700 ring-amber-200',
    };
    const LEVEL_BAR = ['bg-rose-400', 'bg-amber-400', 'bg-primary'];
    const LEVEL_TXT = ['text-rose-600', 'text-amber-600', 'text-primary'];

    function render(h) {
      if (!h) { rek.hidden = true; return; }
      const n = h.n, mean = h.mean, median = h.median, sd = h.sd, populasi = h.jenis === 'population';

      /* --- Batas kecukupan data --- */
      let lvl, judul, catatan;
      if (n < 2) { lvl = 0; judul = 'Belum cukup'; catatan = 'Varians dan simpangan baku (sampel) butuh minimal 2 data.'; }
      else if (n < 5) { lvl = 0; judul = 'Sangat terbatas'; catatan = 'Kuartil dan outlier belum bermakna di bawah 5 data.'; }
      else if (n < 30) { lvl = 1; judul = 'Cukup, tetap hati-hati'; catatan = `Tambah sekitar ${30 - n} data lagi untuk mencapai pedoman ≥ 30.`; }
      else { lvl = 2; judul = 'Memadai'; catatan = 'Memenuhi pedoman umum minimal 30 data.'; }
      $('rek-n').textContent = 'n = ' + n;
      $('rek-level').textContent = judul;
      $('rek-level').className = 'font-display text-xl font-bold leading-tight ' + LEVEL_TXT[lvl];
      $('rek-level-note').textContent = catatan;
      $('rek-gauge').setAttribute('aria-label', 'Kecukupan data: ' + judul);
      $$('[data-seg]', $('rek-gauge')).forEach((b, i) => {
        b.className = 'block h-1.5 rounded-full transition-colors ' + (i <= lvl ? LEVEL_BAR[lvl] : 'bg-slate-200');
      });

      /* --- Rekomendasi --- */
      const items = [];
      if (n < 2) {
        items.push({ tone: 'info', icon: 'info', title: 'Tambahkan data', text: 'Masukkan minimal 2 angka agar ukuran sebaran dapat dihitung.' });
      } else if (sd === 0) {
        items.push({ tone: 'info', icon: 'info', title: 'Semua nilai sama', text: 'Ukuran sebaran bernilai 0, sehingga outlier dan bentuk sebaran tidak dapat dinilai.' });
      } else {
        const sk = 3 * (mean - median) / sd; // koefisien kemiringan Pearson (indikasi kasar)
        if (Math.abs(sk) < .5) items.push({ tone: 'ok', icon: 'scales', title: 'Sebaran relatif simetris', text: 'Mean dan median berdekatan, sehingga mean cocok dipakai sebagai ukuran pemusatan.' });
        else if (sk > 0) items.push({ tone: 'info', icon: 'trend-up', title: 'Condong ke kanan', text: 'Mean berada di atas median karena ada nilai-nilai besar yang menarik rata-rata ke atas. Median lebih mewakili nilai tipikal.' });
        else items.push({ tone: 'info', icon: 'trend-down', title: 'Condong ke kiri', text: 'Mean berada di bawah median karena ada nilai-nilai kecil yang menarik rata-rata ke bawah. Median lebih mewakili nilai tipikal.' });

        if (n >= 4) {
          const k = h.outlier.length; // sama persis dengan kartu "Deteksi outlier" (metode kuartil yang dipilih)
          if (k > 0) items.push({ tone: 'warn', icon: 'warning', title: k + ' outlier terdeteksi', text: 'Periksa kemungkinan salah ketik atau salah ukur. Jika nilainya valid, tampilkan median dan IQR di samping mean dan SD, dan jangan membuang data tanpa alasan.' });
          else items.push({ tone: 'ok', icon: 'check-circle', title: 'Tidak ada outlier', text: 'Tidak ada nilai di luar pagar Tukey, sehingga mean dan simpangan baku tidak terdistorsi nilai ekstrem.' });
        }

        if (mean !== 0) { // koefisien variasi memakai |mean| agar tetap bermakna untuk data bernilai negatif
          const cv = sd / Math.abs(mean) * 100;
          if (cv < 15) items.push({ tone: 'ok', icon: 'arrows-out-line-horizontal', title: 'Keragaman rendah', text: `Koefisien variasi sekitar ${fmt1(cv)}%: nilai-nilai relatif seragam.` });
          else if (cv <= 30) items.push({ tone: 'info', icon: 'arrows-out-line-horizontal', title: 'Keragaman sedang', text: `Koefisien variasi sekitar ${fmt1(cv)}%: sebaran data berada pada tingkat menengah.` });
          else items.push({ tone: 'warn', icon: 'arrows-out-line-horizontal', title: 'Keragaman tinggi', text: `Koefisien variasi sekitar ${fmt1(cv)}%: data sangat beragam, sehingga mean saja kurang cukup mewakili.` });
        }
        if (populasi) items.push({ tone: 'info', icon: 'info', title: 'Memakai pembagi n (populasi)', text: 'Pilih ini hanya jika data mencakup seluruh populasi. Untuk data sampel, gunakan Sampel (n − 1).' });
      }
      $('rek-list').innerHTML = items.map((it) => `
                    <li class="flex items-start gap-3">
                        <span class="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ring-1 ring-inset ${TONE[it.tone]}"><i class="ph ph-${it.icon} text-[15px]" aria-hidden="true"></i></span>
                        <p class="text-sm leading-relaxed text-slate-600"><strong class="font-semibold text-on-surface">${it.title}.</strong> ${it.text}</p>
                    </li>`).join('');
      rek.hidden = false;
    }
    HasilBus.langgan(render);
  }

  /* =====================================================================
     BAGIAN 4b — PETA PAGAR TUKEY + UJI NILAI (membaca hasil dari HasilBus)
     ===================================================================== */
  function initPeta() {
    const kartu = $('card-outlier');
    if (!kartu) return;
    const ov = document.createElement('div');
    ov.className = 'ov';
    ov.hidden = true;
    ov.innerHTML = '<div class="ov-head"><span class="ov-t"><i class="ph ph-ruler" aria-hidden="true"></i>Peta pagar Tukey</span>' +
      '<label class="ov-test"><span>Uji nilai</span><input id="uji-nilai" type="text" inputmode="decimal" autocomplete="off" placeholder="mis. 120" aria-describedby="uji-hasil"><b id="uji-hasil" aria-live="polite"></b></label></div>' +
      '<div class="ov-track" id="ov-track"></div><div class="ov-axis" id="ov-axis"></div>' +
      '<p class="ov-leg"><span><i></i>Dalam pagar</span><span><i class="o"></i>Outlier</span><span><i class="z"></i>Zona aman</span><span id="ov-note"></span></p>';
    kartu.append(ov);
    let M = null;

    function ujiNilai() {
      const mk = $('ov-mark'), hasilUji = $('uji-hasil'), raw = $('uji-nilai').value.trim();
      if (!mk) return;
      const v = M && raw ? Statistik.bacaManual(raw).angka[0] : undefined;
      if (v === undefined) { mk.hidden = true; hasilUji.textContent = raw ? 'Bukan angka' : ''; hasilUji.className = ''; return; }
      const luar = v < M.fl ? 'Outlier bawah' : v > M.fh ? 'Outlier atas' : 'Normal';
      hasilUji.textContent = luar;
      hasilUji.className = luar === 'Normal' ? 'v-ok' : 'v-bad';
      mk.hidden = false;
      mk.dataset.s = luar === 'Normal' ? 'ok' : 'bad';
      mk.style.left = Math.min(100, Math.max(0, M.P(v))) + '%';
    }

    function gambarPeta(h) {
      if (!h || h.n < 2) { ov.hidden = true; M = null; return; }
      let lo = Math.min(h.min, h.pagarBawah), hi = Math.max(h.max, h.pagarAtas);
      if (hi === lo) { lo -= 1; hi += 1; }
      const pad = (hi - lo) * 0.05;
      lo -= pad; hi += pad;
      const P = (v) => (v - lo) / (hi - lo) * 100, f = (x) => Statistik.formatAngka(x, 2);
      M = { P, fl: h.pagarBawah, fh: h.pagarAtas };
      const a = P(h.pagarBawah), b = P(h.pagarAtas);
      const langkah = Math.max(1, Math.ceil(h.terurut.length / 120));
      const titik = h.terurut.filter((v, i) => i % langkah === 0 || v < h.pagarBawah || v > h.pagarAtas);
      const dots = titik.map((v, i) => {
        const o = v < h.pagarBawah || v > h.pagarAtas, x = P(v);
        return '<i class="od' + (o ? ' out' : '') + (x < 12 ? ' e-l' : x > 88 ? ' e-r' : '') + '"' + (o ? ' tabindex="0"' : '') +
          ' style="--x:' + x + ';--y:' + (22 + ((i * 7919) % 100) * 0.56) + ';--i:' + i + '" data-tip="' + (o ? 'Outlier ' : 'Data ') + f(v) + '"></i>';
      }).join('');
      $('ov-track').innerHTML = '<i class="oz lo" style="left:0;width:' + a + '%"></i><i class="oz ok" style="left:' + a + '%;width:' + (b - a) + '%"></i>' +
        '<i class="oz hi" style="left:' + b + '%;width:' + (100 - b) + '%"></i><i class="of" style="left:' + a + '%"></i><i class="of" style="left:' + b + '%"></i>' +
        dots + '<i class="om" id="ov-mark" hidden></i>';
      $('ov-axis').innerHTML = '<span style="left:max(110px,' + a + '%)">Pagar bawah <b>' + f(h.pagarBawah) + '</b></span>' +
        '<span class="r" style="left:min(' + b + '%,calc(100% - 110px))">Pagar atas <b>' + f(h.pagarAtas) + '</b></span>';
      $('ov-note').textContent = langkah > 1 ? '· menampilkan ' + titik.length + ' dari ' + h.n + ' titik' : '';
      ov.hidden = false;
      ujiNilai();
    }
    $('uji-nilai').addEventListener('input', ujiNilai);
    HasilBus.langgan(gambarPeta);
  }

  /* =====================================================================
     BAGIAN 4d — LANGKAH PENYELESAIAN MATEMATIS (membaca hasil dari HasilBus)
     ===================================================================== */
  function initLangkah() {
    const anchor = $('card-visualisasi');
    if (!anchor || $('langkah-area')) return;

    const S = Statistik;
    const f = (x, d = 4) => S.formatAngka(x, d);
    const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const SUB = '₀₁₂₃₄₅₆₇₈₉';
    const xi = (i) => 'x' + String(i).split('').map((c) => SUB[+c]).join('');
    const METODE = { linear: 'Interpolasi linear (Excel)', halves: 'Median dua belahan', letak: 'Letak i(n + 1) / 4' };
    const KEL = [['all', 'Semua'], ['pusat', 'Pemusatan'], ['sebaran', 'Sebaran'], ['posisi', 'Posisi & outlier']];
    const TAG = { f: 'Rumus', p: 'Hitung', r: 'Hasil' };

    function susun(h) {
      const s = h.terurut, n = h.n, sampel = h.jenis === 'sample', m = Math.floor(n / 2);
      const p = (v) => (v < 0 ? '(' + f(v) + ')' : f(v));
      const deret = (a, sep = ' + ', depan = 3) => (a.length <= depan + 2 ? a.map(p).join(sep)
        : a.slice(0, depan).map(p).join(sep) + sep + '…' + sep + p(a[a.length - 1]));
      const items = [];
      const add = (no, g, nama, notasi, nilai, baris) => items.push({ no, g, nama, notasi, nilai, baris });

      /* Pemusatan */
      add(1, 'pusat', 'Jumlah data', 'n', f(n, 0), [['f', 'n = banyaknya data valid'], ['r', 'n = ' + f(n, 0)]]);
      add(2, 'pusat', 'Total nilai', 'Σx', f(h.jumlah), [['f', 'Σx = x₁ + x₂ + … + xₙ'], ['p', '= ' + deret(s)], ['r', '= ' + f(h.jumlah)]]);
      add(3, 'pusat', 'Mean (rata-rata)', 'x̄', f(h.mean), [['f', 'x̄ = Σx / n'], ['p', '= ' + f(h.jumlah) + ' / ' + f(n, 0)], ['r', '= ' + f(h.mean)]]);
      add(4, 'pusat', 'Median', 'Me', f(h.median), [
        ['p', 'Data terurut: ' + deret(s, ', ')],
        ...(n % 2
          ? [['f', 'n = ' + n + ' (ganjil) → Me = data ke-(n + 1)/2 = ' + xi(m + 1)], ['r', '= ' + f(h.median)]]
          : [['f', 'n = ' + n + ' (genap) → Me = (data ke-n/2 + data ke-(n/2 + 1)) / 2'],
          ['p', '= (' + xi(m) + ' + ' + xi(m + 1) + ') / 2'], ['p', '= (' + f(s[m - 1]) + ' + ' + f(s[m]) + ') / 2'], ['r', '= ' + f(h.median)]])]);
      const md = h.modus;
      add(5, 'pusat', 'Modus', 'Mo', md.ada ? md.nilai.slice(0, 3).map((x) => f(x)).join(', ') : 'Tidak ada',
        md.ada
          ? [['p', 'Frekuensi tertinggi = ' + md.frekuensi + '× (muncul pada ' + md.banyak + ' nilai)'],
          ['r', 'Mo = ' + md.nilai.slice(0, 8).map((x) => f(x)).join(', ') + (md.banyak > 8 ? ', …' : '')]]
          : [['p', 'Tidak ada nilai yang frekuensinya lebih tinggi dari yang lain'], ['r', 'Tidak ada modus']]);

      /* Sebaran */
      add(6, 'sebaran', 'Nilai minimum', 'min', f(h.min), [['f', 'min = x₁ (nilai terkecil pada data terurut)'], ['r', '= ' + f(h.min)]]);
      add(7, 'sebaran', 'Nilai maksimum', 'max', f(h.max), [['f', 'max = ' + xi(n) + ' (nilai terbesar pada data terurut)'], ['r', '= ' + f(h.max)]]);
      add(8, 'sebaran', 'Range (jangkauan)', 'R', f(h.range), [['f', 'R = max − min'], ['p', '= ' + f(h.max) + ' − ' + p(h.min)], ['r', '= ' + f(h.range)]]);

      const ssd = h.variansPopulasi * n, lbl = sampel ? 'sampel' : 'populasi', sv = sampel ? 's²' : 'σ²', ss = sampel ? 's' : 'σ';
      const suku = (x) => '(' + f(x) + ' − ' + f(h.mean) + ')²', kuad = (x) => f((x - h.mean) ** 2);
      const daftar = (g) => (s.length <= 5 ? s.map(g).join(' + ') : s.slice(0, 2).map(g).join(' + ') + ' + … + ' + g(s[s.length - 1]));
      add(9, 'sebaran', 'Varians (' + lbl + ')', sv, h.varians === null ? 'n/a' : f(h.varians), [
        ['f', sampel ? 's² = Σ(x − x̄)² / (n − 1)' : 'σ² = Σ(x − x̄)² / n'],
        ['p', 'x̄ = ' + f(h.mean)], ['p', 'Σ(x − x̄)² = ' + daftar(suku)], ['p', '= ' + daftar(kuad)], ['p', '= ' + f(ssd)],
        ...(h.varians === null
          ? [['r', 'Tidak terdefinisi: n − 1 = 0 (hanya 1 data)']]
          : [['p', sv + ' = ' + f(ssd) + ' / ' + (sampel ? '(' + n + ' − 1)' : n)], ['r', '= ' + f(h.varians)]])]);
      add(10, 'sebaran', 'Standar deviasi (' + lbl + ')', ss, h.sd === null ? 'n/a' : f(h.sd),
        h.sd === null
          ? [['f', ss + ' = √' + sv], ['r', 'Tidak terdefinisi: varians sampel butuh minimal 2 data']]
          : [['f', ss + ' = √' + sv], ['p', '= √' + f(h.varians)], ['r', '= ' + f(h.sd)]]);

      /* Posisi & outlier */
      function kuartilL(pp, nama, val) {
        const tp = pp === 0.25 ? '1' : '3', out = [];
        if (n === 1) return [['r', nama + ' = x₁ = ' + f(val) + ' (hanya 1 data)']];
        if (h.metodeKuartil === 'halves') {
          const bawah = pp < 0.5, off = bawah ? 0 : (n % 2 ? m + 1 : m), len = bawah ? m : n - off;
          out.push(['f', 'Median dua belahan: ' + nama + ' = median belahan ' + (bawah ? 'bawah' : 'atas')],
            ['p', 'Belahan ' + (bawah ? 'bawah' : 'atas') + ' = ' + xi(off + 1) + ' … ' + xi(off + len) + ' (' + len + ' data' + (n % 2 ? '; median ' + xi(m + 1) + ' tidak ikut' : '') + ')']);
          if (len % 2) out.push(['p', nama + ' = ' + xi(off + (len + 1) / 2)]);
          else { const a = off + len / 2; out.push(['p', nama + ' = (' + xi(a) + ' + ' + xi(a + 1) + ') / 2 = (' + f(s[a - 1]) + ' + ' + f(s[a]) + ') / 2']); }
        } else if (h.metodeKuartil === 'letak') {
          const pos = pp * (n + 1);
          out.push(['f', 'Metode letak: posisi = i(n + 1) / 4, i = ' + tp], ['p', 'posisi = ' + tp + ' × (' + n + ' + 1) / 4 = ' + f(pos)]);
          if (pos <= 1) out.push(['p', 'posisi ≤ 1 → ' + nama + ' = x₁']);
          else if (pos >= n) out.push(['p', 'posisi ≥ n → ' + nama + ' = ' + xi(n)]);
          else {
            const lo = Math.floor(pos), fr = pos - lo;
            if (!fr) out.push(['p', 'posisi tepat di ' + xi(lo)]);
            else out.push(['p', 'terletak antara ' + xi(lo) + ' = ' + f(s[lo - 1]) + ' dan ' + xi(lo + 1) + ' = ' + f(s[lo])],
              ['p', nama + ' = ' + xi(lo) + ' + ' + f(fr) + ' × (' + xi(lo + 1) + ' − ' + xi(lo) + ')'],
              ['p', '= ' + f(s[lo - 1]) + ' + ' + f(fr) + ' × (' + f(s[lo]) + ' − ' + f(s[lo - 1]) + ')']);
          }
        } else {
          const pos = (n - 1) * pp, lo = Math.floor(pos), fr = pos - lo;
          out.push(['f', 'Interpolasi linear (Excel): posisi = (n − 1) × p + 1'], ['p', 'posisi = (' + n + ' − 1) × ' + f(pp) + ' + 1 = ' + f(pos + 1)]);
          if (!fr || lo + 1 >= n) out.push(['p', 'posisi tepat di ' + xi(lo + 1)]);
          else out.push(['p', 'terletak antara ' + xi(lo + 1) + ' = ' + f(s[lo]) + ' dan ' + xi(lo + 2) + ' = ' + f(s[lo + 1])],
            ['p', nama + ' = ' + xi(lo + 1) + ' + ' + f(fr) + ' × (' + xi(lo + 2) + ' − ' + xi(lo + 1) + ')'],
            ['p', '= ' + f(s[lo]) + ' + ' + f(fr) + ' × (' + f(s[lo + 1]) + ' − ' + f(s[lo]) + ')']);
        }
        out.push(['r', nama + ' = ' + f(val)]);
        return out;
      }
      add(11, 'posisi', 'Kuartil 1', 'Q1', f(h.q1), kuartilL(0.25, 'Q1', h.q1));
      add(12, 'posisi', 'Kuartil 3', 'Q3', f(h.q3), kuartilL(0.75, 'Q3', h.q3));
      add(13, 'posisi', 'Interquartile range', 'IQR', f(h.iqr), [['f', 'IQR = Q3 − Q1'], ['p', '= ' + f(h.q3) + ' − ' + p(h.q1)], ['r', '= ' + f(h.iqr)]]);
      add(14, 'posisi', 'Deteksi outlier (Tukey)', '1,5 × IQR', h.outlier.length ? h.outlier.length + ' outlier' : 'Tidak ada', [
        ['f', 'Pagar bawah = Q1 − 1,5 × IQR'], ['p', '= ' + f(h.q1) + ' − 1,5 × ' + f(h.iqr)], ['r', '= ' + f(h.pagarBawah)],
        ['f', 'Pagar atas = Q3 + 1,5 × IQR'], ['p', '= ' + f(h.q3) + ' + 1,5 × ' + f(h.iqr)], ['r', '= ' + f(h.pagarAtas)],
        ['f', 'Outlier jika x < ' + f(h.pagarBawah) + ' atau x > ' + f(h.pagarAtas)],
        h.outlier.length
          ? ['r', 'Outlier: ' + h.outlier.slice(0, 10).map((x) => f(x)).join(', ') + (h.outlier.length > 10 ? ', …' : '') + ' (' + h.outlier.length + ' nilai di luar pagar)']
          : ['r', 'Nilai terkecil ' + f(h.min) + ' dan terbesar ' + f(h.max) + ' berada di dalam pagar → tidak ada outlier']]);

      const urut = s.length <= 40 ? s.map((x) => f(x)).join(', ') : s.slice(0, 20).map((x) => f(x)).join(', ') + ', …, ' + s.slice(-5).map((x) => f(x)).join(', ');
      return { items, n, prep: { data: urut, basis: sampel ? 'Sampel (n − 1)' : 'Populasi (n)', metode: METODE[h.metodeKuartil] || METODE.linear } };
    }

    function teksLengkap(m) {
      const o = ['Langkah penyelesaian matematis: Statistik Deskriptif', '', 'Data terurut (n = ' + m.n + '): ' + m.prep.data,
        'Basis varians & SD: ' + m.prep.basis, 'Metode kuartil: ' + m.prep.metode, ''];
      m.items.forEach((it) => { o.push(it.no + '. ' + it.nama + ' (' + it.notasi + ')'); it.baris.forEach((b) => o.push('   ' + b[1])); });
      return o.join('\n');
    }

    const sec = document.createElement('section');
    sec.id = 'langkah-area';
    sec.className = 'panel p-5 sm:p-6';
    sec.setAttribute('aria-labelledby', 'langkah-judul');
    sec.innerHTML = `<div class="lk">
      <div class="lk-head">
        <div class="flex items-center gap-3">
          <span class="ico-badge"><i class="ph ph-function" aria-hidden="true"></i></span>
          <div><h2 id="langkah-judul" class="font-display text-lg font-bold">Langkah penyelesaian matematis</h2>
            <p class="text-xs text-slate-500">Rumus, substitusi angka, dan hasil tiap ukuran dari data Anda</p></div>
        </div>
        <div class="lk-actions">
          <button id="lk-toggle" type="button" class="btn btn-sm" disabled><i class="ph ph-arrows-in-line-vertical text-[13px]" aria-hidden="true"></i><span>Tutup semua</span></button>
          <button id="lk-copy" type="button" class="btn btn-sm btn-tint" disabled><i class="ph ph-copy text-[13px]" aria-hidden="true"></i><span>Salin langkah</span></button>
        </div>
      </div>
      <div class="vz-tabs lk-tabs" role="tablist" aria-label="Kelompok ukuran"><span class="vz-ind"></span>${KEL.map(([k, l], i) =>
      `<button type="button" class="vz-tab" role="tab" data-f="${k}" aria-selected="${i === 0}">${esc(l)}</button>`).join('')}</div>
      <div id="lk-prep" class="lk-prep" hidden></div>
      <div id="lk-list" class="lk-list" data-f="all" aria-live="polite"></div>
    </div>`;
    anchor.before(sec);

    const list = $('lk-list'), prep = $('lk-prep'), tabs = $$('.vz-tab', sec), ind = sec.querySelector('.vz-ind');
    const btnToggle = $('lk-toggle'), btnCopy = $('lk-copy');
    let model = null, filter = 'all', terbuka = null;

    const kosong = () => {
      model = null;
      sec.dataset.state = 'empty';
      prep.hidden = true;
      btnToggle.disabled = btnCopy.disabled = true;
      list.innerHTML = '<div class="vz-empty lk-empty"><i class="ph ph-function" aria-hidden="true"></i><p>Masukkan data lalu tekan <strong>Proses &amp; hitung statistik</strong> untuk melihat rumus dan langkah penyelesaian tiap ukuran.</p></div>';
    };
    const tampak = () => $$('.lk-item', list).filter((e) => filter === 'all' || e.dataset.g === filter);
    const labelToggle = () => {
      const semua = tampak().length > 0 && tampak().every((e) => e.dataset.open === 'true');
      btnToggle.querySelector('span').textContent = semua ? 'Tutup semua' : 'Buka semua';
      btnToggle.querySelector('i').className = 'ph text-[13px] ' + (semua ? 'ph-arrows-in-line-vertical' : 'ph-arrows-out-line-vertical');
    };
    const setBuka = (el, buka) => {
      el.dataset.open = String(buka);
      el.querySelector('.lk-sum').setAttribute('aria-expanded', String(buka));
      el.querySelector('.lk-panel').inert = !buka;
      if (buka) terbuka.add(+el.dataset.no); else terbuka.delete(+el.dataset.no);
    };

    function render(h) {
      if (!h) return kosong();
      model = susun(h);
      sec.dataset.state = 'ready';
      if (!terbuka) terbuka = new Set(model.items.map((it) => it.no));
      prep.innerHTML = '<div><b>Data terurut</b> (n = ' + model.n + '): ' + esc(model.prep.data) + '</div><div><b>Basis varians &amp; SD:</b> ' + esc(model.prep.basis) +
        ' &nbsp;·&nbsp; <b>Metode kuartil:</b> ' + esc(model.prep.metode) + '</div>';
      prep.hidden = false;
      list.innerHTML = model.items.map((it, i) => {
        const buka = terbuka.has(it.no);
        const rows = it.baris.map((b, j) => `<div class="lk-row ${b[0]}" style="--r:${j}"><span class="lk-tag">${j && it.baris[j - 1][0] === b[0] ? '' : TAG[b[0]]}</span><code>${esc(b[1])}</code></div>`).join('');
        return `<div class="lk-item" data-g="${it.g}" data-no="${it.no}" data-open="${buka}" style="--i:${i}">
          <button type="button" class="lk-sum" aria-expanded="${buka}" aria-controls="lk-p${it.no}">
            <span class="lk-no">${it.no}</span><span class="lk-name">${esc(it.nama)}<em>${esc(it.notasi)}</em></span><b class="lk-val">${esc(it.nilai)}</b><i class="ph ph-caret-down lk-caret" aria-hidden="true"></i></button>
          <div class="lk-panel" id="lk-p${it.no}"${buka ? '' : ' inert'}><div class="lk-inner"><div class="lk-code">${rows}</div></div></div></div>`;
      }).join('');
      btnToggle.disabled = btnCopy.disabled = false;
      labelToggle();
    }

    const letakInd = () => {
      const on = tabs.find((b) => b.getAttribute('aria-selected') === 'true');
      if (!on || !on.offsetWidth) return;
      ind.style.width = on.offsetWidth + 'px';
      ind.style.transform = 'translateX(' + on.offsetLeft + 'px)';
    };
    const pilih = (k) => {
      filter = k;
      list.dataset.f = k;
      tabs.forEach((b) => b.setAttribute('aria-selected', String(b.dataset.f === k)));
      letakInd();
      if (!KURANGI) tampak().forEach((e, i) => { e.style.setProperty('--n', i); ulang(e, 'lk-pop'); });
      labelToggle();
    };
    tabs.forEach((b, i) => {
      b.addEventListener('click', () => pilih(b.dataset.f));
      b.addEventListener('keydown', (e) => {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        const t = tabs[(i + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length];
        t.focus();
        t.click();
      });
    });
    new ResizeObserver(letakInd).observe(sec);
    if (document.fonts) document.fonts.ready.then(letakInd);
    letakInd();

    list.addEventListener('click', (e) => {
      const sum = e.target.closest('.lk-sum');
      if (!sum) return;
      const el = sum.parentElement;
      setBuka(el, el.dataset.open !== 'true');
      labelToggle();
    });
    btnToggle.addEventListener('click', () => {
      const buka = !(tampak().length > 0 && tampak().every((e) => e.dataset.open === 'true'));
      tampak().forEach((e) => setBuka(e, buka));
      labelToggle();
    });

    const toast = (pesan) => {
      const t = $('anim-toast');
      if (!t) return;
      const i = document.createElement('i');
      i.className = 'ph ph-check-circle';
      t.replaceChildren(i, document.createTextNode(pesan));
      t.classList.add('on');
      clearTimeout(toast.t);
      toast.t = setTimeout(() => t.classList.remove('on'), 2000);
    };
    const salin = (teks) => (navigator.clipboard && isSecureContext ? navigator.clipboard.writeText(teks) : Promise.reject()).catch(() => {
      const ta = document.createElement('textarea');
      ta.value = teks;
      ta.style.cssText = 'position:fixed;opacity:0';
      document.body.append(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      if (!ok) throw new Error('salin gagal');
    });
    btnCopy.addEventListener('click', () => {
      if (!model) return;
      const span = btnCopy.querySelector('span');
      salin(teksLengkap(model)).then(() => {
        span.textContent = 'Tersalin ✓';
        btnCopy.classList.add('btn-ok');
        toast('Langkah penyelesaian disalin ke papan klip');
        setTimeout(() => { span.textContent = 'Salin langkah'; btnCopy.classList.remove('btn-ok'); }, 1500);
      }, () => { span.textContent = 'Gagal menyalin'; setTimeout(() => { span.textContent = 'Salin langkah'; }, 1500); });
    });

    HasilBus.langgan(render);
  }

  /* =====================================================================
     BAGIAN 3 — KALKULATOR (penghubung ke statistika.html)
     Memegang kendali atas data contoh, lencana outlier, keadaan kosong,
     tombol ekspor, dan visualisasi. Setiap kali hasil berubah, objek
     `hasil` dikirim lewat HasilBus.
     ===================================================================== */
  function initStatistik() {
    const S = Statistik;
    const teks = (id, nilai) => {
      const e = $(id);
      if (e) e.textContent = nilai;
    };

    const NAMA_TOMBOL = 'Proses & hitung statistik';
    const DATA_CONTOH = '68, 72, 75, 80, 82, 82, 85, 88, 90, 92, 95, 98, 100, 78, 84, 88';
    const BATAS_DATA = 100000;
    const BATAS_BERKAS = 5 * 1024 * 1024;
    const ID_KOSONG = [
      'res-n', 'res-sum', 'res-mean', 'res-median', 'kpi-mode', 'res-min', 'res-max',
      'res-range', 'res-var', 'res-sd', 'res-q1', 'res-q3', 'res-iqr',
      'fence-low', 'fence-high', 'outlier-list',
    ];
    const BADGE = {
      dasar: 'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ',
      idle: 'border-slate-200 bg-slate-50 text-slate-600',
      ok: 'border-emerald-200 bg-emerald-50 text-emerald-800',
      bahaya: 'border-red-200 bg-red-50 text-red-800',
    };

    let sumberAktif = 'manual'; // 'manual' | 'csv'
    let tampilan = 'hist'; // 'hist' | 'box' | 'freq'
    let dataCSV = null;
    let hasil = null;
    let kadaluarsa = false;
    let lebarTerakhir = 0;

    /* ---------- Pesan, opsi, dan label ---------- */
    function tampilkanPesan(pesan, jenis) {
      const e = $('alert-area');
      if (!e) return;
      if (!pesan) {
        e.textContent = '';
        e.hidden = true;
        return;
      }
      e.textContent = pesan;
      e.dataset.jenis = jenis || 'info';
      e.hidden = false;
    }

    function jenisData() {
      const r = document.querySelector('input[name="calc-type"]:checked');
      return r ? r.value : 'sample';
    }

    const opsiHitung = () => ({ jenis: jenisData(), kuartil: $('select-kuartil')?.value || 'linear' });

    function perbaruiJumlah() {
      const ta = $('textarea-data');
      if (!ta) return;
      const d = S.bacaManual(ta.value);
      let t = d.angka.length + ' data terbaca';
      if (d.diabaikan) t += ' (' + d.diabaikan + ' non-angka diabaikan)';
      teks('info-count', t);
    }

    function perbaruiLabel() {
      const sampel = jenisData() === 'sample';
      teks('lbl-var', sampel ? 'sampel' : 'populasi');
      teks('lbl-sd', sampel ? 'sampel' : 'populasi');
      teks('sym-var', sampel ? 's²' : 'σ²');
      teks('sym-sd', sampel ? 's' : 'σ');
    }

    function setBadge(isi, jenis) {
      const e = $('outlier-badge');
      if (!e) return;
      e.textContent = isi;
      e.className = BADGE.dasar + BADGE[jenis];
    }

    /* Satu-satunya penentu keadaan kosong/terisi: tombol salin & ekspor + atribut data-state
       (dipakai CSS untuk menyamarkan angka kosong dan oleh animasi kaskade) */
    function setTombolHasil(aktif) {
      ['btn-copy-table', 'btn-export-csv'].forEach((id) => {
        const e = $(id);
        if (e) e.disabled = !aktif;
      });
      const area = $('hasil-area');
      if (area) area.dataset.state = aktif ? 'ready' : 'empty';
    }

    const ringkas = (arr, maks) =>
      arr.slice(0, maks).map((x) => S.formatAngka(x)).join(', ') +
      (arr.length > maks ? ' … +' + (arr.length - maks) + ' lainnya' : '');

    /* ---------- Tabel & kartu hasil ---------- */
    function susunBaris(h) {
      const f = S.formatAngka;
      const sampel = h.jenis === 'sample';
      const label = sampel ? 'sampel' : 'populasi';
      const tidakAda = 'Tidak terdefinisi (n = 1)';
      const teksModus = h.modus.ada
        ? ringkas(h.modus.nilai, 5) + ' (muncul ' + h.modus.frekuensi + '×)'
        : 'Tidak ada modus';
      const teksOutlier = h.outlier.length
        ? 'Ada ' + h.outlier.length + ' outlier: ' + ringkas(h.outlier, 10)
        : 'Tidak ada outlier';

      return [
        { id: 'res-n', no: 1, nama: 'Jumlah data (n)', notasi: 'n', nilai: f(h.n) },
        { id: 'res-sum', no: 2, nama: 'Total nilai (Σx)', notasi: 'Σx', nilai: f(h.jumlah) },
        { id: 'res-mean', no: 3, nama: 'Mean (rata-rata)', notasi: 'x̄', nilai: f(h.mean) },
        { id: 'res-median', no: 4, nama: 'Median', notasi: 'Me', nilai: f(h.median) },
        { id: 'res-mode', no: 5, nama: 'Modus', notasi: 'Mo', nilai: teksModus },
        { id: 'res-min', no: 6, nama: 'Nilai minimum', notasi: 'min', nilai: f(h.min) },
        { id: 'res-max', no: 7, nama: 'Nilai maksimum', notasi: 'max', nilai: f(h.max) },
        { id: 'res-range', no: 8, nama: 'Range (jangkauan)', notasi: 'R', nilai: f(h.range) },
        { id: 'res-var', no: 9, nama: 'Varians (' + label + ')', notasi: sampel ? 's²' : 'σ²', nilai: h.varians === null ? tidakAda : f(h.varians) },
        { id: 'res-sd', no: 10, nama: 'Standar deviasi (' + label + ')', notasi: sampel ? 's' : 'σ', nilai: h.sd === null ? tidakAda : f(h.sd) },
        { id: 'res-q1', no: 11, nama: 'Kuartil 1 (Q1)', notasi: 'Q1', nilai: f(h.q1) },
        { id: 'res-q3', no: 12, nama: 'Kuartil 3 (Q3)', notasi: 'Q3', nilai: f(h.q3) },
        { id: 'res-iqr', no: 13, nama: 'Interquartile Range (IQR)', notasi: 'IQR', nilai: f(h.iqr) },
        { id: 'res-outlier', no: 14, nama: 'Deteksi outlier', notasi: '1,5×IQR', nilai: teksOutlier },
      ];
    }

    function tampilkanHasil() {
      const f = S.formatAngka;
      // Elemen yang tidak ada di HTML (mis. res-mode, res-outlier) otomatis dilewati oleh teks()
      susunBaris(hasil).forEach((b) => teks(b.id, b.nilai));
      if (hasil.varians === null) { teks('res-var', 'n/a'); teks('res-sd', 'n/a'); } // kartu ringkas; ekspor memakai teks lengkap

      const m = hasil.modus;
      teks('kpi-mode', m.ada ? m.nilai.slice(0, 3).map((x) => f(x)).join(', ') : 'Tidak ada');
      teks('kpi-mode-sub', m.ada
        ? 'muncul ' + m.frekuensi + '×' + (m.banyak > 3 ? ' · +' + (m.banyak - 3) + ' lainnya' : '')
        : 'Semua nilai muncul sama banyak');

      teks('fence-low', f(hasil.pagarBawah));
      teks('fence-high', f(hasil.pagarAtas));

      const outEl = $('outlier-list');
      if (outEl) {
        if (hasil.outlier.length) {
          outEl.textContent = ringkas(hasil.outlier, 10) + ' (' + hasil.outlier.length + ' nilai)';
          outEl.classList.add('text-error');
          setBadge(hasil.outlier.length + ' outlier terdeteksi', 'bahaya');
        } else {
          outEl.textContent = 'Tidak ada outlier terdeteksi';
          outEl.classList.remove('text-error');
          setBadge('Normal · bebas outlier', 'ok');
        }
      }
      perbaruiLabel();
    }

    function kosongkanHasil() {
      ID_KOSONG.forEach((id) => teks(id, '–'));
      teks('kpi-mode-sub', 'Nilai frekuensi terbanyak');
      $('outlier-list')?.classList.remove('text-error');
      setBadge('Menunggu data', 'idle');
      perbaruiLabel();
    }

    /* =================================================================
      VISUALISASI INTERAKTIF: histogram, boxplot, tabel frekuensi
      Membaca langsung dari `hasil` (tanpa membaca ulang DOM). Kerangka
      statisnya ada di statistika.html (#card-visualisasi > .vz) dan
      gayanya di css/statistika.css. Nama gambarGrafik() dan
      renderTabelFrekuensi() dipertahankan agar hitung(), reset(), dan
      inisialisasi tidak berubah.
      ================================================================= */
    const fmt = (x, d = 2) => S.formatAngka(x, d);

    const KONFIG_CHIP = {
      hist: [['curve', 'Kurva frekuensi', '#0f766e'], ['mean', 'Mean', '#f59e0b'], ['median', 'Median', '#4f46e5']],
      box: [['pts', 'Titik data', '#14b8a6'], ['fence', 'Pagar Tukey', '#94a3b8']],
      freq: [],
    };
    const rowTip = (l, v, d) => '<div><span>' + l + '</span><span>' + (typeof v === 'number' ? fmt(v, d) : v) + '</span></div>';
    const tipHtml = (t, ...r) => '<b>' + t + '</b>' + r.join('');
    const kurvaPath = (p, yMax) => p.reduce((d, c, i) => {
      if (!i) return 'M' + c[0] + ',' + c[1];
      const a = p[i - 2] || p[i - 1], b = p[i - 1], e = p[i + 1] || c;
      const y1 = Math.min(yMax, b[1] + (c[1] - a[1]) / 6);
      const y2 = Math.min(yMax, c[1] - (e[1] - b[1]) / 6);
      return d + 'C' + (b[0] + (c[0] - a[0]) / 6) + ',' + y1 + ' ' +
        (c[0] - (e[0] - b[0]) / 6) + ',' + y2 + ' ' + c[0] + ',' + c[1];
    }, '');
    const jalurBatang = (x, y, w, h, r) => {
      r = Math.min(r, w / 2, h);
      return 'M' + x + ',' + (y + h) + 'V' + (y + r) + 'Q' + x + ',' + y + ' ' + (x + r) + ',' + y + 'H' + (x + w - r) +
        'Q' + (x + w) + ',' + y + ' ' + (x + w) + ',' + (y + r) + 'V' + (y + h) + 'Z';
    };
    // Langkah sumbu frekuensi: 1, 2, 5, 10, 20, 50, ... agar tak lebih dari ±5 garis, berapa pun frekuensi tertingginya
    const langkahFrekuensi = (fmax) => {
      for (let p = 1; ; p *= 10) {
        for (const m of [1, 2, 5]) if (fmax / (m * p) <= 5) return m * p;
      }
    };

    /* ---------- Kerangka UI (sudah ada di HTML) ---------- */
    const ui = $('card-visualisasi').querySelector('.vz');
    const vq = (s) => ui.querySelector(s);
    const tabViz = $$('.vz-tab', ui);
    const indViz = vq('.vz-ind'), kpiViz = vq('.vz-kpis'), stageViz = vq('.vz-stage'), chipViz = vq('.vz-chips'),
      bodyViz = vq('.vz-body'), tipViz = vq('.vz-tip'), noteViz = vq('.vz-note');
    const lapisanMati = new Set();
    let reg = {}, tipK = '', perluNaik = false, timerUkuran = 0;

    /* ---------- Tooltip & sorotan ---------- */
    function sorot(b) {
      ui.querySelectorAll('.hot').forEach((e) => e.classList.remove('hot'));
      const els = b === null || b === undefined ? [] : ui.querySelectorAll('[data-b="' + b + '"]');
      els.forEach((e) => e.classList.add('hot'));
      stageViz.classList.toggle('hl', els.length > 0);
    }
    function tipSembunyi() { tipViz.classList.remove('on'); tipK = ''; sorot(null); }
    function tipTampil(el, x, y) {
      const k = el.dataset.k, r = reg[k];
      if (!r) return;
      if (k !== tipK) { tipK = k; tipViz.innerHTML = r.html; sorot(r.b !== null && r.b !== undefined ? r.b : k); }
      tipViz.classList.add('on');
      const s = stageViz.getBoundingClientRect();
      let tx = x - s.left + 14, ty = y - s.top - tipViz.offsetHeight - 14;
      tx = Math.max(8, Math.min(tx, s.width - tipViz.offsetWidth - 8));
      if (ty < 8) ty = y - s.top + 20;
      tipViz.style.left = tx + 'px';
      tipViz.style.top = ty + 'px';
    }
    const sasaran = (t) => t.closest && t.closest('[data-k]');
    stageViz.addEventListener('pointermove', (e) => { const h = sasaran(e.target); if (h) tipTampil(h, e.clientX, e.clientY); else tipSembunyi(); });
    stageViz.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse') return;
      const h = sasaran(e.target);
      if (h) tipTampil(h, e.clientX, e.clientY); else tipSembunyi();
    });
    stageViz.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') tipSembunyi(); });
    stageViz.addEventListener('focusin', (e) => {
      const h = sasaran(e.target);
      if (h) { const r = h.getBoundingClientRect(); tipTampil(h, r.left + r.width / 2, r.top + 10); }
    });
    stageViz.addEventListener('focusout', tipSembunyi);
    document.addEventListener('pointerdown', (e) => { if (!stageViz.contains(e.target)) tipSembunyi(); });

    /* ---------- Animasi dimulai saat grafik terlihat ---------- */
    function hitungNaik(el) {
      const v = +el.dataset.v, d = +el.dataset.d, t0 = performance.now();
      const langkah = (t) => {
        const p = Math.min(1, (t - t0) / 900);
        el.textContent = fmt(v * (1 - Math.pow(1 - p, 3)), d);
        if (p < 1) requestAnimationFrame(langkah);
      };
      requestAnimationFrame(langkah);
    }
    const pengamat = new IntersectionObserver((es) => {
      if (!es.some((e) => e.isIntersecting)) return;
      pengamat.unobserve(stageViz);
      stageViz.classList.remove('vz-wait');
      if (perluNaik) { perluNaik = false; kpiViz.querySelectorAll('[data-v]').forEach(hitungNaik); }
    }, { threshold: 0.25 });

    const dim = () => {
      const w = Math.max(300, stageViz.clientWidth), mob = w < 540;
      return { w, mob, h: mob ? 300 : 360, m: { t: 34, r: mob ? 16 : 28, b: 50, l: mob ? 42 : 54 } };
    };

    /* ---------- Histogram ---------- */
    function svgHistogram(s, B, mi) {
      const { w, h, m } = dim(), F = B.f, E = B.e, k = F.length, n = s.n, fmax = Math.max(...F);
      const stepY = langkahFrekuensi(fmax);
      const top = Math.ceil(fmax / stepY) * stepY || stepY;
      const X = (v) => m.l + (v - E[0]) / (E[k] - E[0]) * (w - m.l - m.r), Y = (v) => h - m.b - v / top * (h - m.t - m.b), y0 = Y(0);
      const lompat = Math.ceil(46 / ((w - m.l - m.r) / k));
      let o = `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Histogram dengan ${k} kelas interval, frekuensi tertinggi ${fmax}"><defs>
        <linearGradient id="vzg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#19b3a3"/><stop offset="1" stop-color="#00796f"/></linearGradient>
        <linearGradient id="vzg2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0d9488"/><stop offset="1" stop-color="#00544d"/></linearGradient>
        <linearGradient id="vza" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0f766e" stop-opacity=".22"/><stop offset="1" stop-color="#0f766e" stop-opacity="0"/></linearGradient></defs>`;
      for (let v = 0; v <= top; v += stepY) {
        o += `<line x1="${m.l}" x2="${w - m.r}" y1="${Y(v)}" y2="${Y(v)}" stroke="${v ? '#d5e2df' : '#94a3b8'}" stroke-dasharray="${v ? '4 5' : '0'}"/><text x="${m.l - 10}" y="${Y(v) + 4}" text-anchor="end" fill="#64748b">${v}</text>`;
      }
      E.forEach((e, i) => { if (i % lompat === 0) o += `<text x="${X(e)}" y="${h - m.b + 18}" text-anchor="middle" fill="#64748b">${fmt(e)}</text>`; });
      o += `<text x="${(m.l + w - m.r) / 2}" y="${h - 8}" text-anchor="middle" fill="#334155" font-weight="600">Interval nilai data</text>
        <text transform="translate(12 ${(m.t + h - m.b) / 2}) rotate(-90)" text-anchor="middle" fill="#334155" font-weight="600">Frekuensi</text>`;
      let kum = 0, hits = '';
      F.forEach((f, i) => {
        kum += f;
        const x = X(E[i]) + 2, bw = X(E[i + 1]) - X(E[i]) - 4, y = Y(f), p = f / n * 100;
        o += `<rect class="vz-band" data-b="${i}" x="${X(E[i])}" y="${m.t}" width="${X(E[i + 1]) - X(E[i])}" height="${y0 - m.t}" rx="8"/>`;
        if (f) {
          o += `<path class="vz-bar" data-b="${i}" style="--i:${i}" d="${jalurBatang(x, y, bw, y0 - y, 9)}" fill="url(#${i === mi ? 'vzg2' : 'vzg'})"/>
            <text class="vz-fade" style="--i:${i}" x="${x + bw / 2}" y="${y - 9}" text-anchor="middle" fill="#0f766e" font-weight="700" font-size="13">${f}</text>`;
        }
        reg[i] = { html: tipHtml(fmt(E[i]) + ' – ' + fmt(E[i + 1]), rowTip('Titik tengah', (E[i] + E[i + 1]) / 2), rowTip('Frekuensi', f, 0), rowTip('Relatif', fmt(p) + '%'), rowTip('Kumulatif', kum, 0)) };
        hits += `<rect data-k="${i}" tabindex="0" x="${X(E[i])}" y="${m.t}" width="${X(E[i + 1]) - X(E[i])}" height="${y0 - m.t}" fill="transparent" aria-label="Kelas ${fmt(E[i])} sampai ${fmt(E[i + 1])}: ${f} data"/>`;
      });
      const pts = [[X(E[0]), y0]].concat(F.map((f, i) => [X((E[i] + E[i + 1]) / 2), Y(f)]), [[X(E[k]), y0]]), d = kurvaPath(pts, y0);
      o += `<g data-l="curve"><path class="vz-fade" style="--i:${k}" d="${d}L${X(E[k])},${y0}L${X(E[0])},${y0}Z" fill="url(#vza)"/>
        <path class="vz-draw" pathLength="1" d="${d}" fill="none" stroke="#0b5f58" stroke-width="2.5" stroke-linecap="round"/>
        ${pts.slice(1, -1).map((p, i) => `<circle class="vz-pop" style="--i:${i}" cx="${p[0]}" cy="${p[1]}" r="4" fill="#fff" stroke="#0b5f58" stroke-width="2"/>`).join('')}</g>`;
      const sisi = (v, pref) => (X(v) > w - 90 ? 'end' : X(v) < m.l + 90 ? 'start' : pref);
      const garisV = (key, v, c, lab, pref) => {
        const an = sisi(v, pref);
        return `<g data-l="${key}"><path class="vz-draw" pathLength="1" d="M${X(v)},${m.t - 6}V${y0}" stroke="${c}" stroke-width="2"/>
          <text class="vz-fade" style="--i:${k}" x="${X(v) + (an === 'end' ? -6 : 6)}" y="${m.t - 12}" text-anchor="${an}" fill="${c}" font-weight="700">${lab} ${fmt(v)}</text></g>`;
      };
      const pm = s.mean <= s.median ? ['end', 'start'] : ['start', 'end'];
      return o + garisV('mean', s.mean, '#d97706', 'x̄', pm[0]) + garisV('median', s.median, '#4f46e5', 'Me', pm[1]) + hits + '</svg>';
    }

    /* ---------- Boxplot ---------- */
    function svgBoxplot(s) {
      const { w, mob } = dim(), h = mob ? 260 : 300, ml = mob ? 22 : 34, mr = ml, axisY = h - 52, cy = (30 + axisY) / 2, bh = mob ? 54 : 66;
      const pad = (s.max - s.min) * 0.08 || 1, lo = s.min - pad, hi = s.max + pad;
      const X = (v) => ml + (v - lo) / (hi - lo) * (w - ml - mr);
      const mentah = (hi - lo) / (mob ? 4 : 6), mag = Math.pow(10, Math.floor(Math.log10(mentah)));
      const stepX = [1, 2, 5, 10].map((v) => v * mag).find((v) => v >= mentah);
      let o = `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Boxplot: Q1 ${fmt(s.q1)}, median ${fmt(s.median)}, Q3 ${fmt(s.q3)}, ${s.out.length} outlier"><defs>
        <linearGradient id="vzb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d6efea"/><stop offset="1" stop-color="#b6e0d8"/></linearGradient></defs>`;
      for (let i = Math.ceil(lo / stepX); i * stepX <= hi; i++) {
        const v = Number((i * stepX).toPrecision(12));
        o += `<line x1="${X(v)}" x2="${X(v)}" y1="30" y2="${axisY}" stroke="#e3ecea"/><line x1="${X(v)}" x2="${X(v)}" y1="${axisY}" y2="${axisY + 6}" stroke="#94a3b8"/><text x="${X(v)}" y="${axisY + 22}" text-anchor="middle" fill="#64748b">${fmt(v)}</text>`;
      }
      o += `<line x1="${ml}" x2="${w - mr}" y1="${axisY}" y2="${axisY}" stroke="#94a3b8"/><text x="${w / 2}" y="${h - 8}" text-anchor="middle" fill="#334155" font-weight="600">Sebaran nilai data</text>`;
      o += `<g data-l="fence">${[s.lo, s.hi].filter((v) => v >= lo && v <= hi).map((v) => `<path d="M${X(v)},${cy - bh * 0.85}V${cy + bh * 0.85}" stroke="#94a3b8" stroke-width="1.5" stroke-dasharray="4 4"/><text x="${X(v)}" y="${cy - bh * 0.85 - 6}" text-anchor="middle" fill="#64748b">pagar ${fmt(v, 1)}</text>`).join('')}</g>`;
      const c = bh * 0.28;
      o += `<path class="vz-wl" data-b="wl" d="M${X(s.wl)},${cy - c}V${cy + c}M${X(s.wl)},${cy}H${X(s.q1)}" stroke="#00685f" stroke-width="2.5" stroke-linecap="round" fill="none"/>
        <path class="vz-wr" data-b="wh" d="M${X(s.wh)},${cy - c}V${cy + c}M${X(s.wh)},${cy}H${X(s.q3)}" stroke="#00685f" stroke-width="2.5" stroke-linecap="round" fill="none"/>
        <rect class="vz-box" data-b="box" data-k="box" x="${X(s.q1)}" y="${cy - bh / 2}" width="${Math.max(X(s.q3) - X(s.q1), 3)}" height="${bh}" rx="12" fill="url(#vzb)" stroke="#00685f" stroke-width="2"/>`;
      const dalam = s.terurut.filter((v) => v >= s.lo && v <= s.hi);
      o += `<g data-l="pts">${dalam.map((v, i) => `<circle class="vz-pop" style="--i:${i}" cx="${X(v)}" cy="${cy + (((i * 7919) % 100) / 100 - 0.5) * bh * 0.62}" r="${mob ? 3 : 3.6}" fill="#14b8a6" fill-opacity=".6" stroke="#fff"/>`).join('')}</g>`;
      o += `<path class="vz-pop" data-b="me" style="--i:4" d="M${X(s.median)},${cy - bh / 2}V${cy + bh / 2}" stroke="#4f46e5" stroke-width="4" stroke-linecap="round"/>
        <path class="vz-pop" data-b="mean" style="--i:8" d="M${X(s.mean)},${cy + bh / 2 - 9}l9,9l-9,9l-9,-9Z" fill="#f59e0b" stroke="#fff" stroke-width="2"/>`;
      s.out.forEach((v, i) => { o += `<circle class="vz-pop" data-b="o${i}" style="--i:${i + 6}" cx="${X(v)}" cy="${cy}" r="6.5" fill="#ef4444" stroke="#fff" stroke-width="2"/>`; });
      reg.box = { html: tipHtml('Kotak (IQR)', rowTip('Q1', s.q1), rowTip('Q3', s.q3), rowTip('IQR', s.iqr)) };
      const bagian = [['wl', s.wl, 'Kumis bawah', cy, null], ['q1', s.q1, 'Kuartil 1 · Q1', cy, 'box'], ['me', s.median, 'Median · Q2', cy, null],
      ['q3', s.q3, 'Kuartil 3 · Q3', cy, 'box'], ['wh', s.wh, 'Kumis atas', cy, null], ['mean', s.mean, 'Mean · x̄', cy + bh / 2, null]];
      const tambahan = { q1: rowTip('IQR', s.iqr), q3: rowTip('IQR', s.iqr), mean: rowTip('Selisih ke median', s.mean - s.median) };
      let hits = '';
      bagian.forEach(([k, v, t, y, b]) => {
        reg[k] = { b, html: tipHtml(t, rowTip('Nilai', v), tambahan[k] || '') };
        hits += `<circle data-k="${k}" cx="${X(v)}" cy="${y}" r="13" fill="transparent"/>`;
      });
      s.out.forEach((v, i) => {
        reg['o' + i] = { html: tipHtml('Outlier', rowTip('Nilai', v), rowTip('Batas pagar', v < s.lo ? s.lo : s.hi)) };
        hits += `<circle data-k="o${i}" cx="${X(v)}" cy="${cy}" r="13" fill="transparent"/>`;
      });
      return o + hits + '</svg>';
    }

    /* ---------- Tabel frekuensi ---------- */
    function htmlTabel(n, B, mi) {
      let kum = 0;
      const baris = B.f.map((f, i) => {
        kum += f;
        const p = f / n * 100;
        return `<tr class="row${i === mi ? ' top' : ''}" style="--i:${i}"><td><b>${fmt(B.e[i])} – ${fmt(B.e[i + 1])}</b>${i === mi ? '<em class="vz-badge">modus</em>' : ''}</td>
          <td class="mut">${fmt((B.e[i] + B.e[i + 1]) / 2)}</td><td class="r"><strong style="color:#00685f">${f}</strong></td>
          <td><div class="vz-rel"><span>${fmt(p)}%</span><div class="vz-meter"><i style="--w:${p}%;--i:${i}"></i></div></div></td>
          <td><div class="vz-rel"><span>${kum}</span><div class="vz-meter"><i style="--w:${kum / n * 100}%;--i:${i}"></i></div></div></td></tr>`;
      }).join('');
      return `<div class="vz-scroll"><table class="vz-table"><thead><tr><th>Kelas interval</th><th>Titik tengah (xᵢ)</th><th class="r">Frekuensi (fᵢ)</th><th class="r">Frekuensi relatif</th><th class="r">Frekuensi kumulatif</th></tr></thead>
        <tbody>${baris}</tbody><tfoot><tr class="tot"><td>Total</td><td></td><td class="r">${n}</td><td class="r">100%</td><td class="r">${n}</td></tr></tfoot></table></div>`;
    }

    /* ---------- Render utama ---------- */
    function renderViz(animasi) {
      stageViz.classList.toggle('vz-still', !animasi || KURANGI);
      tipSembunyi();
      reg = {};
      lebarTerakhir = stageViz.clientWidth;
      if (!hasil) {
        kpiViz.innerHTML = '';
        chipViz.hidden = true;
        noteViz.hidden = true;
        bodyViz.innerHTML = '<div class="vz-empty"><i class="ph ph-chart-bar" aria-hidden="true"></i><p>Masukkan data pada kolom di atas lalu tekan <strong>Proses &amp; hitung statistik</strong> untuk menampilkan grafik.</p></div>';
        return;
      }
      const bx = S.dataBoxplot(hasil), h = S.buatHistogram(hasil.terurut);
      const s = Object.assign({}, hasil, { lo: hasil.pagarBawah, hi: hasil.pagarAtas, wl: bx.kumisBawah, wh: bx.kumisAtas, out: hasil.outlier });
      const B = { e: h.batas, f: h.frekuensi }, k = B.f.length, w = h.lebar, n = hasil.n;
      const mi = B.f.indexOf(Math.max(...B.f));
      const K = tampilan === 'box'
        ? [['Minimum', s.min], ['Q1', s.q1], ['Median', s.median], ['Q3', s.q3], ['Maksimum', s.max], ['Outlier', s.out.length, 0]]
        : [['Jumlah data', n, 0], ['Kelas interval', k, 0], ['Lebar kelas', w, 4], ['Kelas modus', fmt(B.e[mi]) + ' – ' + fmt(B.e[mi + 1])]];
      const naik = animasi && !KURANGI;
      kpiViz.innerHTML = K.map(([l, v, d = 2]) => '<div class="vz-kpi"><small>' + l + '</small><b' +
        (typeof v === 'number' ? ' data-v="' + v + '" data-d="' + d + '"' : '') + '>' +
        (typeof v === 'number' ? fmt(naik ? 0 : v, d) : v) + '</b></div>').join('');
      chipViz.hidden = false;
      chipViz.innerHTML = KONFIG_CHIP[tampilan].map(([key, lab, c]) =>
        '<button type="button" class="vz-chip" data-c="' + key + '" aria-pressed="' + !lapisanMati.has(key) + '" style="--c:' + c + '"><i></i>' + lab + '</button>').join('') +
        '<button type="button" class="vz-chip" data-replay><i class="ph ph-arrow-counter-clockwise" style="width:auto;height:auto;background:none;opacity:1" aria-hidden="true"></i>Ulangi animasi</button>';
      bodyViz.innerHTML = tampilan === 'hist' ? svgHistogram(s, B, mi) : tampilan === 'box' ? svgBoxplot(s) : htmlTabel(n, B, mi);
      bodyViz.dataset.off = [...lapisanMati].join(' ');
      noteViz.hidden = false;
      noteViz.textContent = tampilan === 'hist'
        ? 'Histogram: ' + k + ' kelas interval dengan lebar kelas ' + fmt(w, 4) + ' (aturan Sturges k = ' + h.kelasSturges + '). Batas bawah inklusif, batas atas eksklusif.'
        : tampilan === 'box'
          ? 'Boxplot: Q1 = ' + fmt(s.q1) + ', Median = ' + fmt(s.median) + ', Q3 = ' + fmt(s.q3) + ' | Kumis: ' + fmt(s.wl) + ' s.d. ' + fmt(s.wh) +
          '. Garis indigo = Median, belah ketupat = Mean, titik merah = Outlier (' + s.out.length + ').'
          : 'Tabel frekuensi: ' + k + ' kelas interval dari ' + n + ' data. Batang tipis pada kolom relatif dan kumulatif menunjukkan proporsi tiap kelas.';
      if (naik) {
        perluNaik = true;
        stageViz.classList.add('vz-wait');
        pengamat.unobserve(stageViz);
        pengamat.observe(stageViz);
      }
    }

    /* ---------- Tab, chip, dan ukuran ---------- */
    function tempatkanIndikator() {
      const on = tabViz.find((b) => b.getAttribute('aria-selected') === 'true');
      if (!on || !on.offsetWidth) return;
      indViz.style.width = on.offsetWidth + 'px';
      indViz.style.transform = 'translateX(' + on.offsetLeft + 'px)';
    }
    tabViz.forEach((b, i) => {
      b.addEventListener('click', () => {
        tampilan = b.dataset.v;
        tabViz.forEach((t) => t.setAttribute('aria-selected', String(t === b)));
        tempatkanIndikator();
        renderViz(true);
      });
      b.addEventListener('keydown', (e) => {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        const t = tabViz[(i + (e.key === 'ArrowRight' ? 1 : -1) + tabViz.length) % tabViz.length];
        t.focus();
        t.click();
      });
    });
    chipViz.addEventListener('click', (e) => {
      const c = e.target.closest('[data-c]');
      if (c) {
        const k = c.dataset.c;
        if (lapisanMati.has(k)) lapisanMati.delete(k); else lapisanMati.add(k);
        c.setAttribute('aria-pressed', String(!lapisanMati.has(k)));
        bodyViz.dataset.off = [...lapisanMati].join(' ');
      } else if (e.target.closest('[data-replay]')) renderViz(true);
    });
    new ResizeObserver(() => {
      tempatkanIndikator();
      const w = stageViz.clientWidth;
      if (Math.abs(w - lebarTerakhir) < 12) return;
      lebarTerakhir = w;
      clearTimeout(timerUkuran);
      timerUkuran = setTimeout(() => { if (hasil && tampilan !== 'freq') renderViz(false); }, 120);
    }).observe(stageViz);
    tempatkanIndikator();
    if (document.fonts) document.fonts.ready.then(tempatkanIndikator);

    /* ---------- Titik masuk yang dipanggil hitung(), reset(), dan inisialisasi ---------- */
    function gambarGrafik() { renderViz(true); }
    function renderTabelFrekuensi() { if (!hasil) renderViz(false); } // hasil kosong: tampilkan keadaan kosong

    /* =================================================================
      AKSI TOMBOL & FILE
      ================================================================= */
    function ambilData() {
      if (sumberAktif === 'csv' && dataCSV) return dataCSV;
      return S.bacaManual($('textarea-data')?.value || '');
    }

    function gulirKeHasil() {
      if (!matchMedia('(max-width: 1023px)').matches) return;
      $('hasil-area')?.scrollIntoView({ behavior: KURANGI ? 'auto' : 'smooth', block: 'start' });
    }

    function hitung(gulir) {
      const d = ambilData();
      if (d.galat) { tampilkanPesan(d.galat, 'galat'); return; }
      if (d.angka.length === 0) {
        tampilkanPesan('Tidak ada angka valid yang dapat dihitung. Periksa kembali data yang dimasukkan.', 'galat');
        return;
      }
      if (d.angka.length > BATAS_DATA) {
        tampilkanPesan('Data terlalu banyak (maksimal ' + S.formatAngka(BATAS_DATA) + ' angka).', 'galat');
        return;
      }
      hasil = S.hitungStatistik(d.angka, opsiHitung());
      kadaluarsa = false;
      tampilkanHasil();
      gambarGrafik();
      renderTabelFrekuensi();
      setTombolHasil(true);
      HasilBus.kirim(hasil);

      const catatan = [];
      if (d.diabaikan) catatan.push(d.diabaikan + ' nilai non-angka diabaikan.');
      if (hasil.n === 1 && hasil.jenis === 'sample') {
        catatan.push('Hanya terdapat 1 data, sehingga varians dan standar deviasi sampel tidak terdefinisi.');
      }
      tampilkanPesan(catatan.join(' '), 'info');
      if (gulir) gulirKeHasil();
    }

    function hitungUlang() {
      perbaruiLabel();
      if (hasil) hitung(false);
    }

    function reset() {
      if ($('textarea-data')) $('textarea-data').value = '';
      if ($('input-csv')) $('input-csv').value = '';
      teks('csv-filename', '');
      const radioSampel = document.querySelector('input[name="calc-type"][value="sample"]');
      if (radioSampel) radioSampel.checked = true;
      if ($('select-kuartil')) $('select-kuartil').value = 'linear';
      sumberAktif = 'manual';
      dataCSV = null;
      hasil = null;
      kadaluarsa = false;
      tampilkanPesan('');
      kosongkanHasil();
      renderTabelFrekuensi();
      setTombolHasil(false);
      HasilBus.kirim(null);
      perbaruiJumlah();
    }

    function muatContoh() {
      const ta = $('textarea-data');
      if (!ta) return;
      sumberAktif = 'manual';
      dataCSV = null;
      if ($('input-csv')) $('input-csv').value = '';
      teks('csv-filename', '');
      ta.value = DATA_CONTOH;
      tampilkanPesan('');
      perbaruiJumlah();
      hitung(true);
    }

    function prosesFileObjek(file) {
      dataCSV = null;
      teks('csv-filename', '');
      if (!file) return;
      if (file.size > BATAS_BERKAS) {
        tampilkanPesan('Berkas terlalu besar (maksimal 5 MB).', 'galat');
        return;
      }
      const pembaca = new FileReader();
      pembaca.onload = () => {
        const d = S.bacaCSV(String(pembaca.result));
        if (d.angka.length === 0) {
          tampilkanPesan('Tidak ada data numerik pada berkas ini. Pastikan ada kolom yang berisi angka.', 'galat');
          return;
        }
        dataCSV = d;
        sumberAktif = 'csv';
        // Tampilkan angka CSV di textarea agar jumlah data & edit manual tetap sinkron
        if ($('textarea-data')) {
          $('textarea-data').value = d.angka.join(', ');
          perbaruiJumlah();
        }
        let t = '✓ ' + file.name + ': ' + d.angka.length + ' data';
        if (d.kolom) t += ' dari kolom "' + d.kolom + '"';
        if (d.jumlahKolom > 1) t += ' (' + d.jumlahKolom + ' kolom numerik, kolom lain diabaikan)';
        if (d.diabaikan) t += ', ' + d.diabaikan + ' sel teks diabaikan';
        teks('csv-filename', t);
        tampilkanPesan('');
        hitung(true);
      };
      pembaca.onerror = () => tampilkanPesan('Gagal membaca file CSV. Silakan pilih ulang berkasnya.', 'galat');
      pembaca.readAsText(file);
    }

    function unduhBerkas(isi, nama, jenis) {
      const url = URL.createObjectURL(new Blob([isi], { type: jenis }));
      const a = document.createElement('a');
      a.href = url;
      a.download = nama;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    const unduhContohCSV = () =>
      unduhBerkas('Nilai_Ujian\n65\n70\n72\n75\n78\n80\n82\n85\n88\n90\n92\n145\n',
        'contoh-data-statistika.csv', 'text/csv;charset=utf-8;');

    function isiTabel() {
      return [['No.', 'Ukuran statistik', 'Notasi', 'Hasil']].concat(
        susunBaris(hasil).map((b) => [b.no, b.nama, b.notasi, b.nilai])
      );
    }

    function salinCadangan(isi, berhasil) {
      const ta = document.createElement('textarea');
      ta.value = isi;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
      document.body.removeChild(ta);
      if (ok) berhasil();
      else tampilkanPesan('Gagal menyalin otomatis. Blok hasil lalu tekan Ctrl+C.', 'galat');
    }

    function salinTabel() {
      if (!hasil) {
        tampilkanPesan('Belum ada hasil perhitungan. Tekan ' + NAMA_TOMBOL + ' terlebih dahulu.', 'galat');
        return;
      }
      const isi = isiTabel().map((baris) => baris.join('\t')).join('\n');
      const tombol = $('btn-copy-table');
      const spanTeks = tombol?.querySelector('span:last-child');
      const asli = spanTeks ? spanTeks.textContent : tombol?.textContent;
      const berhasil = () => {
        if (spanTeks) spanTeks.textContent = 'Tersalin ✓';
        else if (tombol) tombol.textContent = 'Tersalin ✓';
        setTimeout(() => {
          if (spanTeks) spanTeks.textContent = asli;
          else if (tombol) tombol.textContent = asli;
        }, 1500);
      };
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(isi).then(berhasil, () => salinCadangan(isi, berhasil));
      } else {
        salinCadangan(isi, berhasil);
      }
    }

    function eksporCSV() {
      if (!hasil) {
        tampilkanPesan('Belum ada hasil perhitungan. Tekan ' + NAMA_TOMBOL + ' terlebih dahulu.', 'galat');
        return;
      }
      const kutip = (c) => '"' + String(c).replace(/"/g, '""') + '"';
      const isi = isiTabel().map((baris) => baris.map(kutip).join(';')).join('\r\n');
      unduhBerkas('\uFEFF' + isi, 'hasil-statistika.csv', 'text/csv;charset=utf-8;');
    }

    /* ---------- Event listeners ---------- */
    $('btn-hitung')?.addEventListener('click', () => hitung(true));
    $('btn-reset')?.addEventListener('click', reset);
    $('btn-sample')?.addEventListener('click', muatContoh);

    $('textarea-data')?.addEventListener('input', () => {
      sumberAktif = 'manual';
      perbaruiJumlah();
      if (hasil && !kadaluarsa) {
        kadaluarsa = true;
        tampilkanPesan('Data diubah. Tekan ' + NAMA_TOMBOL + ' untuk memperbarui hasil.', 'info');
      }
    });
    // Pintasan keyboard: Ctrl/Cmd + Enter untuk menghitung
    $('textarea-data')?.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        hitung(true);
      }
    });

    $('input-csv')?.addEventListener('change', (e) => {
      prosesFileObjek(e.target.files && e.target.files[0]);
      e.target.value = ''; // izinkan memilih berkas yang sama lagi
    });
    $('btn-download-sample-csv')?.addEventListener('click', unduhContohCSV);

    const dropzone = $('dropzone-csv');
    if (dropzone) {
      ['dragenter', 'dragover'].forEach((evt) => dropzone.addEventListener(evt, (e) => {
        e.preventDefault();
        dropzone.classList.add('is-dragover');
      }));
      ['dragleave', 'drop'].forEach((evt) => dropzone.addEventListener(evt, (e) => {
        e.preventDefault();
        dropzone.classList.remove('is-dragover');
      }));
      dropzone.addEventListener('drop', (e) => {
        const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
        if (file) prosesFileObjek(file);
      });
    }
    // Berkas yang terlepas di luar area unggah tidak boleh membuka/menimpa halaman
    ['dragover', 'drop'].forEach((evt) => window.addEventListener(evt, (e) => {
      const adaBerkas = e.dataTransfer && Array.prototype.indexOf.call(e.dataTransfer.types || [], 'Files') !== -1;
      if (adaBerkas && !(e.target instanceof Element && e.target.closest('#dropzone-csv'))) e.preventDefault();
    }));

    $('select-kuartil')?.addEventListener('change', hitungUlang);
    $$('input[name="calc-type"]').forEach((r) => r.addEventListener('change', hitungUlang));
    $('btn-copy-table')?.addEventListener('click', salinTabel);
    $('btn-export-csv')?.addEventListener('click', eksporCSV);

    /* ---------- Inisialisasi ---------- */
    perbaruiJumlah();
    perbaruiLabel();
    setTombolHasil(false);
    renderTabelFrekuensi(); // keadaan kosong visualisasi
    if ($('textarea-data')?.value.trim()) hitung(false); // mis. isi textarea dipulihkan peramban saat reload
  }

  /* =====================================================================
     BAGIAN 4c — ANIMASI & INTERAKSI TAMBAHAN
     Dijalankan SETELAH initStatistik() supaya pengamat DOM-nya baru aktif
     untuk perubahan berikutnya. Tidak mengubah logika perhitungan.
     ===================================================================== */
  function initAnimasi() {
    /* ---------- Toast ---------- */
    const toastEl = document.createElement('div');
    toastEl.id = 'anim-toast';
    toastEl.setAttribute('role', 'status');
    document.body.append(toastEl);
    let tt = 0;
    const toast = (pesan, ikon = 'check-circle') => {
      const i = document.createElement('i');
      i.className = 'ph ph-' + ikon;
      toastEl.replaceChildren(i, document.createTextNode(pesan));
      toastEl.classList.add('on');
      clearTimeout(tt);
      tt = setTimeout(() => toastEl.classList.remove('on'), 2000);
    };
    const salinTeks = (t) => (navigator.clipboard && isSecureContext ? navigator.clipboard.writeText(t) : Promise.reject())
      .catch(() => {
        const ta = document.createElement('textarea');
        ta.value = t;
        ta.style.cssText = 'position:fixed;opacity:0';
        document.body.append(ta);
        ta.select();
        const ok = document.execCommand('copy');
        ta.remove();
        if (!ok) throw new Error('salin gagal');
      });

    /* ---------- 1. Footer muncul saat digulir ----------
 Animasi banner judul kini murni CSS (statistika.css bagian 13), dipakai bersama probabilitas.html. */

    if ('IntersectionObserver' in window) {
      document.documentElement.classList.add('js-rv');
      const io = new IntersectionObserver((es) => es.forEach((e) => {
        if (!e.isIntersecting) return;
        e.target.classList.add('rv-in');
        setTimeout(() => e.target.classList.add('rv-done'), 1000);
        io.unobserve(e.target);
      }), { threshold: 0.1 });
      $$('#footer-kontak .grid > div, #footer-kontak p').forEach((e, i) => {
        e.classList.add('rv');
        e.style.setProperty('--d', (i % 3) * 90 + 'ms');
        io.observe(e);
      });
    }

    /* ---------- 2. Angka hasil menghitung naik (lapisan bayangan) ----------
       Teks asli tidak diubah, sehingga logika lain yang membaca #res-n dkk. tetap aman. */
    const cvs = [...$$('.cv'), $('fence-low'), $('fence-high')].filter(Boolean);
    const RE = /^-?(\d{1,3}(\.\d{3})+|\d+)(,\d+)?$/;
    const fmtC = (v, d) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: d, maximumFractionDigits: d }).format(v);
    function berhenti(el) {
      const s = el._cu;
      if (!s) return;
      cancelAnimationFrame(s.raf);
      clearTimeout(s.t);
      s.g.remove();
      el.classList.remove('is-counting');
      el._cu = null;
    }
    function hitungNaik(el, i) {
      berhenti(el);
      const t = el.textContent.trim();
      if (KURANGI || !RE.test(t) || !el.offsetParent) return;
      const v = parseFloat(t.replace(/\./g, '').replace(',', '.')), d = (t.split(',')[1] || '').length;
      const g = document.createElement('span');
      g.className = el.className.replace(/\bflash\b/g, '').trim() + ' cv-ghost';
      g.setAttribute('aria-hidden', 'true');
      g.style.cssText = 'left:' + el.offsetLeft + 'px;top:' + el.offsetTop + 'px';
      g.textContent = fmtC(0, d);
      (el.closest('.cell') || el.parentElement).append(g);
      el.classList.add('is-counting');
      const s = (el._cu = { g });
      s.t = setTimeout(() => {
        const t0 = performance.now();
        const f = (now) => {
          const p = Math.min(1, (now - t0) / 850);
          g.textContent = fmtC(v * (1 - Math.pow(1 - p, 4)), d);
          if (p < 1) s.raf = requestAnimationFrame(f); else berhenti(el);
        };
        s.raf = requestAnimationFrame(f);
      }, i * 40);
    }
    const moNaik = new MutationObserver((rs) => {
      new Set(rs.map((r) => (r.target.nodeType === 1 ? r.target : r.target.parentElement))).forEach((el) => {
        const i = cvs.indexOf(el);
        if (i >= 0) hitungNaik(el, i);
      });
    });
    cvs.forEach((e) => moNaik.observe(e, { childList: true, characterData: true, subtree: true }));

    /* ---------- 3. Kaskade sel & sapuan saat dihitung ---------- */
    const area = $('hasil-area');
    let sebelum = area.dataset.state;
    pantau(area, () => {
      const s = area.dataset.state;
      if (s === 'ready' && sebelum !== 'ready' && !KURANGI) {
        $$('.stats .cell', area).forEach((c, i) => { c.style.setProperty('--d', i * 35 + 'ms'); ulang(c, 'cell-in'); });
        setTimeout(() => $$('.cell-in', area).forEach((c) => c.classList.remove('cell-in')), 1400);
      }
      sebelum = s;
    }, { attributes: true, attributeFilter: ['data-state'] });
    let sw = 0;
    pantau($('res-n'), () => {
      if (KURANGI || !/\d/.test($('res-n').textContent)) return;
      cancelAnimationFrame(sw);
      sw = requestAnimationFrame(() => {
        const g = $$('.stats', area);
        g.forEach((x) => x.classList.remove('sweep'));
        void area.offsetWidth;
        g.forEach((x) => x.classList.add('sweep'));
        setTimeout(() => g.forEach((x) => x.classList.remove('sweep')), 900);
      });
    });

    /* ---------- 4. Klik sel untuk menyalin nilai + sorot kursor ---------- */
    const sel = $$('.stats .cell').filter((c) => c.querySelector('.cv'));
    sel.forEach((c) => {
      c.dataset.copy = '1';
      c.tabIndex = 0;
      c.setAttribute('role', 'button');
      c.title = 'Klik untuk menyalin nilai';
    });
    const labelSel = (c) => c.querySelector('.cl span').textContent.replace(/^\d+\.\s*/, '').trim();
    const nilaiSel = (c) => c.querySelector('.cv').textContent.trim();
    function salinSel(c) {
      const v = nilaiSel(c);
      if (!/\d/.test(v)) return toast('Belum ada nilai. Hitung data terlebih dahulu.', 'info');
      salinTeks(v).then(
        () => { ulang(c, 'copied'); setTimeout(() => c.classList.remove('copied'), 1300); toast(labelSel(c) + ' disalin: ' + v); },
        () => toast('Gagal menyalin. Blok nilainya lalu tekan Ctrl+C.', 'warning')
      );
    }
    document.addEventListener('click', (e) => {
      const c = e.target.closest && e.target.closest('.cell[data-copy]');
      if (c && !String(getSelection()).trim()) salinSel(c);
    });
    document.addEventListener('keydown', (e) => {
      if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('.cell[data-copy]')) { e.preventDefault(); salinSel(e.target); }
    });
    document.addEventListener('focusin', (e) => {
      if (e.target.matches && e.target.matches('.cell[data-copy]')) e.target.setAttribute('aria-label', 'Salin ' + labelSel(e.target) + ': ' + nilaiSel(e.target));
    });
    let terakhir = null;
    document.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      const c = e.target.closest && e.target.closest('.cell[data-copy]');
      if (terakhir && terakhir !== c) { terakhir.style.removeProperty('--mx'); terakhir.style.removeProperty('--my'); }
      terakhir = c || null;
      if (c) { const r = c.getBoundingClientRect(); c.style.setProperty('--mx', e.clientX - r.left + 'px'); c.style.setProperty('--my', e.clientY - r.top + 'px'); }
    }, { passive: true });

    /* ---------- 5. Tombol: riak, keadaan sibuk, umpan balik ---------- */
    document.addEventListener('pointerdown', (e) => {
      const b = e.target.closest && e.target.closest('.btn');
      if (!b || b.disabled || KURANGI) return;
      const r = b.getBoundingClientRect(), s = Math.max(r.width, r.height) * 2, p = document.createElement('span');
      p.className = 'rip';
      p.style.cssText = 'width:' + s + 'px;height:' + s + 'px;left:' + (e.clientX - r.left - s / 2) + 'px;top:' + (e.clientY - r.top - s / 2) + 'px';
      b.prepend(p); // prepend: kalkulator memakai span:last-child untuk label tombol
      setTimeout(() => p.remove(), 650);
    });
    const bh = $('btn-hitung');
    bh.addEventListener('click', () => {
      const ik = bh.querySelector('i');
      if (KURANGI || !ik || bh.classList.contains('is-busy') || !/\d/.test($('textarea-data').value)) return;
      bh.classList.add('is-busy');
      ik.classList.replace('ph-calculator', 'ph-circle-notch');
      setTimeout(() => { bh.classList.remove('is-busy'); ik.classList.replace('ph-circle-notch', 'ph-calculator'); }, 700);
    });
    const bc = $('btn-copy-table');
    pantau(bc, () => {
      if (!/✓/.test(bc.textContent)) return;
      bc.classList.add('btn-ok');
      setTimeout(() => bc.classList.remove('btn-ok'), 1500);
      toast('Tabel hasil disalin ke papan klip');
    });
    $('btn-export-csv').addEventListener('click', (e) => { if (!e.currentTarget.disabled) toast('Hasil diekspor ke hasil-statistika.csv', 'download-simple'); });

    /* ---------- 6. Kartu input ---------- */
    const ta = $('textarea-data'), cnt = $('info-count');
    const hint = document.createElement('span');
    hint.className = 'kbd-hint';
    hint.setAttribute('aria-hidden', 'true');
    hint.innerHTML = '<kbd>' + (/Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent) ? '⌘' : 'Ctrl') + '</kbd>+<kbd>Enter</kbd> untuk menghitung';
    cnt.parentElement.insertBefore(hint, cnt);
    ta.addEventListener('focus', () => hint.classList.add('on'));
    ta.addEventListener('blur', () => hint.classList.remove('on'));
    pantau(cnt, () => ulang(cnt, 'bump'));
    pantau($('csv-filename'), () => {
      const f = $('csv-filename');
      if (!f.textContent.trim()) return;
      ulang($('dropzone-csv'), 'dz-ok');
      ulang(f, 'flash');
    });

    /* ---------- 7. Lencana outlier, rekomendasi ---------- */
    const bd = $('outlier-badge');
    pantau(bd, () => {
      bd.classList.remove('b-shake', 'b-pulse');
      void bd.offsetWidth;
      const t = bd.textContent;
      if (/terdeteksi/.test(t)) bd.classList.add('b-shake'); else if (/Normal/.test(t)) bd.classList.add('b-pulse');
    });
    const rek = $('card-rekomendasi');
    pantau(rek, () => { if (!rek.hidden && !KURANGI) ulang(rek, 'rek-reveal'); }, { attributes: true, attributeFilter: ['hidden'] });
    pantau($('rek-list'), () => $$('#rek-list li').forEach((li, i) => { li.classList.add('rek-li'); li.style.setProperty('--i', i); }), { childList: true });
    const gauge = $('rek-gauge');
    pantau(gauge, () => $$('[data-seg]', gauge).forEach((s, i) => {
      if (!s.classList.contains('bg-slate-200') && !s.classList.contains('seg-fill')) { s.style.setProperty('--i', i); s.classList.add('seg-fill'); }
    }), { attributes: true, attributeFilter: ['class'], subtree: true });
    ['rek-level', 'rek-n'].forEach((id) => pantau($(id), () => ulang($(id), 'flash')));
  }

  /* =====================================================================
     IKON BANNER INTERAKTIF (animasi saat disentuh / diklik)
     Gaya ada di css/statistika.css (.banner-ico, .is-press, .is-pop).
     ===================================================================== */
  function initIkonBanner() {
    const ico = document.querySelector('[aria-labelledby="judul-halaman"] > div.grid > :first-child');
    if (!ico) return;
    ico.classList.add('banner-ico');

    let popTimer = 0, releaseTimer = 0, pressedAt = 0;

    const pop = () => {
      ico.classList.remove('is-pop');
      void ico.offsetWidth; // paksa reflow agar animasi bisa diulang
      ico.classList.add('is-pop');
      clearTimeout(popTimer);
      popTimer = setTimeout(() => ico.classList.remove('is-pop'), 800);
    };

    const lepas = () => {
      // tahan posisi miring minimal 380 ms supaya ketukan cepat tetap terlihat
      const tunggu = Math.max(0, 380 - (Date.now() - pressedAt));
      clearTimeout(releaseTimer);
      releaseTimer = setTimeout(() => ico.classList.remove('is-press'), tunggu);
    };

    ico.addEventListener('pointerdown', () => {
      pressedAt = Date.now();
      clearTimeout(releaseTimer);
      ico.classList.add('is-press');
      pop();
    });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach((t) => ico.addEventListener(t, lepas));
    ico.addEventListener('contextmenu', (e) => e.preventDefault()); // tekan lama di HP
  }

  /* ---------- Titik masuk ----------
     Urutan penting: pelanggan HasilBus (rekomendasi, peta, langkah) harus terpasang SEBELUM
     initStatistik() supaya hasil awal (mis. textarea yang dipulihkan peramban) ikut tergambar;
     animasi dipasang terakhir agar hanya bereaksi pada perubahan berikutnya. */
  siap(() => {
    if (!$('hasil-area') || !$('btn-hitung')) return; // hanya untuk halaman statistika
    initHalaman();
    initRekomendasi();
    initPeta();
    initLangkah();
    initStatistik();
    initAnimasi();
    initIkonBanner();
  });
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = Statistik;
}