// Scoring and findings. One Website Score out of 100, weighted toward
// what loses customers. Weights per the approved spec: Conversion 30,
// Speed 25, Phone experience 20, Local and trust 15, Technical health 10.
// A category that cannot be verified from pulled data returns null and
// the score renormalizes over the categories that remain, so nothing in
// a report is ever estimated silently.

const WEIGHTS = { conversion: 30, speed: 25, phone: 20, local: 15, technical: 10 };
const LEAK_ORDER = { conversion: 0, speed: 1, phone: 2, local: 3, technical: 4 };

function clamp(n) { return Math.max(0, Math.min(100, Math.round(n))); }
function blend(parts) {
  const present = parts.filter(p => p.score !== null && p.score !== undefined && !Number.isNaN(p.score));
  if (!present.length) return null;
  const totalWeight = present.reduce((a, p) => a + p.weight, 0);
  if (!totalWeight) return null;
  return clamp(present.reduce((a, p) => a + p.score * p.weight, 0) / totalWeight);
}

function buildReport({ url, page, psi, place }) {
  const findings = [];
  const add = (severity, category, title, detail, priority) => findings.push({ severity, category, title, detail: detail || '', priority: priority || 5 });

  // ----- Conversion basics -----
  // On an app-shell page the visible content is built by code after
  // load, so a missing button or form in the raw source proves nothing.
  // Presence still counts (it was verified in the source); absence is
  // scored as unverifiable and left out, per the spec.
  const shell = !!page.spaShell;
  const absent = verified => (shell ? null : verified);
  const hasTel = page.telLinks > 0;
  // The tap-to-call check only means anything when the page actually
  // shows a phone number. With no number anywhere there is nothing to
  // tap or to copy by hand, so the part is left out of the score and
  // no finding fires, per the verify-or-omit rule.
  const hasVisiblePhone = !!page.visiblePhone;
  const convParts = [
    { score: page.ctaText ? 100 : absent(0), weight: 1 },
    { score: hasTel ? 100 : (hasVisiblePhone ? absent(0) : null), weight: 1 },
    { score: page.hasContactPath ? 100 : absent(0), weight: 1 },
    { score: page.trustSignals.length >= 2 ? 100 : page.trustSignals.length === 1 ? 50 : absent(0), weight: 1 }
  ];
  const conversion = blend(convParts);

  if (!hasTel && hasVisiblePhone && !shell) {
    add('money-leak', 'conversion',
      'Your phone number cannot be tapped on a phone.',
      'On a phone, visitors have to copy the number by hand or memorize it, and most will not. A tap-to-call number is one of the highest-value fixes a local site can make.', 1);
  } else if (hasTel) {
    add('good', 'conversion', 'Your phone number can be tapped to call.', 'Visitors on phones can reach you in one tap.');
  }
  if (!page.ctaText && !shell) {
    add('money-leak', 'conversion',
      'There is no clear button telling visitors what to do next.',
      'The top of your homepage never asks for the call, the booking, or the order in one obvious place. Visitors who are ready to act have to go hunting.', 2);
  } else if (page.ctaText) {
    add('good', 'conversion', `Your homepage asks visitors to act: "${page.ctaText}".`, 'A clear next step near the top is exactly what a ready buyer needs.');
  }
  if (!page.hasContactPath && !shell) {
    add('money-leak', 'conversion',
      'There is no easy way to contact you from the homepage.',
      'No contact form, no email link, and no booking link turned up on the page. Every visitor who wanted to reach out had to leave and find another way.', 3);
  }
  if (page.trustSignals.length === 0 && !shell) {
    add('should-fix', 'conversion',
      'Your homepage shows no proof that other customers trust you.',
      'No reviews, testimonials, licensing, or years in business appear on the page. A first-time visitor has only your word to go on.');
  }

  // ----- Speed -----
  // Honesty rule: "takes X seconds to show" is timed by first paint
  // (First Contentful Paint), the moment a visitor first sees
  // anything. Largest Contentful Paint is when the biggest piece
  // finishes; it gets its own accurately worded finding and is never
  // presented as the time the page takes to show.
  let speed = null;
  if (psi && psi.performance !== null) {
    speed = psi.performance;
    // Only First Contentful Paint may be called the time the page
    // takes to show. Falling back to LCP here would mislabel the
    // biggest piece's finish time as the first-show time, which the
    // honesty rule above forbids. No FCP means no show-time claim.
    const showSeconds = psi.fcpSeconds !== null && psi.fcpSeconds !== undefined ? psi.fcpSeconds : null;
    if (showSeconds !== null && showSeconds > 4) speed = Math.min(speed, 45);
    else if (showSeconds !== null && showSeconds > 2.5) speed = Math.min(speed, 70);
    speed = clamp(speed);
    if (showSeconds !== null && showSeconds > 4) {
      add('money-leak', 'speed',
        `Your homepage takes ${showSeconds.toFixed(1)} seconds to show anything on a phone.`,
        'Most visitors leave a page that is still blank at 3 seconds. Every second after that is customers going to the next business on the list.', 1);
    } else if (showSeconds !== null && showSeconds > 2.5) {
      add('should-fix', 'speed',
        `Your homepage takes ${showSeconds.toFixed(1)} seconds to show anything on a phone.`,
        'That is past the 3 second mark where visitors start leaving. Trimming it down is usually quick work.');
    } else if (showSeconds !== null) {
      add('good', 'speed', `Your homepage starts showing in ${showSeconds.toFixed(1)} seconds on a phone.`, 'That is inside the window where visitors stick around.');
    }
    if (psi.lcpSeconds !== null && psi.lcpSeconds > 4 && showSeconds !== null && showSeconds <= 2.5) {
      add('should-fix', 'speed',
        'Your main message is slow to finish appearing on phones.',
        `The page starts showing in ${showSeconds.toFixed(1)} seconds, but in Google's phone test the biggest part of the page does not finish appearing until ${psi.lcpSeconds.toFixed(1)} seconds. Visitors see a page that looks half loaded, and Google counts it against you.`);
    }
    if (psi.performance < 50) {
      add('should-fix', 'speed',
        `Google rates your mobile speed ${psi.performance} out of 100.`,
        'Google uses this in deciding who shows up first, and visitors feel it before they read a word.');
    }
  }

  // ----- Phone experience -----
  const phoneParts = [];
  if (psi && psi.performance !== null) phoneParts.push({ score: psi.performance, weight: 2 });
  if (psi && psi.tapTargetsScore !== null) phoneParts.push({ score: psi.tapTargetsScore, weight: 1 });
  phoneParts.push({ score: page.viewport ? 100 : 0, weight: 1 });
  if (psi && psi.cls !== null) phoneParts.push({ score: psi.cls <= 0.1 ? 100 : psi.cls <= 0.25 ? 55 : 20, weight: 1 });
  const phone = blend(phoneParts);

  if (!page.viewport) {
    add('money-leak', 'phone',
      'Your site is not set up for phone screens.',
      'Without the setting that fits a page to a phone, visitors get a shrunken desktop page they have to pinch and zoom. Most people just leave.', 2);
  }
  if (psi && psi.tapTargetsScore !== null && psi.tapTargetsScore < 80) {
    add('should-fix', 'phone',
      'Some buttons and links on your page are hard to tap.',
      'Google found tap targets that are too small or too close together. On a phone, that turns your most important buttons into a guessing game.');
  }
  if (psi && psi.cls !== null && psi.cls > 0.25) {
    add('should-fix', 'phone',
      'Your page jumps around while it loads.',
      'Buttons and text move as images and ads arrive, so visitors tap the wrong thing. It reads as sloppy even when the content is good.');
  }

  // ----- Local and trust -----
  const localParts = [];
  if (place) {
    // An unknown review count is left out, never scored as zero:
    // zero is a claim about the business that the data did not make.
    let reviewScore = null;
    if (place.reviewCount !== null) {
      reviewScore = 0;
      if (place.reviewCount >= 100) reviewScore = 100;
      else if (place.reviewCount >= 50) reviewScore = 80;
      else if (place.reviewCount >= 25) reviewScore = 60;
      else if (place.reviewCount >= 10) reviewScore = 40;
      else if (place.reviewCount >= 1) reviewScore = 20;
    }
    let ratingScore = null;
    if (place.rating !== null) ratingScore = place.rating >= 4.5 ? 100 : place.rating >= 4.0 ? 75 : place.rating >= 3.5 ? 45 : 20;
    localParts.push({ score: blend([{ score: reviewScore, weight: 1 }, { score: ratingScore, weight: 1 }]), weight: 3 });
  }
  localParts.push({ score: shell ? null : (page.hasBusinessSchema ? 100 : 0), weight: 1 });
  localParts.push({ score: (page.visiblePhone || page.mailtoLinks > 0) ? 100 : (page.spaShell ? null : 0), weight: 1 });
  const local = blend(localParts);

  if (place && place.reviewCount !== null && place.reviewCount < 10) {
    add('money-leak', 'local',
      `You have ${place.reviewCount} Google review${place.reviewCount === 1 ? '' : 's'}.`,
      'Shoppers compare review counts before they compare anything else, and Google shows the businesses with more of them first. A steady trickle of new reviews is the cheapest visibility there is.', 3);
  } else if (place && place.reviewCount !== null) {
    add('good', 'local', place.rating !== null
      ? `You have ${place.reviewCount} Google reviews with a ${place.rating.toFixed(1)} star average.`
      : `You have ${place.reviewCount} Google reviews.`, 'That is real proof working for you around the clock.');
  }
  if (place && place.rating !== null && place.rating < 4.0) {
    add('should-fix', 'local',
      `Your Google rating is ${place.rating.toFixed(1)} stars.`,
      'Anything under 4 stars gets skipped by most shoppers before they ever reach your site. Recent happy customers, asked at the right moment, move this number.');
  }
  if (place && !place.hasHours) {
    add('should-fix', 'local',
      'Your Google listing does not show your hours.',
      'People check hours before they visit or call. A listing without them loses the ones who will not take the chance.');
  }
  if (!page.hasBusinessSchema && !shell) {
    add('should-fix', 'local',
      'Google cannot easily tell what your business is.',
      'Your page is missing the behind-the-scenes labels that tell Google your business name, phone, and what you do. Adding them helps the right listing show for the right searches.');
  }

  // ----- Technical health -----
  const techParts = [
    { score: page.isHttps ? 100 : 0, weight: 3 },
    { score: page.titleLength > 0 && page.titleLength <= 65 ? 100 : page.titleLength > 0 ? 55 : 0, weight: 2 },
    { score: page.metaDescriptionLength >= 50 && page.metaDescriptionLength <= 170 ? 100 : page.metaDescriptionLength > 0 ? 50 : 0, weight: 2 }
  ];
  if (psi && psi.accessibility !== null) techParts.push({ score: psi.accessibility, weight: 1.5 });
  if (psi && psi.bestPractices !== null) techParts.push({ score: psi.bestPractices, weight: 1.5 });
  const technical = blend(techParts);

  if (!page.isHttps) {
    add('money-leak', 'technical',
      'Your site is not loading securely.',
      'Browsers label pages like this "Not secure" in the address bar. For a lot of visitors, that warning is the end of the visit.', 1);
  }
  if (page.mixedContentCount > 0) {
    add('should-fix', 'technical',
      'Parts of your secure page load from insecure sources.',
      'Browsers can block or flag those parts, and the padlock your visitors look for may not show.');
  }
  if (!page.title) {
    add('should-fix', 'technical', 'Your homepage has no page title.', 'The title is the headline Google shows for your site in search results. Without one, Google guesses, and it guesses plain.');
  } else if (page.titleLength > 65) {
    add('nice-to-have', 'technical', 'Your page title is longer than Google shows.', 'The end gets cut off in search results, which can hide the part that makes someone click.');
  }
  if (!page.metaDescription) {
    add('should-fix', 'technical', 'Your homepage has no search description.', 'That short paragraph under your name in Google results is written by Google when you do not write it, and it rarely sells the click.');
  }
  if (page.h1Count === 0 && !shell) {
    add('should-fix', 'technical', 'Your homepage has no main headline tag.', 'Search engines lean on it to understand what the page is about.');
  } else if (page.h1Count > 1 && !shell) {
    add('nice-to-have', 'technical', `Your homepage has ${page.h1Count} competing main headlines.`, 'One clear main headline tells visitors and Google what the page is about. Several blur the message.');
  }
  if (page.imgTotal >= 5 && page.imgMissingAlt / page.imgTotal > 0.5 && !shell) {
    add('nice-to-have', 'technical', 'Most of your photos have no text description.', 'Those descriptions help Google understand your pictures and help visitors whose connections or devices cannot load them.');
  }
  if (page.hasFavicon === false) {
    add('nice-to-have', 'technical', 'Your site has no little icon for browser tabs.', 'It is a small thing, but its absence makes a site look unfinished next to competitors in a row of open tabs.');
  }

  const categories = {
    conversion: { score: conversion, weight: WEIGHTS.conversion, label: 'Customer basics' },
    speed: { score: speed, weight: WEIGHTS.speed, label: 'Speed' },
    phone: { score: phone, weight: WEIGHTS.phone, label: 'Phone experience' },
    local: { score: local, weight: WEIGHTS.local, label: 'Local presence and trust' },
    technical: { score: technical, weight: WEIGHTS.technical, label: 'Technical health' }
  };
  const score = blend(Object.values(categories).map(c => ({ score: c.score, weight: c.weight })));

  const leaks = findings
    .filter(f => f.severity === 'money-leak' || f.severity === 'should-fix')
    .sort((a, b) => {
      const sev = (f) => (f.severity === 'money-leak' ? 0 : 1);
      return sev(a) - sev(b)
        || (a.priority || 5) - (b.priority || 5)
        || LEAK_ORDER[a.category] - LEAK_ORDER[b.category];
    })
    .slice(0, 3);

  return {
    score,
    categories,
    findings,
    topLeaks: leaks.map(f => ({ title: f.title, detail: f.detail, severity: f.severity, category: f.category })),
    facts: {
      url,
      finalUrl: page.finalUrl,
      rendered: !!page.rendered,
      renderError: page.renderError || null,
      checkedAt: new Date().toISOString(),
      lcpSeconds: psi ? psi.lcpSeconds : null,
      fcpSeconds: psi ? (psi.fcpSeconds !== undefined ? psi.fcpSeconds : null) : null,
      performance: psi ? psi.performance : null,
      place: place || null
    }
  };
}

module.exports = { buildReport, WEIGHTS };
