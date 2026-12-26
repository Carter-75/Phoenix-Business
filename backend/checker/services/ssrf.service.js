// SSRF guard: only public web addresses may be checked. A submitted URL
// is normalized, its host is resolved, and every resolved address must be
// a public one. Redirect hops are re-validated by the fetcher with the
// same checks before each request.
const dns = require('node:dns').promises;
const net = require('node:net');

function ipv4ToInt(ip) {
  return ip.split('.').reduce((acc, part) => ((acc << 8) + (parseInt(part, 10) & 0xff)) >>> 0, 0);
}

function inRange(ipInt, base, maskBits) {
  const mask = maskBits === 0 ? 0 : (0xffffffff << (32 - maskBits)) >>> 0;
  return (ipInt & mask) === (ipv4ToInt(base) & mask);
}

const BLOCKED_V4 = [
  ['0.0.0.0', 8],        // "this" network
  ['10.0.0.0', 8],       // private
  ['100.64.0.0', 10],    // CGNAT shared space
  ['127.0.0.0', 8],      // loopback
  ['169.254.0.0', 16],   // link local
  ['172.16.0.0', 12],    // private
  ['192.0.0.0', 24],     // IETF protocol assignments
  ['192.0.2.0', 24],     // TEST-NET-1
  ['192.168.0.0', 16],   // private
  ['198.51.100.0', 24],  // TEST-NET-2
  ['203.0.113.0', 24],   // TEST-NET-3
  ['224.0.0.0', 4],      // multicast
  ['240.0.0.0', 4]       // reserved
];

function isPublicIp(ip) {
  if (net.isIPv4(ip)) {
    const n = ipv4ToInt(ip);
    return !BLOCKED_V4.some(([base, bits]) => inRange(n, base, bits));
  }
  if (net.isIPv6(ip)) {
    const lower = ip.toLowerCase();
    if (lower === '::1' || lower === '::') return false;
    if (lower.startsWith('fe8') || lower.startsWith('fe9') || lower.startsWith('fea') || lower.startsWith('feb')) return false; // link local fe80::/10
    if (lower.startsWith('fc') || lower.startsWith('fd')) return false; // unique local fc00::/7
    if (lower.startsWith('ff')) return false; // multicast
    // IPv4-mapped IPv6: judge the embedded IPv4 address.
    const mapped = lower.match(/::ffff:(\d+\.\d+\.\d+\.\d+)$/);
    if (mapped) return isPublicIp(mapped[1]);
    return true;
  }
  return false;
}

function parseCandidate(raw) {
  let text = String(raw || '').trim();
  if (!text) throw new Error('Enter a website address to check.');
  if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(text)) text = 'https://' + text;
  let parsed;
  try {
    parsed = new URL(text);
  } catch {
    throw new Error('That does not look like a website address. Check it and try again.');
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Only web addresses starting with http or https can be checked.');
  }
  if (parsed.username || parsed.password) {
    throw new Error('That address cannot be checked.');
  }
  const host = parsed.hostname.toLowerCase();
  if (host === 'localhost' || host.endsWith('.local') || host.endsWith('.internal') || host.endsWith('.lan') || host.endsWith('.home')) {
    throw new Error('Only public websites can be checked.');
  }
  return parsed;
}

// Validates the host of an already-parsed URL: IP literals are checked
// directly; names are resolved and every answer must be public.
async function assertPublicHost(parsed) {
  const host = parsed.hostname.toLowerCase();
  if (net.isIP(host)) {
    if (!isPublicIp(host)) throw new Error('Only public websites can be checked.');
    return;
  }
  // One retry on a lookup error: a transient resolver failure is
  // indistinguishable from a dead site in the message the visitor
  // sees, and resolvers do drop single queries. The retry changes
  // nothing about the validation itself: every answer is still
  // required to be public before the host may be fetched.
  let answers = null;
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      answers = await dns.lookup(host, { all: true });
      break;
    } catch (err) {
      console.error('[ssrf] dns.lookup attempt', attempt, 'failed for', host, err && err.message);
      if (attempt < 2) await new Promise(r => setTimeout(r, 1000));
    }
  }
  if (!answers) {
    throw new Error('That website could not be reached. Check the address and try again.');
  }
  if (!answers.length || answers.some(a => !isPublicIp(a.address))) {
    throw new Error('Only public websites can be checked.');
  }
}

async function validatePublicUrl(raw) {
  const parsed = parseCandidate(raw);
  await assertPublicHost(parsed);
  return parsed;
}

module.exports = { validatePublicUrl, assertPublicHost, parseCandidate, isPublicIp };
