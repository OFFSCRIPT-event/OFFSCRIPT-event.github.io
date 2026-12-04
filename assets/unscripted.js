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
  return { api: api, img: img, fallback: fallback, shrink: shrink };
})();
