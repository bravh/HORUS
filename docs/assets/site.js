// HORUS landing page: a picture viewer, and only one video playing at a time. Nothing is sent anywhere, nothing is stored.
(function () {
  var viewer = document.querySelector('.viewer');
  if (viewer) {
    var big = viewer.querySelector('img');
    var cap = viewer.querySelector('p');
    var closeBtn = viewer.querySelector('button');
    var last = null;
    function close() {
      viewer.classList.remove('open');
      big.removeAttribute('src');
      document.body.style.overflow = '';
      if (last) last.focus();
    }
    document.addEventListener('click', function (e) {
      var b = e.target.closest('.shot button');
      if (!b) return;
      var img = b.querySelector('img');
      last = b;
      big.src = img.currentSrc || img.src;
      big.alt = img.alt;
      var fc = b.parentNode.querySelector('figcaption');
      cap.textContent = fc ? fc.textContent : img.alt;
      viewer.classList.add('open');
      document.body.style.overflow = 'hidden';
      closeBtn.focus();
    });
    viewer.addEventListener('click', function (e) { if (e.target !== big) close(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && viewer.classList.contains('open')) close(); });
  }
  document.addEventListener('play', function (e) {
    var vids = document.querySelectorAll('video[controls]');
    for (var i = 0; i < vids.length; i++) if (vids[i] !== e.target) vids[i].pause();
  }, true);
})();
