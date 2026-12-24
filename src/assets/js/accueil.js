// AM.Digital · accueil : textes des étapes, couloir de réels en 3D, inclinaison des créations, cubes de la méthode
(function () {
  'use strict';
  var calme = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var choix = null; try { choix = localStorage.getItem('am-3d'); } catch (e) { /* stockage refusé */ }
  var eco = navigator.connection && navigator.connection.saveData, actif3d = choix ? choix === '1' : !calme && !eco;
  if (choix === '1') { calme = false; document.documentElement.classList.add('anime'); }
  var bascule = document.getElementById('bascule-3d');
  if (bascule && window.WebGL2RenderingContext) {
    bascule.hidden = false; bascule.textContent = actif3d ? 'Couper la 3D' : 'Activer la 3D';
    bascule.addEventListener('click', function () { try { localStorage.setItem('am-3d', actif3d ? '0' : '1'); } catch (e) { /* stockage refusé */ } window.scrollTo(0, 0); window.location.reload(); });
  }
  var tous = function (s) { return [].slice.call(document.querySelectorAll(s)); };

  // Le texte d'une étape s'efface quand la suivante arrive (seulement quand la 3D est active)
  var etapes = tous('.etape'), sommaire = tous('.sommaire a'), cibles = sommaire.map(function (a) { return document.querySelector(a.getAttribute('href')); });
  var prevu = false;
  var suivre = function () {
    prevu = false;
    var H = window.innerHeight, en3d = document.documentElement.classList.contains('en-3d');
    etapes.forEach(function (s, i) {
      var r = s.getBoundingClientRect(), t = s.querySelector('.texte'); if (!t || r.bottom < -H || r.top > 2 * H) return;
      var sortie = (H - r.bottom) / (H * 0.4), entree = i ? r.top / (H * 0.32) : 0;
      var o = en3d ? 1 - Math.min(1, Math.max(0, sortie, entree)) : 1;
      [t, s.querySelector('.assistant')].forEach(function (b, n) { if (!b) return; var v = n ? Math.max(0, 1 - (1 - o) * 3) : o; b.style.opacity = v; b.style.visibility = v < 0.02 ? 'hidden' : ''; });
    });
    var actif = 0; cibles.forEach(function (c, i) { if (c && c.getBoundingClientRect().top < H * 0.5) actif = i; });
    sommaire.forEach(function (a, i) { if (i === actif) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
  };
  var demander = function () { if (!prevu) { prevu = true; requestAnimationFrame(suivre); } };
  window.addEventListener('scroll', demander, { passive: true }); window.addEventListener('resize', demander); suivre();
  if (window.MutationObserver) new MutationObserver(demander).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

  // Réels : un couloir en arc de cercle, qui tourne avec le défilement horizontal natif
  var couloir = document.querySelector('.reels'), cartes = tous('.reel');
  if (couloir && cartes.length) {
    var courber = function () {
      var c = couloir.getBoundingClientRect(), mil = c.left + c.width / 2;
      cartes.forEach(function (k) {
        var x = k.offsetLeft - couloir.scrollLeft + k.offsetWidth / 2 + c.left - couloir.offsetLeft, d = Math.max(-2.4, Math.min(2.4, (x - mil) / k.offsetWidth));
        k.style.setProperty('--ry', (d * -24).toFixed(2) + 'deg'); k.style.setProperty('--tz', (-Math.abs(d) * 70).toFixed(1) + 'px');
      });
    };
    if (!calme) { couloir.addEventListener('scroll', function () { requestAnimationFrame(courber); }, { passive: true }); window.addEventListener('resize', courber); }
    var centrer = function (i, doux) { var k = cartes[i]; couloir.scrollTo({ left: k.offsetLeft - couloir.offsetLeft - (couloir.clientWidth - k.offsetWidth) / 2, behavior: doux && !calme ? 'smooth' : 'auto' }); };
    var proche = function () { var m = couloir.scrollLeft + couloir.clientWidth / 2 + couloir.offsetLeft, b = 0; cartes.forEach(function (k, i) { if (Math.abs(k.offsetLeft + k.offsetWidth / 2 - m) < Math.abs(cartes[b].offsetLeft + cartes[b].offsetWidth / 2 - m)) b = i; }); return b; };
    centrer(Math.min(2, cartes.length - 1)); if (!calme) courber();
    var g = document.getElementById('reel-avant'), d = document.getElementById('reel-apres');
    if (g) g.addEventListener('click', function () { centrer(Math.max(0, proche() - 1), true); });
    if (d) d.addEventListener('click', function () { centrer(Math.min(cartes.length - 1, proche() + 1), true); });
  }

  // Créations : la carte s'incline vers le pointeur
  if (!calme && window.matchMedia('(hover: hover) and (pointer: fine)').matches) tous('.designs a').forEach(function (a) {
    a.addEventListener('pointermove', function (e) { var r = a.getBoundingClientRect(); a.style.setProperty('--rx', ((0.5 - (e.clientY - r.top) / r.height) * 16).toFixed(1) + 'deg'); a.style.setProperty('--ry', (((e.clientX - r.left) / r.width - 0.5) * 20).toFixed(1) + 'deg'); });
    a.addEventListener('pointerleave', function () { a.style.setProperty('--rx', '0deg'); a.style.setProperty('--ry', '0deg'); });
  });

  // Méthode : chaque cube se retourne sur sa face or quand on atteint l'étape
  var pas = tous('.pas li');
  if ('IntersectionObserver' in window && !calme) { var io = new IntersectionObserver(function (l) { l.forEach(function (x) { x.target.classList.toggle('vu', x.isIntersecting || x.boundingClientRect.top < 0); }); }, { rootMargin: '0px 0px -38% 0px' }); pas.forEach(function (p) { io.observe(p); }); }
  else pas.forEach(function (p) { p.classList.add('vu'); });
})();
