# resize-image-to-kb

Compress an image under a KB limit, or make a JPEG an **exact** KB size, in the browser. One small file, no dependencies, nothing is uploaded.

This is the core of the tool at [CompressPicOnline](https://compresspiconline.com/), where you can try it: [image resizer to KB](https://compresspiconline.com/image-resizer-to-kb).

## Use

```html
<script src="src/resize-to-kb.js"></script>
<script type="module">
  const small = await ResizeToKB.compressToKB(file, 50); // JPEG under 50 KB
  const exact = await ResizeToKB.exactKB(file, 50);      // JPEG of exactly 51,200 bytes
</script>
```

`file` is a `File` or `Blob` from an `<input type="file">`. Open `example.html` for a working page.

## API

| Function | Result |
|---|---|
| `compressToKB(file, kb)` | JPEG blob of at most `kb * 1000` bytes. A JPEG already under the limit is returned unchanged. |
| `exactKB(file, kb)` | JPEG blob of exactly `kb * 1024` bytes. |
| `padJpeg(bytes, target)` | Pads a JPEG `Uint8Array` to `target` bytes. Also works in Node. |

## How it works

1. **Quality first.** A binary search finds the highest JPEG quality (0.95 down to 0.4) that fits.
2. **Pixels second.** If the lowest quality is still too big, it searches for the largest scale that fits, then tunes quality again.
3. **Padding for exact sizes.** The gap is filled with JPEG comment (`COM`) segments right after the start marker. Decoders skip them, so the pixels do not change.

## Limits

- Output is always JPEG. Transparent areas become white.
- Images above 16 megapixels are scaled down before encoding.
- Padding makes a file bigger, not sharper.
- Browsers use different JPEG encoders, so sizes under the limit vary slightly between them.

## Test

```
npm test
```

## License

MIT
