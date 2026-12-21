// UNSCRIPTED: gemeinsame Helfer für /drop und /unscripted (Fotos und seit 21.12.2026 Videos)
var UNS = (function () {
  var EXEC = 'https://script.google.com/macros/s/AKfycbz_dntSPCmsllvpMaTiEN5rjzw713ZOeP0BsRai-b9ys2hT0u2GbxIL-XMkIE83PBKL/exec';
  var VID_MAX = 200 * 1024 * 1024;
  function api(fn, args) {
    return fetch(EXEC, { method: 'POST', redirect: 'follow', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ fn: fn, pin: '', args: args || [] }) })
      .then(function (r) { return r.json(); }).then(function (j) { if (!j.ok) throw new Error(j.error || 'Fehler'); return j.data; });
  }
  // Galerie mit Videos; fällt auf die alte Foto-Galerie zurück, solange das Apps Script noch alt ist
  function media() { return api('getMedia').catch(function () { return api('getGallery'); }); }
  function img(id, w) { return 'https://drive.google.com/thumbnail?id=' + encodeURIComponent(id) + '&sz=w' + w; }
  function fallback(el, id, w) { el.onerror = null; el.src = 'https://lh3.googleusercontent.com/d/' + encodeURIComponent(id) + '=w' + w; }
  function player(id) { return 'https://drive.google.com/file/d/' + encodeURIComponent(id) + '/preview'; }
  function canvasOut(src, w, h, max, q) {
    var s = Math.min(1, max / Math.max(w, h));
    var c = document.createElement('canvas'); c.width = Math.round(w * s); c.height = Math.round(h * s);
    c.getContext('2d').drawImage(src, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', q).split(',')[1];
  }
  // Foto verkleinern: Datei → JPEG (base64 ohne Präfix)
  function shrink(file, max, q) {
    return new Promise(function (ok, bad) {
      var url = URL.createObjectURL(file), im = new Image();
      im.onload = function () { var d = canvasOut(im, im.naturalWidth, im.naturalHeight, max, q); URL.revokeObjectURL(url); ok(d); };
      im.onerror = function () { URL.revokeObjectURL(url); bad(new Error('Bild nicht lesbar')); };
      im.src = url;
    });
  }
  // Vorschaubild aus einem Video (Bild bei ~0,5 s); klappt das nicht, eine schwarze Kachel mit Play-Zeichen
  function blankThumb() {
    var c = document.createElement('canvas'); c.width = 480; c.height = 600; var g = c.getContext('2d');
    g.fillStyle = '#111'; g.fillRect(0, 0, 480, 600); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(205, 255); g.lineTo(205, 345); g.lineTo(285, 300); g.closePath(); g.fill();
    return c.toDataURL('image/jpeg', 0.7).split(',')[1];
  }
  function videoThumb(file) {
    return new Promise(function (ok) {
      var url = URL.createObjectURL(file), v = document.createElement('video'), done = false;
      function end(d) { if (done) return; done = true; URL.revokeObjectURL(url); v.removeAttribute('src'); ok(d || blankThumb()); }
      v.muted = true; v.playsInline = true; v.preload = 'auto';
      v.onloadeddata = function () { try { v.currentTime = Math.min(0.5, (v.duration || 1) / 2); } catch (e) { end(); } };
      v.onseeked = function () { try { end(canvasOut(v, v.videoWidth, v.videoHeight, 480, 0.7)); } catch (e) { end(); } };
      v.onerror = function () { end(); };
      setTimeout(function () { end(); }, 8000);
      v.src = url;
    });
  }
  function b64(blob) {
    return new Promise(function (ok, bad) {
      var r = new FileReader(); r.onload = function () { ok(String(r.result).split(',')[1]); }; r.onerror = function () { bad(new Error('Datei nicht lesbar')); }; r.readAsDataURL(blob);
    });
  }
  // Video in Stücken hochladen; onPart(0..1) für den Fortschritt
  async function uploadVideo(file, onPart) {
    if (file.size > VID_MAX) throw new Error('zu groß');
    var thumb = await videoThumb(file);
    var s = await api('startVideo', [file.name || 'video.mp4', file.type || 'video/mp4', file.size, thumb]);
    for (var off = 0; off < file.size; off += s.chunk) {
      var part = await b64(file.slice(off, Math.min(file.size, off + s.chunk))), tries = 0;
      while (true) {
        try { await api('videoChunk', [s.token, off, part]); break; }
        catch (e) { if (++tries >= 3) throw e; await new Promise(function (r) { setTimeout(r, 1500 * tries); }); }
      }
      if (onPart) onPart(Math.min(1, (off + s.chunk) / file.size));
    }
  }
  function isVideo(f) { return /^video\//.test(f.type) || /\.(mov|mp4|m4v|webm|3gp)$/i.test(f.name || ''); }
  // Upload an ein <input type=file> hängen (für /drop und /unscripted)
  function bindDrop(input, pick, st) {
    function say(t, bad) { st.textContent = t; st.className = 'status' + (bad ? ' bad' : ''); }
    input.addEventListener('change', async function () {
      var files = Array.prototype.slice.call(input.files || []).slice(0, 30); input.value = '';
      if (!files.length) return;
      pick.style.pointerEvents = 'none'; pick.style.opacity = '.6';
      var done = 0, fail = 0, big = 0;
      for (var i = 0; i < files.length; i++) {
        var head = 'Uploading ' + (i + 1) + ' / ' + files.length;
        say(head + ' …');
        try {
          if (isVideo(files[i])) {
            if (files[i].size > VID_MAX) { big++; fail++; continue; }
            await uploadVideo(files[i], function (p) { say(head + ' · ' + Math.round(p * 100) + ' % …'); });
          } else {
            var full = await shrink(files[i], 1600, 0.82), thumb = await shrink(files[i], 480, 0.7);
            await api('uploadPhoto', [full, thumb]);
          }
          done++;
        } catch (e) { fail++; }
      }
      pick.style.pointerEvents = ''; pick.style.opacity = '';
      var tail = (big ? ' Videos can be up to 200 MB.' : '') + (fail - big > 0 ? ' ' + (fail - big) + ' failed, try again.' : '');
      if (done) say('Done. ' + done + ' dropped. You\'ll see them in UNSCRIPTED once checked.' + tail);
      else say((big && big === fail ? 'Too big.' : 'Upload failed. Check your connection and try again.') + tail, true);
    });
  }
  return { api: api, media: media, img: img, fallback: fallback, player: player, shrink: shrink, uploadVideo: uploadVideo, bindDrop: bindDrop };
})();
