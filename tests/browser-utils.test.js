const test = require("node:test");
const assert = require("node:assert/strict");
const { normalizeAddress } = require("../browser-utils");
const packageInfo = require("../package.json");

test("empty input opens the default search page", () => {
  assert.equal(normalizeAddress(""), "https://duckduckgo.com");
  assert.equal(normalizeAddress("   "), "https://duckduckgo.com");
});

test("explicit web addresses are preserved", () => {
  assert.equal(normalizeAddress("https://example.com/path"), "https://example.com/path");
  assert.equal(normalizeAddress("http://example.com"), "http://example.com");
});

test("domain names receive HTTPS", () => {
  assert.equal(normalizeAddress("example.com"), "https://example.com");
});

test("localhost addresses receive HTTP", () => {
  assert.equal(normalizeAddress("localhost:3000"), "http://localhost:3000");
  assert.equal(normalizeAddress("127.0.0.1:8080/path"), "http://127.0.0.1:8080/path");
});

test("search terms are URL encoded", () => {
  assert.equal(normalizeAddress("zero browser test"), "https://duckduckgo.com/?q=zero%20browser%20test");
});

test("package version uses semantic version format", () => {
  assert.match(packageInfo.version, /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/);
});
