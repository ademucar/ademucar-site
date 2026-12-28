/* Ana ekrandaki üç boyutlu sahne (WebGL2, kütüphanesiz).
   - Projeler, silindir yüzeyine sarılmış kıvrık kartlar hâlinde bir halkada döner.
     Kartlar projeler.html'den okunur; oraya eklenen proje burada da çıkar.
   - Arka plan matematik ve bilgisayar: yerde devre yolları, halkanın
     altında onunla dönen açıölçer, havada formüller
     ve kod satırları, sol altta dört boyutlu küp, sağ altta sinir ağı. Halka dönünce hepsi kayar.
   Sürükle, tekerleği çevir, ok tuşlarını kullan. Öndeki karta tıklamak projeyi açar. */
var SAHNE = (function () {
    var AZ = matchMedia('(prefers-reduced-motion: reduce)').matches;
    var DAR = matchMedia('(max-width: 760px), (max-width: 900px) and (orientation: portrait)');
    // Telefon ve tablet: arka plan bir kez çizilip resim gibi durur (küp ve ağ yok), yalnızca halka çizilir;
    // halka durunca çizim de tamamen durur
    var HAFIF = matchMedia('(max-width: 760px), (max-width: 900px) and (orientation: portrait), (orientation: landscape) and (max-height: 460px), (hover: none) and (pointer: coarse)');
    var YATAY = matchMedia('(orientation: landscape) and (max-height: 460px)');   // simgeler solda yalnız burada
    var YAZI = "-apple-system, 'SF Pro Display', Inter, sans-serif";
    var UZAK = 4.1;                       // kameranın halka merkezine uzaklığı (yarıçap = 1)
    var kap, tuval, arka, gl, W = 1, H = 1, F = 1, egim = .33, kay = 0;
    var projeler = [], n = 0, adim = 1, yari = .3, boy = .37, on = -1, secince, acinca;
    var aci = 0, hedef = 0, suru = 0, gecen = 0, kare = 0, once = 0, etkin = false, durdu = false, bekle = false, sayac = 0, akis = 3.2;   // akis: halkanın dönüş çabukluğu
    var bak = { x: 0, y: 0, hx: 0, hy: 0 }, ustunde = -1, kalkis = [], dugme = [];
    var kartP, altlikP, aciD, zeminP, yuzeyP, yaziP, telP, tozP, kartV, kareV, yuzeyV, yaziV, telV, telB, tozV, yaziD, sembolD, yaziN = 0, TOZ = 0, giris = 0;

    /* ---------- Gölgelendiriciler ---------- */
    var BAS = '#version 300 es\nprecision highp float;';
    var KAMERA = 'uniform vec4 k;uniform vec2 e;uniform vec2 y;' +   // k: F/(W/2), F/(H/2), uzaklık, düşey kayma
        'vec4 izle(vec3 q){float c=cos(e.y),s=sin(e.y);q=vec3(c*q.x+s*q.z,q.y,-s*q.x+c*q.z);' +
        'c=cos(e.x);s=sin(e.x);q=vec3(q.x,c*q.y-s*q.z,s*q.y+c*q.z);' +
        'float w=k.z-q.z;return vec4(q.x*k.x,q.y*k.y+k.w*w,0.,w);}';
    var KART_T = BAS + KAMERA + 'layout(location=0) in vec2 a;uniform float o,h,b,r;out vec2 u;out float t;' +
        'void main(){t=o+a.x*h;u=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=izle(vec3(sin(t)*r,a.y*b,cos(t)*r));}';
    var KART_F = BAS + 'in vec2 u;in float t;out vec4 c;uniform sampler2D m;uniform float g,v,f;' +
        'void main(){float n=cos(t);vec2 q=n<0.?vec2(1.-u.x,u.y):u;' +          // arkadaki kart içten görünür, yazısı düz kalır
        'vec2 d=abs(u-.5)*vec2(1.6,1.)-vec2(.8,.5)+.05;float s=length(max(d,0.))+min(max(d.x,d.y),0.)-.05;' +
        'float w=fwidth(s),a=1.-smoothstep(-w,w,s);' +
        'vec3 x=texture(m,q).rgb;' +
        'x*=n<0.?mix(.34,.78,-n):mix(.45,1.,n);' +                               // yandan bakınca kararır, arkadakiler sönük
        'float y=exp(-pow((t-f)/.16,2.));x+=vec3(.75,.85,1.)*y*.13*(1.-.7*u.y);' + // cam yüzeyde gezen ışık
        'x+=smoothstep(-w*2.6,-w*.6,s)*(.16+.3*y);' +                              // kenarda ince ışık
        'x*=1.+.22*v;a*=smoothstep(.995,.70,abs(sin(t)))*g;c=vec4(x*a,a);}';
    /* Arka plandaki her şey aynı bakışı kullanır. v: yatay ve düşey dönüş, görüş açıları; t: zaman */
    var BAK = 'uniform vec4 v;uniform float t;vec4 bak(vec3 p){p.x+=sin(v.x)*1.6;float z=-p.z,c=cos(v.x),s=sin(v.x),x=p.x*c+z*s;z=z*c-p.x*s;' +
        'c=cos(.2-v.y);s=sin(.2-v.y);return vec4(x/v.z,(p.y*c+z*s)/v.w,0.,z*c-p.y*s);}';
    var DUZ_T = BAS + 'layout(location=0) in vec2 a;out vec2 u;void main(){u=a;gl_Position=vec4(a,0.,1.);}';
    // Boş zemin: ufukta ışıyan lacivert
    var ZEMIN_F = BAS + 'in vec2 u;out vec4 c;uniform vec4 v;uniform float g;' +
        'float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}' +
        'void main(){float y=u.y-tan(.2-v.y)/v.w;vec3 x=vec3(.0020,.0035,.0110)+vec3(.009,.045,.185)*exp(-abs(y)*(y>0.?3.6:4.6))*(1.-.45*u.x*u.x)+vec3(.05,.16,.40)*exp(-abs(y)*16.)*exp(-u.x*u.x*2.4)*.55;' +
        'c=vec4(max(sqrt(x)*g*1.02+(h(gl_FragCoord.xy)-.5)/255.,0.),1.);}';
    // Yer düzlemi hiç inip kalkmaz: devre yolları, yollarda ara sıra bir sinyal ilerler
    var YUZEY_T = BAS + BAK + 'layout(location=0) in vec2 a;out vec2 q;out float z;' +
        'void main(){float d=1.6+a.y*50.;vec3 p=vec3((a.x-.5)*(26.+d*1.9),-2.7,-d);q=p.xz;z=d;gl_Position=bak(p);}';
    var YUZEY_F = BAS + 'in vec2 q;in float z;out vec4 c;uniform float g,t;' +
        'float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}' +
        'float yol(vec2 f,vec2 a,vec2 b,vec2 e){f-=a;b-=a;return length((f-b*clamp(dot(f,b)/dot(b,b),0.,1.))/e);}' +   // parçaya piksel uzaklığı
        'float iz(float d,float k){return 1.-smoothstep(k,k+1.,abs(d));}' +
        'void main(){vec2 w=fwidth(q)+1e-4,m=q+vec2(0.,9.5);float s=smoothstep(.85,.22,max(w.x,w.y));' +
        'vec2 p=q/.92,C=floor(p),f=fract(p)-.5,e=w/.92,S=vec2(.5,0.),O=vec2(0.);' +
        'bool R=h(C)>.44,L=h(C-vec2(1.,0.))>.44,U=h(C+91.7)>.44,D=h(C+91.7-vec2(0.,1.))>.44;int k=int(R)+int(L)+int(U)+int(D);float y=99.;' +
        'if(k==2&&R!=L)y=yol(f,R?S:-S,U?S.yx:-S.yx,e);else{if(R)y=min(y,yol(f,O,S,e));if(L)y=min(y,yol(f,O,-S,e));if(U)y=min(y,yol(f,O,S.yx,e));if(D)y=min(y,yol(f,O,-S.yx,e));}' +
        'float v=iz(y,.35)*s,n=k==1||k>2?iz((length(f)-.11)/max(e.x,e.y),.6)*s:0.;' +
        'float a=pow(.5+.5*cos((abs(m.x)+abs(m.y))*.40-t*1.1+3.*sin(q.x*.13+cos(q.y*.19))),46.);' +
        'vec3 x=(vec3(.05,.20,.70)*.95*v+vec3(.30,.70,1.)*v*a*.85+vec3(.10,.40,.92)*.55*n);' +
        'c=vec4(x*exp(-z*.045)*smoothstep(3.,13.,z)*g*1.25,0.);}';
    // Halkanın altlığı. Kartlarla aynı kamerayla çizilir, o yüzden çemberi tam kartların altına oturur ve
    // onlarla döner: her kartın altında kendi yayı, kart aralarında açı değeri (radyan), dışta açıölçer.
    var ALTLIK_T = BAS + KAMERA + 'layout(location=0) in vec2 a;uniform float j;out vec2 q;void main(){q=a*1.75;gl_Position=izle(vec3(q.x,-j,q.y));}';
    var ALTLIK_F = BAS + 'in vec2 q;out vec4 c;uniform sampler2D m;uniform vec4 p;uniform float g,t;' +      // p: dönüş, kart adımı, kart yarı açısı, kart sayısı
        'float iz(float d,float k){return 1.-smoothstep(k,k+1.,abs(d));}' +
        'void main(){float r=max(length(q),1e-3),A=p.y;vec2 b=q/r,d=vec2(-b.y,b.x),X=dFdx(q),Y=dFdy(q);' +
        'float R=abs(dot(X,b))+abs(dot(Y,b))+1e-5,W=(abs(dot(X,d))+abs(dot(Y,d)))/r+1e-5,T=atan(q.x,q.y),f=T-p.x,on=max(b.y,0.);' +
        'float K=abs(fract(f/A+.5)-.5)*A,B=abs(fract(f/A)-.5)*A,S=A/12.,C=abs(fract(f/S+.5)-.5)*S;' +            // kart ortasına, kart arasına, ince çizgiye uzaklık
        'float y=1.-smoothstep(p.z-W,p.z+W,K),o=mix(.34,1.,pow(on,7.)),arka=mix(.45,1.,smoothstep(-.6,.5,b.y));' +
        'vec3 x=vec3(.30,.58,1.)*y*o*(iz((r-1.)/R,.6)+.34*exp(-pow((r-1.)/.045,2.)));' +
        'float e=iz((r-1.25)/R,.35)*.75+iz((r-.86)/R,.05)*.35;' +
        'e=max(e,iz(C/W,.05)*step(1.225,r)*step(r,1.25)*.55);e=max(e,iz(B/W,.35)*step(1.19,r)*step(r,1.25));' +
        'float n=T-t*.42;n=atan(sin(n),cos(n));e+=iz((r-1.25)/R,.8)*exp(-n*n*60.)*1.3;' +
        'x+=vec3(.16,.42,1.)*e*arka*.80;' +
        'vec2 u=vec2((fract(f/A)-.5)*A*r/.20+.5,(r-1.055)/.115);' +
        'if(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.)x+=vec3(.62,.76,1.)*texture(m,vec2((mod(floor(f/A),p.w)+u.x)/p.w,u.y)).r*.62*arka*mix(.35,1.,on);' +
        'float a=.90*(1.-smoothstep(1.25,1.56,r));c=vec4((vec3(.012,.022,.066)*a+x)*g,a*g);}';
    // Adın ve simge sütununun arkasında formüller söner. o: simge x, ad x, ad y, dar ekran; l: tuval
    var ORT = 'uniform vec4 o;uniform vec2 l;float ort(){vec2 s=gl_FragCoord.xy/l;float a=o.w>0.?smoothstep(o.z-.02,o.z+.03,s.y):max(smoothstep(o.x+.03,o.x,s.x)*step(.4,s.y),smoothstep(o.y-.04,o.y,s.x)*smoothstep(o.z-.05,o.z,s.y));return 1.-.9*a;}';
    // Formül ve kod levhaları
    var YAZI_T = BAS + BAK + 'layout(location=0) in vec4 a;layout(location=1) in vec4 b;out vec2 u;out vec3 k;' +   // b: doku yeri, renk, tohum
        'void main(){vec3 p=a.xyz;u=b.xy;' +
        'vec3 r=b.z<.5?vec3(.90,.95,1.):b.z<1.5?vec3(.45,.74,1.):b.z<2.5?vec3(1.,.58,.30):vec3(.36,.94,.72);gl_Position=bak(p);' +
        'k=r*a.w*(.86+.14*sin(t*.6+b.w*40.));}';
    // Halkanın ekrandaki alanı (h: merkez ve yarı boylar): yazılar kartların içinden görünmesin diye burada söner
    var HALKA = 'uniform vec4 h;float acik(vec2 s){vec2 e=(s-h.xy)/h.zw;e*=e;return smoothstep(.96,1.16,pow(dot(e*e,vec2(1.)),.25));}';
    var YAZI_F = BAS + 'in vec2 u;in vec3 k;out vec4 c;uniform sampler2D m;uniform float g;' + ORT + HALKA + 'void main(){c=vec4(k*texture(m,u).r*g*ort()*acik(gl_FragCoord.xy/l),0.);}';
    // Kalınlığı piksel olan çizgiler (4B küp, sinir ağı)
    var TEL_T = BAS + BAK + 'layout(location=0) in vec4 a;layout(location=1) in vec4 b;uniform vec3 e;out vec4 k;' +   // a: uç, ışık; b: öteki uç, yan; e: ekran, kalınlık
        'void main(){vec4 p=bak(a.xyz),q=bak(b.xyz);vec2 d=normalize((q.xy/q.w-p.xy/p.w)*e.xy+1e-5);float s=sign(b.w);p.xy+=vec2(-d.y,d.x)*s*e.z/e.xy*p.w;' +
        'gl_Position=p;float r=abs(b.w)-1.;k=vec4(mix(vec3(.40,.72,1.),vec3(1.,.56,.26),r)*a.w,s);}';
    var TEL_F = BAS + 'in vec4 k;out vec4 c;uniform float g;' + ORT + 'void main(){float a=1.-abs(k.a);c=vec4(k.rgb*(smoothstep(.0,.75,a)*a*1.5)*g*ort(),0.);}';
    // Süzülen semboller; aralarında küçük ışık noktaları
    var SEMBOL = ['0', '1', '\u03c0', '\u2211', '\u222b', '\u221a', '\u221e', '\u03bb', '{ }', '</>', '\u2202', '\u03b8', '\u0394', '\u03c6', 'e', 'i', '\u2260', '\u2248', '\u2208', '\u2200', '01', 'f(x)', 'x\u00b2', '#', '\u2207', '\u03b1', '10', '=>', '\u2264', '%', '&&', '[ ]'];
    var TOZ_T = BAS + HALKA + 'layout(location=0) in vec4 a;uniform vec4 b;uniform vec3 s;out vec4 k;flat out int j;' +   // s: boy, ışık, zaman
        'void main(){vec3 p=vec3(a.xy*13.,-mod(a.z*18.-s.z*.055,18.)-.8);float z=-p.z;' +
        'p.x+=sin(b.x)*z*1.35;p.y-=b.y*z*1.35;' +
        'float f=a.w,q=pow(f,26.);gl_Position=vec4(p.xy/b.zw,0.,z);bool g=fract(f*53.)<.14;j=g?int(fract(f*977.)*32.):-1;' +
        'float y=smoothstep(.8,2.6,z)*smoothstep(18.8,13.,z);if(g)y*=acik(gl_Position.xy/z*.5+.5);gl_PointSize=s.x*(g?clamp(170./z,13.,60.):.9+.6*f+16.*q+1./z);' +
        'float t=.82+.18*sin(s.z*(1.+3.*fract(f*37.))+f*200.);' +
        'float o=fract(f*91.);vec3 r=o<.12?vec3(1.,.50,.26):o<.62?vec3(.48,.74,1.):vec3(.86,.94,1.);k=vec4(r*(g?.50:.26+.9*q+.6*f*f*f)*y*t*s.y,q);}';
    var TOZ_F = BAS + 'in vec4 k;flat in int j;out vec4 c;uniform sampler2D m;void main(){vec2 v=gl_PointCoord;' +
        'if(j>=0){c=vec4(k.rgb*texture(m,(vec2(float(j%8),float(j/8))+v)/vec2(8.,4.)).r,0.);return;}float r=length(v-.5)*2.;' +
        'float a=mix(smoothstep(1.,.2,r),exp(-r*r*150.)*1.7+exp(-r*r*24.)*.46+.20*pow(max(0.,1.-r),2.4),smoothstep(.02,.25,k.a));c=vec4(k.rgb*a,0.);}';

    function program(t, f) {
        var q = gl.createProgram();
        [[gl.VERTEX_SHADER, t], [gl.FRAGMENT_SHADER, f]].forEach(function (x) {
            var s = gl.createShader(x[0]);
            gl.shaderSource(s, x[1]); gl.compileShader(s);
            if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s));
            gl.attachShader(q, s);
        });
        gl.linkProgram(q);
        var y = { q: q }, i, a;
        for (i = 0; i < gl.getProgramParameter(q, gl.ACTIVE_UNIFORMS); i++) { a = gl.getActiveUniform(q, i).name; y[a] = gl.getUniformLocation(q, a); }
        return y;
    }
    function dizi(veri, boyut) {
        var v = gl.createVertexArray(), b = gl.createBuffer();
        gl.bindVertexArray(v);
        gl.bindBuffer(gl.ARRAY_BUFFER, b);
        gl.bufferData(gl.ARRAY_BUFFER, veri, gl.STATIC_DRAW);
        gl.enableVertexAttribArray(0);
        gl.vertexAttribPointer(0, boyut, gl.FLOAT, false, 0, 0);
        return [v, b];
    }

    /* ---------- Matematik ve bilgisayar ---------- */
    /* Küçük bir formül dizgicisi. Yazım: ^{üst} _{alt} \f{pay}{payda} \k{kök} \b{işaret}{alt}{üst} */
    var MAT = "'Cambria Math', 'STIX Two Math', 'STIX Two Text', 'Times New Roman', Georgia, serif";
    var FORMUL = [
        'e^{iπ} + 1 = 0', '\\b{∫}{−∞}{∞} e^{−x²} dx = \\k{π}', '\\b{∑}{n=1}{∞} \\f{1}{n²} = \\f{π²}{6}',
        'f ′(x) = \\b{lim}{h→0}{} \\f{f(x+h) − f(x)}{h}', 'x = \\f{−b ± \\k{b² − 4ac}}{2a}', '\\b{lim}{x→0}{} \\f{sin x}{x} = 1',
        'P(A|B) = \\f{P(B|A) P(A)}{P(B)}', 'det(A − λI) = 0', 'σ(x) = \\f{1}{1 + e^{−x}}', 'F_{n} = F_{n−1} + F_{n−2}', 'a² + b² = c²', '∇²φ = 0',
        '>O(n log n)', '>for i in range(n):', '>def f(x): return x**2', '>01000001 01000100 01000101 01001101', '>while (sol <= sag)', '>SELECT * FROM projeler;', '>git push origin main', '>0x2A == 42'
    ];
    function dizgi(x, s, b) {                                  // ölçülebilir ve çizilebilir kutu: g, u (üst), a (alt), ciz(X, Y)
        var kutu = [], i = 0, tampon = '';
        function yazi(m) {
            var f = 'italic ' + b + 'px ' + MAT; x.font = f;
            kutu.push({ g: x.measureText(m).width, u: b * .74, a: b * .22, ciz: function (X, Y) { x.font = f; x.fillText(m, X, Y); } });
        }
        function bosalt() { if (tampon) yazi(tampon); tampon = ''; }
        function parca() {                                     // { } arasını okur
            var o = i + 1, k = 0;
            for (; i < s.length; i++) { if (s[i] === '{') k++; if (s[i] === '}' && !--k) break; }
            return s.slice(o, i++);
        }
        while (i < s.length) {
            var h = s[i];
            if (h === '^' || h === '_') {
                bosalt(); i++;
                (function (ust, k) { kutu.push({ g: k.g + b * .05, u: ust ? b * .40 + k.u : k.u - b * .2, a: ust ? 0 : b * .2 + k.a, ciz: function (X, Y) { k.ciz(X + b * .03, Y + (ust ? -b * .40 : b * .20)); } }); })(h === '^', dizgi(x, parca(), b * .62));
            } else if (h === '\\') {
                bosalt(); var tur = s[i + 1]; i += 2;
                if (tur === 'f') (function (p, q) {
                    var g = Math.max(p.g, q.g) + b * .2, o = b * .27;
                    kutu.push({ g: g + b * .12, u: o + p.u + p.a + b * .12, a: q.u + q.a + b * .12 - o, ciz: function (X, Y) {
                        X += b * .06; p.ciz(X + (g - p.g) / 2, Y - o - b * .10 - p.a); q.ciz(X + (g - q.g) / 2, Y - o + b * .12 + q.u); x.fillRect(X, Y - o - b * .02, g, b * .045);
                    } });
                })(dizgi(x, parca(), b * .84), dizgi(x, parca(), b * .84));
                else if (tur === 'k') (function (p) {
                    var o = b * .5;
                    kutu.push({ g: p.g + o + b * .1, u: p.u + b * .16, a: p.a, ciz: function (X, Y) {
                        x.lineWidth = b * .05; x.beginPath(); x.moveTo(X + b * .04, Y - b * .26); x.lineTo(X + b * .14, Y - b * .32); x.lineTo(X + b * .28, Y + p.a * .8);
                        x.lineTo(X + o - b * .04, Y - p.u - b * .1); x.lineTo(X + o + p.g + b * .06, Y - p.u - b * .1); x.stroke(); p.ciz(X + o, Y);
                    } });
                })(dizgi(x, parca(), b));
                else (function (m, alt, ust) {
                    var lim = m === 'lim', f = lim ? b + 'px ' + MAT : b * 1.55 + 'px ' + MAT; x.font = f;
                    var o = x.measureText(m).width, g = Math.max(o, alt.g, ust.g);
                    kutu.push({ g: g + b * .16, u: lim ? b * .74 : b * 1.25 + ust.u, a: lim ? b * .1 + alt.u + alt.a : b * .5 + alt.u + alt.a, ciz: function (X, Y) {
                        x.font = f; x.fillText(m, X + (g - o) / 2, Y + (lim ? 0 : b * .24)); alt.ciz(X + (g - alt.g) / 2, Y + (lim ? b * .12 : b * .62) + alt.u); ust.ciz(X + (g - ust.g) / 2, Y - b * 1.16);
                    } });
                })(parca(), dizgi(x, parca(), b * .52), dizgi(x, parca(), b * .52));
            } else { tampon += h; i++; }
        }
        bosalt();
        var t = { g: 0, u: 0, a: 0 };
        kutu.forEach(function (k) { k.x = t.g; t.g += k.g; t.u = Math.max(t.u, k.u); t.a = Math.max(t.a, k.a); });
        t.ciz = function (X, Y) { kutu.forEach(function (k) { k.ciz(X + k.x, Y); }); };
        return t;
    }
    // Hepsi tek kanallı bir dokuda durur; geriye her birinin yeri ve boyu döner
    function formulDoku() {
        var s = document.createElement('canvas'), x = s.getContext('2d'), X = 8, Y = 8, satir = 0;
        s.width = s.height = 2048;
        x.fillStyle = '#000'; x.fillRect(0, 0, 2048, 2048);
        x.fillStyle = x.strokeStyle = '#fff'; x.lineJoin = 'round';
        var yer = FORMUL.map(function (m) {
            var kod = m[0] === '>', k;
            if (kod) {
                m = m.slice(1); x.font = '600 58px ui-monospace, Menlo, Consolas, monospace';
                k = { g: x.measureText(m).width, u: 48, a: 18, ciz: function (a, b) { x.font = '600 58px ui-monospace, Menlo, Consolas, monospace'; x.fillText(m, a, b); } };
            } else k = dizgi(x, m, 84);
            var g = Math.ceil(k.g) + 16, y = Math.ceil(k.u + k.a) + 20;
            if (X + g > 2040) { X = 8; Y += satir + 6; satir = 0; }
            k.ciz(X + 8, Y + 10 + k.u);
            var o = { u: X / 2048, v: Y / 2048, U: (X + g) / 2048, V: (Y + y) / 2048, g: g / 84, y: y / 84, kod: kod };
            X += g + 6; satir = Math.max(satir, y);
            return o;
        });
        yaziD = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, yaziD);
        gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, s);
        dokuAyar();
        return yer;
    }
    function iki(veri, tur) {                                  // iki vec4'lü köşe dizisi
        var v = gl.createVertexArray(), b = gl.createBuffer();
        gl.bindVertexArray(v);
        gl.bindBuffer(gl.ARRAY_BUFFER, b);
        gl.bufferData(gl.ARRAY_BUFFER, veri, tur || gl.STATIC_DRAW);
        for (var i = 0; i < 2; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, i * 16); }
        return [v, b];
    }
    function arkaKur() {
        zeminP = program(DUZ_T, ZEMIN_F); yuzeyP = program(YUZEY_T, YUZEY_F); yaziP = program(YAZI_T, YAZI_F); telP = program(TEL_T, TEL_F); tozP = program(TOZ_T, TOZ_F);

        yuzeyV = dizi(new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), 2)[0];

        // Formüller iki kuşakta, bakanın çevresine yarım çember dizilir: yakındakiler büyük ve parlak
        var i, yer = formulDoku(), v = [], N = 30, dar = DAR.matches;
        for (i = 0; i < N; i++) {
            var f = yer[i * 7 % yer.length], uzak = i % 3 === 0 ? 7.2 : i % 3 === 1 ? 10.5 : 15, boyu = (i % 3 === 0 ? .40 : i % 3 === 1 ? .47 : .60) * (dar ? .74 : 1);
            var yon = (i / (N - 1) - .5) * (dar ? 2.3 : 2.9) + Math.sin(i * 12.9) * .05, yuk = [2.55, .55, 1.65, 3.25, -.1, 2.1][i % 6] * uzak / 9.5 * (dar ? 1.35 : 1);
            var cx = Math.sin(yon) * uzak, cz = -Math.cos(yon) * uzak, tx = Math.cos(yon), tz = Math.sin(yon), g = f.g * boyu / 2, y = f.y * boyu / 2;
            var renk = f.kod ? (i % 2 ? 3 : 1) : [0, 0, 2, 1][i % 4], isik = i % 3 === 0 ? .80 : i % 3 === 1 ? .55 : .36;
            [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]].forEach(function (c) {
                v.push(cx + tx * g * c[0], yuk + y * c[1], cz + tz * g * c[0], isik, c[0] < 0 ? f.u : f.U, c[1] < 0 ? f.V : f.v, renk, i / N);
            });
        }
        yaziV = iki(new Float32Array(v))[0]; yaziN = N * 6;

        var c = iki(new Float32Array(TEL_SAYI * 48), gl.DYNAMIC_DRAW); telV = c[0]; telB = c[1];

        // Küçük semboller
        sembolD = gl.createTexture();
        var s = document.createElement('canvas'), x = s.getContext('2d');
        s.width = 1024; s.height = 512;
        x.fillStyle = '#000'; x.fillRect(0, 0, 1024, 512);
        x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle';
        SEMBOL.forEach(function (h, i) {
            var kod = /[{}<>\[\]#&01%]/.test(h);
            x.font = (kod ? '600 ' : 'italic ') + (h.length > 2 ? 52 : 84) + 'px ' + (kod ? 'ui-monospace, Menlo, Consolas, monospace' : MAT);
            x.fillText(h, i % 8 * 128 + 64, (i >> 3) * 128 + 68);
        });
        gl.bindTexture(gl.TEXTURE_2D, sembolD);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, s);
        dokuAyar();

        TOZ = dar ? 1300 : 3200;
        var w = new Float32Array(TOZ * 4), t = 11;
        for (i = 0; i < w.length; i++) { t = t * 16807 % 2147483647; w[i] = t / 2147483647 * (i % 4 < 2 ? 2 : 1) - (i % 4 < 2 ? 1 : 0); }
        tozV = dizi(w, 4)[0];
    }

    /* 4B küp (32 kenar) ve sinir ağı (4-6-6-3 düğüm: 78 bağ, 19 düğüm). Uçlar her karede hesaplanır. */
    var KATMAN = [4, 6, 6, 3], TEL_SAYI = 32 + 78 + 19;
    function teller(gx, gy, yan) {
        var v = [], dar = DAR.matches, yatay = YATAY.matches && !dar;
        function tel(a, b, ia, ib, r) {
            [[a, b, 1, ia], [b, a, -1, ib], [b, a, 1, ib], [a, b, 1, ia], [b, a, 1, ib], [a, b, -1, ia]].forEach(function (k) {
                v.push(k[0][0], k[0][1], k[0][2], k[3], k[1][0], k[1][1], k[1][2], k[2] * (1 + r));
            });
        }
        // Ekrandaki yeri: x, y ekran oranı (-1..1), z uzaklık
        function yer(x, y, z) { return [x * gx * z - yan * .75 * (z + 1.6), (y - .2 / gy) * gy * z, -z]; }

        var m = yer(dar ? -.58 : yatay ? -.60 : -.82, dar ? -.90 : yatay ? -.50 : -.66, 8), R = dar ? .36 : yatay ? .30 : .54, p = [], a = gecen * .28 + .6, b = gecen * .19 + .4, i, j;
        for (i = 0; i < 16; i++) {
            var x = i & 1 ? 1 : -1, y = i & 2 ? 1 : -1, z = i & 4 ? 1 : -1, w = i & 8 ? 1 : -1, q;
            q = x * Math.cos(a) - w * Math.sin(a); w = x * Math.sin(a) + w * Math.cos(a); x = q;
            q = y * Math.cos(b) - z * Math.sin(b); z = y * Math.sin(b) + z * Math.cos(b); y = q;
            q = x * Math.cos(.5) + z * Math.sin(.5); z = -x * Math.sin(.5) + z * Math.cos(.5); x = q;
            q = 1.9 / (2.9 - w) * R; p.push([m[0] + x * q, m[1] + y * q, m[2] + z * q, .45 + .4 * (w + 1.4) / 2.8]);
        }
        for (i = 0; i < 16; i++) for (j = 0; j < 4; j++) if (!(i & 1 << j)) tel(p[i], p[i | 1 << j], p[i][3], p[i | 1 << j][3], j === 3 ? 1 : 0);

        var o = yer(dar ? .58 : yatay ? .66 : .82, dar ? -.90 : yatay ? -.50 : -.66, 8.5), s = dar ? .42 : yatay ? .32 : .56, dug = KATMAN.map(function (n, k) {
            return Array.from({ length: n }, function (_, i) { return [o[0] + (k - 1.5) * 1.0 * s, o[1] + (i - (n - 1) / 2) * .52 * s, o[2] + Math.sin(k * 1.3 + i) * .25]; });
        });
        // Sinyal katmandan katmana ilerler
        var dalga = gecen * .9 % 4.2;
        for (var k = 0; k < 3; k++) dug[k].forEach(function (A, i) {
            dug[k + 1].forEach(function (B, j) {
                var e = Math.exp(-Math.pow(dalga - k - .5, 2) * 5) * (.5 + .5 * Math.sin(i * 5.1 + j * 3.7 + k));
                tel(A, B, .30 + e * .9, .30 + e * .9, e > .4 ? 1 : 0);
            });
        });
        dug.forEach(function (kat, k) { kat.forEach(function (A) {
            var e = .7 + .6 * Math.exp(-Math.pow(dalga - k, 2) * 6), r = .075 * s;
            tel([A[0] - r, A[1], A[2]], [A[0] + r, A[1], A[2]], e * 1.5, e * 1.5, 1);
        }); });
        return new Float32Array(v);
    }

    function arkaCiz(durgun) {
        // Halkanın dönüşü ve fare bakışı çevirir; her şey uzaklığına göre farklı kayar
        var yan = durgun ? 0 : .10 * Math.sin(gecen * .01 - aci * .2) + bak.x * .7, dik = bak.y * .6, k = .82, gx = W > H ? k : Math.max(.5, k * W / H), gy = gx * H / W;
        function hazirla(p, d) {
            gl.useProgram(p.q); gl.bindVertexArray(d);
            gl.uniform4f(p.v, yan, dik, gx, gy); gl.uniform1f(p.g, giris);
            if (p.t) gl.uniform1f(p.t, gecen);
            if (p.o) { gl.uniform4f(p.o, YATAY.matches ? 112 / W : -1, 1 - 330 / W, 1 - (DAR.matches ? 92 : 118) / H, DAR.matches ? 1 : 0); gl.uniform2f(p.l, tuval.width, tuval.height); }
            if (p.h) gl.uniform4fv(p.h, halka);
        }
        hazirla(zeminP, kareV); gl.disable(gl.BLEND); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.enable(gl.BLEND);
        hazirla(yuzeyP, yuzeyV); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        if (!durgun) {
            if (n) altlik();
            hazirla(telP, telV);
            gl.uniform3f(telP.e, W, H, 2);
            gl.bindBuffer(gl.ARRAY_BUFFER, telB); gl.bufferSubData(gl.ARRAY_BUFFER, 0, teller(gx, gy, yan));
            gl.drawArrays(gl.TRIANGLES, 0, (TEL_SAYI - 19) * 6);
            gl.uniform3f(telP.e, W, H, 6);                          // düğümler: kısa ve kalın
            gl.drawArrays(gl.TRIANGLES, (TEL_SAYI - 19) * 6, 19 * 6);
        }
        hazirla(yaziP, yaziV); gl.bindTexture(gl.TEXTURE_2D, yaziD); gl.drawArrays(gl.TRIANGLES, 0, yaziN);
        gl.useProgram(tozP.q); gl.bindVertexArray(tozV);
        gl.uniform4f(tozP.b, yan, dik, gx, gy); gl.uniform4fv(tozP.h, halka);
        gl.bindTexture(gl.TEXTURE_2D, sembolD);
        gl.uniform3f(tozP.s, tuval.width / W, giris, gecen);
        gl.drawArrays(gl.POINTS, 0, TOZ);
    }
    // Hafif kipte arka planın fotoğrafı: halkanın altındaki ikinci tuvalde durur
    function arkaFoto() {
        if (!HAFIF.matches) { if (arka) { arka.remove(); arka = null; } return; }
        if (!arka) { arka = document.createElement('canvas'); arka.className = 'sahne-arka'; arka.setAttribute('aria-hidden', 'true'); kap.insertBefore(arka, tuval); }
        arka.width = tuval.width; arka.height = tuval.height;
        var g = giris;
        giris = 1;
        gl.viewport(0, 0, tuval.width, tuval.height); gl.clear(gl.COLOR_BUFFER_BIT);
        arkaCiz(true);
        arka.getContext('2d').drawImage(tuval, 0, 0);
        giris = g;
    }
    // Bağlı dokuya mipmap ve eğik bakışta netlik
    function dokuAyar() {
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        var af = gl.getExtension('EXT_texture_filter_anisotropic');
        if (af) gl.texParameterf(gl.TEXTURE_2D, af.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    }

    /* ---------- Projeler ---------- */
    function oku(html) {
        var d = new DOMParser().parseFromString(html, 'text/html');
        var kart = [].slice.call(d.querySelectorAll('.project-card:not([data-sitede])'));
        kart.sort(function (a, b) { return (a.dataset.sira || 99) - (b.dataset.sira || 99); });
        return kart.map(function (k) {
            var bag = [].slice.call(k.querySelectorAll('.github-link'));
            var bul = function (s) { var a = bag.find(function (x) { return x.querySelector(s); }); return a ? a.href : ''; };
            var resim = k.querySelector('.kart-gorsel img');
            return {
                ad: k.querySelector('.project-title').textContent.trim(),
                aciklama: k.querySelector('.project-desc').textContent.trim(),
                yapi: k.querySelector('.language-tag').textContent.trim(),
                site: bul('.fa-globe'), kod: bul('.fa-github'),
                resim: resim ? resim.getAttribute('src') : ''
            };
        });
    }
    // Kart yüzü: görsel + alttan koyulaşan zemin + ad
    function doku(pr) {
        var c = document.createElement('canvas'), x = c.getContext('2d'), G = 1120, Y = 700, o = HAFIF.matches ? .7 : 1;
        c.width = G * o; c.height = Y * o;
        x.scale(o, o);
        pr.doku = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, pr.doku);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([14, 19, 38, 255]));
        dokuAyar();
        function yaz(resim) {
            x.fillStyle = '#111317'; x.fillRect(0, 0, G, Y);
            if (resim) x.drawImage(resim, 0, 0, G, Y);
            var d = x.createLinearGradient(0, Y * .5, 0, Y);
            d.addColorStop(0, 'rgba(4,5,7,0)'); d.addColorStop(.6, 'rgba(4,5,7,.62)'); d.addColorStop(1, 'rgba(4,5,7,.90)');
            x.fillStyle = d; x.fillRect(0, Y * .5, G, Y * .5);
            var punto = 68;
            x.fillStyle = '#fff'; x.textBaseline = 'alphabetic';
            do { x.font = '600 ' + punto + 'px ' + YAZI; punto -= 2; } while (x.measureText(pr.ad).width > G - 104 && punto > 30);
            x.fillText(pr.ad, 52, Y - 96);
            x.fillStyle = 'rgba(255,255,255,.72)'; x.font = '500 31px ' + YAZI;
            x.fillText(pr.yapi, 53, Y - 48);
            if (!gl) return;
            gl.bindTexture(gl.TEXTURE_2D, pr.doku);
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
            dokuAyar();
            tazele();
        }
        if (!HAFIF.matches) yaz(null);
        var resim = pr.resim ? new Image() : null, hazir = Promise.resolve(null);
        if (resim) { resim.src = pr.resim; hazir = resim.decode().then(function () { return resim; }, function () { return null; }); }
        var yazi = Promise.race([document.fonts.load('600 60px Inter').catch(function () { }), new Promise(function (t) { setTimeout(t, 1500); })]);
        Promise.all([hazir, yazi]).then(function (h) { sirala(function () { yaz(h[0]); }); });
    }

    var sirada = [];
    function sirala(is) { sirada.push(is); if (sirada.length === 1) requestAnimationFrame(siradaki); }
    function siradaki() { sirada[0](); sirada.shift(); if (sirada.length) requestAnimationFrame(siradaki); }

    function mod(a, b) { return ((a % b) + b) % b; }
    function fark(a) { return mod(a + Math.PI, Math.PI * 2) - Math.PI; }

    /* ---------- Ölçü: halka eldeki alana göre büyür ---------- */
    var ON = .77;                         // halkanın öne yatışı; küçüldükçe ön kartlar yükselir
    var kalite = 1, sureT = 0, sureN = 0, halka = [.5, .5, .001, .001];
    function olc() {
        if (!gl) return;
        var k = Math.min(DAR.matches ? 2 : 1.75, devicePixelRatio || 1) * kalite;
        W = kap.clientWidth || 1; H = kap.clientHeight || 1;
        tuval.width = W * k; tuval.height = H * k;
        var ust = DAR.matches ? 66 : 46, alt = parseFloat(getComputedStyle(kap).getPropertyValue('--alt')) || 0, Y = H - alt - ust;
        egim = DAR.matches ? .3 : Math.min(.36, .2 + .2 * Y / W);
        var c = Math.cos(egim), s = Math.sin(egim), a = UZAK - c, b = UZAK + c;
        var ustte = (s + boy / 2 * c) / b, altta = (s + boy / 2 * c) / a;      // F = 1 iken yükseklikler
        F = DAR.matches ? W * .68 * a / (2 * Math.sin(yari)) : W * .445 * Math.sqrt(UZAK * UZAK - 1);
        F = Math.min(F, Y * (DAR.matches ? 1 : .86) / (ustte + altta));
        kay = (ust + ustte * F + (Y - (ustte + altta) * F) * (DAR.matches ? .50 : .34));               // merkezin üstten uzaklığı
        kay = 1 - kay * 2 / H;
        // Ön kartlar yukarı kalkar, arkadakiler yerinde kalır: halka öne doğru daha az yatar
        var e1 = egim * ON;
        kay += 2 / H * F * (s / b - Math.sin(e1) / (UZAK + Math.cos(e1)));
        egim = e1;
        var tepe = izdusum(Math.PI, boy / 2)[1], dip = izdusum(0, -boy / 2 - BOSLUK, 1.25)[1];
        halka = n ? [.5, 1 - (tepe + dip) / 2 / H, F * 1.16 / Math.sqrt(UZAK * UZAK - 1) / W, (dip - tepe) / 2 / H] : [.5, .5, .001, .001];
        arkaFoto();
        if (!kare || arka) ciz();
    }
    function kamera(P) {
        gl.uniform4f(P.k, F * 2 / W, F * 2 / H, UZAK, kay);
        if (P.e) gl.uniform2f(P.e, egim + bak.y, bak.x);
    }
    // Noktanın ekrandaki yeri (fare kartın üstünde mi diye bakmak için)
    function izdusum(t, y, r) {
        var X = Math.sin(t) * (r || 1), Z = Math.cos(t) * (r || 1), c = Math.cos(bak.x), s = Math.sin(bak.x), x = c * X + s * Z, z = -s * X + c * Z;
        c = Math.cos(egim + bak.y); s = Math.sin(egim + bak.y);
        var q = c * y - s * z, w = UZAK - (s * y + c * z);
        return [W / 2 + x * F / w, H / 2 * (1 - kay) - q * F / w];
    }
    function altinda(px, py) {
        var bul = -1, derin = -2;
        for (var i = 0; i < n; i++) {
            var o = i * adim + aci, c = Math.cos(o);
            if (c < derin || Math.abs(Math.sin(o)) > .97) continue;
            for (var j = 0; j < 6; j++) {
                var a = o - yari + yari * 2 * j / 6, b = a + yari * 2 / 6;
                var k = [izdusum(a, -boy / 2), izdusum(b, -boy / 2), izdusum(b, boy / 2), izdusum(a, boy / 2)], ic = false;
                for (var u = 0, v = 3; u < 4; v = u++) if ((k[u][1] > py) !== (k[v][1] > py) && px < (k[v][0] - k[u][0]) * (py - k[u][1]) / (k[v][1] - k[u][1]) + k[u][0]) ic = !ic;
                if (ic) { bul = i; derin = c; break; }
            }
        }
        return bul;
    }

    /* ---------- Çizim ---------- */
    var BOSLUK = .055;                    // kartların altı ile altlık arası
    // Kart aralarının açısı: sadeleşmiş kesirle, radyan
    function aciDoku() {
        var s = document.createElement('canvas'), x = s.getContext('2d'), en = Math.min(256, Math.floor(4096 / n));
        s.width = en * n; s.height = 96;
        x.fillStyle = '#000'; x.fillRect(0, 0, s.width, 96);
        x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '500 66px ' + YAZI;
        function obeb(a, b) { return b ? obeb(b, a % b) : a; }
        for (var i = 0; i < n; i++) {
            var p = 2 * i + 1, eksi = p > n, o, q;
            if (eksi) p = 2 * n - p;
            o = obeb(p, n); q = n / o; p /= o;
            x.fillText((eksi ? '−' : '') + (p === 1 ? '' : p) + 'π' + (q === 1 ? '' : '/' + q), en * (i + .5), 52, en - 16);
        }
        aciD = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, aciD);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, s);
        dokuAyar();
    }
    function altlik() {
        gl.useProgram(altlikP.q); gl.bindVertexArray(kareV);
        kamera(altlikP);
        gl.uniform1f(altlikP.j, boy / 2 + BOSLUK);
        gl.uniform4f(altlikP.p, aci, adim, yari, n);
        gl.uniform1f(altlikP.g, giris); gl.uniform1f(altlikP.t, gecen);
        gl.bindTexture(gl.TEXTURE_2D, aciD);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    function kartlar(onde) {
        gl.useProgram(kartP.q);
        gl.bindVertexArray(kartV);
        kamera(kartP);
        gl.uniform1f(kartP.h, yari);
        gl.uniform1f(kartP.b, boy / 2);
        gl.uniform1f(kartP.g, giris);
        var s = [];
        for (var i = 0; i < n; i++) { var c = Math.cos(i * adim + aci); if (c >= 0 === onde) s.push([c, i]); }
        s.sort(function (a, b) { return a[0] - b[0]; });
        s.forEach(function (x) {
            var i = x[1], o = fark(i * adim + aci);
            gl.uniform1f(kartP.o, o);
            gl.uniform1f(kartP.v, kalkis[i]);
            gl.uniform1f(kartP.r, 1 + .035 * kalkis[i] * (onde ? 1 : -1));
            gl.uniform1f(kartP.f, onde ? -.42 + bak.x * 5 : (o > 0 ? 2.6 : -3.5));
            gl.bindTexture(gl.TEXTURE_2D, projeler[i].doku);
            gl.drawArrays(gl.TRIANGLE_STRIP, 0, 66);
        });
    }
    function ciz() {
        if (!gl) return;
        gl.viewport(0, 0, tuval.width, tuval.height);
        gl.clear(gl.COLOR_BUFFER_BIT);
        if (!arka) arkaCiz(); else if (n) altlik();
        if (!n) return;
        kartlar(false);
        kartlar(true);
    }

    function dongu(t) {
        kare = requestAnimationFrame(dongu);
        var ara = Math.max(0, t - once), dt = Math.min(.05, ara / 1000);
        // Cihaz yetişemiyorsa çözünürlük kademe kademe iner (45 karenin ortalamasına bakılır)
        if (ara < 200) { sureT += ara; sureN++; }
        if (sureN === 45) { if (sureT / 45 > (HAFIF.matches ? 40 : 28) && kalite > .6) { kalite *= .78; olc(); } sureT = sureN = 0; }
        once = t;
        if (!arka) gecen += dt * .35;                                        // arka plan ağır akar
        giris = Math.min(1, giris + Math.min(.5, ara / 1000) * 1.1);   // gerçek süreyle: yavaş cihaz karanlıkta beklemesin
        if (!suru) aci += (hedef - aci) * (1 - Math.exp(-dt * akis));
        bak.x += (bak.hx - bak.x) * (1 - Math.exp(-dt * 1.8));
        bak.y += (bak.hy - bak.y) * (1 - Math.exp(-dt * 1.8));
        for (var i = 0; i < n; i++) kalkis[i] += ((i === ustunde ? 1 : 0) - kalkis[i]) * (1 - Math.exp(-dt * 9));
        ondeki();
        ciz();
        if (arka && !suru && giris === 1 && Math.abs(hedef - aci) < .0006 && !kalkis.some(function (k, i) { return Math.abs((i === ustunde ? 1 : 0) - k) > .01; })) {
            aci = hedef; cancelAnimationFrame(kare); kare = 0;    // hafif kip: hareket bitti, çizim de bitsin
        }
    }
    function uyan() { if (!kare) { once = performance.now(); kare = requestAnimationFrame(dongu); } }
    function tazele() { if (kare) return; if (etkin && !AZ) uyan(); else { ondeki(); ciz(); } }
    function ondeki() {
        if (!n) return;
        var y = mod(Math.round(-aci / adim), n);
        if (y === on) return;
        on = y;
        dugme.forEach(function (d, j) { d.tabIndex = j === on ? 0 : -1; });
        secince(projeler[on]);
    }
    function hemen() { if (AZ || !etkin) { aci = hedef; ondeki(); ciz(); } else uyan(); }
    function git(kac) { hedef = (Math.round(hedef / adim) - kac) * adim; sayac = 0; akis = 3.2; hemen(); }
    function sira(i) { var f = mod(i - mod(Math.round(-hedef / adim), n), n); git(f > n / 2 ? f - n : f); }

    /* ---------- Fare, dokunma, klavye ---------- */
    function dinle() {
        var x0, xs, hiz, son, tasindi, konum = function (e) { var r = kap.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
        kap.addEventListener('pointerdown', function (e) {
            if (e.button) return;
            x0 = xs = e.clientX; akis = 3.2; hiz = 0; son = e.timeStamp; tasindi = false;
        });
        addEventListener('pointermove', function (e) {
            if (x0 === undefined) return;
            if (!tasindi) {
                if (Math.abs(e.clientX - x0) < 6) return;
                tasindi = true; suru = 1; xs = e.clientX;
                kap.classList.add('tutulu');
                try { kap.setPointerCapture(e.pointerId); } catch (h) { /* işaretçi bırakılmış */ }
            }
            var f = (e.clientX - xs) * (UZAK - 1) / F, dt = Math.max(1, e.timeStamp - son);
            hiz = hiz * .6 + f / dt * .4;
            xs = e.clientX; son = e.timeStamp; sayac = 0;
            aci += f; hedef = aci;
            tazele();
        });
        function birak(e) {
            if (x0 === undefined) return;
            x0 = undefined; suru = 0;
            kap.classList.remove('tutulu');
            if (!tasindi) return;
            if (e.timeStamp - son > 90) hiz = 0;
            hedef = Math.round((aci + hiz * 280) / adim) * adim;
            hemen();
        }
        addEventListener('pointerup', birak);
        addEventListener('pointercancel', birak);
        kap.addEventListener('click', function (e) {
            if (tasindi) { tasindi = false; return; }
            if (e.target.closest('button')) return;
            var k = konum(e), i = altinda(k[0], k[1]);
            if (i < 0) return;
            if (i === on) acinca(projeler[i], { left: k[0], top: k[1] }); else sira(i);
        });
        kap.addEventListener('pointermove', function (e) {
            if (e.pointerType !== 'mouse' || suru) return;
            var k = konum(e);
            var eski = ustunde;
            ustunde = altinda(k[0], k[1]);
            if (ustunde !== eski) tazele();
            kap.style.cursor = ustunde >= 0 ? 'pointer' : '';
            bekle = ustunde >= 0;
            if (!AZ && !arka) { bak.hx = -(k[0] / W - .5) * .035; bak.hy = (k[1] / H - .5) * .02; }
        });
        kap.addEventListener('pointerleave', function () { ustunde = -1; bekle = false; bak.hx = bak.hy = 0; tazele(); });
        var birikim = 0, sonTeker = 0;
        kap.addEventListener('wheel', function (e) {
            if (e.ctrlKey) return;
            e.preventDefault();
            if (e.timeStamp - sonTeker > 260) birikim = 0;
            sonTeker = e.timeStamp;
            birikim += Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
            if (Math.abs(birikim) >= 60) { git(birikim > 0 ? 1 : -1); birikim = 0; }
        }, { passive: false });
        // Ok tuşları: odak halkadayken ya da hiçbir yerde değilken (açık pencere yoksa)
        document.addEventListener('keydown', function (e) {
            var y = { ArrowRight: 1, ArrowLeft: -1 }[e.key], icte = kap.contains(e.target);
            if (!y || e.ctrlKey || e.altKey || e.metaKey) return;
            if (!icte && (e.target !== document.body || !etkin || document.querySelector('.pencere.aktif'))) return;
            e.preventDefault();
            var i = mod(mod(Math.round(-hedef / adim), n) + y, n);
            sira(i);
            if (icte) dugme[i].focus({ preventScroll: true });
        });
        // Kimse dokunmuyorsa arada bir, ağır ağır sıradaki proje öne gelir
        if (!AZ) setInterval(function () {
            if (arka || !etkin || bekle || durdu || document.hidden || x0 !== undefined || kap.querySelector(':focus-visible')) { sayac = 0; return; }
            if (++sayac >= 14) { git(1); akis = 1.1; }
        }, 1000);
    }

    return {
        // Kart ve çekerin kurulacağı kap. WebGL2 yoksa false döner.
        kur: function (el) {
            kap = el;
            tuval = document.createElement('canvas');
            tuval.setAttribute('aria-hidden', 'true');
            kap.appendChild(tuval);
            gl = tuval.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'high-performance' });
            if (!gl) return false;
            kartP = program(KART_T, KART_F); altlikP = program(ALTLIK_T, ALTLIK_F);
            var s = [];
            for (var i = 0; i <= 32; i++) s.push(i / 16 - 1, -1, i / 16 - 1, 1);
            kartV = dizi(new Float32Array(s), 2)[0];
            kareV = dizi(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), 2)[0];
            gl.enable(gl.BLEND);
            gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
            gl.clearColor(0, 0, 0, 0);
            arkaKur();
            giris = AZ ? 1 : 0;
            olc();
            tuval.addEventListener('webglcontextlost', function (e) { e.preventDefault(); cancelAnimationFrame(kare); kare = 0; gl = null; });
            return true;
        },
        projeler: function (html, sec, ac) {
            projeler = oku(html);
            secince = sec; acinca = ac;
            n = projeler.length;
            if (!n || !gl) return projeler;
            adim = Math.PI * 2 / n;
            yari = adim / 2 * .945;                                // kalan pay kartlar arası boşluk
            boy = 2 * yari / 1.6;
            aciDoku();
            projeler.forEach(function (pr, i) {
                kalkis[i] = 0;
                doku(pr);
                // Klavye ve ekran okuyucu için görünmeyen düğmeler
                var d = document.createElement('button');
                d.type = 'button'; d.className = 'gizli'; d.textContent = pr.ad;
                d.addEventListener('click', function () { if (i === on) acinca(pr); else sira(i); });
                d.addEventListener('focus', function () { if (i !== on && d.matches(':focus-visible')) sira(i); });
                kap.appendChild(d); dugme.push(d);
            });
            dinle();
            aci = AZ ? 0 : -adim * 2.2;
            hedef = 0;
            on = -1;
            olc(); ondeki();
            return projeler;
        },
        olc: olc,
        // Görünmüyorken (sekme arkada, pencere tam ekran) hiçbir şey hesaplanmaz
        calis: function (d) {
            if (!gl || d === etkin) return;
            if (AZ) { ciz(); return; }
            etkin = d;
            if (d) uyan(); else { cancelAnimationFrame(kare); kare = 0; }
        },
        duraklat: function (d) { durdu = d; }
    };
})();
