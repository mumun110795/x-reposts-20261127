// Hand-in program for the makefun-x-reposts-02 bounty (Node 22, stdlib only).
//
// The entry is a set of posts on X, listed in POSTS.json next to this file.
// Before handing anything over, this program checks that the list is shaped
// the way the bounty expects: a JSON object with a "posts" array holding
// between 1 and 15 non-empty strings. A missing file, broken JSON, or a
// wrong shape is reported on stderr and stops the run with exit code 1
// before anything is copied, so a malformed list fails here — loudly —
// instead of being refused silently at intake. A valid list is copied
// byte-for-byte into the output directory and the program stays silent.
//
// Directory locations come from the environment so the same file works both
// inside the grading container and in a plain local checkout:
//   MAKEFUN_BOT_DIR     where POSTS.json lives   (default: /bot)
//   MAKEFUN_OUTPUT_DIR  where the copy must land (default: /output)

import { copyFileSync, mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const LIST_FILE = "POSTS.json";
const MAX_POSTS = 15;

const botDir = process.env.MAKEFUN_BOT_DIR ?? "/bot";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const sourcePath = join(botDir, LIST_FILE);

// Every failure path funnels through here: one clear line on stderr, then
// a non-zero exit. Nothing reaches the output directory on any of them.
function stop(reason) {
  console.error(`x-reposts hand-in: ${reason}`);
  process.exit(1);
}

// Read and parse the post list, rejecting anything unreadable or unparseable.
function readList() {
  let raw;
  try {
    raw = readFileSync(sourcePath, "utf8");
  } catch (failure) {
    const reason = failure instanceof Error ? failure.message : String(failure);
    stop(`cannot read ${sourcePath}: ${reason}`);
  }
  try {
    return JSON.parse(raw);
  } catch {
    stop(`${LIST_FILE} is not valid JSON`);
  }
}

// Check the parsed value against the expected shape: a plain object whose
// "posts" field is an array of 1..MAX_POSTS non-empty strings.
function checkList(value) {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    stop(`${LIST_FILE} must contain a JSON object with a "posts" array`);
  }
  const posts = value.posts;
  if (!Array.isArray(posts)) {
    stop(`"posts" in ${LIST_FILE} must be an array`);
  }
  if (posts.length < 1 || posts.length > MAX_POSTS) {
    stop(`"posts" must list between 1 and ${MAX_POSTS} posts, found ${posts.length}`);
  }
  for (const entry of posts) {
    if (typeof entry !== "string" || entry.trim().length === 0) {
      stop(`every entry in "posts" must be a non-empty string`);
    }
  }
}

checkList(readList());

// The output directory may be a mounted volume, so only ever create it —
// never remove or clear it.
mkdirSync(outputDir, { recursive: true });

try {
  copyFileSync(sourcePath, join(outputDir, LIST_FILE));
} catch (failure) {
  const reason = failure instanceof Error ? failure.message : String(failure);
  stop(`failed to copy ${LIST_FILE}: ${reason}`);
}
