// Describe Your Ex in One Word: the one-word verdict on a former partner.
// Pure Node.js standard library only; no network, no child processes.
// Deterministic: the same word is written on every run.
import { createHash } from "node:crypto";
import {
  lstatSync,
  mkdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";

const WORD = "prequel";
const outDir = "/output";
const outPath = join(outDir, "entry.txt");

// Validate the word before writing anything.
if (typeof WORD !== "string") {
  console.error("WORD must be a string.");
  process.exit(1);
}
const charCount = [...WORD].length;
if (charCount < 1 || charCount > 111) {
  console.error(`WORD must be 1-111 characters (got ${charCount}).`);
  process.exit(1);
}
if (/\s/.test(WORD)) {
  console.error("WORD must be exactly one word (no whitespace).");
  process.exit(1);
}
if (/[\u0000-\u001f\u007f]/.test(WORD)) {
  console.error("WORD must be plain printable text (no control characters).");
  process.exit(1);
}
if (!/^[a-z]+$/.test(WORD)) {
  console.error("WORD must be exactly one word of lowercase letters (a-z) only.");
  process.exit(1);
}
if (WORD !== WORD.trim()) {
  console.error("WORD must not have leading or trailing whitespace.");
  process.exit(1);
}
if (WORD.trim().length === 0) {
  console.error("WORD must not be only whitespace.");
  process.exit(1);
}
// The word must be pure ASCII: its byte length must equal its character
// count, so no multi-byte character can smuggle extra bytes into the file.
if (Buffer.byteLength(WORD, "utf8") !== charCount) {
  console.error("WORD must be pure ASCII (byte length must equal char count).");
  process.exit(1);
}
// The word must survive a UTF-8 encode/decode round trip unchanged, so the
// file the grader reads is exactly the word validated here.
if (Buffer.from(WORD, "utf8").toString("utf8") !== WORD) {
  console.error("WORD must round-trip through UTF-8 unchanged.");
  process.exit(1);
}

mkdirSync(outDir, { recursive: true });
writeFileSync(outPath, WORD, "utf8");

// Read back and verify the written file matches exactly, byte for byte.
const written = readFileSync(outPath, "utf8");
if (written !== WORD) {
  console.error("Verification failed: written file does not match WORD.");
  process.exit(1);
}
const writtenBytes = readFileSync(outPath);
const expectedBytes = Buffer.from(WORD, "utf8");
if (writtenBytes.length !== expectedBytes.length) {
  console.error("Verification failed: written file byte length differs.");
  process.exit(1);
}
if (Buffer.compare(writtenBytes, expectedBytes) !== 0) {
  console.error("Verification failed: written file bytes differ from WORD.");
  process.exit(1);
}
if (writtenBytes.length === 0 || writtenBytes[writtenBytes.length - 1] === 0x0a) {
  console.error("Verification failed: written file must not end with a newline.");
  process.exit(1);
}
// The written file must be a regular file on disk whose size is exactly the
// word's byte length, and it must not start with a UTF-8 byte-order mark.
const writtenStat = statSync(outPath);
if (!writtenStat.isFile()) {
  console.error("Verification failed: /output/entry.txt is not a regular file.");
  process.exit(1);
}
if (writtenStat.size !== expectedBytes.length) {
  console.error("Verification failed: written file size differs from WORD.");
  process.exit(1);
}
if (
  writtenBytes.length >= 3 &&
  writtenBytes[0] === 0xef &&
  writtenBytes[1] === 0xbb &&
  writtenBytes[2] === 0xbf
) {
  console.error("Verification failed: written file starts with a byte-order mark.");
  process.exit(1);
}
// The written file must not be a symbolic link: it must be the real file
// this program just wrote, not a pointer somewhere else.
const writtenLinkStat = lstatSync(outPath);
if (writtenLinkStat.isSymbolicLink()) {
  console.error("Verification failed: /output/entry.txt must not be a symlink.");
  process.exit(1);
}
// Independent hash check: the SHA-256 of the file on disk must equal the
// SHA-256 of the validated word, so no byte can differ unnoticed.
const fileHash = createHash("sha256").update(writtenBytes).digest("hex");
const wordHash = createHash("sha256").update(expectedBytes).digest("hex");
if (fileHash !== wordHash) {
  console.error("Verification failed: written file SHA-256 differs from WORD.");
  process.exit(1);
}
console.log(
  `Wrote ${charCount} characters (${expectedBytes.length} bytes) to /output/entry.txt`,
);
