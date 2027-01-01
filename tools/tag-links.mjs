// Tags the store links in the hand-written pages (the generated ones get theirs from their builder),
// and adds the App Store banner where it helps. Safe to run again: it replaces what it wrote before.
// After changing anything in site.mjs about store links:
//   node tools/build-pages.mjs && node tools/build-timers.mjs && node tools/build-workouts.mjs && node tools/tag-links.mjs

import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { androidStoreUrl, esc, iosStoreUrl, smartBanner } from "./site.mjs";

const DOCS = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "docs");

// No banner on open / join (they have their own Open button, with the workout or class in it) or on
// get / ig (they go straight to the store).
const PAGES = [
  { file: "index.html", campaign: "home", banner: true },
  { file: "about.html", campaign: "about", banner: true },
  { file: "support.html", campaign: "support", banner: true },
  { file: "open.html", campaign: "shared-workout" },
  { file: "join.html", campaign: "class" },
  { file: "get.html", campaign: "get" },
  { file: "ig.html", campaign: "instagram" },
];

const IOS = String.raw`https://apps\.apple\.com/(?:us/)?app/snapwod/id6755497026(?:\?[^"]*)?`;
const ANDROID = String.raw`https://play\.google\.com/store/apps/details\?id=com\.anonymous\.wodbrain(?:&[^"]*)?`;

for (const { file, campaign, banner } of PAGES) {
  const at = path.join(DOCS, file);
  let html = readFileSync(at, "utf8");
  let links = 0;
  const tag = (pattern, url) => {
    // In an attribute (href="...") & is escaped; in a script (const X = "...") it isn't. Anything else,
    // like the structured data on the home page, describes the app and stays as it is.
    html = html.replace(new RegExp(`(href="|= ")${pattern}"`, "g"), (_, before) => {
      links++;
      return `${before}${before.startsWith("href") ? esc(url) : url}"`;
    });
  };
  tag(IOS, iosStoreUrl(campaign));
  // ig.html adds its own utm tags in its script.
  if (file !== "ig.html") tag(ANDROID, androidStoreUrl(campaign));
  html = html.replace(/[ \t]*<meta name="apple-itunes-app"[^>]*>\r?\n/, "");
  if (banner) {
    html = html.replace(/^([ \t]*)<meta name="viewport"[^>]*>(\r?\n)/m, (m, indent, nl) => `${m}${indent}${smartBanner(campaign)}${nl}`);
    if (!html.includes("apple-itunes-app")) throw new Error(`${file}: no viewport tag to put the banner after`);
  }
  writeFileSync(at, html);
  console.log(`${file}: ${links} links${banner ? ", banner" : ""}`);
}
