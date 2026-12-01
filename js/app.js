/* =========================================================
   app.js — Utilitas Bersama StatKit
   Dimuat di statistika.html & probabilitas.html (defer).
   ========================================================= */
(function () {
    'use strict';

    const $ = (sel, root) => (root || document).querySelector(sel);
    const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

    function parseNumber(text) {
        if (typeof text === 'number') return text;
        let s = String(text == null ? '' : text).trim().replace(/\s+/g, '');
        if (s === '') return NaN;
        s = s.replace(/%$/, '');
        if (!/^[+-]?[\d.,]+$/.test(s)) return NaN;

        const lastDot = s.lastIndexOf('.');
        const lastComma = s.lastIndexOf(',');

        if (lastDot !== -1 && lastComma !== -1) {
            if (lastComma > lastDot) s = s.replace(/\./g, '').replace(',', '.');
            else s = s.replace(/,/g, '');
        } else if (lastComma !== -1) {
            s = (s.match(/,/g).length === 1) ? s.replace(',', '.') : s.replace(/,/g, '');
        } else if (lastDot !== -1 && s.match(/\./g).length > 1) {
            s = s.replace(/\./g, '');
        }
        const n = Number(s);
        return Number.isFinite(n) ? n : NaN;
    }

    function fmt(n, digits) {
        if (n === null || n === undefined || Number.isNaN(n)) return '–';
        if (!Number.isFinite(n)) return n > 0 ? '∞' : '−∞';
        const d = (digits === undefined) ? 4 : digits;
        const rounded = Math.abs(n) < 1e-12 ? 0 : n;
        return rounded.toLocaleString('id-ID', {
            minimumFractionDigits: 0,
            maximumFractionDigits: d
        });
    }

    function showAlert(el, message) {
        if (typeof el === 'string') el = document.getElementById(el);
        if (!el) return;
        el.textContent = message;
        el.hidden = false;
    }

    function hideAlert(el) {
        if (typeof el === 'string') el = document.getElementById(el);
        if (!el) return;
        el.textContent = '';
        el.hidden = true;
    }

    window.App = {
        $,
        $$,
        parseNumber,
        fmt,
        showAlert,
        hideAlert
    };

    function initRelasiToggle() {
        const sel = $('#select-relasi');
        const wrap = $('#wrapper-pab');
        if (!sel || !wrap) return;
        const update = () => { wrap.hidden = (sel.value !== 'custom'); };
        sel.addEventListener('change', update);
        update();
    }

    function initAlertAutoClear() {
        $$('[role="alert"]').forEach((alertEl) => {
            const scope = alertEl.closest('form, section');
            if (!scope) return;
            scope.addEventListener('input', () => hideAlert(alertEl));
        });
    }

    document.addEventListener('DOMContentLoaded', () => {
        initRelasiToggle();
        initAlertAutoClear();
    });
})();