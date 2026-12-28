/* Oyunların ortak parçaları: keskin tuval, perde (başlangıç ve bitiş ekranı),
   parçacıklar, konfeti, bildirim ve isteğe bağlı ses. */
var OYUN = (function () {
    var AZ = matchMedia('(prefers-reduced-motion: reduce)').matches;
    var DOKUN = matchMedia('(pointer: coarse)').matches;
    function sec(s) { return document.querySelector(s); }
    function sakla(ad, d) { try { if (d === undefined) return parseInt(localStorage.getItem(ad), 10) || 0; localStorage.setItem(ad, d); } catch (e) { /* depolama kapalı */ } return 0; }

    /* Tuvali ekranın gerçek pikseline göre büyütür; çizim yine W x H koordinatlarıyla yapılır */
    function kur(tuval, W, H, yenile) {
        var ctx = tuval.getContext('2d');
        function olc() {
            var k = tuval.clientWidth ? Math.min(2, Math.max(1, tuval.clientWidth / W * (window.devicePixelRatio || 1))) : 2;
            var g = Math.round(W * k), y = Math.round(H * k);
            if (tuval.width !== g || tuval.height !== y) { tuval.width = g; tuval.height = y; }
            ctx.setTransform(g / W, 0, 0, y / H, 0, 0);
            yenile();
        }
        tuval.style.aspectRatio = W + ' / ' + H;
        if (window.ResizeObserver) new ResizeObserver(olc).observe(tuval); else addEventListener('resize', olc);
        requestAnimationFrame(olc);
        return ctx;
    }
    // Bir kez çizilip sonra resim gibi basılan katman
    function katman(W, H, ciz) {
        var t = document.createElement('canvas'), x = t.getContext('2d');
        t.width = W * 2; t.height = H * 2; x.scale(2, 2); ciz(x, W, H);
        return t;
    }

    /* Perde: OYUN.perde({ baslik, metin, puan, rekor, dugme }) açar, OYUN.perde() kapatır */
    function perde(o) {
        var p = sec('.perde');
        p.classList.toggle('acik', !!o);
        if (!o) return;
        p.querySelector('h2').textContent = o.baslik;
        p.querySelector('p').textContent = o.metin || '';
        p.querySelector('.puan').hidden = o.puan === undefined;
        p.querySelector('.puan').textContent = o.puan;
        p.querySelector('.rekor').hidden = !o.rekor;
        p.querySelector('.oyna').textContent = o.dugme;
    }
    function skor(id, d) {
        var e = document.getElementById(id);
        if (e.textContent === String(d)) return;
        e.textContent = d;
        var k = e.parentNode; k.classList.remove('artti'); void k.offsetWidth; if (d) k.classList.add('artti');
    }

    /* Parçacıklar: at(x, y, renkler, adet, hız) ve yazi(x, y, metin, renk) */
    function parcalar() {
        var l = [];
        return {
            at: function (x, y, renk, n, hiz, boy) {
                if (AZ) return;
                for (var i = 0; i < n; i++) {
                    var a = Math.random() * 6.283, h = hiz * (.3 + Math.random() * .7);
                    l.push({ x: x, y: y, vx: Math.cos(a) * h, vy: Math.sin(a) * h, o: 1, s: 1.1 + Math.random(), b: (boy || 3) * (.5 + Math.random()), r: renk[i % renk.length], d: a });
                }
            },
            yazi: function (x, y, m, renk, b) { l.push({ x: x, y: y, vx: 0, vy: -38, o: 1, s: 1, m: m, r: renk, b: b || 20 }); },
            temizle: function () { l = []; },
            var: function () { return l.length > 0; },
            ciz: function (c, dt) {
                l = l.filter(function (p) { return (p.o -= dt * p.s) > 0; });
                l.forEach(function (p) {
                    p.x += p.vx * dt; p.y += p.vy * dt;
                    c.globalAlpha = Math.min(1, p.o * 1.6);
                    c.fillStyle = p.r;
                    if (p.m) {
                        c.font = "700 " + p.b + "px -apple-system, 'SF Pro Display', Inter, sans-serif"; c.textAlign = 'center'; c.textBaseline = 'middle';
                        c.lineWidth = 4; c.lineJoin = 'round'; c.strokeStyle = 'rgba(4,8,18,.85)'; c.strokeText(p.m, p.x, p.y); c.fillText(p.m, p.x, p.y);
                    } else { p.vx *= 1 - 1.8 * dt; p.vy = p.vy * (1 - 1.8 * dt) + 130 * dt; c.beginPath(); c.arc(p.x, p.y, p.b * p.o, 0, 6.284); c.fill(); }
                });
                c.globalAlpha = 1;
            }
        };
    }
    function konfeti() {
        if (AZ) return;
        var t = document.createElement('canvas'), c = t.getContext('2d'), l = [], son = 0, sure = 0;
        t.className = 'konfeti'; t.width = innerWidth; t.height = innerHeight; document.body.appendChild(t);
        for (var i = 0; i < 110; i++) l.push({ x: innerWidth / 2 + (Math.random() - .5) * 160, y: innerHeight * .42, vx: (Math.random() - .5) * 760, vy: -240 - Math.random() * 480, a: Math.random() * 6, h: (Math.random() - .5) * 14, r: ['#ff3b6b', '#ffc928', '#1fcf7a', '#2aa4ff', '#a066ff', '#ff8a1f'][i % 6] });
        requestAnimationFrame(function f(z) {
            var dt = son ? Math.min(.05, (z - son) / 1000) : 0; son = z; sure += dt;
            c.clearRect(0, 0, t.width, t.height);
            l.forEach(function (p) { p.vy += 900 * dt; p.vx *= 1 - .8 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.h * dt; c.save(); c.translate(p.x, p.y); c.rotate(p.a); c.fillStyle = p.r; c.fillRect(-5, -3, 10, 6 * Math.abs(Math.cos(p.a * 1.7)) + 1); c.restore(); });
            if (sure < 2.6) requestAnimationFrame(f); else t.remove();
        });
    }
    var bekle;
    function bildir(m) {
        var b = sec('.bildirim');
        if (!b) { b = document.createElement('div'); b.className = 'bildirim'; b.setAttribute('role', 'status'); document.body.appendChild(b); void b.offsetWidth; }
        b.textContent = m; b.classList.add('acik');
        clearTimeout(bekle); bekle = setTimeout(function () { b.classList.remove('acik'); }, 2200);
    }

    /* Ses: kapalı başlar, düğmeyle açılır, tercih hatırlanır */
    var acik = sakla('oyunSes') === 1, ses;
    var NOTA = { ye: [[520, 0], [780, .07]], altin: [[660, 0], [880, .07], [1320, .14]], zipla: [[430, 0, 640]], puan: [[880, 0], [1175, .08]], bitti: [[330, 0, 200], [220, .16, 90]], don: [[360, 0]], kon: [[150, 0, 90]], sil: [[520, 0], [660, .06], [880, .12]], dogru: [[523, 0], [659, .1], [784, .2], [1047, .3]], yanlis: [[220, 0, 160]], tik: [[1000, 0]], bas: [[620, 0]] };
    function cal(ad) {
        if (!acik) return;
        try {
            ses = ses || new (window.AudioContext || window.webkitAudioContext)();
            if (ses.state === 'suspended') ses.resume();
            NOTA[ad].forEach(function (n) {
                var o = ses.createOscillator(), k = ses.createGain(), t = ses.currentTime + n[1];
                o.type = 'triangle'; o.frequency.setValueAtTime(n[0], t); if (n[2]) o.frequency.exponentialRampToValueAtTime(n[2], t + .14);
                k.gain.setValueAtTime(.0001, t); k.gain.exponentialRampToValueAtTime(.11, t + .012); k.gain.exponentialRampToValueAtTime(.0001, t + .16);
                o.connect(k); k.connect(ses.destination); o.start(t); o.stop(t + .18);
            });
        } catch (e) { /* ses yok */ }
    }
    function sesDugmesi() {
        var s = sec('.skor'); if (!s) return;
        var b = document.createElement('button'); b.type = 'button'; b.className = 'ses';
        function yaz() {
            b.setAttribute('aria-label', acik ? 'Sesi kapat' : 'Sesi aç'); b.title = acik ? 'Sesi kapat' : 'Sesi aç';
            b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H3v6h3l5 4z"/>' + (acik ? '<path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/>' : '<path d="m16 9 6 6M22 9l-6 6"/>') + '</svg>';
        }
        b.addEventListener('click', function () { acik = !acik; sakla('oyunSes', acik ? 1 : 0); yaz(); cal('puan'); b.blur(); });
        yaz(); s.appendChild(b);
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', sesDugmesi); else sesDugmesi();

    return { kur: kur, katman: katman, perde: perde, skor: skor, parcalar: parcalar, konfeti: konfeti, bildir: bildir, cal: cal, sakla: sakla, DOKUN: DOKUN, AZ: AZ };
})();
