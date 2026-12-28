/**
 * Vercel rejects any request body over 4.5 MB before it reaches the app, so a
 * higher limit here would only promise something that can't work.
 */
export const MAX_UPLOAD_SIZE = 4 * 1024 * 1024;

export const FILE_TOO_BIG =
  "Файл слишком большой (макс. 4 МБ). Пришлите его на почту или в WhatsApp.";

export type UploadKind = "image" | "document";

interface FileType {
  kind: UploadKind;
  mime: string;
  extensions: string[];
}

const TYPES: Record<string, FileType> = {
  jpeg: { kind: "image", mime: "image/jpeg", extensions: ["jpg", "jpeg", "jfif"] },
  png: { kind: "image", mime: "image/png", extensions: ["png"] },
  webp: { kind: "image", mime: "image/webp", extensions: ["webp"] },
  gif: { kind: "image", mime: "image/gif", extensions: ["gif"] },
  pdf: { kind: "document", mime: "application/pdf", extensions: ["pdf"] },
  doc: { kind: "document", mime: "application/msword", extensions: ["doc"] },
  xls: { kind: "document", mime: "application/vnd.ms-excel", extensions: ["xls"] },
  docx: {
    kind: "document",
    mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    extensions: ["docx"],
  },
  xlsx: {
    kind: "document",
    mime: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    extensions: ["xlsx"],
  },
};

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} Б`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} КБ`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} МБ`;
}

function extensionOf(name: string): string {
  const dot = name.lastIndexOf(".");
  return dot < 0 ? "" : name.slice(dot + 1).toLowerCase();
}

/**
 * What the file really is, judged by its content — the browser-reported type
 * and the name are both under the sender's control. Old Office files (.doc,
 * .xls) share one container format, so there the extension picks between the
 * two. Null = not something we accept.
 */
export function detectFileType(bytes: Uint8Array, name: string): FileType | null {
  const ascii = (from: number, to: number) => String.fromCharCode(...bytes.subarray(from, to));
  const startsWith = (...sig: number[]) => sig.every((b, i) => bytes[i] === b);
  const ext = extensionOf(name);

  if (startsWith(0xff, 0xd8, 0xff)) return TYPES.jpeg;
  if (startsWith(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) return TYPES.png;
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return TYPES.webp;
  if (ascii(0, 6) === "GIF87a" || ascii(0, 6) === "GIF89a") return TYPES.gif;
  if (ascii(0, 5) === "%PDF-") return TYPES.pdf;
  if (startsWith(0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1)) {
    if (ext === "doc") return TYPES.doc;
    if (ext === "xls") return TYPES.xls;
    return null;
  }
  if (startsWith(0x50, 0x4b, 0x03, 0x04)) {
    // A zip: Office only if it holds the matching main part. Entry names are
    // stored uncompressed, so a plain search finds them.
    const text = new TextDecoder("latin1").decode(bytes);
    if (!text.includes("[Content_Types].xml")) return null;
    if (text.includes("word/document")) return TYPES.docx;
    if (text.includes("xl/workbook")) return TYPES.xlsx;
  }
  return null;
}

// Whole sentences, not assembled ones: the public forms look them up in the
// kk/en dictionaries.
const UNSUPPORTED = {
  any: "Поддерживаются только изображения (JPEG, PNG, WebP, GIF) и PDF, DOC(X), XLS(X)",
  document: "Поддерживаются только PDF, DOC(X), XLS(X)",
  image: "Поддерживаются только изображения: JPEG, PNG, WebP, GIF",
};

export interface CheckedUpload {
  mime: string;
  /** Safe to use in a storage path. */
  safeName: string;
  /** For showing to people. */
  title: string;
}

/** Validates size, real content type and extension of an uploaded file. */
export function checkUpload(
  bytes: Uint8Array,
  name: string,
  allowed: readonly UploadKind[]
): CheckedUpload | { error: string } {
  if (bytes.length === 0) return { error: "Файл пустой" };
  if (bytes.length > MAX_UPLOAD_SIZE) {
    return { error: FILE_TOO_BIG };
  }
  const type = detectFileType(bytes, name);
  if (!type || !allowed.includes(type.kind)) {
    return { error: allowed.length > 1 ? UNSUPPORTED.any : UNSUPPORTED[allowed[0]] };
  }
  // "photo.jpg" that is really a WebP is common and harmless; a name with a
  // foreign extension ("price.html") is neither.
  const ext = extensionOf(name);
  const known = Object.values(TYPES).some((t) => t.extensions.includes(ext));
  if (!known) return { error: "Расширение файла не совпадает с его содержимым" };
  const realExt = type.extensions.includes(ext) ? ext : type.extensions[0];
  return { mime: type.mime, safeName: safeFileName(name, realExt), title: displayName(name) };
}

/** Keeps letters (any alphabet), digits, dot, dash and underscore; everything else becomes "-". */
export function safeFileName(name: string, extension: string): string {
  const base = name
    .replace(/\.[^.]*$/, "")
    .normalize("NFC")
    .replace(/[^\p{L}\p{N}_-]+/gu, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
  return `${base || "file"}.${extension}`;
}

function displayName(name: string): string {
  return name.replace(/[\u0000-\u001f\u007f<>]/g, "").slice(0, 200);
}
