// UNSCRIPTED: gemeinsame Helfer für /drop und /unscripted
var UNS = (function () {
  var EXEC = 'https://script.google.com/macros/s/AKfycbz_dntSPCmsllvpMaTiEN5rjzw713ZOeP0BsRai-b9ys2hT0u2GbxIL-XMkIE83PBKL/exec';
  function api(fn, args) {
    return fetch(EXEC, { method: 'POST', redirect: 'follow', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ fn: fn, pin: '', args: args || [] }) })
      .then(function (r) { return r.json(); }).then(function (j) { if (!j.ok) throw new Error(j.error || 'Fehler'); return j.data; });
  }
  function img(id, w) { return 'https://drive.google.com/thumbnail?id=' + encodeURIComponent(id) + '&sz=w' + w; }
  function fallback(el, id, w) { el.onerror = null; el.src = 'https://lh3.googleusercontent.com/d/' + encodeURIComponent(id) + '=w' + w; }
  // Foto verkleinern: Datei → JPEG (base64 ohne Präfix)
  function shrink(file, max, q) {
    return new Promise(function (ok, bad) {
      var url = URL.createObjectURL(file), im = new Image();
      im.onload = function () {
        var s = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight));
        var c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * s); c.height = Math.round(im.naturalHeight * s);
        c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
        ok(c.toDataURL('image/jpeg', q).split(',')[1]);
      };
      im.onerror = function () { URL.revokeObjectURL(url); bad(new Error('Bild nicht lesbar')); };
      im.src = url;
    });
  }
  // Upload an ein <input type=file> hängen (für /drop und /unscripted)
  function bindDrop(input, pick, st) {
    function say(t, bad) { st.textContent = t; st.className = 'status' + (bad ? ' bad' : ''); }
    input.addEventListener('change', async function () {
      var files = Array.prototype.slice.call(input.files || []).slice(0, 30); input.value = '';
      if (!files.length) return;
      pick.style.pointerEvents = 'none'; pick.style.opacity = '.6';
      var done = 0, fail = 0;
      for (var i = 0; i < files.length; i++) {
        say('Uploading ' + (i + 1) + ' / ' + files.length + ' …');
        try {
          var full = await shrink(files[i], 1600, 0.82), thumb = await shrink(files[i], 480, 0.7);
          await api('uploadPhoto', [full, thumb]); done++;
        } catch (e) { fail++; }
      }
      pick.style.pointerEvents = ''; pick.style.opacity = '';
      if (done) say('Done. ' + done + (done === 1 ? ' pic' : ' pics') + ' dropped. You\'ll see them here once checked.' + (fail ? ' ' + fail + ' failed, try again.' : ''));
      else say('Upload failed. Check your connection and try again.', true);
    });
  }
  return { api: api, img: img, fallback: fallback, shrink: shrink, bindDrop: bindDrop };
})();
