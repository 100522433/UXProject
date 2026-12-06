(function initializeNaviAuth(global) {
  'use strict';

  const SLIDE_INTERVAL_MS = 8000;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  const SLIDES = [
    {
      headline: 'Your city. Your campus. Your journey.',
      subline: 'Navigate Politechnika Wrocławska, student services, and daily life in Wrocław.',
      query: 'Politechnika Wrocławska, Wybrzeże Stanisława Wyspiańskiego 27, Wrocław'
    },
    {
      headline: 'Discover Wrocław with confidence.',
      subline: 'Find affordable student dining, supermarkets, and verified local recommendations.',
      query: 'Rynek Wrocław, Poland'
    },
    {
      headline: 'Find your community.',
      subline: 'Explore student hangouts, cultural events, and international food from home.',
      query: 'Most Grunwaldzki, Wrocław, Poland'
    },
    {
      headline: 'Make your new city feel like home.',
      subline: 'Save favourite spots, compare grocery baskets, and share reviews with PWr peers.',
      query: 'Ostrów Tumski, Wrocław, Poland'
    }
  ];

  let supabaseClient = null;
  let slideIndex = 0;
  let slideTimer = null;
  const loadedPhotos = [];

  function getSupabaseClient() {
    if (supabaseClient) return supabaseClient;
    if (typeof global.NAVI_AUTH_IS_CONFIGURED !== 'function' || !global.NAVI_AUTH_IS_CONFIGURED()) {
      return null;
    }
    if (!global.supabase || typeof global.supabase.createClient !== 'function') {
      return null;
    }
    supabaseClient = global.supabase.createClient(
      String(global.NAVI_SUPABASE_URL).trim(),
      String(global.NAVI_SUPABASE_ANON_KEY).trim(),
      {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true
        }
      }
    );
    return supabaseClient;
  }

  function showAlert(el, type, message) {
    if (!el) return;
    el.className = `auth-alert is-${type}`;
    el.textContent = message;
    el.hidden = false;
  }

  function hideAlert(el) {
    if (!el) return;
    el.hidden = true;
    el.textContent = '';
  }

  function setButtonLoading(btn, loading, loadingText) {
    if (!btn) return;
    if (!btn.dataset.origLabel) btn.dataset.origLabel = btn.textContent.trim();
    btn.disabled = loading;
    btn.textContent = loading ? loadingText : btn.dataset.origLabel;
  }

  function notConfiguredMessage() {
    return 'Supabase authentication is not configured yet. Add your Supabase Project URL and Anon Key to supabase-config.js and run supabase-schema.sql.';
  }

  // --- Left-Side 8-Second Photographic Slideshow ---

  function renderSlide(idx) {
    slideIndex = (idx + SLIDES.length) % SLIDES.length;
    const slide = SLIDES[slideIndex];
    const headlineEl = document.getElementById('auth-slide-headline');
    const sublineEl = document.getElementById('auth-slide-subline');
    const creditEl = document.getElementById('auth-photo-credit');
    const dotsEl = document.getElementById('auth-slide-dots');

    if (headlineEl) headlineEl.textContent = slide.headline;
    if (sublineEl) sublineEl.textContent = slide.subline;

    document.querySelectorAll('.auth-slide-img').forEach((img, i) => {
      img.classList.toggle('is-active', i === slideIndex && Boolean(img.src));
    });

    if (creditEl) {
      const photo = loadedPhotos[slideIndex];
      creditEl.replaceChildren();
      if (photo && photo.author) {
        creditEl.appendChild(document.createTextNode('Photo: '));
        if (photo.uri) {
          const a = document.createElement('a');
          a.href = photo.uri;
          a.target = '_blank';
          a.rel = 'noopener noreferrer';
          a.textContent = photo.author;
          creditEl.appendChild(a);
        } else {
          creditEl.appendChild(document.createTextNode(photo.author));
        }
        creditEl.appendChild(document.createTextNode(' · Google Maps'));
        creditEl.hidden = false;
      } else {
        creditEl.hidden = true;
      }
    }

    if (dotsEl) {
      dotsEl.querySelectorAll('button').forEach((btn, i) => {
        btn.setAttribute('aria-current', i === slideIndex ? 'true' : 'false');
      });
    }
  }

  function startSlideshow() {
    const visual = document.getElementById('auth-visual-panel');
    const dotsEl = document.getElementById('auth-slide-dots');
    if (!visual) return;

    if (dotsEl) {
      dotsEl.replaceChildren();
      SLIDES.forEach((s, i) => {
        const dot = document.createElement('button');
        dot.type = 'button';
        dot.className = 'auth-dot';
        dot.setAttribute('aria-label', `Slide ${i + 1}: ${s.headline}`);
        dot.setAttribute('aria-current', i === 0 ? 'true' : 'false');
        dot.addEventListener('click', () => {
          renderSlide(i);
          resetSlideTimer();
        });
        dotsEl.appendChild(dot);
      });
    }

    function resetSlideTimer() {
      window.clearInterval(slideTimer);
      slideTimer = null;
      if (document.hidden || reducedMotion.matches) return;
      slideTimer = window.setInterval(() => renderSlide(slideIndex + 1), SLIDE_INTERVAL_MS);
    }

    document.addEventListener('visibilitychange', resetSlideTimer);
    reducedMotion.addEventListener('change', resetSlideTimer);
    renderSlide(0);
    resetSlideTimer();

    // Load authorized Google Places photos of Wrocław landmarks once
    if (global.NaviMapsLoader) {
      global.NaviMapsLoader.loadPlacesLibrary().then(async (lib) => {
        const Place = lib && lib.Place;
        if (!Place) return;
        const results = await Promise.allSettled(
          SLIDES.map((s) => Place.searchByText({
            textQuery: s.query,
            fields: ['id', 'photos'],
            locationBias: { center: { lat: 51.1073664, lng: 17.061958 }, radius: 7000 },
            maxResultCount: 1
          }))
        );
        results.forEach((res, idx) => {
          if (res.status !== 'fulfilled') return;
          const place = res.value && res.value.places && res.value.places[0];
          const photo = place && place.photos && place.photos[0];
          if (photo && typeof photo.getURI === 'function') {
            const url = photo.getURI({ maxWidth: 1400, maxHeight: 1000 });
            const img = document.getElementById(`auth-slide-img-${idx}`);
            if (img && url) {
              img.src = url;
              const attr = Array.isArray(photo.authorAttributions) ? photo.authorAttributions[0] : null;
              loadedPhotos[idx] = {
                author: attr && attr.displayName ? attr.displayName : 'Google Maps',
                uri: attr && attr.uri ? attr.uri : ''
              };
              if (idx === slideIndex) renderSlide(slideIndex);
            }
          }
        });
      }).catch(() => {
        // Fallback crimson architectural gradient remains visible
      });
    }
  }

  // --- Password Visibility & Strength ---

  function setupPasswordToggles() {
    document.querySelectorAll('[data-toggle-password]').forEach((btn) => {
      const targetId = btn.getAttribute('data-toggle-password');
      const input = document.getElementById(targetId);
      if (!input) return;
      btn.addEventListener('click', () => {
        const isPass = input.type === 'password';
        input.type = isPass ? 'text' : 'password';
        const icon = btn.querySelector('.material-symbols-outlined');
        if (icon) icon.textContent = isPass ? 'visibility_off' : 'visibility';
        btn.setAttribute('aria-label', isPass ? 'Hide password' : 'Show password');
      });
    });
  }

  function evaluatePasswordStrength(pw) {
    let score = 0;
    if (pw.length >= 8) score += 1;
    if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score += 1;
    if (/\d/.test(pw)) score += 1;
    if (/[^A-Za-z0-9]/.test(pw)) score += 1;
    return score;
  }

  function setupPasswordStrengthMeter() {
    const pwInput = document.getElementById('signup-password');
    const bar = document.getElementById('signup-strength-bar');
    const label = document.getElementById('signup-strength-label');
    if (!pwInput || !bar || !label) return;

    const states = [
      { width: '0%', color: '#E2E8F0', text: 'Enter at least 8 characters' },
      { width: '25%', color: '#EF4444', text: 'Weak password' },
      { width: '55%', color: '#F59E0B', text: 'Fair password' },
      { width: '80%', color: '#10B981', text: 'Good password' },
      { width: '100%', color: '#047857', text: 'Strong password' }
    ];

    pwInput.addEventListener('input', () => {
      const val = pwInput.value;
      const score = val ? Math.max(1, evaluatePasswordStrength(val)) : 0;
      const st = states[score];
      bar.style.width = st.width;
      bar.style.backgroundColor = st.color;
      label.textContent = st.text;
    });
  }

  // --- Page Handlers ---

  function setupLoginPage() {
    const form = document.getElementById('login-form');
    if (!form) return;

    const alertBox = document.getElementById('auth-alert');
    const submitBtn = document.getElementById('login-submit');
    const googleBtn = document.getElementById('google-signin-btn');

    if (!getSupabaseClient()) {
      showAlert(alertBox, 'info', notConfiguredMessage());
    }

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      hideAlert(alertBox);

      const client = getSupabaseClient();
      if (!client) {
        showAlert(alertBox, 'error', notConfiguredMessage());
        return;
      }

      const email = String(document.getElementById('login-email').value || '').trim();
      const password = String(document.getElementById('login-password').value || '');

      if (!email || !password) {
        showAlert(alertBox, 'error', 'Please enter both your email address and password.');
        return;
      }

      setButtonLoading(submitBtn, true, 'Signing in...');
      try {
        const { error } = await client.auth.signInWithPassword({ email, password });
        if (error) {
          showAlert(alertBox, 'error', error.message || 'Sign in failed. Please check your credentials.');
          setButtonLoading(submitBtn, false);
          return;
        }
        window.location.href = 'index.html';
      } catch (err) {
        showAlert(alertBox, 'error', err && err.message ? err.message : 'Unable to sign in right now.');
        setButtonLoading(submitBtn, false);
      }
    });

    if (googleBtn) {
      googleBtn.addEventListener('click', async () => {
        const client = getSupabaseClient();
        if (!client) {
          showAlert(alertBox, 'error', notConfiguredMessage());
          return;
        }
        const redirectTo = new URL('index.html', window.location.href).toString();
        const { error } = await client.auth.signInWithOAuth({
          provider: 'google',
          options: { redirectTo }
        });
        if (error) showAlert(alertBox, 'error', error.message);
      });
    }
  }

  function setupSignupPage() {
    const form = document.getElementById('signup-form');
    if (!form) return;

    const alertBox = document.getElementById('auth-alert');
    const submitBtn = document.getElementById('signup-submit');
    const googleBtn = document.getElementById('google-signup-btn');

    if (!getSupabaseClient()) {
      showAlert(alertBox, 'info', notConfiguredMessage());
    }

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      hideAlert(alertBox);

      const firstName = String(document.getElementById('signup-first-name').value || '').trim();
      const lastName = String(document.getElementById('signup-last-name').value || '').trim();
      const email = String(document.getElementById('signup-email').value || '').trim();
      const university = String(document.getElementById('signup-university').value || '').trim();
      const password = String(document.getElementById('signup-password').value || '');
      const confirm = String(document.getElementById('signup-confirm-password').value || '');
      const agreed = document.getElementById('signup-terms').checked;

      if (!firstName || !lastName || !email || !university) {
        showAlert(alertBox, 'error', 'Please complete all required fields.');
        return;
      }
      if (password.length < 8) {
        showAlert(alertBox, 'error', 'Password must be at least 8 characters long.');
        return;
      }
      if (password !== confirm) {
        showAlert(alertBox, 'error', 'Passwords do not match.');
        return;
      }
      if (!agreed) {
        showAlert(alertBox, 'error', 'Please accept the Terms of Service and Privacy Policy to continue.');
        return;
      }

      const client = getSupabaseClient();
      if (!client) {
        showAlert(alertBox, 'error', notConfiguredMessage());
        return;
      }

      setButtonLoading(submitBtn, true, 'Creating account...');
      try {
        const redirectTo = new URL('onboarding.html', window.location.href).toString();
        const { data, error } = await client.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: redirectTo,
            data: {
              first_name: firstName,
              last_name: lastName,
              university
            }
          }
        });

        if (error) {
          showAlert(alertBox, 'error', error.message);
          setButtonLoading(submitBtn, false);
          return;
        }

        if (data && data.session && data.user) {
          await client.from('profiles').upsert({
            id: data.user.id,
            first_name: firstName,
            last_name: lastName,
            university
          });
          window.location.href = 'onboarding.html';
          return;
        }

        showAlert(
          alertBox,
          'success',
          'Account created! Please check your email inbox to verify your address before signing in.'
        );
        form.reset();
        setButtonLoading(submitBtn, false);
      } catch (err) {
        showAlert(alertBox, 'error', err && err.message ? err.message : 'Registration failed.');
        setButtonLoading(submitBtn, false);
      }
    });

    if (googleBtn) {
      googleBtn.addEventListener('click', async () => {
        const client = getSupabaseClient();
        if (!client) {
          showAlert(alertBox, 'error', notConfiguredMessage());
          return;
        }
        const redirectTo = new URL('onboarding.html', window.location.href).toString();
        const { error } = await client.auth.signInWithOAuth({
          provider: 'google',
          options: { redirectTo }
        });
        if (error) showAlert(alertBox, 'error', error.message);
      });
    }
  }

  function setupForgotPasswordPage() {
    const form = document.getElementById('forgot-form');
    if (!form) return;
    const alertBox = document.getElementById('auth-alert');
    const submitBtn = document.getElementById('forgot-submit');

    if (!getSupabaseClient()) {
      showAlert(alertBox, 'info', notConfiguredMessage());
    }

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      hideAlert(alertBox);
      const client = getSupabaseClient();
      if (!client) {
        showAlert(alertBox, 'error', notConfiguredMessage());
        return;
      }
      const email = String(document.getElementById('forgot-email').value || '').trim();
      if (!email) {
        showAlert(alertBox, 'error', 'Please enter your account email address.');
        return;
      }
      setButtonLoading(submitBtn, true, 'Sending reset link...');
      try {
        const redirectTo = new URL('reset-password.html', window.location.href).toString();
        const { error } = await client.auth.resetPasswordForEmail(email, { redirectTo });
        if (error) {
          showAlert(alertBox, 'error', error.message);
        } else {
          showAlert(alertBox, 'success', 'Password reset instructions have been sent to your email.');
          form.reset();
        }
      } finally {
        setButtonLoading(submitBtn, false);
      }
    });
  }

  function setupResetPasswordPage() {
    const form = document.getElementById('reset-form');
    if (!form) return;
    const alertBox = document.getElementById('auth-alert');
    const submitBtn = document.getElementById('reset-submit');

    if (!getSupabaseClient()) {
      showAlert(alertBox, 'info', notConfiguredMessage());
    }

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      hideAlert(alertBox);
      const client = getSupabaseClient();
      if (!client) {
        showAlert(alertBox, 'error', notConfiguredMessage());
        return;
      }
      const pw = String(document.getElementById('reset-password').value || '');
      const confirm = String(document.getElementById('reset-confirm-password').value || '');
      if (pw.length < 8) {
        showAlert(alertBox, 'error', 'New password must be at least 8 characters.');
        return;
      }
      if (pw !== confirm) {
        showAlert(alertBox, 'error', 'Passwords do not match.');
        return;
      }
      setButtonLoading(submitBtn, true, 'Updating password...');
      try {
        const { error } = await client.auth.updateUser({ password: pw });
        if (error) {
          showAlert(alertBox, 'error', error.message);
          setButtonLoading(submitBtn, false);
          return;
        }
        showAlert(alertBox, 'success', 'Your password has been updated. Redirecting to sign in...');
        window.setTimeout(() => { window.location.href = 'login.html'; }, 1500);
      } catch (err) {
        showAlert(alertBox, 'error', err && err.message ? err.message : 'Unable to update password.');
        setButtonLoading(submitBtn, false);
      }
    });
  }

  function setupOnboardingPage() {
    const wizard = document.getElementById('onboarding-wizard');
    if (!wizard) return;

    let step = 1;
    const totalSteps = 3;
    const alertBox = document.getElementById('auth-alert');
    const prevBtn = document.getElementById('onb-prev');
    const nextBtn = document.getElementById('onb-next');
    const finishBtn = document.getElementById('onb-finish');
    const mealSlider = document.getElementById('onb-meal-budget');
    const mealLabel = document.getElementById('onb-meal-budget-val');
    const shopSlider = document.getElementById('onb-shop-budget');
    const shopLabel = document.getElementById('onb-shop-budget-val');

    if (mealSlider && mealLabel) {
      mealSlider.addEventListener('input', () => { mealLabel.textContent = `${mealSlider.value} PLN`; });
    }
    if (shopSlider && shopLabel) {
      shopSlider.addEventListener('input', () => { shopLabel.textContent = `${shopSlider.value} PLN`; });
    }

    function renderStep() {
      document.querySelectorAll('[data-onb-step]').forEach((el) => {
        el.hidden = Number(el.getAttribute('data-onb-step')) !== step;
      });
      const stepLabel = document.getElementById('onb-step-indicator');
      if (stepLabel) stepLabel.textContent = `Step ${step} of ${totalSteps}`;
      if (prevBtn) prevBtn.hidden = step === 1;
      if (nextBtn) nextBtn.hidden = step === totalSteps;
      if (finishBtn) finishBtn.hidden = step !== totalSteps;
    }

    if (prevBtn) prevBtn.addEventListener('click', () => { if (step > 1) { step -= 1; renderStep(); } });
    if (nextBtn) nextBtn.addEventListener('click', () => { if (step < totalSteps) { step += 1; renderStep(); } });

    if (finishBtn) {
      finishBtn.addEventListener('click', async () => {
        const preferredLanguage = document.getElementById('onb-language').value;
        const university = document.getElementById('onb-university').value;
        const nationality = document.getElementById('onb-nationality').value.trim();
        const interests = Array.from(document.querySelectorAll('input[name="onb-interest"]:checked')).map((c) => c.value);
        const dietary = Array.from(document.querySelectorAll('input[name="onb-dietary"]:checked')).map((c) => c.value);
        const mealBudget = Number(mealSlider ? mealSlider.value : 30);
        const shopBudget = Number(shopSlider ? shopSlider.value : 200);
        const notifications = Boolean(document.getElementById('onb-notifications')?.checked);

        if (global.NaviI18n && preferredLanguage) {
          global.NaviI18n.setLanguage(preferredLanguage);
        }

        const client = getSupabaseClient();
        if (client) {
          setButtonLoading(finishBtn, true, 'Saving preferences...');
          try {
            const { data: sessionData } = await client.auth.getSession();
            const user = sessionData && sessionData.session && sessionData.session.user;
            if (user) {
              await client.from('profiles').upsert({
                id: user.id,
                preferred_language: preferredLanguage,
                university,
                nationality: nationality || null,
                interests,
                meal_budget_pln: mealBudget,
                shopping_budget_pln: shopBudget,
                dietary_preferences: dietary,
                email_notifications: notifications,
                onboarding_completed: true,
                updated_at: new Date().toISOString()
              });
            }
          } catch (err) {
            showAlert(alertBox, 'error', err && err.message ? err.message : 'Could not save preferences.');
            setButtonLoading(finishBtn, false);
            return;
          }
        }
        window.location.href = 'index.html';
      });
    }

    if (window.location.hash === '#step-3') step = 3;
    renderStep();
  }

  global.NaviAuth = Object.freeze({
    getClient: getSupabaseClient,
    getSession: async () => {
      const client = getSupabaseClient();
      if (!client) return null;
      const { data } = await client.auth.getSession();
      return data ? data.session : null;
    },
    signOut: async () => {
      const client = getSupabaseClient();
      if (client) await client.auth.signOut();
      window.location.href = 'login.html';
    }
  });

  function init() {
    startSlideshow();
    setupPasswordToggles();
    setupPasswordStrengthMeter();
    setupLoginPage();
    setupSignupPage();
    setupForgotPasswordPage();
    setupResetPasswordPage();
    setupOnboardingPage();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
