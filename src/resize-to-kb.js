/* resize-image-to-kb: hit a file size in KB, entirely in the browser. MIT. */
(function (root) {
  'use strict';

  // Pad a JPEG to exactly `target` bytes with COM (comment) segments. Pixels are untouched.
  // Returns null if the file is already bigger than `target`.
  function padJpeg(buf, target) {
    var gap = target - buf.length;
    if (gap < 0) return null;
    if (gap === 0) return buf;
    if (buf[0] !== 0xFF || buf[1] !== 0xD8) throw new Error('Not a JPEG');
    var out = new Uint8Array(target);
    if (gap < 4) { out.set(buf, 0); return out; }   // too small for a segment: zero bytes after EOI
    out.set(buf.subarray(0, 2), 0);
    var pos = 2, left = gap;
    while (left > 0) {
      var n = Math.min(left, 65537);                // FF FE + 2-byte length + data
      if (left - n > 0 && left - n < 4) n -= 4;     // never leave a remainder too small for a segment
      out[pos] = 0xFF; out[pos + 1] = 0xFE;
      out[pos + 2] = ((n - 2) >> 8) & 255; out[pos + 3] = (n - 2) & 255;
      pos += n; left -= n;
    }
    out.set(buf.subarray(2), pos);
    return out;
  }

  function load(file) {
    return new Promise(function (res, rej) {
      var u = URL.createObjectURL(file), i = new Image();
      i.onload = function () { URL.revokeObjectURL(u); res(i); };
      i.onerror = function () { URL.revokeObjectURL(u); rej(new Error('Cannot read image')); };
      i.src = u;
    });
  }
  function draw(img, s) {
    var c = document.createElement('canvas'), x = c.getContext('2d');
    c.width = Math.max(1, Math.round(img.naturalWidth * s));
    c.height = Math.max(1, Math.round(img.naturalHeight * s));
    x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
    x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, c.width, c.height);
    return c;
  }
  function encode(c, q) { return new Promise(function (r) { c.toBlob(r, 'image/jpeg', q); }); }

  // Highest quality in [lo, hi] that fits in `limit` bytes, or null.
  async function bestQuality(c, limit, lo, hi, steps) {
    var b = await encode(c, hi); if (b.size <= limit) return b;
    b = await encode(c, lo); if (b.size > limit) return null;
    var best = b;
    for (var i = 0; i < steps; i++) {
      var mid = (lo + hi) / 2; b = await encode(c, mid);
      if (b.size <= limit) { best = b; lo = mid; } else hi = mid;
    }
    return best;
  }

  // Lower quality first; shrink pixels only when quality alone is not enough.
  async function fit(img, limit) {
    var w = img.naturalWidth, h = img.naturalHeight, s0 = Math.min(1, Math.sqrt(16e6 / (w * h)));
    var r = await bestQuality(draw(img, s0), limit, 0.4, 0.95, 7); if (r) return r;
    var min = Math.min(s0, 32 / Math.max(w, h)), lo = min, hi = s0, ok = min;
    for (var i = 0; i < 8; i++) {
      var mid = (lo + hi) / 2, b = await encode(draw(img, mid), 0.6);
      if (b.size <= limit) { ok = mid; lo = mid; } else hi = mid;
    }
    return bestQuality(draw(img, ok), limit, 0.4, 0.95, 7);
  }

  async function isJpeg(f) { var h = new Uint8Array(await f.slice(0, 2).arrayBuffer()); return h[0] === 0xFF && h[1] === 0xD8; }

  // JPEG blob under `kb` (1 KB counted as 1000 bytes, so it passes 1000- and 1024-based checks).
  async function compressToKB(file, kb) {
    var limit = kb * 1000;
    if (await isJpeg(file) && file.size <= limit) return file;
    var out = await fit(await load(file), limit);
    if (!out) throw new Error('Cannot reach ' + kb + ' KB');
    return out;
  }

  // JPEG blob of exactly `kb` * 1024 bytes.
  async function exactKB(file, kb) {
    var target = kb * 1024, base = file;
    if (!(await isJpeg(file)) || file.size > target) base = await fit(await load(file), target);
    if (!base) throw new Error('Cannot reach ' + kb + ' KB');
    return new Blob([padJpeg(new Uint8Array(await base.arrayBuffer()), target)], { type: 'image/jpeg' });
  }

  var api = { padJpeg: padJpeg, compressToKB: compressToKB, exactKB: exactKB };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.ResizeToKB = api;
})(this);
