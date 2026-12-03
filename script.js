document.addEventListener('DOMContentLoaded', () => {
    // 1. Mobile Navigation Toggle
    const menuToggle = document.getElementById('menuToggle');
    const navLinks = document.getElementById('navLinks');
    const WA_NUMBER = '62895403151482';
    // const FORM_ENDPOINT = 'https://formspree.io/f/mjywnejn';
    const FORM_ENDPOINT = 'https://formspree.io/f/xxxxxxx';

    const waLink = (text) => `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(text)}`;

    function setMenu(open) {
        navLinks.classList.toggle('active', open);
        menuToggle.setAttribute('aria-expanded', String(open));
        menuToggle.setAttribute('aria-label', open ? 'Tutup menu' : 'Buka menu');
    }

    menuToggle.addEventListener('click', () => {
        setMenu(!navLinks.classList.contains('active'));
    });

    // Tutup menu mobile saat link diklik, klik di luar menu, atau tekan Esc
    navLinks.querySelectorAll('a').forEach(link => {
        link.addEventListener('click', () => setMenu(false));
    });

    document.addEventListener('click', (e) => {
        if (!navLinks.contains(e.target) && !menuToggle.contains(e.target)) setMenu(false);
    });

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && navLinks.classList.contains('active')) {
            setMenu(false);
            menuToggle.focus();
        }
    });

    // 2. Konfigurasi Tarif & Satuan Kalkulator
    // GANTI angka ekspres dan diskon sesuai kebijakanmu (ini usulan awal)
    const EXPRESS = { surcharge: 0.5, speedup: 2 }; // +50% biaya, 2x lebih cepat
    const HARD_MAX_FACTOR = 4; // batas ketik manual = batas slider x 4

    const pricingConfig = {
        novel: {
            unit: 'Kata', min: 500, max: 50000, step: 500, defaultVal: 2500,
            rateEnId: 150, rateIdEn: null, capacityPerDay: 1500,
            discountTiers: [{ from: 20000, pct: 5 }, { from: 40000, pct: 10 }]
        },
        manga: {
            unit: 'Halaman', min: 10, max: 300, step: 5, defaultVal: 25,
            rateEnId: 6000, rateIdEn: null, capacityPerDay: 15,
            discountTiers: [{ from: 100, pct: 5 }, { from: 200, pct: 10 }]
        },
        subtitle: {
            unit: 'Menit Video', min: 5, max: 240, step: 5, defaultVal: 24,
            rateEnId: 12000, rateIdEn: null, capacityPerDay: 20,
            discountTiers: [{ from: 100, pct: 5 }, { from: 180, pct: 10 }]
        },
        document: {
            unit: 'Halaman Standar', min: 1, max: 100, step: 1, defaultVal: 5,
            rateEnId: 45000, rateIdEn: 55000, capacityPerDay: 5,
            discountTiers: [{ from: 30, pct: 5 }, { from: 60, pct: 10 }]
        }
    };

    const calcCategory = document.getElementById('calcCategory');
    const btnEnToId = document.getElementById('btnEnToId');
    const btnIdToEn = document.getElementById('btnIdToEn');
    const directionNotice = document.getElementById('directionNotice');
    const wordCountRange = document.getElementById('wordCountRange');
    const qtyInput = document.getElementById('qtyInput');
    const qtyLabel = document.getElementById('qtyLabel');
    const expressToggle = document.getElementById('expressToggle');
    const expressInfo = document.getElementById('expressInfo');
    const unitLabel = document.getElementById('unitLabel');
    const unitValue = document.getElementById('unitValue');
    const minUnit = document.getElementById('minUnit');
    const maxUnit = document.getElementById('maxUnit');
    const totalPrice = document.getElementById('totalPrice');
    const estDays = document.getElementById('estDays');
    const unitRate = document.getElementById('unitRate');
    const discountRow = document.getElementById('discountRow');
    const discountText = document.getElementById('discountText');
    const expressRow = document.getElementById('expressRow');
    const expressText = document.getElementById('expressText');
    const waQuoteBtn = document.getElementById('waQuoteBtn');

    let currentDirection = 'en-id';
    let qty = pricingConfig.novel.defaultVal;

    expressInfo.textContent = `+${Math.round(EXPRESS.surcharge * 100)}% biaya, ${EXPRESS.speedup}x lebih cepat`;

    function formatRupiah(angka) {
        return 'Rp ' + angka.toLocaleString('id-ID');
    }

    function updateDirectionLock() {
        const category = calcCategory.value;
        if (category === 'document') {
            btnIdToEn.disabled = false;
            directionNotice.textContent = '*Kategori Dokumen & Surat Resmi mendukung terjemahan 2 arah (EN ↔ ID).';
        } else {
            btnIdToEn.disabled = true;
            currentDirection = 'en-id';
            btnEnToId.classList.add('active');
            btnIdToEn.classList.remove('active');
            directionNotice.textContent = '*Arah Indonesia → Inggris hanya tersedia untuk kategori Dokumen & Surat Resmi.';
        }
    }

    function resetRangeBounds() {
        const cfg = pricingConfig[calcCategory.value];
        const hardMax = cfg.max * HARD_MAX_FACTOR;

        wordCountRange.min = cfg.min;
        wordCountRange.max = cfg.max;
        wordCountRange.step = cfg.step;

        qty = cfg.defaultVal;
        wordCountRange.value = qty;
        qtyInput.value = qty;
        qtyInput.max = hardMax;
        qtyInput.placeholder = `Maks. ${hardMax.toLocaleString('id-ID')}`;

        unitLabel.textContent = `Jumlah ${cfg.unit}`;
        qtyLabel.textContent = `Atau ketik jumlah ${cfg.unit.toLowerCase()} pastinya`;
        minUnit.textContent = `${cfg.min.toLocaleString('id-ID')} ${cfg.unit}`;
        maxUnit.textContent = `${cfg.max.toLocaleString('id-ID')} ${cfg.unit}`;
    }

    // Semua hitungan harga ada di sini
    function getQuote() {
        const cfg = pricingConfig[calcCategory.value];
        const rate = (currentDirection === 'id-en' && cfg.rateIdEn) ? cfg.rateIdEn : cfg.rateEnId;
        const express = expressToggle.checked;

        const base = qty * rate;
        const tier = cfg.discountTiers.filter(t => qty >= t.from).pop();
        const discountPct = tier ? tier.pct : 0;
        const discount = Math.round(base * discountPct / 100);
        const expressFee = express ? Math.round((base - discount) * EXPRESS.surcharge) : 0;
        const total = base - discount + expressFee;

        const perDay = cfg.capacityPerDay * (express ? EXPRESS.speedup : 1);
        const days = Math.max(1, Math.ceil(qty / perDay));

        return { cfg, rate, express, discountPct, discount, expressFee, total, days };
    }

    function quoteMessage() {
        const q = getQuote();
        const dirLabel = currentDirection === 'en-id' ? 'Inggris → Indonesia' : 'Indonesia → Inggris';
        const extras = [];
        if (q.discountPct) extras.push(`diskon volume ${q.discountPct}%`);
        if (q.express) extras.push('pengerjaan ekspres');
        const extraText = extras.length ? ` (${extras.join(', ')})` : '';

        return `Halo Magish Studio, saya ingin mengajukan lokalisasi untuk kategori ${calcCategory.options[calcCategory.selectedIndex].text} (${dirLabel}) dengan volume ${unitValue.textContent}${extraText}. Estimasi dari kalkulator: ${totalPrice.textContent}.`;
    }

    function calculateQuote() {
        const q = getQuote();

        unitValue.textContent = `${qty.toLocaleString('id-ID')} ${q.cfg.unit}`;
        totalPrice.textContent = formatRupiah(q.total);
        unitRate.textContent = `${formatRupiah(q.rate)} / ${q.cfg.unit.toLowerCase()}`;
        estDays.textContent = `${q.days} - ${q.days + 1} Hari Kerja`;

        discountRow.hidden = q.discountPct === 0;
        discountText.textContent = `${q.discountPct}% (− ${formatRupiah(q.discount)})`;
        expressRow.hidden = !q.express;
        expressText.textContent = `+ ${formatRupiah(q.expressFee)}`;

        // Info untuk pembaca layar dan link WhatsApp
        wordCountRange.setAttribute('aria-valuetext', unitValue.textContent);
        btnEnToId.setAttribute('aria-pressed', String(currentDirection === 'en-id'));
        btnIdToEn.setAttribute('aria-pressed', String(currentDirection === 'id-en'));
        waQuoteBtn.href = waLink(quoteMessage());
    }

    // Event Listeners Kalkulator
    calcCategory.addEventListener('change', () => {
        updateDirectionLock();
        resetRangeBounds();
        calculateQuote();
    });

    btnEnToId.addEventListener('click', () => {
        currentDirection = 'en-id';
        btnEnToId.classList.add('active');
        btnIdToEn.classList.remove('active');
        calculateQuote();
    });

    btnIdToEn.addEventListener('click', () => {
        if (!btnIdToEn.disabled) {
            currentDirection = 'id-en';
            btnIdToEn.classList.add('active');
            btnEnToId.classList.remove('active');
            calculateQuote();
        }
    });

    wordCountRange.addEventListener('input', () => {
        qty = parseInt(wordCountRange.value, 10);
        qtyInput.value = qty;
        calculateQuote();
    });

    qtyInput.addEventListener('input', () => {
        const cfg = pricingConfig[calcCategory.value];
        const raw = parseInt(qtyInput.value, 10);
        if (Number.isNaN(raw) || raw < 1) return; // tunggu sampai angka valid

        const v = Math.min(raw, cfg.max * HARD_MAX_FACTOR);
        if (v !== raw) qtyInput.value = v;
        qty = v;
        wordCountRange.value = Math.min(Math.max(v, cfg.min), cfg.max);
        calculateQuote();
    });

    qtyInput.addEventListener('blur', () => {
        qtyInput.value = qty; // rapikan kalau dibiarkan kosong atau tidak valid
    });

    expressToggle.addEventListener('change', calculateQuote);

        // 2b. Bantuan menghitung jumlah (halaman ke kata, tempel naskah)
    // GANTI sesuai aturanmu (ini usulan awal)
    const CONVERT = {
        novelWordsPerPage: 275,  // novel cetak sekitar 250-300 kata per halaman
        docWordsPerStdPage: 250  // 1 Halaman Standar dokumen = 250 kata
    };

    const countHelper = document.getElementById('countHelper');
    const helperTip = document.getElementById('helperTip');
    const convInput = document.getElementById('convInput');
    const convLabel = document.getElementById('convLabel');
    const convApply = document.getElementById('convApply');
    const convResult = document.getElementById('convResult');
    const pasteText = document.getElementById('pasteText');
    const pasteResult = document.getElementById('pasteResult');
    const pasteApply = document.getElementById('pasteApply');
    const unitNote = document.getElementById('unitNote');

    let convValue = null;
    let pasteValue = null;

    const fmt = (n) => n.toLocaleString('id-ID');

    function setQty(v) {
        const cfg = pricingConfig[calcCategory.value];
        v = Math.min(Math.max(Math.round(v), 1), cfg.max * HARD_MAX_FACTOR);
        qty = v;
        qtyInput.value = v;
        wordCountRange.value = Math.min(Math.max(v, cfg.min), cfg.max);
        calculateQuote();
    }

    // kata menjadi satuan kalkulator
    function wordsToUnit(words) {
        if (calcCategory.value === 'document') {
            return Math.max(1, Math.ceil(words / CONVERT.docWordsPerStdPage));
        }
        return words;
    }

    function updateHelper() {
        const cat = calcCategory.value;
        countHelper.hidden = !(cat === 'novel' || cat === 'document');
        unitNote.hidden = cat !== 'document';

        convInput.value = '';
        pasteText.value = '';
        convResult.textContent = '';
        pasteResult.textContent = '';
        convValue = pasteValue = null;
        convApply.disabled = pasteApply.disabled = true;

        const wordTip = 'Cek jumlah kata di Microsoft Word (tab Review, lalu Word Count) atau Google Docs (Ctrl+Shift+C, di Mac Cmd+Shift+C). Hitung dari naskah asli sebelum diterjemahkan.';

        if (cat === 'novel') {
            helperTip.textContent = wordTip;
            convLabel.textContent = 'Hanya tahu jumlah halaman? Ketik di sini';
            convInput.placeholder = 'Jumlah halaman';
        } else if (cat === 'document') {
            helperTip.textContent = `${wordTip} Satu halaman A4 spasi tunggal biasanya sekitar 2 halaman standar.`;
            convLabel.textContent = 'Sudah tahu jumlah kata? Ketik di sini';
            convInput.placeholder = 'Jumlah kata';
            unitNote.textContent = `1 Halaman Standar = ${CONVERT.docWordsPerStdPage} kata.`;
        }
    }

    convInput.addEventListener('input', () => {
        const n = parseInt(convInput.value, 10);
        if (Number.isNaN(n) || n < 1) {
            convValue = null;
            convResult.textContent = '';
            convApply.disabled = true;
            return;
        }
        if (calcCategory.value === 'novel') {
            convValue = n * CONVERT.novelWordsPerPage;
            convResult.textContent = `≈ ${fmt(convValue)} kata (perkiraan, ${CONVERT.novelWordsPerPage} kata per halaman)`;
        } else {
            convValue = wordsToUnit(n);
            convResult.textContent = `≈ ${fmt(convValue)} Halaman Standar`;
        }
        convApply.disabled = false;
    });

    convApply.addEventListener('click', () => {
        if (convValue) setQty(convValue);
    });

    pasteText.addEventListener('input', () => {
        const words = pasteText.value.trim().split(/\s+/).filter(Boolean).length;
        if (!words) {
            pasteValue = null;
            pasteResult.textContent = '';
            pasteApply.disabled = true;
            return;
        }
        pasteValue = wordsToUnit(words);
        pasteResult.textContent = calcCategory.value === 'document'
            ? `${fmt(words)} kata ≈ ${fmt(pasteValue)} Halaman Standar`
            : `${fmt(words)} kata terhitung`;
        pasteApply.disabled = false;
    });

    pasteApply.addEventListener('click', () => {
        if (pasteValue) setQty(pasteValue);
    });

    calcCategory.addEventListener('change', updateHelper);
    updateHelper();

    // 3. Sinkronisasi ke Form Kontak
    const applyQuoteBtn = document.getElementById('applyQuoteBtn');
    const formCategory = document.getElementById('formCategory');
    const formDirection = document.getElementById('formDirection');
    const clientMessage = document.getElementById('clientMessage');

    function syncFormDirectionLock() {
        const idToEnOption = formDirection.querySelector('option[value="id-en"]');
        if (formCategory.value === 'document') {
            idToEnOption.disabled = false;
        } else {
            idToEnOption.disabled = true;
            formDirection.value = 'en-id';
        }
    }

    formCategory.addEventListener('change', syncFormDirectionLock);

    applyQuoteBtn.addEventListener('click', () => {
        formCategory.value = calcCategory.value;
        syncFormDirectionLock();
        formDirection.value = currentDirection;

        clientMessage.value = quoteMessage();

        document.getElementById('kontak').scrollIntoView({ behavior: 'smooth' });
    });

    // 4. Filter Portofolio
    const filterButtons = document.querySelectorAll('.filter-btn');
    const portfolioCards = document.querySelectorAll('.portfolio-card');

    filterButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            filterButtons.forEach(b => {
                b.classList.remove('active');
                b.setAttribute('aria-pressed', 'false');
            });
            btn.classList.add('active');
            btn.setAttribute('aria-pressed', 'true');

            const filter = btn.getAttribute('data-filter');
            portfolioCards.forEach(card => {
                if (filter === 'all' || card.getAttribute('data-category') === filter) {
                    card.classList.remove('hidden');
                } else {
                    card.classList.add('hidden');
                }
            });
        });
    });

    // 5. Submit Form Kontak & Toast
    const contactForm = document.getElementById('contactForm');
    const toast = document.getElementById('toast');
    let toastTimer;

    function showToast(text, isError = false) {
    toast.textContent = text;
    toast.classList.toggle('error', isError);
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 3500);
}

    contactForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const submitBtn = contactForm.querySelector('button[type="submit"]');
        submitBtn.disabled = true;
        submitBtn.textContent = 'Mengirim...';

        try {
            const res = await fetch(FORM_ENDPOINT, {
                method: 'POST',
                headers: { 'Accept': 'application/json' },
                body: new FormData(contactForm)
            });
            if (!res.ok) throw new Error('Gagal kirim');
            showToast('Permintaan penawaran berhasil dikirim!');
            contactForm.reset();
            syncFormDirectionLock();
        } catch (err) {
            showToast('Gagal mengirim. Coba lagi atau hubungi lewat WhatsApp.', true);
        } finally {
            submitBtn.disabled = false;
            submitBtn.textContent = 'Kirim Permintaan Penawaran';
        }
    });

    // 6. Tombol WhatsApp
    const waFormBtn = document.getElementById('waFormBtn');
    document.getElementById('waFloat').href =
        waLink('Halo Magish Studio, saya ingin bertanya tentang layanan lokalisasi.');

    waFormBtn.addEventListener('click', (e) => {
        const msg = clientMessage.value.trim();
        if (!msg) {
            e.preventDefault();
            clientMessage.focus();
            return;
        }
        const name = document.getElementById('clientName').value.trim() || '(nama belum diisi)';
        const cat = formCategory.options[formCategory.selectedIndex].text;
        const dir = formDirection.options[formDirection.selectedIndex].text;
        waFormBtn.href = waLink(`Halo Magish Studio, saya ${name}.\nKategori: ${cat}\nArah: ${dir}\n\n${msg}`);
    });

    // Inisialisasi awal
    updateDirectionLock();
    resetRangeBounds();
    calculateQuote();
    syncFormDirectionLock();
});