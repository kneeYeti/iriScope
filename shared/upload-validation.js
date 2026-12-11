(function (root) {
  const HEADER_BYTES = 64 * 1024;
  const UPLOAD_LIMITS = Object.freeze({ bytes: 25 * 1024 * 1024, pixels: 24_000_000, side: 8192 });
  const uploadMessages = {
    bytes: `This file exceeds the ${UPLOAD_LIMITS.bytes / (1024 * 1024)} MiB upload limit. Choose a smaller file.`,
    side: `This image exceeds ${UPLOAD_LIMITS.side.toLocaleString("en")} pixels on one side. Resize it and try again.`,
    pixels: `This image exceeds the ${UPLOAD_LIMITS.pixels.toLocaleString("en")}-pixel limit. Resize it and try again.`,
    size: "The selected file's size could not be verified. Select it again, or try Files or File Manager.",
    empty: "This image could not be opened because the selected file is empty.",
    read: "The selected image file could not be read. Select it again, or try Files or File Manager.",
    header: "The image header is damaged or incomplete. Choose another copy of the image.",
    format: "This file format is not supported as an image. Choose an image the browser can open.",
    decode: "The browser could not decode this image. Try another copy or a JPEG or PNG export.",
    dimensions: "The browser returned invalid image dimensions. Choose another copy of the image."
  };
  const DECODE_TYPES = { jpeg: "image/jpeg", png: "image/png", webp: "image/webp", gif: "image/gif" };
  const GENERIC_TYPES = new Set(["application/octet-stream", "binary/octet-stream", "application/x-unknown-content-type"]);
  const MALFORMED = Object.freeze({ status: "invalid" });
  const UNKNOWN = Object.freeze({ status: "unknown" });
  const JPEG_FRAMES = new Set([0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf]);

  function validDimensions(width, height) {
    return Number.isSafeInteger(width) && Number.isSafeInteger(height) &&
      width > 0 && height > 0 && Number.isSafeInteger(width * height);
  }

  function dimensions(format, width, height) {
    return validDimensions(width, height) ? { status: "dimensions", format, width, height } : { ...MALFORMED, format };
  }

  function matches(bytes, offset, signature) {
    return offset + signature.length <= bytes.length &&
      Array.from(signature).every((character, index) => bytes[offset + index] === character.charCodeAt(0));
  }

  function readJpeg(bytes, view, size) {
    let offset = 2;
    while (offset < bytes.length) {
      if (bytes[offset++] !== 0xff) return MALFORMED;
      while (bytes[offset] === 0xff) offset++;
      if (offset === bytes.length) break;
      const marker = bytes[offset++];
      if (marker === 0x01) continue;
      if (marker === 0 || marker === 0xda || marker === 0xd9 || marker === 0xd8 ||
          (marker >= 0xd0 && marker <= 0xd7)) return MALFORMED;
      if (offset + 2 > size) return MALFORMED;
      if (offset + 2 > bytes.length) break;
      const length = view.getUint16(offset);
      if (length < 2 || offset + length > size) return MALFORMED;
      if (JPEG_FRAMES.has(marker)) {
        if (length < 11) return MALFORMED;
        if (offset + 8 > bytes.length) return UNKNOWN;
        const components = bytes[offset + 7];
        if (!components || length !== 8 + 3 * components) return MALFORMED;
        const height = view.getUint16(offset + 3);
        // A zero line count can be supplied later by a JPEG DNL marker.
        return height ? dimensions("jpeg", view.getUint16(offset + 5), height) : UNKNOWN;
      }
      offset += length;
    }
    return bytes.length < size ? UNKNOWN : MALFORMED;
  }

  function readWebP(bytes, view, size) {
    if (bytes.length < 20) return MALFORMED;
    const end = view.getUint32(4, true) + 8;
    const length = view.getUint32(16, true);
    if (end > size || 20 + length + (length % 2) > end) return MALFORMED;
    if (matches(bytes, 12, "VP8X")) {
      if (length < 10 || bytes.length < 30) return MALFORMED;
      const read24 = (offset) => bytes[offset] + bytes[offset + 1] * 256 + bytes[offset + 2] * 65_536;
      return dimensions("webp", read24(24) + 1, read24(27) + 1);
    }
    if (matches(bytes, 12, "VP8L")) {
      if (length < 5 || bytes.length < 25 || bytes[20] !== 0x2f) return MALFORMED;
      const packed = view.getUint32(21, true);
      return dimensions("webp", (packed & 0x3fff) + 1, ((packed >>> 14) & 0x3fff) + 1);
    }
    if (matches(bytes, 12, "VP8 ")) {
      if (length < 10 || bytes.length < 30 || !matches(bytes, 23, "\x9d\x01\x2a")) return MALFORMED;
      return dimensions("webp", view.getUint16(26, true) & 0x3fff, view.getUint16(28, true) & 0x3fff);
    }
    return UNKNOWN;
  }

  function inspectHeader(bytes, size) {
    if (size === 0) return MALFORMED;
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    if (matches(bytes, 0, "\x89PNG\r\n\x1a\n")) {
      if (bytes.length < 33 || view.getUint32(8) !== 13 || !matches(bytes, 12, "IHDR")) return { ...MALFORMED, format: "png" };
      const width = view.getUint32(16);
      const height = view.getUint32(20);
      return width <= 0x7fffffff && height <= 0x7fffffff ? dimensions("png", width, height) : { ...MALFORMED, format: "png" };
    }
    if (matches(bytes, 0, "\xff\xd8")) return { ...readJpeg(bytes, view, size), format: "jpeg" };
    if (matches(bytes, 0, "GIF87a") || matches(bytes, 0, "GIF89a")) {
      return bytes.length < 13 ? { ...MALFORMED, format: "gif" } :
        dimensions("gif", view.getUint16(6, true), view.getUint16(8, true));
    }
    if (matches(bytes, 0, "RIFF") && matches(bytes, 8, "WEBP")) return { ...readWebP(bytes, view, size), format: "webp" };
    return UNKNOWN;
  }

  async function inspectUpload(file, size = file.size) {
    const length = Math.min(HEADER_BYTES, size);
    const prefix = await file.slice(0, length).arrayBuffer();
    if (prefix.byteLength !== length) throw new Error("The file header read was incomplete");
    return inspectHeader(new Uint8Array(prefix), size);
  }

  function uploadLimitError({ size, width, height }) {
    if (size > UPLOAD_LIMITS.bytes) return "bytes";
    if (width > UPLOAD_LIMITS.side || height > UPLOAD_LIMITS.side) return "side";
    return width * height > UPLOAD_LIMITS.pixels ? "pixels" : null;
  }

  async function preflightUpload(file) {
    const size = file.size;
    if (!Number.isSafeInteger(size) || size < 0) return { stage: "file size", error: "size" };
    if (size === 0) return { stage: "file size", error: "empty" };
    if (uploadLimitError({ size })) return { stage: "file size", error: "bytes" };

    let metadata;
    try {
      metadata = await inspectUpload(file, size);
    } catch {
      return { stage: "header read", error: "read" };
    }
    if (metadata.status === "invalid") return { stage: "image header", error: "header", metadata };
    const limit = uploadLimitError(metadata);
    if (limit) return { stage: "header dimensions", error: limit, metadata };

    // Only an inconclusive header needs the declaration as a hint for native decoding.
    const type = file.type.split(";", 1)[0].trim().toLowerCase();
    if (metadata.status === "unknown" && type && !type.startsWith("image/") && !GENERIC_TYPES.has(type)) {
      return { stage: "format identification", error: "format", metadata };
    }
    return { stage: "native decoding", metadata };
  }

  function createDecodeBlob(file, metadata) {
    const type = metadata.status === "dimensions" ? DECODE_TYPES[metadata.format] : null;
    // A typed slice changes the Blob label, not the image data or its encoding.
    return type && type !== file.type ? file.slice(0, file.size, type) : file;
  }

  async function decodeImageSource(src) {
    const probe = new Image();
    if (typeof probe.decode === "function") {
      probe.src = src;
      await probe.decode();
    } else {
      await new Promise((resolve, reject) => {
        probe.onload = resolve;
        probe.onerror = reject;
        probe.src = src;
      });
    }
    return probe;
  }

  function decodedImageError(width, height) {
    return validDimensions(width, height) ? uploadLimitError({ width, height }) : "dimensions";
  }

  const api = { inspectHeader, inspectUpload, preflightUpload, createDecodeBlob, decodeImageSource, decodedImageError,
    validDimensions, uploadLimitError, uploadMessages, UPLOAD_LIMITS, HEADER_BYTES };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.IRISCOPE_UPLOAD_VALIDATION = api;
})(globalThis);
