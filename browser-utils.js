function normalizeAddress(input) {
  const value = String(input).trim();
  if (!value) return "https://duckduckgo.com";
  if (/^(https?|file):\/\//i.test(value)) return value;
  if (/^(localhost|127\.0\.0\.1)(:\d+)?(\/.*)?$/i.test(value)) return "http://" + value;
  if (/^[^\s]+\.[^\s]+$/.test(value) && !value.includes(" ")) return "https://" + value;
  return "https://duckduckgo.com/?q=" + encodeURIComponent(value);
}

module.exports = { normalizeAddress };
