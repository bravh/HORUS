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
  // the presenter on the front starts without sound (browsers require it); one press starts it again with sound
  var un = document.querySelector('.unmute');
  if (un) {
    var talk = document.getElementById(un.getAttribute('data-video'));
    var p = talk.play(); if (p && p.catch) p.catch(function () {});
    un.addEventListener('click', function () { talk.muted = false; talk.currentTime = 0; talk.play(); un.hidden = true; });
    talk.addEventListener('volumechange', function () { if (!talk.muted && talk.volume > 0) un.hidden = true; });
  }
  document.addEventListener('play', function (e) { if (!e.target.controls) return;
    var vids = document.querySelectorAll('video[controls]');
    for (var i = 0; i < vids.length; i++) if (vids[i] !== e.target) vids[i].pause();
  }, true);
})();
