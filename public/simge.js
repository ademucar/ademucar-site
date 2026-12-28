/* ADEM.OS simgeleri: proje kapaklarıyla aynı dilde, katmanlı çizimler.
   SIMGE.ciz(ad) satır içi svg döndürür. .k1/.k2 katmanları fareyle hafifçe
   kayar, .o ile başlayan parçalar üstüne gelince oynar (masaustu.css). */
var SIMGE = (function () {
    'use strict';
    var KARE = 'M32 2c22.5 0 30 7.5 30 30s-7.5 30-30 30S2 54.5 2 32 9.5 2 32 2z';
    // Her simgenin tek vurgu rengi vardır: [açık, asıl, koyu zemin]
    var RENK = {
        mavi: ['#8fc0ff', '#3b82ff', '#12307e'], mor: ['#cdb0ff', '#9560ff', '#371a86'], turuncu: ['#ffc08a', '#ff7a2e', '#6e2a0c'], yesil: ['#8dffd2', '#22d998', '#06503d'],
        kirmizi: ['#ffb0b6', '#ff4d5e', '#6b1226'], amber: ['#ffe0a0', '#ffb02e', '#684009'], deniz: ['#a4f1ff', '#25c6ec', '#0a4a68'], pembe: ['#ffb6dc', '#ff4aa8', '#651352'], gri: ['#c3cdf0', '#8291c9', '#28335c']
    };
    var tanim = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    tanim.setAttribute('width', 0); tanim.setAttribute('height', 0); tanim.setAttribute('aria-hidden', 'true');
    tanim.style.position = 'absolute';
    tanim.innerHTML = '<defs>' + Object.keys(RENK).map(function (k) {
        var r = RENK[k];
        return '<linearGradient id="z-' + k + '" x1="0" y1="0" x2=".35" y2="1"><stop stop-color="' + r[2] + '"/><stop offset="1" stop-color="#080b1a"/></linearGradient>' +
            '<radialGradient id="i-' + k + '" cx=".5" cy="0" r=".9"><stop stop-color="' + r[1] + '" stop-opacity=".60"/><stop offset="1" stop-color="' + r[1] + '" stop-opacity="0"/></radialGradient>' +
            '<linearGradient id="v-' + k + '" x1="0" y1="0" x2=".3" y2="1"><stop stop-color="' + r[0] + '"/><stop offset=".45" stop-color="' + r[1] + '"/><stop offset="1" stop-color="' + r[1] + '"/></linearGradient>';
    }).join('') + '<clipPath id="g-kare"><path d="' + KARE + '"/></clipPath></defs>';
    document.body.insertBefore(tanim, document.body.firstChild);

    var CIZGI = ' fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';
    function kare(renk, ic) {
        return '<path d="' + KARE + '" fill="url(#z-' + renk + ')"/><path d="' + KARE + '" fill="url(#i-' + renk + ')"/><g clip-path="url(#g-kare)">' + ic + '</g>' +
            '<path d="' + KARE + '" fill="none" stroke="' + RENK[renk][0] + '" stroke-opacity=".55" stroke-width="1.1"/>';
    }
    function yazi(x, y, b, renk, s, ek) {
        return '<text x="' + x + '" y="' + y + '" font-size="' + b + '" fill="' + renk + '" font-weight="600" text-anchor="middle"' + (ek || '') + '>' + s + '</text>';
    }
    // Klasör: arka yüz, içinden çıkan sayfalar, öne devrilen kapak
    function klasor(renk, icindekiler, amblem) {
        var r = RENK[renk];
        return '<path d="M4 15a5 5 0 0 1 5-5h14.5a5 5 0 0 1 3.8 1.8L31 16h24a5 5 0 0 1 5 5v30a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z" fill="' + r[2] + '" stroke="' + r[0] + '" stroke-opacity=".55" stroke-width="1.1"/>' +
            icindekiler +
            '<g class="o-kapak"><path d="M4 27a5 5 0 0 1 5-5h46a5 5 0 0 1 5 5v24a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z" fill="#0b1028"/>' +
            '<path d="M4 27a5 5 0 0 1 5-5h46a5 5 0 0 1 5 5v24a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z" fill="url(#v-' + renk + ')" fill-opacity=".62" stroke="' + r[0] + '" stroke-width="1.2"/>' +
            '<g' + CIZGI + '>' + amblem + '</g></g>';
    }
    function sayfa(x, y, g, h, ic) { return '<rect x="' + x + '" y="' + y + '" width="' + g + '" height="' + h + '" rx="2" fill="#10183a" stroke="#fff" stroke-width="1.4"/>' + (ic || ''); }
    function blok(x, y, dolgu, b) { return '<rect x="' + (x + .8) + '" y="' + (y + .8) + '" width="' + ((b || 10) - 1.6) + '" height="' + ((b || 10) - 1.6) + '" rx="1.6" ' + dolgu + '/>'; }
    var BOS = 'fill="#fff" fill-opacity=".08" stroke="#fff" stroke-width="1.4"';

    var CIZ = {
        hakkimda: function () {
            return kare('mavi', '<g class="k1"><g class="o-salla"><path d="M25-2 32 14l7-16"' + CIZGI + ' stroke-opacity=".6"/><rect x="16" y="17" width="32" height="37" rx="5" fill="#0a1230" stroke="#fff" stroke-width="2"/><path d="M28.5 22h7"' + CIZGI + '/>' +
                '<circle cx="32" cy="33" r="4.8" fill="url(#v-mavi)"/><path d="M22.8 47.5a9.2 8.2 0 0 1 18.4 0z" fill="url(#v-mavi)"/></g></g>');
        },
        // Sitedeki proje halkasının küçüğü
        projeler: function () {
            function k(x, y, g, h, e, d, c) { return '<path class="' + c + '" d="M' + x + ' ' + y + 'q' + g / 2 + ' ' + e + ' ' + g + ' 0v' + h + 'q' + -g / 2 + ' ' + e + ' ' + -g + ' 0z" ' + d + ' stroke-linejoin="round"/>'; }
            return kare('mor', '<g class="k1">' + k(11.5, 18, 11, 8, -1.4, BOS, 'o-ab') + k(26.5, 15.5, 11, 8, -1.7, BOS, 'o-ab') + k(41.5, 18, 11, 8, -1.4, BOS, 'o-ab') + '</g>' +
                '<g class="k2">' + k(5, 33, 15, 14, 1.8, 'fill="#150b38" stroke="#fff" stroke-width="1.6"', 'o-sol') + k(44, 33, 15, 14, 1.8, 'fill="#150b38" stroke="#fff" stroke-width="1.6"', 'o-sag') + k(22, 33.5, 20, 17.5, 2.5, 'fill="url(#v-mor)" stroke="#fff" stroke-width="1.8"', 'o-kalk') + '</g>');
        },
        araclar: function () {
            return klasor('mavi',
                '<g class="o-c1">' + sayfa(11, 13, 19, 24, '<path d="M15 18h11"' + CIZGI + ' stroke-width="1.5"/>') + '</g><g class="o-c2">' + sayfa(34, 12, 19, 25, '<path d="M38 17h6"' + CIZGI + ' stroke-width="1.5"/>') + '</g>',
                '<path d="M22 32.5v8M18 36.5h8M38.5 36.5h7M19.2 45l5.6 5.6M24.8 45l-5.6 5.6M38.5 47.8h7M42 43.9v.1M42 51.6v.1"/>');
        },
        oyunlar: function () {
            return klasor('pembe',
                '<g class="o-c1">' + blok(9, 12, BOS) + blok(19, 12, BOS) + blok(19, 22, BOS) + '</g><g class="o-c2"><circle cx="44" cy="20.5" r="7.5" fill="#10183a" stroke="#fff" stroke-width="1.4"/><path d="m42 17 5 3.5-5 3.5z" fill="#fff"/></g>',
                '<path d="M22.5 31.5h19a7.5 7.5 0 0 1 7.3 5.8l1.5 6.5a3.9 3.9 0 0 1-6.8 3.4L40.5 44h-17l-3 3.2a3.9 3.9 0 0 1-6.8-3.4l1.5-6.5a7.5 7.5 0 0 1 7.3-5.8zM22.5 35v5M20 37.5h5M39.5 39.5v.1M43 36v.1"/>');
        },
        // Üstüne gelince mektup zarftan yükselir
        iletisim: function () {
            return kare('turuncu', '<g class="k1"><path d="M11 27 32 12.5 53 27v22a3 3 0 0 1-3 3H14a3 3 0 0 1-3-3z" fill="#2a1007"/><g class="o-mektup"><rect x="17" y="20" width="30" height="26" rx="2" fill="url(#v-turuncu)" stroke="#fff" stroke-width="1.6"/><path d="M23 26.5h18M23 31.5h11"' + CIZGI + ' stroke-width="1.7"/></g>' +
                '<path d="m11 27 21 14 21-14v22a3 3 0 0 1-3 3H14a3 3 0 0 1-3-3z" fill="#1c0b08" stroke="#fff" stroke-width="2" stroke-linejoin="round"/><path d="m12.5 51 13-13.5M51.5 51l-13-13.5"' + CIZGI + ' stroke-width="1.5" stroke-opacity=".6"/></g>');
        },
        // Bugünün tarihi
        takvim: function () {
            var t = new Date();
            return kare('kirmizi', '<g class="k1">' + yazi(32, 20.5, 10, '#ff8c97', t.toLocaleDateString('tr-TR', { month: 'short' }).toLocaleUpperCase('tr'), ' letter-spacing="1"') +
                yazi(32, 49, 29, '#fff', t.getDate(), ' letter-spacing="-1.2"') + '</g>');
        },
        hesap: function () {
            return kare('yesil', '<g class="k1"><path d="M12 48h40"' + CIZGI + ' stroke-opacity=".45" stroke-width="1.5"/><path class="o-b2" d="m12 44 10-6 9 3 9-9 12-6" fill="none" stroke="url(#v-yesil)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><circle cx="52" cy="26" r="3" fill="#fff"/></g>' +
                '<g class="k2">' + yazi(24, 29, 18, '#fff', 'AA', ' letter-spacing="-.500"') + '</g>');
        },
        kum: function () {
            return kare('mor', '<g class="k1"><g class="o-cevir"><path d="M21 14v5c0 7 9 8.5 9 13s-9 6-9 13v5h22v-5c0-7-9-8.5-9-13s9-6 9-13v-5z" fill="#0f0828" stroke="#fff" stroke-width="2" stroke-linejoin="round"/>' +
                '<path d="M25 22h14c-1 4-5 6-7 8.5-2-2.5-6-4.5-7-8.5z" fill="url(#v-mor)"/><path d="M24.5 47.5c0-5 5-7.5 7.5-9 2.5 1.5 7.5 4 7.5 9z" fill="url(#v-mor)"/><path d="M17 13.5h30M17 50.5h30"' + CIZGI + ' stroke-width="2.6"/></g></g>');
        },
        cark: function () {
            var s = '';
            for (var i = 0; i < 8; i++) {
                var a = i * Math.PI / 4 + .05, b = a + Math.PI / 4 - .1, n = function (R, t) { return (32 + R * Math.sin(t)).toFixed(2) + ' ' + (35 - R * Math.cos(t)).toFixed(2); };
                s += '<path d="M' + n(9, a + .08) + 'L' + n(20.5, a) + 'A20.5 20.5 0 0 1 ' + n(20.5, b) + 'L' + n(9, b - .08) + 'A9 9 0 0 0 ' + n(9, a + .08) + 'z" ' + (i % 2 ? BOS : 'fill="url(#v-deniz)" stroke="#fff" stroke-width="1.2"') + ' stroke-linejoin="round"/>';
            }
            return kare('deniz', '<g class="k1"><g class="o-don">' + s + '</g><circle cx="32" cy="35" r="4" fill="#fff"/></g><path class="k2" d="M27.5 7.5h9L32 16.5z" fill="#fff"/>');
        },
        kelime: function () {
            return kare('amber', '<g class="k1"><g class="o-c1"><rect x="10" y="13" width="23" height="25" rx="4.5" fill="#1d1206" stroke="#fff" stroke-width="1.9"/>' + yazi(21.5, 31.6, 17, '#fff', 'A') + '</g></g>' +
                '<g class="k2"><g class="o-c2"><rect x="31" y="26" width="23" height="25" rx="4.5" fill="url(#v-amber)" stroke="#fff" stroke-width="1.9"/>' + yazi(42.5, 44.6, 17, '#2a1700', '7') + '</g></g>' +
                '<path d="m41 14.5 6 6m0-6-6 6M15.5 46h7.5"' + CIZGI + ' stroke="#ffcf7a" stroke-width="2.3"/>');
        },
        harf: function () {
            return kare('yesil', '<g class="k1">' + 'WORDLE'.split('').map(function (h, i) {
                var x = 9.5 + i % 3 * 15.5, y = i < 3 ? 17 : 32.5, r = [1, 2, 0, 1, 2, 1][i];
                return '<g class="o-h' + (i + 1) + '"><rect x="' + x + '" y="' + y + '" width="14" height="14" rx="2.5" ' + (r === 1 ? 'fill="#1fa866"' : r === 2 ? 'fill="#d2930f"' : 'fill="#fff" fill-opacity=".12"') + ' stroke="#fff" stroke-opacity=".65" stroke-width="1"/>' + yazi(x + 7, y + 10.5, 9.5, '#fff', h) + '</g>';
            }).join('') + '</g>');
        },
        bayrak: function () {
            return kare('deniz', '<g' + CIZGI + ' stroke-opacity=".40" stroke-width="1.3"><circle cx="32" cy="67" r="32"/><ellipse cx="32" cy="67" rx="13" ry="32"/><path d="M6 52q26 10 52 0"/></g>' +
                '<g class="k1"><path d="M18 12v40"' + CIZGI + ' stroke-width="2.4"/><g class="o-dalga"><path d="M19 14c8-3.5 13 3.5 20 1.5 4-1.2 7-2.2 10-1.3v21c-3.5-.8-6 .1-10 1.3-7 2-12-5-20-1.5z" fill="#d81e35" stroke="#fff" stroke-width="1.5" stroke-linejoin="round"/>' +
                '<path d="M35.6 21.7a5.6 5.6 0 1 0 0 7.4 4.5 4.5 0 1 1 0-7.4z" fill="#fff"/><path d="m41.6 25.4-3 1 1.850-2.6v3.2l-1.850-2.6z" fill="#fff" stroke="#fff" stroke-width=".7" stroke-linejoin="round"/></g></g>');
        },
        yilan: function () {
            var y = [[1, 4], [2, 4], [3, 4], [4, 4], [4, 3], [4, 2], [3, 2], [2, 2], [1, 2], [1, 1], [1, 0], [2, 0], [3, 0]];
            return kare('yesil', '<g class="k1">' + y.map(function (p, i) { return blok(9 + p[0] * 8, 12.5 + p[1] * 8, i === 12 ? 'fill="#fff"' : 'fill="url(#v-yesil)" fill-opacity="' + (.35 + i * .055).toFixed(2) + '"', 8); }).join('') + '</g>' +
                '<g class="k2"><g class="o-c2"><circle cx="53" cy="16.5" r="3.3" fill="#ff5263"/></g></g>');
        },
        kus: function () {
            return kare('turuncu', '<g class="k1"><path d="M47-2v17h8V-2M47 66V45h8v21"' + CIZGI + ' stroke-opacity=".7" stroke-width="1.6"/><path d="M45 15h12v4.5H45zM45 40.5h12V45H45z" fill="#2a1007" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></g>' +
                '<g class="k2"><g class="o-ucus" stroke="#fff" stroke-width="1.4" stroke-linejoin="round"><path d="M9 34 24 27l-3 12z" fill="#a8430f"/><path d="M24 27 38 29 21 39z" fill="url(#v-turuncu)"/><path class="o-kanat" d="M24 27 17 14l17 14.4z" fill="#ffd0a8"/><path d="m38 29-17 10 12 1z" fill="#d95a17"/><path d="m38 29 5.5 2.5-7.5 3z" fill="#fff"/></g></g>');
        },
        blok: function () {
            var D = 'fill="url(#v-pembe)" stroke="#fff" stroke-width="1.2"';
            return kare('pembe', '<g class="k1">' + [[12, 42], [12, 32], [22, 42], [32, 42], [42, 42]].map(function (p) { return blok(p[0], p[1], BOS); }).join('') + '</g>' +
                '<g class="k2"><g class="o-dus">' + [[22, 12], [32, 12], [42, 12], [32, 22]].map(function (p) { return blok(p[0], p[1], D); }).join('') + '</g></g>');
        }
    };
    // Bağlantı logoları
    CIZ.site = function () { return kare('mavi', '<g class="k1"' + CIZGI + ' stroke-width="2.4"><g class="o-kure"><circle cx="32" cy="32" r="17"/><ellipse cx="32" cy="32" rx="7.400" ry="17"/><path d="M15.500 32h33M18 23.300h28M18 40.700h28"/></g></g>'); };
    CIZ.github = function () { return kare('gri', '<g class="k1"><path transform="translate(14.600 14.800) scale(1.450)" fill="#fff" d="M12 .297c-6.630 0-12 5.373-12 12 0 5.303 3.438 9.800 8.205 11.385.6.113.82-.258.82-.577 0-.285-.010-1.040-.015-2.040-3.338.724-4.042-1.610-4.042-1.610C4.422 18.070 3.633 17.700 3.633 17.700c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.070 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.760-1.605-2.665-.3-5.466-1.332-5.466-5.930 0-1.310.465-2.380 1.235-3.220-.135-.303-.540-1.523.105-3.176 0 0 1.005-.322 3.300 1.230.960-.267 1.980-.399 3-.405 1.020.006 2.040.138 3 .405 2.280-1.552 3.285-1.230 3.285-1.230.645 1.653.240 2.873.120 3.176.765.840 1.230 1.910 1.230 3.220 0 4.610-2.805 5.625-5.475 5.920.420.360.810 1.096.810 2.220 0 1.606-.015 2.896-.015 3.286 0 .315.210.690.825.570C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12"/></g>'); };
    CIZ.linkedin = function () { return kare('mavi', '<g class="k1" fill="#fff"><circle cx="20.500" cy="20" r="3.800"/><path d="M17.200 27h6.600v20h-6.600zM29 27h6.300v2.800c1.200-2 3.600-3.400 6.700-3.400 5.800 0 8 3.700 8 9.800V47h-6.600V37.200c0-3-.9-5-3.500-5-2.900 0-4.300 2.100-4.300 5.200V47H29z"/></g>'); };
    CIZ.instagram = function () { return kare('pembe', '<g class="k1"' + CIZGI + ' stroke-width="3"><rect x="15.500" y="15.500" width="33" height="33" rx="10"/><circle cx="32" cy="32" r="7.800"/><path d="M41.300 22.700v.1" stroke-width="4"/></g>'); };
    CIZ.medium = function () { return kare('gri', '<g class="k1" fill="#fff"><circle cx="23" cy="32" r="10.500"/><ellipse cx="41" cy="32" rx="5.300" ry="9.900"/><ellipse cx="50" cy="32" rx="1.900" ry="8.900"/></g>'); };
    CIZ.pencere = null;

    return {
        varMi: function (ad) { return !!CIZ[ad]; },
        ciz: function (ad) { return '<svg class="simge-ciz" data-ad="' + ad + '" viewBox="0 0 64 64" aria-hidden="true">' + CIZ[ad]() + '</svg>'; }
    };
})();
