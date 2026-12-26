// Google Places match, confidence gated. A business section appears in
// a report only when the match is verified: an exact phone number match,
// or a name match whose listed website is the very site being checked.
// Anything weaker is treated as no match. No key configured means the
// section is simply absent, per the spec.
const PLACES_SEARCH = 'https://places.googleapis.com/v1/places:searchText';
const FIELD_MASK = 'places.displayName,places.rating,places.userRatingCount,places.regularOpeningHours,places.formattedAddress,places.websiteUri,places.nationalPhoneNumber,places.internationalPhoneNumber';

function digitsOnly(s) { return String(s || '').replace(/\D/g, ''); }

async function searchText(query, apiKey) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const res = await fetch(PLACES_SEARCH, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': apiKey,
        'X-Goog-FieldMask': FIELD_MASK
      },
      body: JSON.stringify({ textQuery: query, maxResultCount: 5 })
    });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data.places) ? data.places : [];
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

function shape(place, matchedBy) {
  return {
    name: place.displayName && place.displayName.text ? place.displayName.text : null,
    rating: typeof place.rating === 'number' ? place.rating : null,
    reviewCount: typeof place.userRatingCount === 'number' ? place.userRatingCount : null,
    hasHours: !!place.regularOpeningHours,
    address: place.formattedAddress || null,
    matchedBy
  };
}

function normalizeName(s) {
  return String(s || '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
}

async function matchPlace(page) {
  const apiKey = process.env.GOOGLE_PLACES_API_KEY;
  if (!apiKey) return null;

  // Strongest signal first: the phone number printed on the site itself.
  if (page.phoneDigits && page.phoneDigits.length === 10) {
    const results = await searchText(page.visiblePhone, apiKey);
    for (const place of results) {
      const phones = [place.nationalPhoneNumber, place.internationalPhoneNumber].map(p => digitsOnly(p).slice(-10));
      if (phones.includes(page.phoneDigits)) return shape(place, 'phone');
    }
  }

  // Name plus city, accepted only when the listing's own website is the
  // site being checked, so a same-named business across town can never
  // be attached to the wrong report.
  if (page.businessName && page.city) {
    const results = await searchText(`${page.businessName} ${page.city}`, apiKey);
    const checkedHost = new URL(page.finalUrl).hostname.replace(/^www\./, '');
    const wanted = normalizeName(page.businessName);
    for (const place of results) {
      if (!place.websiteUri) continue;
      let host = '';
      try { host = new URL(place.websiteUri).hostname.replace(/^www\./, ''); } catch { continue; }
      if (host !== checkedHost) continue;
      const listed = normalizeName(place.displayName && place.displayName.text);
      if (listed && (listed.includes(wanted) || wanted.includes(listed))) return shape(place, 'name+website');
    }
  }

  return null;
}

module.exports = { matchPlace };
