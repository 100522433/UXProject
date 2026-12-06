(function initializeNightlifeApi(global) {
  const apiBase = String(
    global.NAVI_API_BASE_URL || 'http://127.0.0.1:3000'
  ).replace(/\/+$/, '');

  async function fetchEvents(keyword, signal) {
    const url = new URL(`${apiBase}/api/nightlife/events`);
    const query = String(keyword || '').trim();
    if (query) url.searchParams.set('keyword', query);

    let response;
    try {
      response = await fetch(url, {
        headers: { Accept: 'application/json' },
        signal
      });
    } catch (error) {
      if (error && error.name === 'AbortError') throw error;
      const networkError = new Error('The nightlife API server could not be reached. Start the backend and retry.');
      networkError.code = 'nightlife_backend_unavailable';
      throw networkError;
    }

    let payload;
    try {
      payload = await response.json();
    } catch (error) {
      const invalidResponseError = new Error('The nightlife API server returned an invalid response.');
      invalidResponseError.code = 'nightlife_invalid_response';
      throw invalidResponseError;
    }

    if (!response.ok) {
      const apiError = new Error(
        payload && payload.error && payload.error.message
          ? payload.error.message
          : 'Nightlife events could not be loaded.'
      );
      apiError.code = payload && payload.error ? payload.error.code : 'nightlife_request_failed';
      apiError.status = response.status;
      throw apiError;
    }

    if (!payload || !Array.isArray(payload.events)) {
      const shapeError = new Error('The nightlife API response did not contain an events list.');
      shapeError.code = 'nightlife_invalid_response';
      throw shapeError;
    }

    return payload.events;
  }

  global.NaviNightlifeApi = Object.freeze({ fetchEvents });
})(window);
