/* Her sayfanın <head> bölümünde yüklenir ve sayfayı masaüstüne bağlar:
   masaüstü penceresinde açıldıysa menüyü gizler, doğrudan adresten
   açıldıysa masaüstünü o pencereyle açar. */
(function () {
    var kok = document.documentElement;

    var masaustu = null;
    try { if (window.parent !== window) masaustu = window.parent.MASAUSTU || null; } catch (e) { /* yabancı çerçeve */ }

    function sayfaAdi(yol) {
        var ad = yol.split('/').pop().replace(/\.html$/, '');
        try { ad = decodeURIComponent(ad); } catch (e) { /* bozuk adres */ }
        return ad === 'index' ? '' : ad;
    }

    // Doğrudan /neontetris gibi bir adresten gelindiyse masaüstünü o pencereyle aç.
    // Arama motorları yönlendirilmez; her sayfa kendi adresiyle dizinde kalır.
    if (window.parent === window && sayfaAdi(location.pathname) &&
        !/bot|crawl|spider|slurp|preview|lighthouse/i.test(navigator.userAgent)) {
        kok.style.visibility = 'hidden';
        location.replace('/?ac=' + encodeURIComponent(sayfaAdi(location.pathname)));
        return;
    }

    if (masaustu) {
        kok.classList.add('pencerede');

        // Pencere küçültülünce oyunlar ve sayaçlar dursun, açılınca sürsün.
        // Bu dosya sayfanın kodundan önce çalıştığı için onlar bu sürümleri kullanır.
        var durdu = false, bekleyen = [];
        var kare = window.requestAnimationFrame.bind(window);
        var aralik = window.setInterval.bind(window);
        window.requestAnimationFrame = function (is) {
            return kare(function (t) { if (durdu) bekleyen.push(is); else is(t); });
        };
        window.setInterval = function (is, ms) {
            return aralik(function () { if (!durdu) is(); }, ms);
        };
        window.pencereDurdur = function (d) {
            durdu = d;
            if (!d) bekleyen.splice(0).forEach(function (is) { window.requestAnimationFrame(is); });
        };

        document.addEventListener('pointerdown', function () { masaustu.odakla(window); }, true);

        // Site içi bağlantılar bu pencerede değil, kendi penceresinde açılsın
        document.addEventListener('click', function (e) {
            var a = e.target.closest && e.target.closest('a[href]');
            if (!a || a.target || a.hasAttribute('download') || !/^http/.test(a.protocol) || e.ctrlKey || e.metaKey || e.shiftKey || a.origin !== location.origin) return;
            e.preventDefault();
            var ad = sayfaAdi(a.pathname);
            if (ad) masaustu.ac(ad, a); else masaustu.kapat(window);
        });
    }
})();
