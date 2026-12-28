/* ADEM.OS: pencere yöneticisi, menü çubuğu, Dock ve menü.
   Uygulama listesi index.html'deki #simgeler ve #klasorler bölümlerinden,
   projeler projeler.html'den okunur. */
(function () {
    'use strict';

    var $ = function (id) { return document.getElementById(id); };
    var kok = document.documentElement;
    var ekran = $('ekran'), alan = $('pencereler'), onizleme = $('onizleme');
    var gorevler = $('gorevler'), dock = $('dock'), baslat = $('baslat'), baslatDugme = $('baslatDugme');
    var ara = $('ara'), sagTik = $('sagTik');

    var AZ = matchMedia('(prefers-reduced-motion: reduce)');
    var DAR = matchMedia('(max-width: 760px), (max-width: 900px) and (orientation: portrait), (orientation: landscape) and (max-height: 460px)');   // telefon ve dik tablet
    var HAFIF = matchMedia('(max-width: 760px), (max-width: 900px) and (orientation: portrait), (orientation: landscape) and (max-height: 460px), (hover: none) and (pointer: coarse)');   // telefon ve tablet: ağır efektler kapalı
    var EGRI = 'cubic-bezier(.22,.7,.2,1)';
    // Yerel basit sunucular uzantısız adresi tanımaz; Vercel tanır
    var UZANTI = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? '.html' : '';

    /* ---------- Uygulama listesi ---------- */
    var uyg = {}, sira = [];
    // Çizimi olan uygulama kendi simgesini, gerisi (proje pencereleri, bağlantılar) çizgi simgeyi alır
    function ik(ad) {
        if (/^resim:/.test(ad)) return '<img class="simge-ciz kapak-ik" src="' + ad.slice(6) + '" alt="" draggable="false">';
        if (SIMGE.varMi(ad)) return SIMGE.ciz(ad);
        return cizgi(ad);
    }
    function cizgi(ad) { return '<svg class="ik" aria-hidden="true"><use href="/simgeler.svg?v=1#' + ad + '"/></svg>'; }
    document.querySelectorAll('#simgeler .simge, #klasorler .simge').forEach(function (a) {
        var b = a.dataset.boyut.split('x'), kl = a.closest('[data-klasor]');
        a.draggable = false;   // simgeler yerinden oynamaz
        var k = a.querySelector('.karo');
        k.innerHTML = ik(k.dataset.ikon);
        var u = {
            id: a.dataset.ac, ad: a.querySelector('.ad').textContent, simge: a, href: a.getAttribute('href'),
            ikon: k.dataset.ikon,
            grup: a.dataset.grup || (kl && kl.dataset.grup), klasor: kl && kl.dataset.klasor,
            g: +b[0], y: +b[1]
        };
        uyg[u.id] = u;
        sira.push(u);
    });
    var masada = sira.filter(function (u) { return !u.klasor; });

    /* ---------- İçeriği bu sayfada kurulan pencereler ---------- */
    function klasorKur(govde, id) {
        var g = document.createElement('div');
        g.className = 'klasor-ic';
        sira.forEach(function (u) {
            if (u.klasor !== id) return;
            var a = u.simge.cloneNode(true);
            egil(a);
            a.addEventListener('click', function (e) {
                if (e.ctrlKey || e.metaKey || e.shiftKey) return;
                e.preventDefault();
                ac(u.id, a.querySelector('.karo'));
            });
            g.appendChild(a);
        });
        govde.appendChild(g);
    }
    uyg.araclar.klasorMu = uyg.oyunlar.klasorMu = true;
    uyg.araclar.kur = uyg.oyunlar.kur = function (govde) { klasorKur(govde, this.id); };
    function baglar(p, kutu) {
        [[p.site, 'site', p.ad + ' sitesini aç'], [p.kod, 'github', p.ad + ' GitHub deposu']].forEach(function (b) {
            if (!b[0]) return;
            var a = document.createElement('a');
            a.href = b[0]; a.target = '_blank'; a.rel = 'noopener'; a.className = 'logo-dugme';
            a.title = b[2]; a.setAttribute('aria-label', b[2]); a.innerHTML = ik(b[1]);
            kutu.appendChild(a);
        });
    }
    function projeU(p) {
        var id = 'proje:' + p.ad;
        return uyg[id] || (uyg[id] = {
            id: id, ad: p.ad, ikon: p.resim ? 'resim:' + p.resim : 'pencere', grup: 'Projeler', yerel: true, g: 720, y: p.resim ? 700 : 330,
            kur: function (govde) {
                var k = document.createElement('article');
                k.className = 'proje-ic';
                if (p.resim) { var r = new Image(); r.src = p.resim; r.alt = p.ad + ' ekran görüntüsü'; k.appendChild(r); }
                var h = document.createElement('h2'), y = document.createElement('p'), a = document.createElement('p'), b = document.createElement('div');
                h.textContent = p.ad; y.textContent = p.yapi; y.className = 'yapi'; a.textContent = p.aciklama; b.className = 'dugmeler';
                baglar(p, b);
                k.append(h, y, a, b);
                govde.appendChild(k);
            }
        });
    }

    var pencereler = [];   // açık olanlar
    var enUst = 1, acilan = 0;

    function olcu() { return { g: alan.clientWidth, y: alan.clientHeight }; }
    function sinirla(d, a, b) { return Math.max(a, Math.min(Math.max(a, b), d)); }

    function yerlestir(p) {
        var k = p.kutu, s = p.el.style;
        s.left = Math.round(k.x) + 'px'; s.top = Math.round(k.t) + 'px';
        s.width = Math.round(k.g) + 'px'; s.height = Math.round(k.y) + 'px';
    }

    /* ---------- Adres çubuğu ve geri tuşu ----------
       Pencere öndeyken adres o sayfanın adresidir: paylaşılabilir, yenilenebilir.
       Geri tuşu öndeki pencereyi kapatır (telefonda beklenen davranış). */
    function adres(p) {
        var yol = p && !p.u.kur ? '/' + encodeURIComponent(p.u.id) + UZANTI : '/';
        var acik = history.state && history.state.pencere;
        if (p && !acik) history.pushState({ pencere: true }, '', yol);
        else history.replaceState({ pencere: !!acik }, '', yol);
        $('ondeAd').textContent = p ? p.u.ad : '';
        document.title = p ? p.u.ad + ' | Adem Uçar' : 'Adem Uçar';
    }
    addEventListener('popstate', function () {
        var p = aktif();
        if (p) kapat(p); else adres(null);
    });

    /* ---------- Hareket ---------- */
    function ucur(p, hedef, geri, bitince) {
        // Pencere, açıldığı yerin yönünden yumuşakça belirir
        if (AZ.matches || !p.el.animate) { if (bitince) bitince(); return; }
        var a = p.el.getBoundingClientRect(), b = hedef && hedef.getBoundingClientRect();
        var kucuk = !b || !b.width
            ? { transform: 'scale(.94)', opacity: 0 }
            : { transform: 'translate(' + (b.left + b.width / 2 - a.left - a.width / 2) * .22 + 'px,' + (b.top + b.height / 2 - a.top - a.height / 2) * .22 + 'px) scale(.86)', opacity: 0 };
        var tam = { transform: 'none', opacity: 1 };
        p.el.style.willChange = 'transform';
        var an = p.el.animate(geri ? [tam, kucuk] : [kucuk, tam],
            { duration: geri ? 200 : HAFIF.matches ? 300 : 420, easing: geri ? 'ease-in' : EGRI });
        function son() { p.el.style.willChange = ''; if (bitince) { bitince(); bitince = null; } }
        an.onfinish = an.oncancel = son;
        setTimeout(son, geri ? 290 : 500);   // sekme arkadayken bitiş olayı gelmeyebilir
    }

    /* Her pencere Mac'teki gibi simgesinin ağzından süzülerek çıkar, küçülünce ve kapanınca aynı
       yoldan geri çekilir. Pencere ince şeritlere bölünür; her şerit huninin o yerdeki enine sıkışır.
       Şeritlerin yolu baştan hesaplanıp tarayıcıya verilir: sayfa o sırada yüklenirken de takılmaz.
       Çerçeveli sayfalar çoğaltılamadığı için hareket boyunca uygulamanın simgesi görünür (.acilis). */
    function yumusak(t) { return t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t); }
    function lamba(p, hedef, geri, bitince) {
        var a = p.el.getBoundingClientRect(), b = hedef && hedef.getBoundingClientRect();
        if (AZ.matches || document.hidden || !p.el.animate || !b || !b.width) { ucur(p, hedef, geri, bitince); return; }
        // Hedef pencerenin hangi yanındaysa huni o yana daralır
        var bx = b.left + b.width / 2, by = b.top + b.height / 2;
        var yan = by > a.bottom - 40 ? 'alt' : bx < a.left ? 'sol' : bx > a.right ? 'sag' : by < a.top + a.height * .35 ? 'ust' : 'alt', yatay = yan === 'sol' || yan === 'sag';
        var yon = yan === 'sol' || yan === 'ust' ? -1 : 1;
        // u: hedefe doğru artan eksen, c: ona dik eksen
        var U0 = yatay ? (yon > 0 ? a.left : -a.right) : (yon > 0 ? a.top : -a.bottom), boyU = yatay ? a.width : a.height, U1 = U0 + boyU;
        var Ut = yon * (yatay ? bx : by), c0 = yatay ? a.top : a.left, enC = yatay ? a.height : a.width;
        var h0 = (yatay ? by : bx) - (yatay ? b.height : b.width) * .36, hEn = (yatay ? b.height : b.width) * .72;

        var N = Math.max(14, Math.min(26, Math.round(boyU / 22))), boy = boyU / N, kutu = document.createElement('div'), serit = [], i;
        kutu.className = 'lamba';
        // Simgeler yalnızca göründükleri şeride konur; kopyalar hafif kalır
        var asil = [].slice.call(p.el.querySelectorAll('svg')), yer = asil.map(function (o) { var r = o.getBoundingClientRect(); return yatay ? [r.left - a.left, r.right - a.left] : [r.top - a.top, r.bottom - a.top]; });
        var kopya = p.el.cloneNode(true);
        kopya.querySelectorAll('iframe, .tutamac').forEach(function (o) { o.remove(); });
        kopya.querySelectorAll('svg').forEach(function (o) { o.textContent = ''; });
        kopya.classList.add('aktif');
        kopya.removeAttribute('role'); kopya.setAttribute('aria-hidden', 'true');
        kopya.style.cssText = 'position:absolute;left:0;top:0;width:' + a.width + 'px;height:' + a.height + 'px;visibility:visible';
        for (i = 0; i < N; i++) {
            var d = document.createElement('div'), k = kopya.cloneNode(true), bas = yon > 0 ? i * boy : boyU - (i + 1) * boy, sv = k.querySelectorAll('svg');
            yer.forEach(function (r, j) { if (sv[j] && r[1] > bas - 4 && r[0] < bas + boy + 4) [].forEach.call(asil[j].childNodes, function (c) { sv[j].appendChild(c.cloneNode(true)); }); });
            d.className = 'serit';
            d.style.cssText = yatay ? 'width:' + (boy + .6) + 'px;height:' + a.height + 'px' : 'width:' + a.width + 'px;height:' + (boy + .6) + 'px';
            var ic = document.createElement('div');
            ic.style.cssText = 'position:absolute;width:' + a.width + 'px;height:' + a.height + 'px;' + (yatay ? 'left:' : 'top:') + -bas + 'px';
            ic.appendChild(k); d.appendChild(ic); kutu.appendChild(d); serit.push(d);
        }

        function kareler(t) {   // t: 0 pencere, 1 simgenin içinde. Bütün şeritlerin o andaki dönüşümü
            var f1 = yumusak(t / .58), f2 = yumusak((t - .2) / .8), uf = U0 + (Ut - U0) * f2, un = U1 + (Ut - U1) * f1;
            function kenar(u) { return yumusak((u - U0) / (Ut - U0 || 1)) * f1; }
            // Yamuk: şeridin iki ucu farklı ende olabilir, komşu şeritler tam birleşir
            function uc(u) { var k = kenar(u); return [c0 + (h0 - c0) * k, (enC + (hEn - enC) * k) / enC]; }
            return serit.map(function (_, i) {
                var u = uf + (un - uf) * i / N, v = uf + (un - uf) * (i + 1) / N;
                var x0 = yon > 0 ? u : -v, x1 = yon > 0 ? v : -u, A = uc(yon > 0 ? u : v), B = uc(yon > 0 ? v : u);
                if (x1 - x0 < .05) x1 = x0 + .05;
                var o = A[1] / B[1], g = (o - 1) / boy, a11 = (x1 * o - x0) / boy, e = (B[0] * o - A[0]) / boy;
                return 'matrix3d(' + (yatay
                    ? [a11, e, 0, g, 0, A[1], 0, 0, 0, 0, 1, 0, x0, A[0], 0, 1]
                    : [A[1], 0, 0, 0, e, a11, 0, g, 0, 0, 1, 0, A[0], x0, 0, 1]).map(function (n) { return n.toFixed(6); }).join() + ')';
            });
        }
        var sure = geri ? 420 : 500, K = Math.round(sure / 8), yol = serit.map(function () { return []; }), bitti = false;
        // Kareler sık ve hazırdır; tarayıcı araya kendi karesini katarsa yamuklar bozulur (steps)
        for (i = 0; i <= K; i++) kareler(geri ? i / K : 1 - i / K).forEach(function (m, j) { yol[j].push({ transform: m, easing: 'steps(1, end)' }); });
        document.body.appendChild(kutu);
        p.el.style.visibility = 'hidden';
        serit.forEach(function (d, j) { d.animate(yol[j], { duration: sure, fill: 'both' }); });
        var sol = [{ opacity: 1 }, { opacity: 1, offset: .86 }, { opacity: 0 }];
        kutu.animate(sol, { duration: sure, fill: 'both', direction: geri ? 'normal' : 'reverse' }).onfinish = son;
        function son() {
            if (bitti) return;
            bitti = true;
            p.ucus = null;
            p.el.style.visibility = '';
            if (bitince) bitince();
            kutu.remove();
        }
        p.ucus = son;
        setTimeout(son, sure + 300);   // sekme arkada kalırsa takılmasın
    }
    function oynat(p, hedef, geri, bitince) {
        if (p.ucus) p.ucus();          // önceki hareket sürüyorsa hemen bitsin
        if (HAFIF.matches) { ucur(p, hedef, geri, bitince); return; }   // telefonda tek parça, hafif büyüme
        var el = p.el, dolu = el.classList.contains('yuklendi');
        function son() { p.ucus = null; el.classList.remove('soluyor'); if (p.yuklu) el.classList.add('yuklendi'); if (bitince) bitince(); }
        el.classList.remove('yuklendi');
        if (!geri || !dolu || AZ.matches || document.hidden) { lamba(p, hedef, geri, son); return; }
        // İçerik kısa sürede simgeye dönüşür, sonra pencere süzülür
        el.classList.add('soluyor');
        var z = setTimeout(function () { p.ucus = null; lamba(p, hedef, geri, son); }, 110);
        p.ucus = function () { clearTimeout(z); son(); };
    }
    // Uygulamanın ekrandaki simgesi: bilgisayarda Dock'ta, telefonda ana ekranda
    function simgesi(u) { var k = u.simge.querySelector('.karo'); return k.getBoundingClientRect().width ? k : u.dok.querySelector('.dok-ic'); }
    // Kapanan pencere çıktığı simgeye döner; o simge artık görünmüyorsa Dock'takine
    function donus(p) {
        var k = p.kaynak;
        if (k && k.isConnected && k.getBoundingClientRect().width) return k;
        return p.u.simge ? simgesi(p.u.klasor ? uyg[p.u.klasor] : p.u) : p.gorev && p.gorev.querySelector('.dok-ic');
    }
    // Penceresi görünürken klasörün kapağı açık durur
    function kapak(p, acik) { if (p.u.klasorMu) { p.u.simge.classList.toggle('acik', acik); p.u.dok.classList.toggle('acik', acik); } }

    function kaydir(p, eski) {
        // Boyut değişimini eski yerinden yeni yerine akıtır
        if (AZ.matches || !p.el.animate) return;
        var a = p.el.getBoundingClientRect();
        p.el.animate([
            { transformOrigin: '0 0', transform: 'translate(' + (eski.left - a.left) + 'px,' + (eski.top - a.top) + 'px) scale(' + eski.width / a.width + ',' + eski.height / a.height + ')' },
            { transformOrigin: '0 0', transform: 'none' }
        ], { duration: 340, easing: EGRI });
    }

    /* ---------- Pencere ---------- */
    var CIZIM = {
        kucult: '<svg viewBox="0 0 12 12"><path d="M1.5 6.5h9"/></svg>',
        buyut: '<svg class="b" viewBox="0 0 12 12"><path d="M1.5 1.5h9v9h-9z"/></svg><svg class="e" viewBox="0 0 12 12"><path d="M1.5 3.5h7v7h-7zM3.5 3.5v-2h7v7h-2"/></svg>',
        kapat: '<svg viewBox="0 0 12 12"><path d="M1.5 1.5l9 9M10.5 1.5l-9 9"/></svg>'
    };

    function ac(id, kaynak) {
        var u = uyg[id];
        if (!u) return null;
        menuKapat();
        var p = pencereler.find(function (x) { return x.u === u; });
        if (p) { if (p.kucuk) goster(p); else one(p, true); return p; }

        var el = document.createElement('section');
        el.className = 'pencere';
        el.setAttribute('role', 'dialog');
        el.setAttribute('aria-label', u.ad);
        el.innerHTML =
            '<div class="pencere-baslik">' + ik(u.ikon) + '<span class="yazi"></span><div class="pencere-tuslar">' +
            '<button type="button" class="kucult" aria-label="Küçült" title="Küçült">' + CIZIM.kucult + '</button>' +
            '<button type="button" class="buyut" aria-label="Ekranı kapla" title="Ekranı kapla">' + CIZIM.buyut + '</button>' +
            '<button type="button" class="kapat" aria-label="Kapat" title="Kapat">' + CIZIM.kapat + '</button>' +
            '</div></div><div class="pencere-govde"></div>' +
            ['k', 'g', 'b', 'd', 'kb', 'kd', 'gb', 'gd'].map(function (y) { return '<div class="tutamac" data-y="' + y + '"></div>'; }).join('');
        el.querySelector('.yazi').textContent = u.ad;

        // İlk yer: ekranın ortası, her pencere biraz kayık
        var o = olcu(), g = Math.min(u.g, o.g - 24), y = Math.min(u.y, o.y - 20);
        var kay = (acilan++ % 5) * 28, x = (o.g - g) / 2 + kay;
        p = {
            u: u, el: el, kucuk: false, yasli: '',
            kutu: { g: g, y: y, x: sinirla(x, 8, o.g - g - 10), t: sinirla((o.y - y) * .42 + kay * .6, 6, o.y - y - 10) }
        };
        pencereler.push(p);
        yerlestir(p);
        alan.appendChild(el);

        var govde = el.querySelector('.pencere-govde');
        if (u.kur) u.kur(govde);
        else {
            govde.innerHTML = '<div class="acilis" aria-hidden="true">' + ik(u.ikon) + '<i></i></div>';
            var c = document.createElement('iframe');
            c.title = u.ad;
            c.addEventListener('load', function () {
                p.yuklu = true;
                if (!p.ucus) el.classList.add('yuklendi');
                if (aktif() === p && !baslat.contains(document.activeElement)) c.contentWindow.focus();
            });
            c.src = '/' + encodeURIComponent(id) + UZANTI;
            govde.appendChild(c);
            p.cerceve = c;
        }

        // Dock'ta yeri olan uygulama kendi simgesini kullanır, ötekiler ayracın sağına eklenir
        p.gorev = u.dok || gorevler.appendChild(dokKur(u));
        p.gorev.classList.add('var');
        if (!u.dok) dokGenislik(p.gorev, true);
        p.kaynak = kaynak;

        el.querySelector('.kucult').addEventListener('click', function () { kucult(p); });
        el.querySelector('.buyut').addEventListener('click', function () { yasla(p, p.yasli === 'tam' ? '' : 'tam'); });
        el.querySelector('.kapat').addEventListener('click', function () { kapat(p); });
        el.addEventListener('pointerdown', function () { one(p); });
        tasima(p);
        boyutlama(p);

        one(p, true);
        kapak(p, true);
        oynat(p, donus(p));
        return p;
    }

    function aktif() { return pencereler.find(function (p) { return p.el.classList.contains('aktif'); }) || null; }

    function one(p, odak) {
        menuKapat();
        if (aktif() !== p) {
            pencereler.forEach(function (x) { x.el.classList.toggle('aktif', x === p); x.gorev.classList.toggle('aktif', x === p); });
            p.el.style.zIndex = ++enUst;
            adres(p);
            sahneDurumu();
        }
        if (odak && p.cerceve) p.cerceve.contentWindow.focus();
    }

    function sonrakine() {
        var acik = pencereler.filter(function (p) { return !p.kucuk; })
            .sort(function (a, b) { return b.el.style.zIndex - a.el.style.zIndex; });
        if (acik.length) one(acik[0], true); else { adres(null); sahneDurumu(); }
    }

    function durdur(p, d) { try { p.cerceve.contentWindow.pencereDurdur(d); } catch (e) { /* yerel pencere */ } }

    function kucult(p) {
        if (p.kucuk) return;
        p.kucuk = true;
        durdur(p, true);
        p.el.classList.remove('aktif');
        p.gorev.classList.remove('aktif');
        p.el.style.pointerEvents = 'none';
        kapak(p, false);
        oynat(p, dokIc(p), true, function () { if (p.kucuk) p.el.hidden = true; });
        sonrakine();
    }

    function goster(p) {
        p.kucuk = false;
        p.el.hidden = false;
        p.el.style.pointerEvents = '';
        durdur(p, false);
        kapak(p, true);
        one(p, true);
        oynat(p, dokIc(p));
    }

    function kapat(p) {
        if (pencereler.indexOf(p) < 0) return;
        pencereler.splice(pencereler.indexOf(p), 1);
        p.el.classList.remove('aktif');
        p.el.style.pointerEvents = 'none';
        if (p.u.dok) p.gorev.classList.remove('var', 'aktif'); else dokGenislik(p.gorev, false);
        durdur(p, true);
        oynat(p, donus(p), true, function () { p.el.remove(); kapak(p, pencereler.some(function (x) { return x.u === p.u && !x.kucuk; })); });
        sonrakine();
    }

    /* ---------- Yaslama: '' | 'tam' | 'sol' | 'sag' ---------- */
    function yaslaKutu(tur) {
        var o = olcu(), yari = Math.floor(o.g / 2);
        return tur === 'tam' ? { x: 0, t: 0, g: o.g, y: o.y }
            : tur === 'sol' ? { x: 0, t: 0, g: yari, y: o.y }
            : { x: yari, t: 0, g: o.g - yari, y: o.y };
    }
    function yasla(p, tur) {
        var eski = p.el.getBoundingClientRect();
        if (!p.yasli && tur) p.onceki = p.kutu;
        p.kutu = tur ? yaslaKutu(tur) : p.onceki;
        p.yasli = tur;
        p.el.classList.toggle('yasli', !!tur);
        yerlestir(p);
        kaydir(p, eski);
        var ad = tur === 'tam' ? 'Eski boyuta dön' : 'Ekranı kapla';
        var b = p.el.querySelector('.buyut');
        b.setAttribute('aria-label', ad); b.title = ad;
        sahneDurumu();
    }

    function surukle(tutan, basla, tasi, birak) {
        tutan.addEventListener('pointerdown', function (e) {
            if (e.button || DAR.matches || e.target.closest('button')) return;
            var x0 = e.clientX, y0 = e.clientY, basladi = false;
            tutan.setPointerCapture(e.pointerId);
            function hareket(m) {
                if (!basladi) {
                    if (Math.hypot(m.clientX - x0, m.clientY - y0) < 4) return;
                    basladi = true;
                    document.body.classList.add('tutuluyor');
                    basla(x0, y0);
                }
                tasi(m.clientX - x0, m.clientY - y0, m);
            }
            function bitir(m) {
                tutan.removeEventListener('pointermove', hareket);
                tutan.removeEventListener('pointerup', bitir);
                tutan.removeEventListener('pointercancel', bitir);
                document.body.classList.remove('tutuluyor');
                birak(basladi, m);
            }
            tutan.addEventListener('pointermove', hareket);
            tutan.addEventListener('pointerup', bitir);
            tutan.addEventListener('pointercancel', bitir);
        });
    }

    function tasima(p) {
        var bas, hedef, baslik = p.el.querySelector('.pencere-baslik');
        surukle(baslik, function (x) {
            if (p.yasli) {
                // Yaslı pencere sürüklenince eski boyutuna döner, imlecin altında kalır
                var oran = (x - p.kutu.x) / p.kutu.g;
                p.kutu = { g: p.onceki.g, y: p.onceki.y, x: x - p.onceki.g * oran, t: 0 };
                p.yasli = '';
                p.el.classList.remove('yasli');
            }
            bas = { x: p.kutu.x, t: p.kutu.t };
        }, function (dx, dy, m) {
            var o = olcu();
            p.kutu = {
                g: p.kutu.g, y: p.kutu.y,
                x: sinirla(bas.x + dx, 110 - p.kutu.g, o.g - 90),
                t: sinirla(bas.t + dy, 0, o.y - 38)
            };
            yerlestir(p);
            hedef = m.clientX < 8 ? 'sol' : m.clientX > innerWidth - 8 ? 'sag' : m.clientY < alan.getBoundingClientRect().top + 4 ? 'tam' : '';
            onizleme.classList.toggle('acik', !!hedef);
            var k = hedef ? yaslaKutu(hedef) : p.kutu, s = onizleme.style;
            var ic = hedef ? 6 : 0;
            s.left = k.x + ic + 'px'; s.top = k.t + ic + 'px';
            s.width = k.g - ic * 2 + 'px'; s.height = k.y - ic * 2 + 'px';
            s.zIndex = enUst;
        }, function (oldu) {
            onizleme.classList.remove('acik');
            if (oldu && hedef) {
                // Eski boyuna dönünce sürüklemenin başladığı yere, ekranın içine gelsin
                var o = olcu();
                p.kutu.x = sinirla(bas.x, 10, Math.max(10, o.g - p.kutu.g - 10));
                p.kutu.t = sinirla(bas.t, 10, Math.max(10, o.y - p.kutu.y - 10));
                yasla(p, hedef);
            }
            hedef = '';
            one(p, true);
        });
        baslik.addEventListener('dblclick', function (e) {
            if (!e.target.closest('button') && !DAR.matches) yasla(p, p.yasli === 'tam' ? '' : 'tam');
        });
    }

    function boyutlama(p) {
        p.el.querySelectorAll('.tutamac').forEach(function (t) {
            var y = t.dataset.y, bas;
            surukle(t, function () { bas = p.kutu; }, function (dx, dy) {
                var k = { x: bas.x, t: bas.t, g: bas.g, y: bas.y }, EG = 320, EY = 240;
                if (/d/.test(y)) k.g = Math.max(EG, bas.g + dx);
                if (/g/.test(y)) k.y = Math.max(EY, bas.y + dy);
                if (/b/.test(y)) { k.g = Math.max(EG, bas.g - dx); k.x = bas.x + bas.g - k.g; }
                if (/k/.test(y)) { k.y = Math.max(EY, bas.y - Math.max(dy, -bas.t)); k.t = bas.t + bas.y - k.y; }
                p.kutu = k;
                yerlestir(p);
            }, function () { one(p, true); });
        });
    }

    /* ---------- Simgeler: yerleri sabit, tıkla aç ---------- */
    try { localStorage.removeItem('ademos-yer'); } catch (e) { /* eski sürümün sakladığı yerler */ }
    masada.forEach(function (u) {
        egil(u.simge);
        u.simge.addEventListener('click', function (e) {
            if (e.ctrlKey || e.metaKey || e.shiftKey) return;
            e.preventDefault();
            ac(u.id, u.simge.querySelector('.karo'));
        });
    });

    /* ---------- Dock ---------- */
    function dokIc(p) { return p.gorev.querySelector('.dok-ic'); }
    function dokKur(u) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'dok';
        b.setAttribute('aria-label', u.ad);
        b.innerHTML = '<span class="dok-ic">' + ik(u.ikon) + '</span><span class="dok-ad" aria-hidden="true"></span>';
        b.lastChild.textContent = u.ad;
        b.addEventListener('click', function (e) {
            if (e.detail > 1) return;                             // çift tıklama açıp hemen küçültmesin
            menuKapat();
            var p = pencereler.find(function (x) { return x.u === u; });
            if (!p) ac(u.id, b.firstChild); else if (p.kucuk) goster(p); else if (aktif() === p) kucult(p); else one(p, true);
        });
        return b;
    }
    masada.forEach(function (u) { u.dok = $('sabit').appendChild(dokKur(u)); });
    // Sonradan eklenen simge yerini yavaşça açar, kapanınca yavaşça bırakır
    function dokGenislik(b, gelsin) {
        if (AZ.matches || DAR.matches || !b.animate) { if (!gelsin) b.remove(); return; }
        var dar = { width: 0, minWidth: 0, opacity: 0 }, tam = { width: b.offsetWidth + 'px', minWidth: b.offsetWidth + 'px', opacity: 1 };
        if (!gelsin) b.disabled = true;
        b.animate(gelsin ? [dar, tam] : [tam, dar], { duration: 300, easing: EGRI, fill: gelsin ? 'none' : 'forwards' });
        if (!gelsin) setTimeout(function () { b.remove(); }, 300);
    }
    // Üstüne gelinen simgenin arkasındaki ışık bir simgeden ötekine kayar. Simgelerin yeri hiç oynamaz.
    var isik = dock.querySelector('.dok-isik');
    dock.addEventListener('pointerover', function (e) {
        var b = e.pointerType === 'mouse' && e.target.closest('.dok');
        if (!b || b.disabled) return;
        if (!isik.classList.contains('acik')) { isik.style.transition = 'none'; }
        isik.style.width = b.offsetWidth + 'px';
        isik.style.transform = 'translateX(' + b.offsetLeft + 'px)';
        isik.offsetWidth;                                         // ilk gelişte kaymadan, yerinde belirsin
        isik.style.transition = '';
        isik.classList.add('acik');
    });
    dock.addEventListener('pointerleave', function () { isik.classList.remove('acik'); });

    // Fare simgenin üstündeyken simge ona doğru hafifçe eğilir, katmanları ayrılır
    function egil(s) {
        if (AZ.matches) return;
        s.addEventListener('pointermove', function (e) {
            if (e.pointerType !== 'mouse') return;
            var r = s.getBoundingClientRect();
            s.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 2 - 1).toFixed(2));
            s.style.setProperty('--my', ((e.clientY - r.top) / r.height * 2 - 1).toFixed(2));
        });
        s.addEventListener('pointerleave', function () { s.style.removeProperty('--mx'); s.style.removeProperty('--my'); });
    }

    /* ---------- Başlat menüsü ---------- */
    var gruplar = {}, menude = [];
    ['Sayfalar', 'Projeler', 'Araçlar', 'Oyunlar'].forEach(function (ad) {
        var g = gruplar[ad] = document.createElement('div');
        g.innerHTML = '<h2></h2>';
        g.firstChild.textContent = ad;
        $('baslatGruplar').appendChild(g);
    });
    function menuyeEkle(u) {
        var a = document.createElement('a');
        a.href = u.href || '/';
        a.innerHTML = u.grup === 'Projeler' ? '<span></span>' : ik(u.ikon) + '<span></span>';
        a.lastChild.textContent = u.ad;
        a.addEventListener('click', function (e) {
            if (e.ctrlKey || e.metaKey) return;
            e.preventDefault();
            ac(u.id, baslatDugme);
        });
        u.satir = a;
        gruplar[u.grup].appendChild(a);
        menude.push(u);
    }
    sira.forEach(function (u) { if (u.grup) menuyeEkle(u); });
    document.querySelectorAll('#tepsi a').forEach(function (a) { $('baslatSosyal').appendChild(a.cloneNode(true)); });

    function sade(s) { return s.toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i'); }
    function gorunenler() { return Object.keys(gruplar).reduce(function (t, k) { return t.concat(menude.filter(function (u) { return u.grup === k && !u.satir.hidden; })); }, []); }
    function suz() {
        var q = sade(ara.value.trim());
        menude.forEach(function (u) {
            u.satir.hidden = !!q && sade(u.ad).indexOf(q) < 0;
            u.satir.style.display = u.satir.hidden ? 'none' : '';
            u.satir.classList.remove('secili');
        });
        Object.keys(gruplar).forEach(function (k) { gruplar[k].style.display = gruplar[k].querySelector('a:not([hidden])') ? '' : 'none'; });
        var g = gorunenler();
        $('sonucYok').hidden = !!g.length;
        if (q && g.length) g[0].satir.classList.add('secili');
    }
    ara.addEventListener('input', suz);
    baslat.addEventListener('keydown', function (e) {
        var g = gorunenler(), i = g.findIndex(function (u) { return u.satir === document.activeElement; });
        if (e.key === 'Enter' && document.activeElement === ara && g.length) { e.preventDefault(); ac(g[0].id, baslatDugme); }
        else if (e.key === 'ArrowDown' && g.length) { e.preventDefault(); g[(i + 1) % g.length].satir.focus(); }
        else if (e.key === 'ArrowUp' && g.length) { e.preventDefault(); if (i <= 0) ara.focus(); else g[i - 1].satir.focus(); }
    });
    function menuAc() {
        sagTik.hidden = true;
        baslat.classList.add('acik');
        baslatDugme.setAttribute('aria-expanded', 'true');
        ara.value = '';
        suz();
        if (!DAR.matches) ara.focus();   // telefonda klavye fırlamasın
    }
    function menuKapat() {
        sagTik.hidden = true;
        baslat.classList.remove('acik');
        baslatDugme.setAttribute('aria-expanded', 'false');
    }
    baslatDugme.addEventListener('click', function () { if (baslat.classList.contains('acik')) menuKapat(); else menuAc(); });
    document.addEventListener('pointerdown', function (e) {
        if (!baslat.contains(e.target) && !baslatDugme.contains(e.target) && !sagTik.contains(e.target)) menuKapat();
    });
    document.addEventListener('keydown', function (e) {
        if (e.key !== 'Escape') return;
        var acikti = baslat.classList.contains('acik');
        menuKapat();
        if (acikti) baslatDugme.focus();
    });

    /* ---------- Sağ tık ---------- */
    ekran.addEventListener('contextmenu', function (e) {
        if (e.target.closest('.pencere') || DAR.matches) return;
        e.preventDefault();
        menuKapat();
        sagTik.hidden = false;
        sagTik.style.left = Math.min(e.clientX, innerWidth - sagTik.offsetWidth - 10) + 'px';
        sagTik.style.top = Math.min(e.clientY, innerHeight - sagTik.offsetHeight - 60) + 'px';
        sagTik.querySelector('button').focus();
    });
    sagTik.addEventListener('click', function (e) {
        var b = e.target.closest('button');
        if (!b) return;
        menuKapat();
        if (b.dataset.is === 'kucult') pencereler.slice().forEach(kucult);
    });

    /* ---------- Saat ---------- */
    (function saatYaz() {
        var t = new Date();
        $('saat').innerHTML = '<b>' + t.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }) + '</b>' +
            t.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', weekday: 'short' });
        setTimeout(saatYaz, 60000 - Date.now() % 60000 + 50);
    })();

    /* ---------- Sahne: çeker ve proje halkası ---------- */
    function sahneDurumu() {
        var ortuk = document.hidden || pencereler.some(function (p) { return !p.kucuk && (p.yasli === 'tam' || DAR.matches); });
        SAHNE.calis(!ortuk);
        SAHNE.duraklat(pencereler.some(function (p) { return !p.kucuk; }));
    }
    document.addEventListener('visibilitychange', sahneDurumu);

    // Öndeki projenin adı yalnızca ekran okuyucuya söylenir; bağlantıları proje penceresindedir
    function ondekiYaz(p) { $('ondekiProje').textContent = p.ad; }
    var sahneVar = SAHNE.kur($('sahne'));
    fetch('/projeler' + UZANTI).then(function (y) { return y.text(); }).then(function (html) {
        SAHNE.projeler(html, ondekiYaz, function (p, yer) {
            // Pencere tıklanan kartın içinden çıkar
            ac(projeU(p).id, yer && { isConnected: true, getBoundingClientRect: function () { return new DOMRect(yer.left - 60, yer.top - 38, 120, 76); } });
        })
            .forEach(function (p) { menuyeEkle(projeU(p)); });
        sahneDurumu();
        if (!sahneVar && !pencereler.length) ac('projeler');   // 3B desteklenmiyorsa liste açılır
    }).catch(function () { /* projeler okunamadı; Projeler simgesi yine çalışır */ });

    /* ---------- Ekran boyutu değişince ---------- */
    var bekle;
    addEventListener('resize', function () {
        clearTimeout(bekle);
        bekle = setTimeout(function () {
            var o = olcu();
            pencereler.forEach(function (p) {
                if (p.yasli) p.kutu = yaslaKutu(p.yasli);
                else {
                    var g = Math.min(p.kutu.g, o.g - 16), y = Math.min(p.kutu.y, o.y - 12);
                    p.kutu = { g: g, y: y, x: sinirla(p.kutu.x, 4, o.g - g - 8), t: sinirla(p.kutu.t, 4, o.y - y - 6) };
                }
                yerlestir(p);
            });
            SAHNE.olc();
            sahneDurumu();
        }, 120);
    });

    /* ---------- Pencere içindeki sayfaların kullandığı kapı (pencere.js) ---------- */
    function bul(w) { return pencereler.find(function (p) { return p.cerceve && p.cerceve.contentWindow === w; }); }
    window.MASAUSTU = {
        ac: ac,
        kapat: function (w) { var p = bul(w); if (p) kapat(p); },
        odakla: function (w) { var p = bul(w); if (p) one(p); }
    };

    /* ---------- Başlangıç ---------- */
    history.replaceState({ pencere: false }, '', location.pathname + location.search);
    var istek = new URLSearchParams(location.search).get('ac');
    adres(null);
    sahneDurumu();
    if (istek && uyg[istek]) ac(istek);
})();
