/* =====================================================================
   probabilitas.js — Logika & UI Halaman Probabilitas & Bayes (Soal 2)
   Bagian 1: UI Halaman (navigasi, scroll-spy, header sticky, segmen)
   Bagian 2: Mesin Perhitungan (Dasar, Bersyarat, Bayes, Binomial, Poisson)
   Bagian 3: Visualisasi (Diagram Venn dinamis & Grafik PMF SVG)
   Bagian 4: Ikon banner interaktif (animasi saat disentuh)
   ===================================================================== */
(() => {
    'use strict';

    const $ = (id) => document.getElementById(id);
    const $$ = (s, r = document) => [...r.querySelectorAll(s)];
    const KURANGI = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const siap = (fn) => (document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', fn) : fn());

    /* =====================================================================
       BAGIAN 1 — UI HALAMAN (selaras dengan statistika.js)
       ===================================================================== */
    function initHalaman() {
        const NAV = [
            {
                t: 'Statistik Deskriptif', ic: 'chart-line-up', href: 'statistika.html', items: [
                    ['statistika.html', 'Buka halaman statistik', 1],
                    ['statistika.html#card-input', 'Input data manual &amp; CSV'],
                    ['statistika.html#hasil-area', '14 ukuran statistik'],
                    ['statistika.html#card-visualisasi', 'Histogram, boxplot &amp; tabel']
                ]
            },
            {
                t: 'Probabilitas &amp; Distribusi', ic: 'dice-five', href: '#top', active: true, items: [
                    ['#dasar', 'Probabilitas klasik &amp; komplemen'],
                    ['#bersyarat', 'Probabilitas bersyarat P(A|B)'],
                    ['#bayes', 'Kalkulator teorema Bayes'],
                    ['#binomial', 'Peluang distribusi binomial'],
                    ['#poisson', 'Peluang distribusi Poisson'],
                    ['#simulasi', 'Simulasi koin &amp; dadu']
                ]
            }
        ];

        // Tautan sub-menu desktop. Indeks j dipakai CSS untuk animasi muncul berurutan (--j)
        const dLink = (i, j) => `<a href="${i[0]}" style="--j:${j}" class="dropdown-item group/d${i[2] ? ' !font-semibold !text-primary' : ''}">
            <span>${i[1]}</span>
            <i class="ph ph-caret-right shrink-0 text-sm ${i[2] ? 'text-primary' : 'text-slate-500'} transition duration-300 ease-out group-hover/d:translate-x-1 group-hover/d:text-primary group-focus-visible/d:translate-x-1 group-focus-visible/d:text-primary" aria-hidden="true"></i></a>`;

        // Tautan sub-menu mobile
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

        /* Dropdown desktop */
        const dropdowns = $$('.nav-dropdown');
        let current = null, byHover = false, leaveTimer = 0, openedAtY = 0;
        const caretOf = (dd) => dd.querySelector('.nav-caret');
        const itemsOf = (dd) => [...dd.querySelectorAll('.dropdown-item')];

        const closeMenu = () => {
            clearTimeout(leaveTimer);
            if (!current) return;
            const dd = current;
            current = null;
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
                if (e.detail === 0) {
                    if (current === dd && !byHover) return closeMenu();
                    openMenu(dd);
                    byHover = false;
                    itemsOf(dd)[0].focus();
                } else if (current === dd && byHover) {
                    byHover = false;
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
                if (!e.relatedTarget && dd.matches(':hover')) return;
                closeMenu();
            });
            dd.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => { a.blur(); closeMenu(); }));
        });
        document.addEventListener('pointerdown', (e) => { if (current && !current.contains(e.target)) closeMenu(); });

        /* Menu mobile */
        const btnMobile = $('btn-toggle-mobile-menu'), menuMobile = $('mobile-dropdown-menu'), backdrop = $('mobile-menu-backdrop');
        const behindMenu = [$('main'), $('footer-kontak'), $('btn-top')];
        let mobileOpen = false, hideTimer = 0;
        const setMobileMenu = (open, restoreFocus = true) => {
            if (open === mobileOpen) return;
            mobileOpen = open;
            clearTimeout(hideTimer);
            root.classList.toggle('menu-open', open);
            behindMenu.forEach((el) => { if (el) el.inert = open; });
            btnMobile.setAttribute('aria-expanded', String(open));
            btnMobile.setAttribute('aria-label', open ? 'Tutup menu navigasi' : 'Buka menu navigasi');
            if (open) {
                menuMobile.hidden = backdrop.hidden = false;
                void menuMobile.offsetWidth;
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

        /* Scroll-spy untuk anchor di halaman probabilitas.html */
        const spyIds = ['dasar', 'bersyarat', 'bayes', 'distribusi', 'binomial', 'poisson', 'simulasi'];
        const spyLinks = $$('.dropdown-item[href^="#"], .mobile-nav-link[href^="#"]');
        const pageEnd = $('footer-kontak').querySelector('p');
        let observers = [], resizeTimer = 0, refreshSpy = () => { };
        const startSpy = () => {
            observers.forEach((o) => o.disconnect());
            const inBand = new Set();
            let atEnd = false;
            const mark = () => {
                let now = spyIds.filter((id) => inBand.has(id)).pop();
                if (atEnd && window.scrollY > 0) {
                    const target = location.hash.slice(1);
                    now = spyIds.includes(target) && $(target)?.getBoundingClientRect().top >= 0 ? target : 'simulasi';
                }
                spyLinks.forEach((a) => {
                    if (a.getAttribute('href') === '#' + now) a.setAttribute('aria-current', 'location');
                    else a.removeAttribute('aria-current');
                });
            };
            // Pita deteksi tepat di bawah baris logo + menu yang menempel (strip info sudah tergulir pergi)
            const line = rowTop.offsetHeight;
            const sections = new IntersectionObserver((entries) => {
                entries.forEach((en) => inBand[en.isIntersecting ? 'add' : 'delete'](en.target.id));
                mark();
            }, { rootMargin: `-${line}px 0px -${Math.max(0, window.innerHeight - line - 40)}px 0px` });
            spyIds.forEach((id) => { if ($(id)) sections.observe($(id)); });
            const end = new IntersectionObserver(([en]) => { atEnd = en.isIntersecting; mark(); });
            if (pageEnd) end.observe(pageEnd);
            observers = [sections, end];
            refreshSpy = mark;
        };
        window.addEventListener('hashchange', () => refreshSpy());
        window.addEventListener('load', startSpy);
        if (document.readyState === 'complete') startSpy();
        window.addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(startSpy, 150); });

        /* Scroll progress & sticky header */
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

        /* Indikator geser kontrol segmen (.seg) */
        $$('.seg').forEach((seg) => {
            const ind = document.createElement('span');
            ind.className = 'seg-ind';
            ind.style.transition = 'none';
            seg.prepend(ind);
            const place = () => {
                const on = seg.querySelector('input:checked')?.parentElement;
                if (!on || !on.offsetWidth) return;
                ind.style.width = on.offsetWidth + 'px';
                ind.style.transform = 'translateX(' + on.offsetLeft + 'px)';
                seg.dataset.ready = '1';
            };
            place();
            requestAnimationFrame(() => requestAnimationFrame(() => { ind.style.transition = ''; }));
            seg.addEventListener('change', place);
            new ResizeObserver(place).observe(seg);
            window.addEventListener('resize', place);
            document.fonts?.ready.then(place);
        });

        /* Flash animasi nilai saat berubah */
        const flashObs = new MutationObserver((list) => list.forEach((m) => {
            const el = m.target.nodeType === 1 ? m.target : m.target.parentElement;
            if (!el) return;
            el.classList.remove('flash');
            void el.offsetWidth;
            el.classList.add('flash');
        }));
        $$('.cv').forEach((el) => flashObs.observe(el, { childList: true, characterData: true, subtree: true }));
    }

    /* =====================================================================
       BAGIAN 2 — MESIN PERHITUNGAN & VISUALISASI PROBABILITAS
       ===================================================================== */
    function initKalkulatorProbabilitas() {
        class GalatInput extends Error {
            constructor(pesan, id) {
                super(pesan);
                this.id = id;
            }
        }

        const POLA_ANGKA = /^[-+]?(\d+([.,]\d*)?|[.,]\d+)([eE][-+]?\d+)?$/;

        const parse = (id, label) => {
            const mentah = ($(id)?.value ?? '').replace(/\u2212/g, '-').trim();
            const nilai = POLA_ANGKA.test(mentah) ? Number(mentah.replace(',', '.')) : NaN;
            if (!Number.isFinite(nilai)) throw new GalatInput(`${label} harus berupa angka yang valid.`, id);
            return nilai;
        };

        const probability = (id, label) => {
            const nilai = parse(id, label);
            if (nilai < 0 || nilai > 1) throw new GalatInput(`${label} harus berada di antara 0 dan 1.`, id);
            return nilai;
        };

        const percent = (id, label) => {
            const nilai = parse(id, label);
            if (nilai < 0 || nilai > 100) throw new GalatInput(`${label} harus berada di antara 0% dan 100%.`, id);
            return nilai / 100;
        };

        const integer = (id, label, min = 0) => {
            const nilai = parse(id, label);
            if (!Number.isInteger(nilai) || nilai < min) {
                throw new GalatInput(`${label} harus berupa bilangan bulat minimal ${min}.`, id);
            }
            return nilai;
        };

        const pemformat = new Map();
        const fmt = (nilai, digit = 6) => {
            if (!Number.isFinite(nilai)) return '–';
            if (nilai === 0) nilai = 0;
            if (digit > 0 && nilai !== 0 && Math.abs(nilai) < 10 ** -digit) return nilai.toExponential(2).replace('.', ',');
            if (!pemformat.has(digit)) pemformat.set(digit, new Intl.NumberFormat('id-ID', { maximumFractionDigits: digit }));
            return pemformat.get(digit).format(nilai);
        };

        const output = (id, nilai) => {
            const e = $(id);
            if (e) e.textContent = nilai;
        };

        const showError = (id, pesan = '') => {
            const e = $(id);
            if (!e) return;
            e.textContent = pesan;
            e.hidden = !pesan;
        };

        const runSafely = (alertId, callback) => {
            const lingkup = $(alertId)?.closest('form, section, article') || document;
            lingkup.querySelectorAll('[aria-invalid]').forEach((e) => e.removeAttribute('aria-invalid'));
            showError(alertId);
            try {
                callback();
            } catch (galat) {
                showError(alertId, galat.message || 'Terjadi kesalahan perhitungan.');
                if (galat.id && $(galat.id)) $(galat.id).setAttribute('aria-invalid', 'true');
            }
        };

        const pasangForm = (idForm, aksi) =>
            $(idForm)?.addEventListener('submit', (e) => {
                e.preventDefault();
                aksi();
            });

        /* Isi kolom angka lewat kode dan selaraskan slider-nya
           (event "input" tanpa bubbles hanya menggerakkan slider, tidak memicu hitung otomatis). */
        const isiNilai = (id, nilai) => {
            const e = $(id);
            if (!e) return;
            e.value = nilai;
            e.dispatchEvent(new Event('input'));
        };

        /* ---------- Toast & Salin Langkah ---------- */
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

        const salinTeks = async (teks) => {
            try {
                if (navigator.clipboard && window.isSecureContext) {
                    await navigator.clipboard.writeText(teks);
                    return true;
                }
            } catch { /* lanjut ke cara cadangan */ }
            try {
                const ta = document.createElement('textarea');
                ta.value = teks;
                ta.setAttribute('readonly', '');
                ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
                document.body.append(ta);
                ta.select();
                const ok = document.execCommand('copy');
                ta.remove();
                return ok;
            } catch {
                return false;
            }
        };

        $$('[data-copy-pre]').forEach((btn) => {
            btn.addEventListener('click', async () => {
                const teks = $(btn.dataset.copyPre)?.textContent.trim();
                if (!teks || teks === '–') return;
                const ok = await salinTeks(teks);
                if (ok) toast('Langkah penyelesaian disalin');
                else toast('Gagal menyalin. Seleksi teks lalu salin manual.', 'warning-circle');
            });
        });

        /* =================================================================
           A. PROBABILITAS DASAR & DIAGRAM VENN
           ================================================================= */
        const radiosRelasi = $$('input[name="relasi-radio"]');
        const relasiAktif = () => radiosRelasi.find((r) => r.checked)?.value || 'exclusive';

        const aturRelasi = () => {
            const kolom = $('wrapper-pab');
            if (kolom) kolom.hidden = relasiAktif() !== 'custom';
        };

        const setRelasi = (nilai) => {
            const radio = radiosRelasi.find((r) => r.value === nilai);
            if (!radio) return;
            radio.checked = true;
            radio.closest('.seg')?.dispatchEvent(new Event('change')); // geser indikator segmen
            aturRelasi();
        };

        function sinkronVenn(rel, pa, pb, irisan) {
            const ca = $('venn-ca'), cb = $('venn-cb'), ta = $('venn-ta'), tb = $('venn-tb');
            const va = $('venn-va'), vb = $('venn-vb'), vi = $('venn-vi'), modeLbl = $('venn-mode-label');
            if (!ca) return;
            va.textContent = pa !== null ? `P(A) = ${fmt(pa, 4)}` : 'P(A)';
            vb.textContent = pb !== null ? `P(B) = ${fmt(pb, 4)}` : 'P(B)';

            // Luas lingkaran sebanding dengan peluang; jarak pusat mengikuti besar irisan
            const ra = pa === null ? 45 : 22 + 30 * Math.sqrt(pa);
            const rb = pb === null ? 45 : 22 + 30 * Math.sqrt(pb);
            const lepas = rel === 'exclusive' || !irisan;
            const f = lepas ? 0 : Math.min(1, irisan / Math.min(pa, pb));
            const d = lepas ? ra + rb + 24 : (ra + rb) - f * (ra + rb - Math.abs(ra - rb));
            const xa = 200 - d / 2, xb = 200 + d / 2;
            const set = (e, o) => Object.keys(o).forEach((k) => e.setAttribute(k, o[k]));
            set(ca, { cx: xa, r: ra });
            set(cb, { cx: xb, r: rb });
            const la = lepas ? xa : xa - ra * 0.45, lb = lepas ? xb : xb + rb * 0.45;
            [ta, va].forEach((e) => e.setAttribute('x', la));
            [tb, vb].forEach((e) => e.setAttribute('x', lb));

            // Elemen SVG tidak punya properti "hidden", jadi tampil/sembunyi lewat style.display
            if (lepas) {
                vi.style.display = 'none';
                modeLbl.textContent = 'Saling Lepas (A ∩ B = ∅)';
            } else {
                vi.style.display = '';
                vi.setAttribute('x', ((xb - rb) + (xa + ra)) / 2);
                vi.textContent = irisan !== null ? fmt(irisan, 4) : '∩';
                modeLbl.textContent = rel === 'independent' ? 'Independen (Beririsan)' : 'Irisan Diketahui';
            }
        }

        radiosRelasi.forEach((radio) => {
            radio.addEventListener('change', () => {
                if (!radio.checked) return;
                aturRelasi();
                hitungDasar();
            });
        });

        function hitungDasar() {
            runSafely('alert-prob', () => {
                const rel = relasiAktif();
                const pa = probability('input-pa', 'P(A)');
                const pb = probability('input-pb', 'P(B)');
                let irisan;
                let langkahIrisan;

                if (rel === 'exclusive') {
                    irisan = 0;
                    langkahIrisan = 'Karena saling lepas, P(A ∩ B) = 0';
                } else if (rel === 'independent') {
                    irisan = pa * pb;
                    langkahIrisan = `Karena independen, P(A ∩ B) = P(A) × P(B) = ${fmt(pa)} × ${fmt(pb)} = ${fmt(irisan)}`;
                } else {
                    irisan = probability('input-pab', 'P(A ∩ B)');
                    langkahIrisan = `Diketahui P(A ∩ B) = ${fmt(irisan)}`;
                }

                if (irisan > Math.min(pa, pb) + 1e-12) {
                    throw new GalatInput('P(A ∩ B) tidak boleh melebihi P(A) atau P(B).', 'input-pab');
                }

                const gabungan = pa + pb - irisan;
                if (gabungan > 1 + 1e-12) {
                    throw new GalatInput(
                        'Kombinasi peluang menghasilkan P(A ∪ B) > 1. Periksa kembali hubungan kejadian.',
                        rel === 'custom' ? 'input-pab' : 'input-pb'
                    );
                }

                output('prob-pa', fmt(pa));
                output('prob-pac', fmt(1 - pa));
                output('prob-pb', fmt(pb));
                output('prob-pbc', fmt(1 - pb));
                output('prob-union', fmt(gabungan));
                output('prob-inter', fmt(irisan));

                const salingLepas = Math.abs(irisan) < 1e-12;
                const independen = Math.abs(irisan - pa * pb) < 1e-10;
                output('chip-lepas', `Saling lepas: ${salingLepas ? 'Ya' : 'Tidak'}`);
                output('chip-independen', `Independen: ${independen ? 'Ya' : 'Tidak'}`);

                sinkronVenn(rel, pa, pb, irisan);

                output('formula-walkthrough', [
                    '1. Komplemen:',
                    `   P(A') = 1 − P(A) = 1 − ${fmt(pa)} = ${fmt(1 - pa)}`,
                    `   P(B') = 1 − P(B) = 1 − ${fmt(pb)} = ${fmt(1 - pb)}`,
                    '2. Irisan kejadian:',
                    `   ${langkahIrisan}`,
                    '3. Gabungan kejadian (A atau B terjadi):',
                    '   P(A ∪ B) = P(A) + P(B) − P(A ∩ B)',
                    `            = ${fmt(pa)} + ${fmt(pb)} − ${fmt(irisan)} = ${fmt(gabungan)} (${fmt(gabungan * 100, 2)}%)`,
                ].join('\n'));
            });
        }

        pasangForm('form-dasar', hitungDasar);

        // Reset: kembalikan nilai awal formulir, lalu hitung ulang agar tampilan sama seperti saat halaman dibuka
        $('btn-reset-prob')?.addEventListener('click', () => {
            $('form-dasar')?.reset();
            setRelasi('exclusive');
            hitungDasar();
        });

        /* =================================================================
           B1. PROBABILITAS BERSYARAT P(A | B)
           ================================================================= */
        function hitungBersyarat() {
            runSafely('alert-cond', () => {
                const irisan = probability('input-cond-ab', 'P(A ∩ B)');
                const pb = probability('input-cond-b', 'P(B)');
                if (pb === 0) throw new GalatInput('P(B) harus lebih besar dari 0 untuk menghitung P(A | B).', 'input-cond-b');
                if (irisan > pb + 1e-12) throw new GalatInput('P(A ∩ B) tidak boleh lebih besar dari P(B).', 'input-cond-ab');

                const hasil = irisan / pb;
                output('res-cond', `${fmt(hasil)} (${fmt(hasil * 100, 2)}%)`);
                output(
                    'cond-interpretasi',
                    `Interpretasi: Apabila kejadian B sudah diketahui terjadi, maka peluang kejadian A ikut terjadi adalah ${fmt(hasil)} atau ${fmt(hasil * 100, 2)}%.`
                );

                output('cond-walkthrough', [
                    `Diketahui: P(A ∩ B) = ${fmt(irisan)} dan P(B) = ${fmt(pb)}`,
                    '1. Rumus probabilitas bersyarat:',
                    '   P(A | B) = P(A ∩ B) / P(B)',
                    '2. Substitusi nilai:',
                    `   P(A | B) = ${fmt(irisan)} / ${fmt(pb)}`,
                    '3. Hasil pembagian:',
                    `   P(A | B) = ${fmt(hasil)} (${fmt(hasil * 100, 2)}%)`,
                ].join('\n'));
            });
        }

        pasangForm('form-cond', hitungBersyarat);

        /* =================================================================
           B2. TEOREMA BAYES
           ================================================================= */

        // Membagi `total` satuan ke tiap bagian (jumlah bagian = 1) dengan metode sisa terbesar,
        // sehingga hasil bulatnya selalu berjumlah tepat `total`.
        const bagiTotal = (bagian, total) => {
            const mentah = bagian.map((x) => x * total);
            const hasil = mentah.map(Math.floor);
            let sisa = total - hasil.reduce((a, b) => a + b, 0);
            mentah.map((x, i) => [x - hasil[i], i]).sort((a, b) => b[0] - a[0]).forEach(([, i]) => { if (sisa-- > 0) hasil[i]++; });
            return hasil;
        };

        // Diagram frekuensi alami (1.000 email = 100 kotak). bagian = [TP, FP, FN, TN]
        function gambarWaffle(bagian, email) {
            const box = $('bayes-waffle');
            if (!box) return;
            const kunci = ['tp', 'fp', 'fn', 'tn'];
            const kotak = bagiTotal(bagian, 100);
            if (!box.children.length) box.innerHTML = Array.from({ length: 100 }, (_, i) => `<span style="--i:${i}"></span>`).join('');
            let idx = 0;
            kunci.forEach((c, q) => { for (let t = 0; t < kotak[q]; t++) box.children[idx++].dataset.c = c; });
            kunci.forEach((c, q) => output('wf-' + c, fmt(email[q], 0)));
        }

        function hitungBayes() {
            runSafely('alert-bayes', () => {
                const prevalensi = percent('input-prevalensi', 'Prevalensi phishing');
                const sensitivitas = percent('input-sensitivitas', 'Sensitivitas deteksi');
                const fpr = percent('input-fpr', 'False positive');

                const pNormal = 1 - prevalensi;
                const pTP = sensitivitas * prevalensi;
                const pFP = fpr * pNormal;
                const pDitandai = pTP + pFP;

                if (pDitandai === 0) {
                    throw new GalatInput('Probabilitas email ditandai bernilai 0, sehingga posterior tidak dapat dihitung.', 'input-sensitivitas');
                }

                const posterior = pTP / pDitandai;
                const bagianTP = posterior * 100;
                const bagianFP = (1 - posterior) * 100;

                // Frekuensi alami dari 1.000 email: [TP, FP, FN, TN] (jumlahnya selalu 1.000)
                const email = bagiTotal([pTP, pFP, prevalensi * (1 - sensitivitas), pNormal * (1 - fpr)], 1000);
                gambarWaffle([pTP, pFP, prevalensi * (1 - sensitivitas), pNormal * (1 - fpr)], email);

                output('bayes-pflag', `${fmt(pDitandai, 4)} (${fmt(pDitandai * 100, 2)}%)`);
                output('bayes-posterior', `${fmt(posterior, 4)} (${fmt(posterior * 100, 2)}%)`);

                $('bar-tp').style.width = `${bagianTP}%`;
                $('bar-fp').style.width = `${bagianFP}%`;
                output('legend-tp', `● Phishing benar (True Positive): ${fmt(bagianTP, 2)}%`);
                output('legend-fp', `● Email normal (False Positive): ${fmt(bagianFP, 2)}%`);

                output(
                    'bayes-interpretasi',
                    `1) Dari seluruh email yang masuk, peluang sistem memberikan tanda mencurigakan adalah ${fmt(pDitandai * 100, 2)}%. ` +
                    `2) Jika sebuah email ditandai oleh sistem, peluang email tersebut benar-benar phishing adalah ${fmt(posterior * 100, 2)}%, ` +
                    `sedangkan sisanya ${fmt(bagianFP, 2)}% merupakan alarm palsu (email normal). ` +
                    `(Ilustrasi: dari 1.000 email, sekitar ${fmt(email[0] + email[1], 0)} email ditandai dan sekitar ${fmt(email[0], 0)} di antaranya benar-benar phishing).`
                );

                output('bayes-walkthrough', [
                    `Diketahui: P(Phishing) = ${fmt(prevalensi, 4)}, P(Normal) = 1 − ${fmt(prevalensi, 4)} = ${fmt(pNormal, 4)}`,
                    '1. Probabilitas email ditandai sistem — P(Ditandai):',
                    '   P(Ditandai) = P(Ditandai | Phishing)·P(Phishing) + P(Ditandai | Normal)·P(Normal)',
                    `               = (${fmt(sensitivitas, 4)} × ${fmt(prevalensi, 4)}) + (${fmt(fpr, 4)} × ${fmt(pNormal, 4)})`,
                    `               = ${fmt(pTP, 4)} + ${fmt(pFP, 4)} = ${fmt(pDitandai, 4)} (${fmt(pDitandai * 100, 2)}%)`,
                    '2. Probabilitas email benar phishing jika ditandai — P(Phishing | Ditandai):',
                    `   P(Phishing | Ditandai) = ${fmt(pTP, 4)} / ${fmt(pDitandai, 4)} = ${fmt(posterior, 4)} (${fmt(posterior * 100, 2)}%)`,
                ].join('\n'));
            });
        }

        pasangForm('form-bayes', hitungBayes);

        $('btn-reset-bayes')?.addEventListener('click', () => {
            $('form-bayes')?.reset();
            hitungBayes();
        });

        /* =================================================================
           C. DISTRIBUSI BINOMIAL & POISSON + GRAFIK PMF SVG
           ================================================================= */
        const logFak = [0, 0];
        const logFaktorial = (n) => {
            for (let i = logFak.length; i <= n; i++) logFak[i] = logFak[i - 1] + Math.log(i);
            return logFak[n];
        };

        const binomialPmf = (n, k, p) => {
            if (k > n) return 0;
            if (p === 0) return k === 0 ? 1 : 0;
            if (p === 1) return k === n ? 1 : 0;
            return Math.exp(
                logFaktorial(n) - logFaktorial(k) - logFaktorial(n - k) + k * Math.log(p) + (n - k) * Math.log1p(-p)
            );
        };

        const poissonPmf = (lambda, k) =>
            lambda === 0 ? (k === 0 ? 1 : 0) : Math.exp(-lambda + k * Math.log(lambda) - logFaktorial(k));

        const kumulatif = (pmf, k) => {
            let jumlah = 0;
            for (let i = 0; i <= k; i++) jumlah += pmf(i);
            return Math.min(1, jumlah);
        };

        // Label sumbu-y: jumlah desimal menyesuaikan ukuran nilai agar tidak tampil sebagai notasi ilmiah
        const labelP = (v) => fmt(v, v >= 0.1 ? 2 : v >= 0.01 ? 3 : 4);
        /* ---------- Pembantu untuk langkah penyelesaian distribusi ---------- */
        const SUPER = '⁰¹²³⁴⁵⁶⁷⁸⁹';
        const sup = (v) => String(v).replace(/\d/g, (d) => SUPER[d]);

        // Angka besar ditulis dalam notasi ilmiah agar baris langkah tetap pendek
        const fmtBesar = (x) => {
            if (!Number.isFinite(x)) return 'sangat besar';
            if (Math.abs(x) < 1e12) return fmt(x, 6);
            const [m, e] = x.toExponential(4).split('e');
            return `${m.replace('.', ',')} × 10${sup(Number(e))}`;
        };

        // Koefisien binomial C(n, k); untuk nilai yang meluap ditampilkan sebagai ≈ 10^x
        const koefBinom = (n, k) => {
            const m = Math.min(k, n - k);
            let r = 1;
            for (let i = 1; i <= m && Number.isFinite(r); i++) r = (r * (n - m + i)) / i;
            if (Number.isFinite(r)) {
                if (r < 9e15) r = Math.round(r);
                return { nilai: r, teks: fmtBesar(r) };
            }
            const log10 = (logFaktorial(n) - logFaktorial(k) - logFaktorial(n - k)) / Math.LN10;
            return { nilai: Infinity, teks: '≈ 10' + sup(Math.floor(log10)) };
        };

        const faktorialNilai = (k) => {
            let r = 1;
            for (let i = 2; i <= k && Number.isFinite(r); i++) r *= i;
            return r;
        };
        const teksFaktorial = (k) => {
            const uraian = k >= 2 && k <= 6 ? Array.from({ length: k }, (_, i) => k - i).join(' × ') + ' = ' : '';
            return `${fmt(k, 0)}! = ${uraian}${fmtBesar(faktorialNilai(k))}`;
        };

        // Uraian jumlah P(0) + P(1) + … + P(k) dalam bentuk simbol dan angka
        const uraianKumulatif = (pmf, k) => {
            const idx = k <= 3 ? Array.from({ length: k + 1 }, (_, i) => i) : [0, 1];
            const simbol = idx.map((i) => `P(${i})`);
            const angka = idx.map((i) => fmt(pmf(i), 4));
            if (k > 3) {
                simbol.push('…', `P(${fmt(k, 0)})`);
                angka.push('…', fmt(pmf(k), 4));
            }
            return { simbol: simbol.join(' + '), angka: angka.join(' + ') };
        };

        // Baris berantai: tanda "=" sejajar di bawah "=" pertama
        const rantai = (awal, bagian) =>
            bagian.map((b, i) => (i ? ' '.repeat(awal.length) : awal) + ' = ' + b);

        function gambarGrafikPMF(containerId, items, targetK) {
            const box = $(containerId);
            if (!box || !items.length) return;
            const w = 440, h = 155, ml = 38, mr = 12, mt = 16, mb = 26;
            const plotW = w - ml - mr, plotH = h - mt - mb;
            const maxP = Math.max(...items.map((d) => d.p), 1e-9);
            const stepW = plotW / items.length;
            const bw = Math.max(0.8, Math.min(26, stepW * 0.68)); // tidak melebihi lebar slot agar batang tidak menumpuk
            const skip = Math.ceil(items.length / 12);
            const sig = items.length + ':' + maxP.toFixed(3);
            const anim = box.dataset.sig !== sig && !KURANGI;
            box.dataset.sig = sig;

            let svg = `<svg viewBox="0 0 ${w} ${h}" class="pmf-svg w-full h-auto${anim ? ' pmf-anim' : ''}" role="img" aria-label="Grafik Fungsi Massa Probabilitas">`;
            // Garis bantu horizontal (0%, 50%, 100% dari maxP)
            [0, 0.5, 1].forEach((r) => {
                const y = mt + plotH * (1 - r);
                const val = maxP * r;
                svg += `<line x1="${ml}" x2="${w - mr}" y1="${y}" y2="${y}" stroke="${r === 0 ? '#94a3b8' : '#e2e8f0'}" stroke-dasharray="${r === 0 ? '0' : '3 4'}" />`;
                svg += `<text x="${ml - 6}" y="${y + 3.5}" text-anchor="end" fill="#64748b">${labelP(val)}</text>`;
            });

            items.forEach((d, idx) => {
                const cx = ml + stepW * (idx + 0.5);
                const bh = (d.p / maxP) * plotH;
                const y = mt + plotH - bh;
                const isTarget = d.k === targetK;
                const fill = isTarget ? '#f59e0b' : '#00685f';
                svg += `<rect class="pmf-bar" data-k="${d.k}" style="--i:${idx}" x="${cx - bw / 2}" y="${y}" width="${bw}" height="${Math.max(1.5, bh)}" rx="3" fill="${fill}" data-p="${fmt(d.p, 6)}" aria-label="X = ${d.k}"></rect>`;
                if (idx % skip === 0 || isTarget) {
                    svg += `<text x="${cx}" y="${h - 8}" text-anchor="middle" fill="${isTarget ? '#b45309' : '#64748b'}" font-weight="${isTarget ? '700' : '500'}">${d.k}</text>`;
                }
            });
            svg += '</svg>';
            box.innerHTML = svg;
        }

        function hitungBinomial() {
            runSafely('alert-bin', () => {
                const n = integer('input-bin-n', 'n', 1);
                const p = probability('input-bin-p', 'p');
                const k = integer('input-bin-k', 'k');
                if (n > 10000) throw new GalatInput('n terlalu besar (maksimal 10.000).', 'input-bin-n');
                if (k > n) throw new GalatInput('Nilai k tidak boleh melebihi jumlah percobaan n.', 'input-bin-k');

                const pmf = (i) => binomialPmf(n, i, p);
                const tepat = pmf(k);
                const sebelum = k === 0 ? 0 : kumulatif(pmf, k - 1);
                const hingga = kumulatif(pmf, k);
                const minimal = k === 0 ? 1 : Math.max(0, 1 - sebelum);

                output('res-bin-eq', `${fmt(tepat, 4)} (${fmt(tepat * 100, 2)}%)`);
                output('res-bin-le', `${fmt(hingga, 4)} (${fmt(hingga * 100, 2)}%)`);
                output('res-bin-ge', `${fmt(minimal, 4)} (${fmt(minimal * 100, 2)}%)`);

                const mean = n * p;
                const sd = Math.sqrt(n * p * (1 - p));
                output('bin-stats-summary', `μ = ${fmt(mean, 2)}, σ = ${fmt(sd, 2)}`);

                // Jendela tampilan batang sekitar k atau seluruh [0..n] bila n <= 30
                const start = n <= 30 ? 0 : Math.max(0, Math.min(k - 12, Math.floor(mean - 4 * sd)));
                const end = n <= 30 ? n : Math.min(n, Math.max(k + 12, Math.ceil(mean + 4 * sd)));
                const seri = [];
                for (let i = start; i <= end; i++) seri.push({ k: i, p: pmf(i) });
                gambarGrafikPMF('chart-bin', seri, k);

                output(
                    'bin-interpretasi',
                    `Dari ${fmt(n, 0)} percobaan dengan peluang sukses ${fmt(p)}, peluang memperoleh tepat ${fmt(k, 0)} sukses adalah ${fmt(tepat * 100, 2)}%, ` +
                    `peluang paling banyak ${fmt(k, 0)} sukses adalah ${fmt(hingga * 100, 2)}%, dan peluang minimal ${fmt(k, 0)} sukses adalah ${fmt(minimal * 100, 2)}%.`
                );

                /* ----- Langkah penyelesaian matematis ----- */
                const q = 1 - p;
                const nn = fmt(n, 0), kk = fmt(k, 0);
                const koef = koefBinom(n, k);
                const pk = p ** k, qk = q ** (n - k);
                const aman = (v, dasar) => v > 0 || dasar === 0 || dasar === 1;
                const langsung = Number.isFinite(koef.nilai) && aman(pk, p) && aman(qk, q);
                const kum = uraianKumulatif(pmf, k);

                output('bin-walkthrough', [
                    `Diketahui: n = ${nn}, p = ${fmt(p)}, k = ${kk}`,
                    '1. Rumus distribusi Binomial:',
                    '   P(X = k) = C(n, k) · pᵏ · (1 − p)ⁿ⁻ᵏ',
                    '2. Koefisien binomial C(n, k):',
                    ...rantai(`   C(${nn}, ${kk})`, [`${nn}! / (${kk}! · ${fmt(n - k, 0)}!)`, koef.teks]),
                    `3. Peluang tepat ${kk} sukses:`,
                    ...rantai(`   P(X = ${kk})`, [
                        `${koef.teks} × ${fmt(p)}${sup(k)} × (1 − ${fmt(p)})${sup(n - k)}`,
                        ...(langsung ? [`${koef.teks} × ${fmtBesar(pk)} × ${fmtBesar(qk)}`] : []),
                        `${fmt(tepat, 4)} (${fmt(tepat * 100, 2)}%)`,
                    ]),
                    ...(langsung ? [] : ['   (nilai antara terlalu besar/kecil untuk', '   ditulis langsung, dihitung lewat logaritma)']),
                    `4. Peluang kumulatif P(X ≤ ${kk}):`,
                    ...rantai(`   P(X ≤ ${kk})`, [kum.simbol, kum.angka, `${fmt(hingga, 4)} (${fmt(hingga * 100, 2)}%)`]),
                    `5. Peluang minimal ${kk} sukses, P(X ≥ ${kk}):`,
                    ...(k === 0
                        ? ['   P(X ≥ 0) = 1 (pasti terjadi)']
                        : rantai(`   P(X ≥ ${kk})`, [
                            `1 − P(X ≤ ${fmt(k - 1, 0)})`,
                            `1 − ${fmt(sebelum, 4)}`,
                            `${fmt(minimal, 4)} (${fmt(minimal * 100, 2)}%)`,
                        ])),
                    '6. Rata-rata dan simpangan baku:',
                    `   μ = n · p = ${nn} × ${fmt(p)} = ${fmt(mean, 2)}`,
                    `   σ = √(n · p · (1 − p)) = √(${nn} × ${fmt(p)} × ${fmt(q)}) = ${fmt(sd, 2)}`,
                ].join('\n'));
            });
        }

        function hitungPoisson() {
            runSafely('alert-poi', () => {
                const lambda = parse('input-poi-l', 'λ');
                const k = integer('input-poi-k', 'k');
                if (lambda < 0 || lambda > 10000) throw new GalatInput('λ harus berada di antara 0 dan 10.000.', 'input-poi-l');
                if (k > 10000) throw new GalatInput('k terlalu besar (maksimal 10.000).', 'input-poi-k');

                const pmf = (i) => poissonPmf(lambda, i);
                const tepat = pmf(k);
                const sebelum = k === 0 ? 0 : kumulatif(pmf, k - 1);
                const hingga = kumulatif(pmf, k);
                const minimal = k === 0 ? 1 : Math.max(0, 1 - sebelum);

                output('res-poi-eq', `${fmt(tepat, 4)} (${fmt(tepat * 100, 2)}%)`);
                output('res-poi-le', `${fmt(hingga, 4)} (${fmt(hingga * 100, 2)}%)`);
                output('res-poi-ge', `${fmt(minimal, 4)} (${fmt(minimal * 100, 2)}%)`);

                const sd = Math.sqrt(lambda);
                output('poi-stats-summary', `μ = ${fmt(lambda, 2)}, σ = ${fmt(sd, 2)}`);

                // Tanpa batas atas 10.000 agar ekor kanan tidak terpotong untuk λ besar
                const maxK = Math.max(k + 4, Math.ceil(lambda + 4 * sd), 10);
                const start = Math.max(0, Math.min(k - 12, Math.floor(lambda - 4 * sd)));
                const end = Math.max(start + 10, maxK);
                const seri = [];
                for (let i = start; i <= end; i++) seri.push({ k: i, p: pmf(i) });
                gambarGrafikPMF('chart-poi', seri, k);

                output(
                    'poi-interpretasi',
                    `Dengan rata-rata ${fmt(lambda)} kejadian per interval, peluang muncul tepat ${fmt(k, 0)} kejadian adalah ${fmt(tepat * 100, 2)}%, ` +
                    `peluang paling banyak ${fmt(k, 0)} kejadian adalah ${fmt(hingga * 100, 2)}%, dan peluang minimal ${fmt(k, 0)} kejadian adalah ${fmt(minimal * 100, 2)}%.`
                );

                /* ----- Langkah penyelesaian matematis ----- */
                const lam = fmt(lambda), kk = fmt(k, 0);
                const pangkat = lambda ** k, fakt = faktorialNilai(k), eks = Math.exp(-lambda);
                const langsung = Number.isFinite(pangkat) && pangkat > 0 && Number.isFinite(fakt) && eks > 0;
                const hasilTepat = `${fmt(tepat, 4)} (${fmt(tepat * 100, 2)}%)`;
                let langkahTepat;

                if (lambda === 0) {
                    langkahTepat = [
                        '2. Karena λ = 0, tidak ada kejadian yang diharapkan:',
                        '   P(X = 0) = 1, sedangkan P(X = k) = 0 untuk k > 0',
                        `3. Peluang tepat ${kk} kejadian:`,
                        `   P(X = ${kk}) = ${hasilTepat}`,
                    ];
                } else if (langsung) {
                    langkahTepat = [
                        '2. Nilai tiap komponen:',
                        `   λᵏ = ${lam}${sup(k)} = ${fmtBesar(pangkat)}`,
                        `   e^(−λ) = e^(−${lam}) = ${fmt(eks, 6)}`,
                        `   k! = ${teksFaktorial(k)}`,
                        `3. Peluang tepat ${kk} kejadian:`,
                        ...rantai(`   P(X = ${kk})`, [
                            `(${fmtBesar(pangkat)} × ${fmt(eks, 6)}) / ${fmtBesar(fakt)}`,
                            `${fmtBesar(pangkat * eks)} / ${fmtBesar(fakt)}`,
                            hasilTepat,
                        ]),
                    ];
                } else {
                    const lnP = -lambda + k * Math.log(lambda) - logFaktorial(k);
                    langkahTepat = [
                        '2. λᵏ, e^(−λ), dan k! terlalu besar/kecil untuk',
                        '   ditulis langsung, sehingga dipakai logaritma:',
                        '   ln P(X = k) = −λ + k · ln λ − ln k!',
                        `3. Peluang tepat ${kk} kejadian:`,
                        ...rantai('   ln P', [`−${lam} + ${kk} × ln(${lam}) − ln(${kk}!)`, fmt(lnP, 4)]),
                        `   P(X = ${kk}) = e^(${fmt(lnP, 4)}) = ${hasilTepat}`,
                    ];
                }
                // k! pada baris "Nilai tiap komponen" sudah memuat awalan "k! =", jadi rapikan
                langkahTepat = langkahTepat.map((b) => b.replace('   k! = ', '   '));

                const kum = uraianKumulatif(pmf, k);
                output('poi-walkthrough', [
                    `Diketahui: λ = ${lam}, k = ${kk}`,
                    '1. Rumus distribusi Poisson:',
                    '   P(X = k) = (λᵏ · e^(−λ)) / k!',
                    ...langkahTepat,
                    `4. Peluang kumulatif P(X ≤ ${kk}):`,
                    ...rantai(`   P(X ≤ ${kk})`, [kum.simbol, kum.angka, `${fmt(hingga, 4)} (${fmt(hingga * 100, 2)}%)`]),
                    `5. Peluang minimal ${kk} kejadian, P(X ≥ ${kk}):`,
                    ...(k === 0
                        ? ['   P(X ≥ 0) = 1 (pasti terjadi)']
                        : rantai(`   P(X ≥ ${kk})`, [
                            `1 − P(X ≤ ${fmt(k - 1, 0)})`,
                            `1 − ${fmt(sebelum, 4)}`,
                            `${fmt(minimal, 4)} (${fmt(minimal * 100, 2)}%)`,
                        ])),
                    '6. Rata-rata dan simpangan baku:',
                    `   μ = σ² = λ = ${lam}`,
                    `   σ = √λ = √${lam} = ${fmt(sd, 2)}`,
                ].join('\n'));
            });
        }

        pasangForm('form-bin', hitungBinomial);
        pasangForm('form-poi', hitungPoisson);

        /* ---------- Tombol Kasus UTS per bagian ---------- */
        $('btn-preset-dasar')?.addEventListener('click', () => {
            isiNilai('input-pa', '0,3');
            isiNilai('input-pb', '0,4');
            setRelasi('exclusive');
            hitungDasar();
        });

        $('btn-preset-bayes')?.addEventListener('click', () => {
            isiNilai('input-prevalensi', '8');
            isiNilai('input-sensitivitas', '92');
            isiNilai('input-fpr', '3');
            hitungBayes();
        });

        /* =================================================================
           D. INTERAKSI TAMBAHAN: slider, hitung langsung, diagram email,
              batang PMF dapat diklik, simulasi, animasi muncul
           ================================================================= */
        const debounce = (fn, ms = 280) => { let t; return () => { clearTimeout(t); t = setTimeout(fn, ms); }; };

        // Slider tersinkron dengan kolom angka
        $$('input[data-slider]').forEach((inp) => {
            const [mn, mx, st] = inp.dataset.slider.split(',').map(Number);
            const rng = document.createElement('input');
            Object.assign(rng, { type: 'range', min: mn, max: mx, step: st, className: 'rng' });
            const nama = document.querySelector(`label[for="${inp.id}"]`)?.textContent.trim() || inp.id;
            rng.setAttribute('aria-label', 'Geser nilai ' + nama);
            const cat = () => rng.style.setProperty('--v', ((rng.value - rng.min) / (rng.max - rng.min || 1)) * 100 + '%');
            const dariTeks = () => {
                const v = Number(inp.value.replace(',', '.'));
                if (Number.isFinite(v)) rng.value = Math.min(Number(rng.max), Math.max(Number(rng.min), v));
                cat();
            };
            rng.addEventListener('input', () => {
                inp.value = String(+rng.value).replace('.', ',');
                inp.removeAttribute('aria-invalid');
                cat();
                inp.dispatchEvent(new Event('input', { bubbles: true }));
            });
            inp.addEventListener('input', dariTeks);
            inp.after(rng);
            dariTeks();
        });
        const inN = $('input-bin-n'), inK = $('input-bin-k');
        inN?.addEventListener('input', () => {
            inK.nextElementSibling.max = Math.max(1, Math.min(100, Number(inN.value) || 1));
            inK.dispatchEvent(new Event('input'));
        });
        inN?.dispatchEvent(new Event('input'));
        // Setelah reset formulir, selaraskan slider dengan nilai bawaan (tanpa memicu hitung ganda)
        $$('form').forEach((fm) => fm.addEventListener('reset', () => setTimeout(() =>
            $$('input[data-slider]', fm).forEach((i) => i.dispatchEvent(new Event('input'))), 0)));

        // Hitung langsung saat nilai berubah
        [['form-dasar', hitungDasar], ['form-cond', hitungBersyarat], ['form-bayes', hitungBayes],
        ['form-bin', hitungBinomial], ['form-poi', hitungPoisson]].forEach(([id, fn]) => $(id)?.addEventListener('input', debounce(fn)));

        {
            const wf = $('bayes-waffle');
            let pin = '', hov = '';
            const terapkan = () => {
                const s = pin || hov;
                if (s) wf.dataset.hl = s; else delete wf.dataset.hl;
                $$('.wf-chip').forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.hl === pin)));
            };
            $$('.wf-chip').forEach((b) => {
                b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { hov = b.dataset.hl; terapkan(); } });
                b.addEventListener('pointerleave', () => { hov = ''; terapkan(); });
                b.addEventListener('click', () => { pin = pin === b.dataset.hl ? '' : b.dataset.hl; terapkan(); });
            });
        }

        // Klik batang PMF untuk mengisi k
        [['chart-bin', 'input-bin-k', hitungBinomial], ['chart-poi', 'input-poi-k', hitungPoisson]].forEach(([c, i, fn]) =>
            $(c)?.addEventListener('click', (e) => {
                const b = e.target.closest('.pmf-bar');
                if (!b) return;
                isiNilai(i, b.dataset.k);
                fn();
            }));

        // Simulasi koin & dadu
        const sim = { n: 0, hit: 0, pts: [] };
        const simTipe = () => document.querySelector('input[name="sim-tipe"]:checked')?.value || 'koin';
        const simTeori = () => (simTipe() === 'koin' ? 0.5 : 1 / 6);
        const simLabel = () => (simTipe() === 'koin' ? 'Angka' : 'mata ' + $('sim-target').value);

        function simGambar() {
            const box = $('chart-sim');
            if (!box) return;
            const w = 440, h = 170, ml = 34, mr = 10, mt = 12, mb = 24, pw = w - ml - mr, ph = h - mt - mb;
            const p = simTeori(), N = Math.max(10, sim.n), lx = Math.log10(N);
            const X = (n) => ml + (pw * Math.log10(Math.max(1, n))) / lx, Y = (v) => mt + ph * (1 - v);
            let s = `<svg viewBox="0 0 ${w} ${h}" class="sim-svg w-full h-auto" role="img" aria-label="Grafik frekuensi relatif terhadap jumlah percobaan">`;
            [0, 1].forEach((v) => { s += `<line x1="${ml}" x2="${w - mr}" y1="${Y(v)}" y2="${Y(v)}" stroke="#e2e8f0"/><text x="${ml - 6}" y="${Y(v) + 3.5}" text-anchor="end" fill="#64748b">${v}</text>`; });
            s += `<line x1="${ml}" x2="${w - mr}" y1="${Y(p)}" y2="${Y(p)}" stroke="#f59e0b" stroke-width="1.6" stroke-dasharray="5 4"/>` +
                `<text x="${w - mr}" y="${Y(p) - 5}" text-anchor="end" fill="#b45309" font-weight="600">P = ${fmt(p, 3)}</text>`;
            for (let t = 1; t <= N; t *= 10) s += `<text x="${X(t)}" y="${h - 6}" text-anchor="middle" fill="#64748b">${fmt(t, 0)}</text>`;
            if (sim.pts.length) {
                const d = sim.pts.map(([n, f], i) => (i ? 'L' : 'M') + X(n).toFixed(1) + ' ' + Y(f).toFixed(1)).join('');
                const [ln, lf] = sim.pts[sim.pts.length - 1];
                s += `<path d="${d}" fill="none" stroke="#00685f" stroke-width="2" stroke-linejoin="round"/><circle cx="${X(ln)}" cy="${Y(lf)}" r="4" class="sim-dot" fill="#00685f"/>`;
            }
            box.innerHTML = s + '</svg>';
        }

        function simTampil(terakhir) {
            const p = simTeori(), f = sim.n ? sim.hit / sim.n : null;
            output('sim-n', fmt(sim.n, 0));
            output('sim-rel', f === null ? '–' : fmt(f, 4));
            output('sim-teori', fmt(p, 4));
            const wajah = $('sim-face');
            wajah.dataset.t = simTipe();
            if (terakhir !== undefined) {
                wajah.textContent = simTipe() === 'dadu' ? terakhir : (terakhir ? 'A' : 'G');
                wajah.classList.remove('roll');
                void wajah.offsetWidth;
                if (!KURANGI) wajah.classList.add('roll');
            } else {
                wajah.textContent = '?';
            }
            output('sim-info', f === null
                ? 'Tekan salah satu tombol lempar untuk memulai simulasi.'
                : `Setelah ${fmt(sim.n, 0)} percobaan, ${simLabel()} muncul ${fmt(sim.hit, 0)} kali: frekuensi relatif ${fmt(f, 4)}, selisih dari peluang teoretis ${fmt(Math.abs(f - p), 4)}.`);

            output('sim-walkthrough', f === null ? '–' : [
                `Diketahui: n = ${fmt(sim.n, 0)} lemparan, ${simLabel()} muncul f = ${fmt(sim.hit, 0)} kali`,
                '1. Peluang teoretis:',
                `   P(${simLabel()}) = ${simTipe() === 'koin' ? '1/2' : '1/6'} = ${fmt(p, 4)}`,
                '2. Frekuensi relatif hasil simulasi:',
                `   f / n = ${fmt(sim.hit, 0)} / ${fmt(sim.n, 0)} = ${fmt(f, 4)}`,
                '3. Selisih terhadap peluang teoretis:',
                `   |f/n − P| = |${fmt(f, 4)} − ${fmt(p, 4)}| = ${fmt(Math.abs(f - p), 4)}`,
            ].join('\n'));
            simGambar();
        }

        function simLempar(m) {
            const dadu = simTipe() === 'dadu', tgt = Number($('sim-target').value);
            let r;
            for (let i = 0; i < m; i++) {
                r = dadu ? 1 + Math.floor(Math.random() * 6) : (Math.random() < 0.5 ? 1 : 0);
                sim.n++;
                if (dadu ? r === tgt : r === 1) sim.hit++;
                if (sim.n <= 60 || sim.n % Math.ceil(sim.n / 60) === 0) sim.pts.push([sim.n, sim.hit / sim.n]);
            }
            const akhir = sim.pts[sim.pts.length - 1];
            if (!akhir || akhir[0] !== sim.n) sim.pts.push([sim.n, sim.hit / sim.n]);
            simTampil(r);
        }

        function simReset() {
            sim.n = 0; sim.hit = 0; sim.pts = [];
            if ($('sim-target-wrap')) $('sim-target-wrap').hidden = simTipe() === 'koin';
            simTampil();
        }

        $$('[data-sim]').forEach((b) => b.addEventListener('click', () => simLempar(Number(b.dataset.sim))));

        const jalankanSimManual = () => {
            const inp = $('sim-manual-n');
            const jml = parseInt(inp?.value, 10);
            if (!Number.isFinite(jml) || jml < 1) {
                toast('Masukkan jumlah lemparan minimal 1', 'warning-circle');
                inp?.focus();
                return;
            }
            const aman = Math.min(jml, 10000);
            if (jml > 10000) {
                inp.value = '10000';
                toast('Maksimal 10.000 lemparan per eksekusi', 'info');
            }
            simLempar(aman);
        };

        $('btn-sim-manual')?.addEventListener('click', jalankanSimManual);
        $('sim-manual-n')?.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                jalankanSimManual();
            }
        });

        $$('input[name="sim-tipe"]').forEach((r) => r.addEventListener('change', simReset));
        $('sim-target')?.addEventListener('change', simReset);
        $('sim-reset')?.addEventListener('click', simReset);

        // Animasi muncul saat digulir
        const muncul = new IntersectionObserver((es) => es.forEach((e) => {
            if (e.isIntersecting) { e.target.classList.add('in'); muncul.unobserve(e.target); }
        }), { threshold: 0.06 });
        $$('[data-reveal]').forEach((el) => muncul.observe(el));

        /* =================================================================
           E. ANIMASI & INTERAKSI PREMIUM
           ================================================================= */
        // 1) Angka berhitung halus menuju nilai baru
        const RE_NUM = /\d[\d.]*(?:,\d+)?/g;
        const keAngka = (t) => Number(t.replace(/\./g, '').replace(',', '.'));
        const bentuk = (v, t) => {
            const d = (t.split(',')[1] || '').length;
            return new Intl.NumberFormat('id-ID', { minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: t.includes('.') }).format(v);
        };
        function tween(el) {
            const ke = el.textContent;
            if (ke === el._w) return;
            cancelAnimationFrame(el._raf);
            const baru = (ke.match(RE_NUM) || []).map(keAngka), lama = el._n;
            el._n = baru;
            el._w = ke;
            if (KURANGI || !lama || !baru.length || lama.length !== baru.length || /\de[-+]/.test(ke) || lama.every((x, i) => x === baru[i])) return;
            const t0 = performance.now();
            const frame = (t) => {
                const k = Math.min(1, (t - t0) / 650), e = 1 - Math.pow(1 - k, 3);
                let i = 0;
                const s = k >= 1 ? ke : ke.replace(RE_NUM, (m) => { const q = i++; return bentuk(lama[q] + (baru[q] - lama[q]) * e, m); });
                el._w = s;
                el.textContent = s;
                if (k < 1) el._raf = requestAnimationFrame(frame);
            };
            el._raf = requestAnimationFrame(frame);
        }
        const twObs = new MutationObserver((l) => l.forEach((m) => tween(m.target.nodeType === 1 ? m.target : m.target.parentElement)));
        $$('.cv').forEach((el) => twObs.observe(el, { childList: true, characterData: true, subtree: true }));

        // 2) Langkah penyelesaian muncul baris demi baris; teks lain memudar masuk
        const teksObs = new MutationObserver((l) => l.forEach((m) => {
            const el = m.target.nodeType === 1 ? m.target : m.target.parentElement;
            if (!el || el.querySelector('.ln')) return;
            if (el.matches('.walkthrough-box')) {
                const baris = el.textContent.split('\n');
                if (baris.length < 2) return;
                el.replaceChildren(...baris.flatMap((b, i) => {
                    const s = document.createElement('span');
                    s.className = 'ln';
                    s.style.setProperty('--i', i);
                    s.textContent = b;
                    return i ? ['\n', s] : [s];
                }));
            } else {
                el.classList.remove('fade-in');
                void el.offsetWidth;
                el.classList.add('fade-in');
            }
        }));
        ['formula-walkthrough', 'bayes-walkthrough', 'cond-walkthrough', 'bin-walkthrough', 'poi-walkthrough', 'sim-walkthrough',
            'cond-interpretasi', 'bayes-interpretasi', 'bin-interpretasi', 'poi-interpretasi',
            'bin-stats-summary', 'poi-stats-summary', 'legend-tp', 'legend-fp', 'chip-lepas', 'chip-independen', 'venn-mode-label']
            .forEach((id) => { const e = $(id); if (e) teksObs.observe(e, { childList: true, characterData: true, subtree: true }); });

        // 4) Sorot kursor pada kartu, indeks tampil kartu hasil
        $$('.panel').forEach((e) => e.classList.add('spot'));
        document.addEventListener('pointermove', (e) => {
            const t = e.target.closest?.('.spot');
            if (!t) return;
            const r = t.getBoundingClientRect();
            t.style.setProperty('--mx', e.clientX - r.left + 'px');
            t.style.setProperty('--my', e.clientY - r.top + 'px');
        }, { passive: true });
        $$('.stats').forEach((s) => [...s.children].forEach((c, i) => c.style.setProperty('--ci', i)));

        // 5) Riak pada tombol
        document.addEventListener('pointerdown', (e) => {
            const b = e.target.closest?.('.btn, .wf-chip');
            if (!b || b.disabled || KURANGI) return;
            const r = b.getBoundingClientRect(), d = Math.max(r.width, r.height) * 2.2;
            const s = document.createElement('span');
            s.className = 'rip';
            Object.assign(s.style, { width: d + 'px', height: d + 'px', left: e.clientX - r.left - d / 2 + 'px', top: e.clientY - r.top - d / 2 + 'px' });
            b.append(s);
            setTimeout(() => s.remove(), 700);
        });

        // 6) Tooltip grafik PMF
        const tip = document.createElement('div');
        tip.id = 'pmf-tip';
        tip.setAttribute('role', 'tooltip');
        document.body.append(tip);
        document.addEventListener('pointermove', (e) => {
            const b = e.target.closest?.('.pmf-bar');
            if (!b) { tip.classList.remove('on'); return; }
            tip.textContent = `P(X = ${b.dataset.k}) = ${b.dataset.p}`;
            const x = Math.min(e.clientX + 14, window.innerWidth - tip.offsetWidth - 8);
            tip.style.transform = `translate(${x}px, ${Math.max(8, e.clientY - 40)}px)`;
            tip.classList.add('on');
        }, { passive: true });

        // 7) Diagram Venn dan kartu hasil saling menyorot
        const sorotKartu = (id, on) => $(id)?.closest('.cell')?.classList.toggle('cell-hl', on);
        const sorotVenn = (ids, on) => ids.forEach((i) => $(i)?.classList.toggle('venn-hl', on));
        [['venn-ca', 'prob-pa'], ['venn-cb', 'prob-pb']].forEach(([c, r]) => {
            $(c)?.addEventListener('pointerenter', () => sorotKartu(r, true));
            $(c)?.addEventListener('pointerleave', () => sorotKartu(r, false));
        });
        [['prob-pa', ['venn-ca']], ['prob-pb', ['venn-cb']], ['prob-inter', ['venn-ca', 'venn-cb']], ['prob-union', ['venn-ca', 'venn-cb']]].forEach(([r, cs]) => {
            const cell = $(r)?.closest('.cell');
            cell?.addEventListener('pointerenter', () => sorotVenn(cs, true));
            cell?.addEventListener('pointerleave', () => sorotVenn(cs, false));
        });

        /* ---------- Inisialisasi Awal ---------- */
        aturRelasi();
        hitungDasar();
        hitungBersyarat();
        hitungBayes();
        hitungBinomial();
        hitungPoisson();
        simReset();
    }

    /* =====================================================================
       BAGIAN 4 — IKON BANNER INTERAKTIF (animasi saat disentuh / diklik)
       Gaya ada di probabilitas.css (.banner-ico, .is-press, .is-pop).
       ===================================================================== */
    function initIkonBanner() {
        const ico = document.querySelector('[aria-labelledby="judul-halaman"] > div.grid > :first-child');
        if (!ico) return;
        ico.classList.add('banner-ico');

        let popTimer = 0, releaseTimer = 0, pressedAt = 0;

        const pop = () => {
            ico.classList.remove('is-pop');
            void ico.offsetWidth; /* paksa reflow agar animasi bisa diulang */
            ico.classList.add('is-pop');
            clearTimeout(popTimer);
            popTimer = setTimeout(() => ico.classList.remove('is-pop'), 800);
        };

        const lepas = () => {
            /* tahan posisi miring minimal 380 ms supaya ketukan cepat tetap terlihat */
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
        ico.addEventListener('contextmenu', (e) => e.preventDefault()); /* tekan lama di HP */
    }

    siap(() => {
        initIkonBanner();
        if (!$('form-dasar') || !$('form-bayes')) return;
        initHalaman();
        initKalkulatorProbabilitas();
    });
})();