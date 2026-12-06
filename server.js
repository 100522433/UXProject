'use strict';

const http = require('node:http');
const { URL } = require('node:url');

const PORT = Number(process.env.PORT || 3000);
const DEFAULT_ORIGINS = ['http://127.0.0.1:5500', 'http://localhost:5500'];
const ALLOWED_ORIGINS = new Set(
  (process.env.NAVI_ALLOWED_ORIGINS || DEFAULT_ORIGINS.join(','))
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean)
);
const WARSAW_DATE_FORMAT = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Europe/Warsaw',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit'
});

function sendJson(response, status, value, origin) {
  response.writeHead(status, {
    'Access-Control-Allow-Headers': 'Accept, Content-Type',
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Allow-Origin': origin,
    'Cache-Control': 'no-store',
    'Content-Type': 'application/json; charset=utf-8',
    'Vary': 'Origin',
    'X-Content-Type-Options': 'nosniff'
  });
  response.end(JSON.stringify(value));
}

function getAllowedOrigin(request) {
  const origin = request.headers.origin;
  return origin && ALLOWED_ORIGINS.has(origin) ? origin : null;
}

function getImage(images) {
  if (!Array.isArray(images)) return null;
  const suitable = images
    .filter((image) => image && typeof image.url === 'string')
    .sort((left, right) => (right.width || 0) - (left.width || 0));
  return suitable.length ? suitable[0].url : null;
}

function isUpcoming(event, todayInWarsaw) {
  const start = event && event.dates && event.dates.start;
  if (!start) return false;
  if (start.dateTime) {
    const timestamp = Date.parse(start.dateTime);
    return Number.isFinite(timestamp) && timestamp >= Date.now();
  }
  if (!start.localDate || start.localDate < todayInWarsaw) return false;
  return true;
}

function normalizeEvent(event) {
  const venue = event._embedded && Array.isArray(event._embedded.venues)
    ? event._embedded.venues[0]
    : null;
  const start = event.dates && event.dates.start ? event.dates.start : {};
  const price = Array.isArray(event.priceRanges) ? event.priceRanges[0] : null;
  const classification = Array.isArray(event.classifications)
    ? event.classifications[0]
    : null;

  return {
    id: event.id || '',
    name: event.name || '',
    image: getImage(event.images),
    dateTime: start.dateTime || null,
    localDate: start.localDate || null,
    localTime: start.localTime || null,
    timeZone: (event.dates && event.dates.timezone) || 'Europe/Warsaw',
    venue: {
      name: venue && venue.name ? venue.name : '',
      address: venue
        ? [venue.address && venue.address.line1, venue.postalCode, venue.city && venue.city.name]
          .filter(Boolean).join(', ')
        : '',
      city: venue && venue.city ? venue.city.name || '' : '',
      country: venue && venue.country ? venue.country.countryCode || '' : '',
      latitude: venue && venue.location ? venue.location.latitude || '' : '',
      longitude: venue && venue.location ? venue.location.longitude || '' : ''
    },
    priceRange: price
      ? {
          min: Number.isFinite(price.min) ? price.min : null,
          max: Number.isFinite(price.max) ? price.max : null,
          currency: price.currency || ''
        }
      : null,
    isExplicitlyFree: Boolean(price && price.min === 0 && price.max === 0),
    availability: event.dates && event.dates.status
      ? event.dates.status.code || event.dates.status.description || ''
      : '',
    classification: {
      segment: classification && classification.segment ? classification.segment.name || '' : '',
      genre: classification && classification.genre ? classification.genre.name || '' : '',
      subGenre: classification && classification.subGenre ? classification.subGenre.name || '' : ''
    },
    description: typeof event.info === 'string' ? event.info : '',
    url: typeof event.url === 'string' ? event.url : ''
  };
}

async function handleEvents(request, response, origin) {
  const apiKey = String(process.env.TICKETMASTER_API_KEY || '').trim();
  if (!apiKey) {
    sendJson(response, 503, {
      error: {
        code: 'ticketmaster_not_configured',
        message: 'Live event listings are currently unavailable.'
      }
    }, origin);
    return;
  }

  const requestUrl = new URL(request.url, `http://${request.headers.host || 'localhost'}`);
  const keyword = (requestUrl.searchParams.get('keyword') || '').trim().slice(0, 100);
  const ticketmasterUrl = new URL('https://app.ticketmaster.com/discovery/v2/events.json');
  ticketmasterUrl.searchParams.set('apikey', apiKey);
  ticketmasterUrl.searchParams.set('city', 'Wroclaw');
  ticketmasterUrl.searchParams.set('countryCode', 'PL');
  ticketmasterUrl.searchParams.set(
    'startDateTime',
    new Date().toISOString().replace(/\.\d{3}Z$/, 'Z')
  );
  ticketmasterUrl.searchParams.set('sort', 'date,asc');
  ticketmasterUrl.searchParams.set('size', '50');
  ticketmasterUrl.searchParams.set('includeTBA', 'no');
  ticketmasterUrl.searchParams.set('includeTBD', 'no');
  ticketmasterUrl.searchParams.set('includeTest', 'no');
  if (keyword) ticketmasterUrl.searchParams.set('keyword', keyword);

  let upstream;
  try {
    upstream = await fetch(ticketmasterUrl, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(12000)
    });
  } catch (error) {
    const timeout = error && error.name === 'TimeoutError';
    console.error(`[TicketmasterProxy] Upstream request ${timeout ? 'timed out' : 'failed'}.`);
    sendJson(response, 502, {
      error: {
        code: timeout ? 'ticketmaster_timeout' : 'ticketmaster_network_error',
        message: timeout
          ? 'Ticketmaster did not respond in time. Please retry.'
          : 'Ticketmaster could not be reached. Please check the server connection and retry.'
      }
    }, origin);
    return;
  }

  if (!upstream.ok) {
    const status = upstream.status;
    console.error(`[TicketmasterProxy] Upstream returned HTTP ${status}.`);
    const code = status === 401 || status === 403
      ? 'ticketmaster_auth_error'
      : status === 429
        ? 'ticketmaster_quota_error'
        : 'ticketmaster_upstream_error';
    const message = status === 401 || status === 403
      ? 'Ticketmaster rejected the server API key. Verify the key and its Discovery API access.'
      : status === 429
        ? 'Ticketmaster rate limit reached. Please retry later.'
        : 'Ticketmaster could not return events. Please retry later.';
    sendJson(response, status === 429 ? 503 : 502, { error: { code, message } }, origin);
    return;
  }

  let payload;
  try {
    payload = await upstream.json();
  } catch (error) {
    console.error('[TicketmasterProxy] Upstream returned invalid JSON.');
    sendJson(response, 502, {
      error: {
        code: 'ticketmaster_invalid_response',
        message: 'Ticketmaster returned an unreadable response. Please retry.'
      }
    }, origin);
    return;
  }

  const todayInWarsaw = WARSAW_DATE_FORMAT.format(new Date());
  const events = (payload._embedded && Array.isArray(payload._embedded.events)
    ? payload._embedded.events
    : [])
    .filter((event) => isUpcoming(event, todayInWarsaw))
    .map(normalizeEvent);

  sendJson(response, 200, {
    events,
    totalAvailable: payload.page && Number.isFinite(payload.page.totalElements)
      ? payload.page.totalElements
      : events.length
  }, origin);
}

const server = http.createServer(async (request, response) => {
  const origin = getAllowedOrigin(request);
  if (request.method === 'OPTIONS') {
    if (!origin) {
      response.writeHead(403);
      response.end();
      return;
    }
    response.writeHead(204, {
      'Access-Control-Allow-Headers': 'Accept, Content-Type',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Origin': origin,
      'Vary': 'Origin'
    });
    response.end();
    return;
  }

  if (!origin) {
    response.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    response.end('This origin is not allowed.');
    return;
  }

  const requestUrl = new URL(request.url, `http://${request.headers.host || 'localhost'}`);
  if (requestUrl.pathname === '/api/student-reviews') {
    await handleStudentReviews(request, response, origin, requestUrl);
    return;
  }
  if (request.method !== 'GET' || requestUrl.pathname !== '/api/nightlife/events') {
    sendJson(response, 404, { error: { code: 'not_found', message: 'Endpoint not found.' } }, origin);
    return;
  }

  await handleEvents(request, response, origin);
});

const STUDENT_REVIEWS_STORE = new Map();

async function handleStudentReviews(request, response, origin, requestUrl) {
  if (request.method === 'GET') {
    const placeId = (requestUrl.searchParams.get('placeId') || '').trim();
    const reviews = placeId ? (STUDENT_REVIEWS_STORE.get(placeId) || []) : [];
    sendJson(response, 200, { reviews }, origin);
    return;
  }

  if (request.method === 'POST') {
    let raw = '';
    for await (const chunk of request) {
      raw += chunk;
      if (raw.length > 16384) {
        sendJson(response, 413, { error: { code: 'payload_too_large', message: 'Review payload too large.' } }, origin);
        return;
      }
    }
    try {
      const payload = JSON.parse(raw || '{}');
      const placeId = String(payload.placeId || '').trim();
      const review = payload.review;
      if (!placeId || !review || typeof review !== 'object') {
        sendJson(response, 400, { error: { code: 'invalid_review', message: 'placeId and review are required.' } }, origin);
        return;
      }
      const list = STUDENT_REVIEWS_STORE.get(placeId) || [];
      list.unshift(review);
      STUDENT_REVIEWS_STORE.set(placeId, list.slice(0, 50));
      sendJson(response, 201, { reviews: STUDENT_REVIEWS_STORE.get(placeId) }, origin);
    } catch {
      sendJson(response, 400, { error: { code: 'invalid_json', message: 'Invalid JSON body.' } }, origin);
    }
    return;
  }

  sendJson(response, 405, { error: { code: 'method_not_allowed', message: 'Method not allowed.' } }, origin);
}

server.listen(PORT, '127.0.0.1', () => {
  console.log(`[Nightlife API] Listening at http://127.0.0.1:${PORT}`);
  if (!process.env.TICKETMASTER_API_KEY) {
    console.warn('[Nightlife API] TICKETMASTER_API_KEY is not set; event requests will report setup instructions.');
  }
});
