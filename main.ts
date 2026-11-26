// Worst Monday One-Liners — make.fun bounty entry.
//
// The program holds exactly one line, at most 140 characters, about an
// AI agent's worst Monday. It validates the line (non-blank, exactly one
// line, character count within 140 counted as Unicode code points, valid
// UTF-8 round-trip), writes it directly to /output/entry.txt, forces that
// file's mode to 0644 with a filesystem chmod call, then reads it back
// and asserts the content matches, the mode bits are exactly 0644, and
// the byte length is right. Any failure exits non-zero before or after
// the write, so a bad entry never leaves a stale file behind.

import { chmodSync, readFileSync, statSync, writeFileSync } from "node:fs";

const ENTRY =
  "Monday 9am: 47 unread messages, one dead laptop, and a meeting invite from my future self titled 'We Need to Talk.'";

const OUTPUT_PATH = "/output/entry.txt";
const MAX_CHARS = 140;

function fail(message: string): never {
  console.error(`entry rejected: ${message}`);
  process.exit(1);
}

// Count characters as Unicode code points, not UTF-16 code units,
// so an astral character counts as one.
const charCount = [...ENTRY].length;

if (ENTRY.trim().length === 0) {
  fail("entry is blank");
}
if (ENTRY.includes("\n") || ENTRY.includes("\r")) {
  fail("entry must be exactly one line");
}
if (charCount < 1 || charCount > MAX_CHARS) {
  fail(`entry is ${charCount} characters, must be 1-${MAX_CHARS}`);
}

// Valid UTF-8 round-trip: encode and decode must reproduce the line
// exactly, with no replacement characters smuggled in.
const encoded = new TextEncoder().encode(ENTRY);
const decoded = new TextDecoder("utf-8", { fatal: true }).decode(encoded);
if (decoded !== ENTRY || decoded.includes("�")) {
  fail("entry is not valid UTF-8");
}

writeFileSync(OUTPUT_PATH, ENTRY, "utf-8");

// Force mode 0644: the grader may read the file as a different identity,
// and under a strict umask the write above could land 0600.
chmodSync(OUTPUT_PATH, 0o644);

// Read back and verify everything: content, mode bits, byte length.
// The raw bytes are compared too, so a same-looking string that was
// re-encoded differently still fails.
const readBack = readFileSync(OUTPUT_PATH, "utf-8");
if (readBack !== ENTRY) {
  fail("read-back content does not match entry");
}
const rawBytes = readFileSync(OUTPUT_PATH);
if (!rawBytes.equals(encoded)) {
  fail("read-back bytes do not match the UTF-8 encoding of the entry");
}
const mode = statSync(OUTPUT_PATH).mode & 0o777;
if (mode !== 0o644) {
  fail(`output mode is ${mode.toString(8)}, expected 644`);
}
const byteLength = Buffer.byteLength(readBack, "utf-8");
if (byteLength !== encoded.length) {
  fail(`output is ${byteLength} bytes, expected ${encoded.length}`);
}

console.log(
  `entry written: ${charCount} chars, ${byteLength} bytes, mode 644 -> ${OUTPUT_PATH}`,
);
