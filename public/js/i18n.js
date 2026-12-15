(function initializeNaviI18n(global) {
  'use strict';

  const STORAGE_KEY = 'navi_wroclawska_lang_v1';

  const LANGUAGES = [
    { code: 'en', short: 'EN', name: 'English', native: 'English' },
    { code: 'pl', short: 'PL', name: 'Polish', native: 'Polski' },
    { code: 'uk', short: 'UK', name: 'Ukrainian', native: 'Українська' },
    { code: 'es', short: 'ES', name: 'Spanish', native: 'Español' },
    { code: 'de', short: 'DE', name: 'German', native: 'Deutsch' }
  ];

  // Exact text & placeholder dictionaries keyed by English source string
  const TRANSLATIONS = {
    pl: {
      // Sidebar & Common
      'Main': 'Główne',
      'Explore': 'Odkrywaj',
      'Student Life': 'Życie studenckie',
      'Home': 'Strona główna',
      'AI Assistant': 'Asystent AI',
      'Restaurants': 'Restauracje',
      'Supermarkets & Shopping': 'Supermarkety i zakupy',
      'Bars & Nightlife': 'Bary i życie nocne',
      'Transport': 'Transport',
      'University Information': 'Informacje o uczelni',
      'Events': 'Wydarzenia',
      'Saved Places': 'Zapisane miejsca',
      'Search': 'Szukaj',
      'Clear': 'Wyczyść',
      'View all': 'Zobacz wszystko',
      'Open in Google Maps': 'Otwórz w Google Maps',
      'Get Directions': 'Wyznacz trasę',
      'Directions': 'Trasa',
      'Close': 'Zamknij',
      // Homepage
      'Welcome back, Student': 'Witaj ponownie, Studencie',
      'Politechnika Wrocławska · Your Wrocław student guide': 'Politechnika Wrocławska · Twój przewodnik po Wrocławiu',
      'Your city. Your campus.': 'Twoje miasto. Twój kampus.',
      'Discover everything you need to feel at home in Wrocław.': 'Odkryj wszystko, czego potrzebujesz, aby poczuć się we Wrocławiu jak w domu.',
      'What are you looking for today?': 'Czego dzisiaj szukasz?',
      'Popular:': 'Popularne:',
      'Cheap restaurants': 'Tanie restauracje',
      'Supermarkets nearby': 'Supermarkety w pobliżu',
      'Trams and buses': 'Tramwaje i autobusy',
      'Residence permit': 'Karta pobytu',
      'Health insurance': 'Ubezpieczenie zdrowotne',
      'Explore Student Life': 'Odkrywaj życie studenckie',
      'Everything around Politechnika Wrocławska in one click.': 'Wszystko wokół Politechniki Wrocławskiej w jednym miejscu.',
      'Discover local food, milk bars and cafés.': 'Odkryj lokalne jedzenie, bary mleczne i kawiarnie.',
      'Shopping': 'Zakupy',
      'Groceries, international food and malls.': 'Sklepy spożywcze, kuchnia świata i galerie.',
      'Plan your tram and bus journey in Wrocław.': 'Zaplanuj podróż tramwajem i autobusem we Wrocławiu.',
      'Nightlife': 'Życie nocne',
      'Bars, clubs and live events across the city.': 'Bary, kluby i wydarzenia na żywo w całym mieście.',
      'University': 'Uczelnia',
      'Official Politechnika Wrocławska academic services.': 'Oficjalne usługi akademickie Politechniki Wrocławskiej.',
      'Get student support for city and campus life.': 'Uzyskaj wsparcie w sprawach studenckich i miejskich.',
      'Discover Near Campus': 'Odkryj w pobliżu kampusu',
      'Live restaurants, cafés, supermarkets and shopping centres around Politechnika Wrocławska.': 'Restauracje, kawiarnie, supermarkety i centra handlowe wokół Politechniki Wrocławskiej.',
      // Restaurants
      'Search restaurants, dishes or locations...': 'Szukaj restauracji, dań lub lokalizacji...',
      'What are you craving?': 'Na co masz ochotę?',
      'Restaurants near campus': 'Restauracje w pobliżu kampusu',
      'Live restaurants, cafés, and bistros around Politechnika Wrocławska.': 'Restauracje, kawiarnie i bistra w okolicy Politechniki Wrocławskiej.',
      'Budget-Friendly & Top-Rated Picks': 'Budżetowe i najlepiej oceniane',
      'Restaurant details': 'Szczegóły restauracji',
      // Nightlife
      'Wrocław After Dark': 'Wrocław nocą',
      'Discover your next night out.': 'Znajdź idealne miejsce na wieczorne wyjście.',
      'Search bars, clubs, concerts or events...': 'Szukaj barów, klubów, koncertów lub wydarzeń...',
      'Find your vibe': 'Wybierz swój klimat',
      'Explore Nightlife': 'Odkrywaj życie nocne',
      'Live bars, pubs, clubs, and entertainment venues around PWr and Wrocław city centre.': 'Bary, puby, kluby i miejsca rozrywki wokół PWr i centrum Wrocławia.',
      'Upcoming Events': 'Nadchodzące wydarzenia',
      'Venue details': 'Szczegóły lokalu',
      // Shopping
      'Search supermarkets, malls, groceries or neighbourhoods...': 'Szukaj supermarketów, galerii lub dzielnic...',
      'Shop smarter in Wrocław': 'Kupuj mądrzej we Wrocławiu',
      'Supermarkets near campus': 'Supermarkety w pobliżu kampusu',
      'Explore Shopping Malls in Wrocław': 'Odkryj centra handlowe we Wrocławiu',
      'Find Food from Home': 'Smaki z domu',
      'Student Shopping & Savings': 'Zakupy studenckie i oszczędności',
      'Saved shopping locations': 'Zapisane sklepy'
    },
    uk: {
      // Sidebar & Common
      'Main': 'Головне',
      'Explore': 'Досліджувати',
      'Student Life': 'Студентське життя',
      'Home': 'Головна',
      'AI Assistant': 'AI Асистент',
      'Restaurants': 'Ресторани',
      'Supermarkets & Shopping': 'Супермаркети та покупки',
      'Bars & Nightlife': 'Бари та нічне життя',
      'Transport': 'Транспорт',
      'University Information': 'Інформація про університет',
      'Events': 'Події',
      'Saved Places': 'Збережені місця',
      'Search': 'Пошук',
      'Clear': 'Очистити',
      'View all': 'Переглянути все',
      'Open in Google Maps': 'Відкрити в Google Maps',
      'Get Directions': 'Прокласти маршрут',
      'Directions': 'Маршрут',
      'Close': 'Закрити',
      // Homepage
      'Welcome back, Student': 'З поверненням, Студенте',
      'Politechnika Wrocławska · Your Wrocław student guide': 'Politechnika Wrocławska · Твій гід по Вроцлаву',
      'Your city. Your campus.': 'Твоє місто. Твій кампус.',
      'Discover everything you need to feel at home in Wrocław.': 'Відкрий усе необхідне, щоб почуватися у Вроцлаві як вдома.',
      'What are you looking for today?': 'Що ви шукаєте сьогодні?',
      'Popular:': 'Популярне:',
      'Cheap restaurants': 'Недорогі ресторани',
      'Supermarkets nearby': 'Супермаркети поруч',
      'Trams and buses': 'Трамваї та автобуси',
      'Residence permit': 'Карта побиту',
      'Health insurance': 'Медичне страхування',
      'Explore Student Life': 'Студентське життя',
      'Everything around Politechnika Wrocławska in one click.': 'Усе поруч із Вроцлавською політехнікою в один клік.',
      'Discover local food, milk bars and cafés.': 'Місцева кухня, молочні бари та кав’ярні.',
      'Shopping': 'Покупки',
      'Groceries, international food and malls.': 'Продукти, міжнародні магазини та ТРЦ.',
      'Plan your tram and bus journey in Wrocław.': 'Сплануйте поїздку трамваєм і автобусом у Вроцлаві.',
      'Nightlife': 'Нічне життя',
      'Bars, clubs and live events across the city.': 'Бари, клуби та живі події по всьому місту.',
      'University': 'Університет',
      'Official Politechnika Wrocławska academic services.': 'Офіційні сервіси Вроцлавської політехніки.',
      'Get student support for city and campus life.': 'Підтримка з питань навчання та життя у місті.',
      'Discover Near Campus': 'Поруч із кампусом',
      'Live restaurants, cafés, supermarkets and shopping centres around Politechnika Wrocławska.': 'Ресторани, кав’ярні, супермаркети та торгові центри біля кампусу.',
      // Restaurants
      'Search restaurants, dishes or locations...': 'Шукайте ресторани, страви або райони...',
      'What are you craving?': 'Чого вам хочеться?',
      'Restaurants near campus': 'Ресторани біля кампусу',
      'Live restaurants, cafés, and bistros around Politechnika Wrocławska.': 'Ресторани, кав’ярні та бістро біля Вроцлавської політехніки.',
      'Budget-Friendly & Top-Rated Picks': 'Бюджетні та найкращі місця',
      'Restaurant details': 'Деталі ресторану',
      // Nightlife
      'Wrocław After Dark': 'Нічний Вроцлав',
      'Discover your next night out.': 'Знайдіть ідеальне місце для вечора.',
      'Search bars, clubs, concerts or events...': 'Шукайте бари, клуби, концерти або події...',
      'Find your vibe': 'Оберіть настрій',
      'Explore Nightlife': 'Нічне життя',
      'Live bars, pubs, clubs, and entertainment venues around PWr and Wrocław city centre.': 'Бари, паби, клуби та розваги біля PWr і в центрі Вроцлава.',
      'Upcoming Events': 'Найближчі події',
      'Venue details': 'Деталі закладу',
      // Shopping
      'Search supermarkets, malls, groceries or neighbourhoods...': 'Шукайте супермаркети, ТРЦ або райони...',
      'Shop smarter in Wrocław': 'Купуйте вигідніше у Вроцлаві',
      'Supermarkets near campus': 'Супермаркети біля кампусу',
      'Explore Shopping Malls in Wrocław': 'Торгові центри Вроцлава',
      'Find Food from Home': 'Продукти з дому',
      'Student Shopping & Savings': 'Студентські покупки та знижки',
      'Saved shopping locations': 'Збережені магазини'
    },
    es: {
      // Sidebar & Common
      'Main': 'Principal',
      'Explore': 'Explorar',
      'Student Life': 'Vida estudiantil',
      'Home': 'Inicio',
      'AI Assistant': 'Asistente IA',
      'Restaurants': 'Restaurantes',
      'Supermarkets & Shopping': 'Supermercados y compras',
      'Bars & Nightlife': 'Bares y vida nocturna',
      'Transport': 'Transporte',
      'University Information': 'Información universitaria',
      'Events': 'Eventos',
      'Saved Places': 'Lugares guardados',
      'Search': 'Buscar',
      'Clear': 'Limpiar',
      'View all': 'Ver todo',
      'Open in Google Maps': 'Abrir en Google Maps',
      'Get Directions': 'Cómo llegar',
      'Directions': 'Ruta',
      'Close': 'Cerrar',
      // Homepage
      'Welcome back, Student': 'Bienvenido de nuevo, Estudiante',
      'Politechnika Wrocławska · Your Wrocław student guide': 'Politechnika Wrocławska · Tu guía estudiantil en Wrocław',
      'Your city. Your campus.': 'Tu ciudad. Tu campus.',
      'Discover everything you need to feel at home in Wrocław.': 'Descubre todo lo que necesitas para sentirte como en casa en Wrocław.',
      'What are you looking for today?': '¿Qué estás buscando hoy?',
      'Popular:': 'Popular:',
      'Cheap restaurants': 'Restaurantes baratos',
      'Supermarkets nearby': 'Supermercados cercanos',
      'Trams and buses': 'Tranvías y autobuses',
      'Residence permit': 'Permiso de residencia',
      'Health insurance': 'Seguro médico',
      'Explore Student Life': 'Explorar vida estudiantil',
      'Everything around Politechnika Wrocławska in one click.': 'Todo alrededor de Politechnika Wrocławska en un clic.',
      'Discover local food, milk bars and cafés.': 'Descubre comida local, bares lácteos y cafés.',
      'Shopping': 'Compras',
      'Groceries, international food and malls.': 'Supermercados, comida internacional y centros comerciales.',
      'Plan your tram and bus journey in Wrocław.': 'Planifica tu viaje en tranvía y autobús en Wrocław.',
      'Nightlife': 'Vida nocturna',
      'Bars, clubs and live events across the city.': 'Bares, discotecas y eventos en vivo por la ciudad.',
      'University': 'Universidad',
      'Official Politechnika Wrocławska academic services.': 'Servicios académicos oficiales de Politechnika Wrocławska.',
      'Get student support for city and campus life.': 'Obtén ayuda sobre la vida universitaria y en la ciudad.',
      'Discover Near Campus': 'Descubre cerca del campus',
      'Live restaurants, cafés, supermarkets and shopping centres around Politechnika Wrocławska.': 'Restaurantes, cafés, supermercados y centros comerciales cerca de PWr.',
      // Restaurants
      'Search restaurants, dishes or locations...': 'Buscar restaurantes, platos o zonas...',
      'What are you craving?': '¿Qué te apetece?',
      'Restaurants near campus': 'Restaurantes cerca del campus',
      'Live restaurants, cafés, and bistros around Politechnika Wrocławska.': 'Restaurantes, cafés y bistrós cerca de Politechnika Wrocławska.',
      'Budget-Friendly & Top-Rated Picks': 'Económicos y mejor valorados',
      'Restaurant details': 'Detalles del restaurante',
      // Nightlife
      'Wrocław After Dark': 'Wrocław de noche',
      'Discover your next night out.': 'Descubre tu próxima salida nocturna.',
      'Search bars, clubs, concerts or events...': 'Buscar bares, clubes, conciertos o eventos...',
      'Find your vibe': 'Encuentra tu ambiente',
      'Explore Nightlife': 'Explorar vida nocturna',
      'Live bars, pubs, clubs, and entertainment venues around PWr and Wrocław city centre.': 'Bares, pubs, discotecas y ocio cerca de PWr y el centro.',
      'Upcoming Events': 'Próximos eventos',
      'Venue details': 'Detalles del local',
      // Shopping
      'Search supermarkets, malls, groceries or neighbourhoods...': 'Buscar supermercados, centros comerciales o barrios...',
      'Shop smarter in Wrocław': 'Compra mejor en Wrocław',
      'Supermarkets near campus': 'Supermercados cerca del campus',
      'Explore Shopping Malls in Wrocław': 'Centros comerciales en Wrocław',
      'Find Food from Home': 'Comida de tu país',
      'Student Shopping & Savings': 'Compras y ahorro estudiantil',
      'Saved shopping locations': 'Tiendas guardadas'
    },
    de: {
      // Sidebar & Common
      'Main': 'Hauptmenü',
      'Explore': 'Entdecken',
      'Student Life': 'Studentenleben',
      'Home': 'Startseite',
      'AI Assistant': 'KI-Assistent',
      'Restaurants': 'Restaurants',
      'Supermarkets & Shopping': 'Supermärkte & Einkaufen',
      'Bars & Nightlife': 'Bars & Nachtleben',
      'Transport': 'Verkehr',
      'University Information': 'Uni-Informationen',
      'Events': 'Veranstaltungen',
      'Saved Places': 'Gespeicherte Orte',
      'Search': 'Suchen',
      'Clear': 'Löschen',
      'View all': 'Alle ansehen',
      'Open in Google Maps': 'In Google Maps öffnen',
      'Get Directions': 'Route planen',
      'Directions': 'Route',
      'Close': 'Schließen',
      // Homepage
      'Welcome back, Student': 'Willkommen zurück, Student',
      'Politechnika Wrocławska · Your Wrocław student guide': 'Politechnika Wrocławska · Dein Wrocław-Guide',
      'Your city. Your campus.': 'Deine Stadt. Dein Campus.',
      'Discover everything you need to feel at home in Wrocław.': 'Entdecke alles, was du brauchst, um dich in Wrocław wohlzufühlen.',
      'What are you looking for today?': 'Wonach suchst du heute?',
      'Popular:': 'Beliebt:',
      'Cheap restaurants': 'Günstige Restaurants',
      'Supermarkets nearby': 'Supermärkte in der Nähe',
      'Trams and buses': 'Straßenbahnen und Busse',
      'Residence permit': 'Aufenthaltserlaubnis',
      'Health insurance': 'Krankenversicherung',
      'Explore Student Life': 'Studentenleben entdecken',
      'Everything around Politechnika Wrocławska in one click.': 'Alles rund um die Politechnika Wrocławska auf einen Blick.',
      'Discover local food, milk bars and cafés.': 'Entdecke lokales Essen, Milchbars und Cafés.',
      'Shopping': 'Einkaufen',
      'Groceries, international food and malls.': 'Lebensmittel, internationale Läden und Einkaufszentren.',
      'Plan your tram and bus journey in Wrocław.': 'Plane deine Straßenbahn- und Busfahrt in Wrocław.',
      'Nightlife': 'Nachtleben',
      'Bars, clubs and live events across the city.': 'Bars, Clubs und Live-Events in der ganzen Stadt.',
      'University': 'Universität',
      'Official Politechnika Wrocławska academic services.': 'Offizielle Services der Politechnika Wrocławska.',
      'Get student support for city and campus life.': 'Erhalte Unterstützung für Studium und Alltag.',
      'Discover Near Campus': 'In Campusnähe entdecken',
      'Live restaurants, cafés, supermarkets and shopping centres around Politechnika Wrocławska.': 'Restaurants, Cafés, Supermärkte und Einkaufszentren rund um den Campus.',
      // Restaurants
      'Search restaurants, dishes or locations...': 'Restaurants, Gerichte oder Orte suchen...',
      'What are you craving?': 'Worauf hast du Lust?',
      'Restaurants near campus': 'Restaurants in Campusnähe',
      'Live restaurants, cafés, and bistros around Politechnika Wrocławska.': 'Restaurants, Cafés und Bistros rund um die Politechnika Wrocławska.',
      'Budget-Friendly & Top-Rated Picks': 'Preiswert & Top bewertet',
      'Restaurant details': 'Restaurantdetails',
      // Nightlife
      'Wrocław After Dark': 'Wrocław bei Nacht',
      'Discover your next night out.': 'Entdecke deinen nächsten Abend.',
      'Search bars, clubs, concerts or events...': 'Bars, Clubs, Konzerte oder Events suchen...',
      'Find your vibe': 'Finde deinen Vibe',
      'Explore Nightlife': 'Nachtleben entdecken',
      'Live bars, pubs, clubs, and entertainment venues around PWr and Wrocław city centre.': 'Bars, Pubs, Clubs und Locations rund um die PWr und das Zentrum.',
      'Upcoming Events': 'Kommende Events',
      'Venue details': 'Location-Details',
      // Shopping
      'Search supermarkets, malls, groceries or neighbourhoods...': 'Supermärkte, Einkaufszentren oder Stadtteile suchen...',
      'Shop smarter in Wrocław': 'Clever einkaufen in Wrocław',
      'Supermarkets near campus': 'Supermärkte in Campusnähe',
      'Explore Shopping Malls in Wrocław': 'Einkaufszentren in Wrocław',
      'Find Food from Home': 'Essen aus der Heimat',
      'Student Shopping & Savings': 'Studenten-Shopping & Angebote',
      'Saved shopping locations': 'Gespeicherte Geschäfte'
    }
  };

  function getSavedLang() {
    try {
      const saved = global.localStorage.getItem(STORAGE_KEY);
      if (LANGUAGES.some((l) => l.code === saved)) return saved;
    } catch {
      // Ignore storage read errors
    }
    return 'en';
  }

  function saveLang(code) {
    try {
      global.localStorage.setItem(STORAGE_KEY, code);
    } catch {
      // Ignore storage write errors
    }
  }

  function translateText(sourceText, lang) {
    if (lang === 'en') return sourceText;
    const dict = TRANSLATIONS[lang];
    if (!dict) return sourceText;
    const trimmed = sourceText.trim();
    if (dict[trimmed]) {
      return sourceText.replace(trimmed, dict[trimmed]);
    }
    return sourceText;
  }

  function applyTranslations(lang) {
    document.documentElement.lang = lang;

    // 1. Translate text nodes across document (capture original English once)
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const nodes = [];
    let current = walker.nextNode();
    while (current) {
      const parent = current.parentElement;
      if (parent && !['SCRIPT', 'STYLE', 'NOSCRIPT'].includes(parent.tagName)) {
        if (!parent.classList.contains('material-symbols-outlined')) {
          nodes.push(current);
        }
      }
      current = walker.nextNode();
    }

    nodes.forEach((node) => {
      if (node._naviOriginalText === undefined) {
        node._naviOriginalText = node.nodeValue;
      }
      const orig = node._naviOriginalText;
      if (!orig || !orig.trim()) return;
      node.nodeValue = translateText(orig, lang);
    });

    // 2. Translate input placeholders
    document.querySelectorAll('input[placeholder]').forEach((input) => {
      if (input.dataset.naviOrigPlaceholder === undefined) {
        input.dataset.naviOrigPlaceholder = input.getAttribute('placeholder') || '';
      }
      input.setAttribute('placeholder', translateText(input.dataset.naviOrigPlaceholder, lang));
    });

    // 3. Update all language button labels & active menu states
    const langObj = LANGUAGES.find((l) => l.code === lang) || LANGUAGES[0];
    document.querySelectorAll('[data-navi-lang-label]').forEach((el) => {
      el.textContent = langObj.short;
    });
    document.querySelectorAll('[data-navi-lang-option]').forEach((opt) => {
      const active = opt.getAttribute('data-navi-lang-option') === lang;
      opt.setAttribute('aria-checked', active ? 'true' : 'false');
      opt.style.backgroundColor = active ? '#FDE8E8' : '';
      opt.style.color = active ? '#AC002B' : '#1F2937';
      opt.style.fontWeight = active ? '700' : '500';
    });
  }

  function buildDropdownMenu(wrapper, toggleBtn) {
    wrapper.style.position = 'relative';

    const menu = document.createElement('div');
    menu.setAttribute('role', 'menu');
    menu.setAttribute('aria-label', 'Select language');
    menu.hidden = true;
    menu.style.cssText = [
      'position:absolute',
      'top:calc(100% + 8px)',
      'right:0',
      'width:180px',
      'background:#FFFFFF',
      'border:1px solid #E5E7EB',
      'border-radius:14px',
      'box-shadow:0 12px 28px rgba(15,23,42,0.12)',
      'padding:6px',
      'z-index:90'
    ].join(';');

    LANGUAGES.forEach((lang) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.setAttribute('role', 'menuitemradio');
      btn.setAttribute('data-navi-lang-option', lang.code);
      btn.style.cssText = [
        'width:100%',
        'display:flex',
        'align-items:center',
        'justify-content:space-between',
        'padding:8px 10px',
        'border:0',
        'border-radius:10px',
        'background:transparent',
        'font-size:13px',
        'cursor:pointer',
        'text-align:left',
        'font-family:inherit'
      ].join(';');

      const nameSpan = document.createElement('span');
      nameSpan.textContent = lang.native;
      const codeSpan = document.createElement('span');
      codeSpan.textContent = lang.short;
      codeSpan.style.fontSize = '11px';
      codeSpan.style.opacity = '0.7';

      btn.append(nameSpan, codeSpan);
      btn.addEventListener('click', (event) => {
        event.stopPropagation();
        saveLang(lang.code);
        applyTranslations(lang.code);
        menu.hidden = true;
        toggleBtn.setAttribute('aria-expanded', 'false');
      });
      menu.appendChild(btn);
    });

    wrapper.appendChild(menu);

    toggleBtn.addEventListener('click', (event) => {
      event.stopPropagation();
      const willOpen = menu.hidden;
      menu.hidden = !willOpen;
      toggleBtn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
    });

    document.addEventListener('click', (event) => {
      if (!menu.hidden && !wrapper.contains(event.target)) {
        menu.hidden = true;
        toggleBtn.setAttribute('aria-expanded', 'false');
      }
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && !menu.hidden) {
        menu.hidden = true;
        toggleBtn.setAttribute('aria-expanded', 'false');
      }
    });
  }

  function init() {
    document.querySelectorAll('[data-navi-lang-toggle]').forEach((btn) => {
      const wrapper = btn.parentElement;
      if (!wrapper) return;
      btn.setAttribute('aria-haspopup', 'menu');
      btn.setAttribute('aria-expanded', 'false');
      buildDropdownMenu(wrapper, btn);
    });

    const currentLang = getSavedLang();
    applyTranslations(currentLang);
  }

  global.NaviI18n = Object.freeze({
    getLanguage: getSavedLang,
    setLanguage: (code) => {
      if (!LANGUAGES.some((l) => l.code === code)) return;
      saveLang(code);
      applyTranslations(code);
    }
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
