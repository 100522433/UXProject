(function initializeNaviMapsLoader(global) {
  if (global.NaviMapsLoader) return;

  let mapsPromise = null;
  const libraryPromises = new Map();
  let rejectMapsLoad = null;
  const previousAuthFailure = global.gm_authFailure;

  global.gm_authFailure = function handleMapsAuthFailure() {
    const error = new Error('Google Maps authentication failed.');
    if (rejectMapsLoad) rejectMapsLoad(error);
    global.dispatchEvent(new CustomEvent('navi-maps-auth-failure', { detail: error }));
    if (typeof previousAuthFailure === 'function') previousAuthFailure();
  };

  function loadMapsApi() {
    const existingMaps = global.google && global.google.maps;
    if (existingMaps && typeof existingMaps.importLibrary === 'function') {
      return Promise.resolve(existingMaps);
    }
    if (mapsPromise) return mapsPromise;

    const apiKey = String(global.GOOGLE_MAPS_API_KEY || '').trim();
    if (!apiKey) return Promise.reject(new Error('Google Maps API key is not configured.'));

    mapsPromise = new Promise((resolve, reject) => {
      const google = global.google || (global.google = {});
      const maps = google.maps || (google.maps = {});
      const callbackName = '__naviMapsReady';
      const existingScript = document.querySelector('script[src*="maps.googleapis.com/maps/api/js"]');
      if (existingScript) {
        reject(new Error('Google Maps JavaScript API script is present but not initialized.'));
        return;
      }

      const script = document.createElement('script');
      const parameters = new URLSearchParams({
        key: apiKey,
        v: 'weekly',
        language: 'en',
        region: 'PL',
        callback: `google.maps.${callbackName}`
      });
      script.async = true;
      script.src = `https://maps.googleapis.com/maps/api/js?${parameters.toString()}`;

      let settled = false;
      let timeoutId = null;
      const cleanup = () => {
        if (timeoutId !== null) global.clearTimeout(timeoutId);
        rejectMapsLoad = null;
        delete maps[callbackName];
      };
      const fail = (loadError) => {
        if (settled) return;
        settled = true;
        cleanup();
        script.remove();
        reject(loadError);
      };

      rejectMapsLoad = fail;
      maps[callbackName] = () => {
        if (settled) return;
        settled = true;
        cleanup();
        resolve(maps);
      };
      script.onerror = () => fail(new Error('Google Maps JavaScript API download failed.'));
      timeoutId = global.setTimeout(
        () => fail(new Error('Google Maps JavaScript API initialization timed out.')),
        20000
      );
      document.head.appendChild(script);
    }).catch((error) => {
      mapsPromise = null;
      throw error;
    });

    return mapsPromise;
  }

  function loadLibrary(name) {
    if (!libraryPromises.has(name)) {
      libraryPromises.set(
        name,
        loadMapsApi().then((maps) => {
          if (typeof maps.importLibrary !== 'function') {
            throw new Error('Google Maps JavaScript API did not expose importLibrary.');
          }
          return maps.importLibrary(name);
        }).catch((error) => {
          libraryPromises.delete(name);
          throw error;
        })
      );
    }
    return libraryPromises.get(name);
  }

  global.NaviMapsLoader = Object.freeze({
    loadPlacesLibrary: () => loadLibrary('places')
  });
})(window);
