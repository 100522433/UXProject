(function initializeRestaurantDemo() {
  "use strict";

  // ---------------------------------------------------------------------------
  // DEMO VERSION: no Google Maps / Places API. All restaurants are fake data
  // defined below, and every filter runs locally on that array.
  // ---------------------------------------------------------------------------

  // Cuisine circles. `id` must match the `cuisine` field in DEMO_PLACES.
  const CUISINES = [
    { id: "pizza", label: "Pizza", image: "assets/cuisines/pizza.jpg" },
    { id: "burgers", label: "Burgers", image: "assets/cuisines/burgers.jpg" },
    {
      id: "polish",
      label: "Polish cuisine",
      image: "assets/cuisines/polish.jpg",
    },
    { id: "asian", label: "Asian cuisine", image: "assets/cuisines/asian.jpg" },
    {
      id: "african",
      label: "African cuisine",
      image: "assets/cuisines/african.jpg",
    },
    {
      id: "indian",
      label: "Indian cuisine",
      image: "assets/cuisines/indian.jpg",
    },
    {
      id: "vegetarian",
      label: "Vegetarian food",
      image: "assets/cuisines/vegetarian.jpg",
    },
    { id: "cafes", label: "Cafés", image: "assets/cuisines/cafes.jpg" },
    {
      id: "desserts",
      label: "Desserts",
      image: "assets/cuisines/desserts.jpg",
    },
    {
      id: "fast-food",
      label: "Fast food",
      image: "assets/cuisines/fast-food.jpg",
    },
  ];

  // Fake restaurants.
  //  hours:    [openHour, closeHour] in 24h. If close < open it closes after
  //            midnight (e.g. [18, 3]). [0, 24] = always open.
  //  distance: metres from campus.  price: average meal in PLN.
  //  offer:    optional badge text.
  const DEMO_PLACES = [
    {
      id: "r1",
      name: "Pizza Pod Wieżą",
      cuisine: "pizza",
      type: "Pizza restaurant",
      rating: 4.5,
      reviews: 1280,
      price: 38,
      distance: 900,
      vegetarian: true,
      halal: false,
      hours: [11, 23],
      address: "ul. Kuźnicza 12",
      offer: "10% off with Student ID",
    },
    {
      id: "r2",
      name: "Napoli Slice",
      cuisine: "pizza",
      type: "Pizza takeaway",
      rating: 4.1,
      reviews: 430,
      price: 24,
      distance: 650,
      vegetarian: true,
      halal: false,
      hours: [12, 2],
      address: "pl. Grunwaldzki 8",
    },
    {
      id: "r3",
      name: "Burger Odra",
      cuisine: "burgers",
      type: "Burger restaurant",
      rating: 4.4,
      reviews: 970,
      price: 42,
      distance: 1500,
      vegetarian: false,
      halal: false,
      hours: [12, 22],
      address: "ul. Włodkowica 5",
      offer: "Free fries for students",
    },
    {
      id: "r4",
      name: "Bar Mleczny Pod Kopułą",
      cuisine: "polish",
      type: "Milk bar",
      rating: 4.3,
      reviews: 2150,
      price: 18,
      distance: 400,
      vegetarian: true,
      halal: false,
      hours: [8, 18],
      address: "ul. Norwida 3",
      offer: "Student lunch set 19 zł",
    },
    {
      id: "r5",
      name: "Pierogarnia Babcia",
      cuisine: "polish",
      type: "Polish restaurant",
      rating: 4.7,
      reviews: 1840,
      price: 32,
      distance: 1900,
      vegetarian: true,
      halal: false,
      hours: [11, 21],
      address: "ul. Ruska 28",
    },
    {
      id: "r6",
      name: "Ramen Sakura",
      cuisine: "asian",
      type: "Ramen restaurant",
      rating: 4.6,
      reviews: 760,
      price: 45,
      distance: 1100,
      vegetarian: true,
      halal: false,
      hours: [12, 22],
      address: "ul. Świdnicka 40",
    },
    {
      id: "r7",
      name: "Wok Express",
      cuisine: "asian",
      type: "Asian takeaway",
      rating: 4.0,
      reviews: 320,
      price: 28,
      distance: 800,
      vegetarian: true,
      halal: false,
      hours: [11, 21],
      address: "ul. Szewska 15",
    },
    {
      id: "r8",
      name: "Taste of Lagos",
      cuisine: "african",
      type: "African restaurant",
      rating: 4.4,
      reviews: 210,
      price: 36,
      distance: 2100,
      vegetarian: false,
      halal: true,
      hours: [13, 23],
      address: "ul. Krupnicza 9",
    },
    {
      id: "r9",
      name: "Maharaja Curry House",
      cuisine: "indian",
      type: "Indian restaurant",
      rating: 4.5,
      reviews: 640,
      price: 40,
      distance: 1300,
      vegetarian: true,
      halal: true,
      hours: [12, 22],
      address: "ul. Oławska 22",
    },
    {
      id: "r10",
      name: "Zielona Miska",
      cuisine: "vegetarian",
      type: "Vegan restaurant",
      rating: 4.8,
      reviews: 530,
      price: 34,
      distance: 700,
      vegetarian: true,
      halal: false,
      hours: [10, 20],
      address: "ul. Kościuszki 31",
      offer: "Free drink with a bowl",
    },
    {
      id: "r11",
      name: "Kawiarnia Czytelnia",
      cuisine: "cafes",
      type: "Café",
      rating: 4.6,
      reviews: 890,
      price: 22,
      distance: 300,
      vegetarian: true,
      halal: false,
      hours: [7, 22],
      address: "pl. Grunwaldzki 21",
      offer: "2-for-1 coffee before 11:00",
    },
    {
      id: "r12",
      name: "Słodki Wrocław",
      cuisine: "desserts",
      type: "Bakery",
      rating: 4.2,
      reviews: 410,
      price: 16,
      distance: 1000,
      vegetarian: true,
      halal: false,
      hours: [8, 19],
      address: "ul. Piłsudskiego 14",
    },
    {
      id: "r13",
      name: "Kebab Nocny",
      cuisine: "fast-food",
      type: "Kebab takeaway",
      rating: 3.9,
      reviews: 1520,
      price: 20,
      distance: 500,
      vegetarian: false,
      halal: true,
      hours: [10, 4],
      address: "ul. Bartla 2",
    },
    {
      id: "r14",
      name: "Całodobowa Zapiekanka",
      cuisine: "fast-food",
      type: "Fast food",
      rating: 4.1,
      reviews: 2300,
      price: 15,
      distance: 1700,
      vegetarian: true,
      halal: false,
      hours: [0, 24],
      address: "pl. Nowy Targ 6",
    },

    // --- Pizza ---
    {
      id: "r15",
      name: "Forno Rosso",
      cuisine: "pizza",
      type: "Pizza restaurant",
      rating: 4.6,
      reviews: 1120,
      price: 44,
      distance: 1400,
      vegetarian: true,
      halal: false,
      hours: [12, 23],
      address: "ul. Ofiar Oświęcimskich 20",
    },
    {
      id: "r16",
      name: "Pizza Student Corner",
      cuisine: "pizza",
      type: "Pizza takeaway",
      rating: 4.0,
      reviews: 760,
      price: 19,
      distance: 350,
      vegetarian: true,
      halal: false,
      hours: [11, 3],
      address: "ul. Wyspiańskiego 18",
      offer: "Large pizza 25 zł after 18:00",
    },
    {
      id: "r17",
      name: "Trattoria Da Marco",
      cuisine: "pizza",
      type: "Italian restaurant",
      rating: 4.7,
      reviews: 890,
      price: 52,
      distance: 1800,
      vegetarian: true,
      halal: false,
      hours: [13, 22],
      address: "Rynek 14",
    },

    // --- Burgers ---
    {
      id: "r18",
      name: "Smash Bros Burgers",
      cuisine: "burgers",
      type: "Burger restaurant",
      rating: 4.5,
      reviews: 1430,
      price: 39,
      distance: 1050,
      vegetarian: false,
      halal: false,
      hours: [12, 23],
      address: "ul. Nowy Świat 7",
      offer: "Student combo 29 zł",
    },
    {
      id: "r19",
      name: "Veggie Bun",
      cuisine: "burgers",
      type: "Vegan burger bar",
      rating: 4.4,
      reviews: 380,
      price: 33,
      distance: 850,
      vegetarian: true,
      halal: false,
      hours: [11, 21],
      address: "ul. Prusa 12",
    },
    {
      id: "r20",
      name: "Grill Halal Burger",
      cuisine: "burgers",
      type: "Burger restaurant",
      rating: 4.2,
      reviews: 540,
      price: 31,
      distance: 1250,
      vegetarian: false,
      halal: true,
      hours: [11, 1],
      address: "ul. Legnicka 9",
    },

    // --- Polish ---
    {
      id: "r21",
      name: "Karczma Piastowska",
      cuisine: "polish",
      type: "Polish restaurant",
      rating: 4.5,
      reviews: 2600,
      price: 46,
      distance: 2300,
      vegetarian: true,
      halal: false,
      hours: [12, 22],
      address: "ul. Piastowska 3",
    },
    {
      id: "r22",
      name: "Bar Mleczny Smaczna",
      cuisine: "polish",
      type: "Milk bar",
      rating: 4.2,
      reviews: 1900,
      price: 14,
      distance: 600,
      vegetarian: true,
      halal: false,
      hours: [8, 17],
      address: "ul. Sienkiewicza 30",
      offer: "Soup + main 15 zł",
    },
    {
      id: "r23",
      name: "Żurek i Spółka",
      cuisine: "polish",
      type: "Polish restaurant",
      rating: 4.6,
      reviews: 960,
      price: 29,
      distance: 1600,
      vegetarian: true,
      halal: false,
      hours: [11, 20],
      address: "ul. Kazimierza Wielkiego 33",
    },

    // --- Asian ---
    {
      id: "r24",
      name: "Pho Hanoi",
      cuisine: "asian",
      type: "Vietnamese restaurant",
      rating: 4.7,
      reviews: 1010,
      price: 35,
      distance: 1150,
      vegetarian: true,
      halal: false,
      hours: [11, 22],
      address: "ul. Kołłątaja 12",
    },
    {
      id: "r25",
      name: "Sushi Hana",
      cuisine: "asian",
      type: "Sushi restaurant",
      rating: 4.5,
      reviews: 700,
      price: 56,
      distance: 1700,
      vegetarian: false,
      halal: false,
      hours: [13, 23],
      address: "ul. Świdnicka 18",
    },
    {
      id: "r26",
      name: "Bao & Noodle Bar",
      cuisine: "asian",
      type: "Asian restaurant",
      rating: 4.3,
      reviews: 460,
      price: 30,
      distance: 950,
      vegetarian: true,
      halal: false,
      hours: [12, 22],
      address: "ul. Szewska 28",
      offer: "10% off for students",
    },
    {
      id: "r27",
      name: "Seoul Kitchen",
      cuisine: "asian",
      type: "Korean restaurant",
      rating: 4.4,
      reviews: 520,
      price: 41,
      distance: 1350,
      vegetarian: true,
      halal: false,
      hours: [12, 22],
      address: "ul. Traugutta 21",
    },

    // --- African ---
    {
      id: "r28",
      name: "Addis Ababa Taste",
      cuisine: "african",
      type: "Ethiopian restaurant",
      rating: 4.5,
      reviews: 180,
      price: 37,
      distance: 2000,
      vegetarian: true,
      halal: true,
      hours: [14, 22],
      address: "ul. Dubois 6",
    },
    {
      id: "r29",
      name: "Marrakech Nights",
      cuisine: "african",
      type: "Moroccan restaurant",
      rating: 4.3,
      reviews: 340,
      price: 43,
      distance: 1450,
      vegetarian: true,
      halal: true,
      hours: [13, 23],
      address: "ul. Kuźnicza 40",
    },

    // --- Indian ---
    {
      id: "r30",
      name: "Delhi Darbar",
      cuisine: "indian",
      type: "Indian restaurant",
      rating: 4.4,
      reviews: 590,
      price: 38,
      distance: 1250,
      vegetarian: true,
      halal: true,
      hours: [12, 22],
      address: "ul. Pomorska 25",
      offer: "Lunch thali 24 zł",
    },
    {
      id: "r31",
      name: "Spice Route",
      cuisine: "indian",
      type: "Indian takeaway",
      rating: 4.1,
      reviews: 270,
      price: 26,
      distance: 700,
      vegetarian: true,
      halal: true,
      hours: [11, 21],
      address: "ul. Roosevelta 4",
    },

    // --- Vegetarian ---
    {
      id: "r32",
      name: "Roślinna Kuchnia",
      cuisine: "vegetarian",
      type: "Vegan restaurant",
      rating: 4.7,
      reviews: 610,
      price: 36,
      distance: 1500,
      vegetarian: true,
      halal: false,
      hours: [10, 21],
      address: "ul. Nowowiejska 12",
    },
    {
      id: "r33",
      name: "Falafel Garden",
      cuisine: "vegetarian",
      type: "Middle Eastern",
      rating: 4.5,
      reviews: 830,
      price: 25,
      distance: 450,
      vegetarian: true,
      halal: true,
      hours: [10, 23],
      address: "ul. Wita Stwosza 18",
      offer: "Free lemonade for students",
    },
    {
      id: "r34",
      name: "Green Bowl Lab",
      cuisine: "vegetarian",
      type: "Salad bar",
      rating: 4.2,
      reviews: 290,
      price: 29,
      distance: 1100,
      vegetarian: true,
      halal: false,
      hours: [9, 19],
      address: "ul. Podwale 40",
    },

    // --- Cafés ---
    {
      id: "r35",
      name: "Cafe Pod Mostem",
      cuisine: "cafes",
      type: "Café",
      rating: 4.5,
      reviews: 740,
      price: 20,
      distance: 550,
      vegetarian: true,
      halal: false,
      hours: [7, 21],
      address: "ul. Kleczkowska 5",
    },
    {
      id: "r36",
      name: "Beans & Books",
      cuisine: "cafes",
      type: "Café",
      rating: 4.7,
      reviews: 1260,
      price: 23,
      distance: 750,
      vegetarian: true,
      halal: false,
      hours: [8, 23],
      address: "ul. Szewska 9",
      offer: "Study hours: free refill",
    },
    {
      id: "r37",
      name: "Nocna Kawa",
      cuisine: "cafes",
      type: "Late-night café",
      rating: 4.1,
      reviews: 360,
      price: 18,
      distance: 1300,
      vegetarian: true,
      halal: false,
      hours: [18, 4],
      address: "ul. Ruska 51",
    },
    {
      id: "r38",
      name: "Specialty Lab",
      cuisine: "cafes",
      type: "Coffee roaster",
      rating: 4.8,
      reviews: 480,
      price: 21,
      distance: 1600,
      vegetarian: true,
      halal: false,
      hours: [8, 18],
      address: "ul. Włodkowica 18",
    },

    // --- Desserts ---
    {
      id: "r39",
      name: "Lodziarnia Zimny Wrocław",
      cuisine: "desserts",
      type: "Ice cream shop",
      rating: 4.6,
      reviews: 1700,
      price: 14,
      distance: 800,
      vegetarian: true,
      halal: false,
      hours: [11, 22],
      address: "ul. Rzeźnicza 6",
    },
    {
      id: "r40",
      name: "Pączkarnia Złoty Pączek",
      cuisine: "desserts",
      type: "Bakery",
      rating: 4.4,
      reviews: 2100,
      price: 10,
      distance: 500,
      vegetarian: true,
      halal: false,
      hours: [6, 16],
      address: "ul. Grunwaldzka 55",
      offer: "3 donuts for 10 zł",
    },
    {
      id: "r41",
      name: "Waffle Lab",
      cuisine: "desserts",
      type: "Dessert café",
      rating: 4.3,
      reviews: 510,
      price: 19,
      distance: 1000,
      vegetarian: true,
      halal: false,
      hours: [11, 22],
      address: "ul. Kuźnicza 22",
    },

    // --- Fast food ---
    {
      id: "r42",
      name: "Zapiekanki u Henia",
      cuisine: "fast-food",
      type: "Street food",
      rating: 4.4,
      reviews: 3100,
      price: 12,
      distance: 1900,
      vegetarian: true,
      halal: false,
      hours: [10, 24],
      address: "ul. Piaskowa 1",
    },
    {
      id: "r43",
      name: "Döner Halal King",
      cuisine: "fast-food",
      type: "Kebab takeaway",
      rating: 4.0,
      reviews: 1850,
      price: 21,
      distance: 380,
      vegetarian: false,
      halal: true,
      hours: [10, 5],
      address: "pl. Grunwaldzki 3",
      offer: "Kebab + drink 19 zł",
    },
    {
      id: "r44",
      name: "Chicken Box",
      cuisine: "fast-food",
      type: "Fried chicken",
      rating: 3.9,
      reviews: 640,
      price: 27,
      distance: 1450,
      vegetarian: false,
      halal: false,
      hours: [11, 23],
      address: "ul. Jedności Narodowej 60",
    },
  ];

  // "Open now" is computed from `hours` and the visitor's current local hour.
  function isOpenNow(place) {
    const [from, to] = place.hours;
    const hour = new Date().getHours();
    return from < to ? hour >= from && hour < to : hour >= from || hour < to;
  }

  // Quick filter chips. Each filter is just a test function, so adding a new
  // one means adding one line here (and a matching field in DEMO_PLACES).
  const FILTERS = [
    { id: "all", label: "All restaurants", test: () => true },
    { id: "open-now", label: "Open now", test: isOpenNow },
    { id: "top-rated", label: "Top rated", test: (p) => p.rating >= 4.3 },
    {
      id: "near-campus",
      label: "Near campus",
      test: (p) => p.distance <= 1200,
    },
    { id: "vegetarian", label: "Vegetarian", test: (p) => p.vegetarian },
    { id: "halal", label: "Halal", test: (p) => p.halal },
  ];

  // DOM elements (ids must exist in the HTML page).
  const searchInput = document.getElementById("restaurant-search-fallback");
  const clearButton = document.getElementById("restaurant-search-clear");
  const submitButton = document.getElementById("restaurant-search-submit");
  const cuisinesContainer = document.getElementById("restaurant-cuisines");
  const resetCuisineBtn = document.getElementById("rest-reset-cuisine");
  const filtersContainer = document.getElementById("restaurant-filters");
  const loadingGrid = document.getElementById("restaurant-loading");
  const resultsGrid = document.getElementById("restaurant-results-grid");
  const resultsCount = document.getElementById("restaurant-results-count");
  const studentSection = document.getElementById(
    "restaurant-student-highlights",
  );
  const studentGrid = document.getElementById(
    "restaurant-student-highlights-grid",
  );
  const dialog = document.getElementById("restaurant-dialog"); // details popup (<dialog>)

  if (!resultsGrid) {
    console.error("[RestaurantDemo] #restaurant-results-grid is missing.");
    return;
  }

  // Current state of the three independent filters. They combine with AND.
  let activeFilterId = "all";
  let activeCuisineId = "";
  let searchText = "";
  const favouriteIds = new Set(); // in memory only (demo)

  // ------------------------------- helpers -----------------------------------

  function makeEl(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
  }

  // "900 m · 11 min walk from PWr". Walking speed assumed: 80 m/min (~4.8 km/h).
  function walkLabel(meters) {
    const distance =
      meters < 1000 ? `${meters} m` : `${(meters / 1000).toFixed(1)} km`;
    const minutes = Math.max(1, Math.round(meters / 80));
    return `${distance} · ${minutes} min walk from PWr`;
  }

  // "Daily 11:00–23:00" or "Open 24 hours". Demo data uses the same hours every day.
  function hoursLabel(place) {
    const [from, to] = place.hours;
    if (from === 0 && to === 24) return "Open 24 hours";
    const time = (h) => `${String(h % 24).padStart(2, "0")}:00`;
    return `Daily ${time(from)}–${time(to)}`;
  }

  // Estimated meal price as a range (±20% around `price`): "Est. 30–46 PLN per person".
  function priceLabel(place) {
    const spread = Math.round(place.price * 0.2);
    return `Est. ${place.price - spread}–${place.price + spread} PLN per person`;
  }

  // Small icon + text row used in the card (walking time, hours, price).
  function makeInfoRow(icon, text) {
    const row = makeEl("p", "flex items-center gap-1.5 text-xs text-[#475569]");
    row.appendChild(
      makeEl(
        "span",
        "material-symbols-outlined text-[16px] text-[#AC002B]",
        icon,
      ),
    );
    row.appendChild(document.createTextNode(text));
    return row;
  }

  // Google Maps directions link (no API key needed).
  // mode: "walking" | "transit" (public transport) | "driving".
  // No origin is set, so Google Maps starts from the visitor's location.
  // Only the address is used because the demo restaurant names are invented.
  function directionsUrl(place, mode) {
    const destination = encodeURIComponent(`${place.address}, Wrocław, Poland`);
    return `https://www.google.com/maps/dir/?api=1&destination=${destination}&travelmode=${mode}`;
  }

  // ------------------------------- filtering ---------------------------------

  // The single place where all filters are applied.
  function getVisiblePlaces() {
    const filter = FILTERS.find((f) => f.id === activeFilterId) || FILTERS[0];
    const query = searchText.toLowerCase();

    return DEMO_PLACES.filter((place) => {
      if (activeCuisineId && place.cuisine !== activeCuisineId) return false;
      if (!filter.test(place)) return false;
      if (query) {
        const cuisine = CUISINES.find((c) => c.id === place.cuisine);
        const haystack = [
          place.name,
          place.type,
          place.address,
          cuisine && cuisine.label,
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      return true;
    });
  }

  // ------------------------------- card --------------------------------------

  function buildCard(place) {
    const card = makeEl("article", "discovery-card");

    // Photo (reuses the cuisine image) + category + favourite button.
    const media = makeEl("div", "discovery-card-media");
    // Clicking the photo opens the details popup.
    const link = makeEl("button", "discovery-card-media-link");
    link.type = "button";
    link.setAttribute("aria-label", `View details: ${place.name}`);
    link.addEventListener("click", () => openDetails(place));
    const img = makeEl("img", "discovery-card-image");
    // Each restaurant has its own photo at assets/restaurants/<id>.jpg
    // (e.g. assets/restaurants/r1.jpg). To use another path or extension, add
    // `image: "assets/..."` to that place in DEMO_PLACES.
    // If the file does not exist, it falls back to the cuisine photo.
    img.src = place.image || `assets/restaurants/${place.id}.jpg`;
    img.onerror = () => {
      img.onerror = null; // avoid an infinite loop if the fallback fails too
      img.src = `assets/cuisines/${place.cuisine}.jpg`;
    };
    img.alt = `Illustrative photo for ${place.name}`;
    img.loading = "lazy";
    link.appendChild(img);
    media.appendChild(link);

    const topBar = makeEl("div", "discovery-card-top-bar");
    topBar.appendChild(makeEl("span", "discovery-card-category", place.type));
    const favBtn = makeEl("button", "discovery-card-favourite");
    favBtn.type = "button";
    favBtn.setAttribute("aria-pressed", String(favouriteIds.has(place.id)));
    favBtn.setAttribute("aria-label", "Save place");
    favBtn.appendChild(
      makeEl("span", "material-symbols-outlined text-[18px]", "favorite"),
    );
    favBtn.addEventListener("click", () => {
      if (favouriteIds.has(place.id)) favouriteIds.delete(place.id);
      else favouriteIds.add(place.id);
      favBtn.setAttribute("aria-pressed", String(favouriteIds.has(place.id)));
    });
    topBar.appendChild(favBtn);
    media.appendChild(topBar);
    card.appendChild(media);

    // Info section.
    const body = makeEl("div", "discovery-card-body");
    const top = makeEl("div", "space-y-2");
    top.appendChild(makeEl("h3", "discovery-card-title", place.name));

    const meta = makeEl("div", "discovery-card-meta");
    const rating = makeEl("span", "discovery-card-rating");
    rating.appendChild(makeEl("span", "material-symbols-outlined", "star"));
    rating.appendChild(
      document.createTextNode(
        `${place.rating.toFixed(1)} (${place.reviews.toLocaleString()})`,
      ),
    );
    meta.appendChild(rating);
    const open = isOpenNow(place);
    meta.appendChild(
      makeEl(
        "span",
        `discovery-card-status ${open ? "is-open" : "is-closed"}`,
        open ? "Open now" : "Closed",
      ),
    );
    top.appendChild(meta);

    const badges = makeEl("div", "discovery-card-badges");
    if (place.offer)
      badges.appendChild(
        makeEl("span", "discovery-badge is-discount", place.offer),
      );
    if (place.vegetarian)
      badges.appendChild(
        makeEl("span", "discovery-badge is-dietary", "Vegetarian options"),
      );
    if (place.halal)
      badges.appendChild(makeEl("span", "discovery-badge is-dietary", "Halal"));
    if (badges.childNodes.length) top.appendChild(badges);

    // Practical info: walking time, opening hours, estimated price.
    const info = makeEl("div", "space-y-1");
    info.appendChild(makeInfoRow("directions_walk", walkLabel(place.distance)));
    info.appendChild(makeInfoRow("schedule", hoursLabel(place)));
    info.appendChild(makeInfoRow("payments", priceLabel(place)));
    top.appendChild(info);

    top.appendChild(makeEl("p", "discovery-card-address", place.address));
    body.appendChild(top);

    const actions = makeEl("div", "discovery-card-actions");
    const details = makeEl(
      "button",
      "discovery-card-btn-primary",
      "View Details",
    );
    details.type = "button";
    details.addEventListener("click", () => openDetails(place));
    actions.appendChild(details);
    body.appendChild(actions);

    card.appendChild(body);
    return card;
  }

  // ------------------------------- details popup -----------------------------

  // Demo student reviews. Each restaurant shows 3 of them, picked from its id
  // so every place looks a bit different. All names and text are invented.
  const REVIEW_POOL = [
    {
      author: "Anna K.",
      course: "Computer Science, 2nd year",
      rating: 5,
      text: "Great value for students and the portions are big. My go-to after lectures.",
    },
    {
      author: "Mohamed A.",
      course: "Mechanical Eng., Erasmus",
      rating: 4,
      text: "The staff speaks English and was really friendly. Easy to order.",
    },
    {
      author: "Julia W.",
      course: "Architecture, 3rd year",
      rating: 5,
      text: "Cosy place, good for meeting friends between classes.",
    },
    {
      author: "Tomasz P.",
      course: "Electronics, 1st year",
      rating: 4,
      text: "Prices are fair for the quality. Gets crowded at lunchtime.",
    },
    {
      author: "Sofia R.",
      course: "Civil Eng., Erasmus",
      rating: 4,
      text: "Quick service, I come here almost every week.",
    },
    {
      author: "Piotr N.",
      course: "Chemistry, 4th year",
      rating: 3,
      text: "Good food but there can be a queue at peak times. Worth the wait.",
    },
    {
      author: "Li Wei",
      course: "Data Science, Master's",
      rating: 5,
      text: "Friendly service and a nice atmosphere. I recommend it to new students.",
    },
    {
      author: "Marta S.",
      course: "Management, 2nd year",
      rating: 4,
      text: "Close to campus and affordable. Easy to find a table in the afternoon.",
    },
  ];

  function reviewsFor(place) {
    const start = parseInt(place.id.slice(1), 10) % REVIEW_POOL.length;
    return [0, 1, 2].map(
      (i) => REVIEW_POOL[(start + i * 3) % REVIEW_POOL.length],
    );
  }

  // Short description. Add `description: "..."` to a place in DEMO_PLACES to
  // replace this generated text with your own.
  function descriptionFor(place) {
    if (place.description) return place.description;
    const extras = [];
    if (place.vegetarian) extras.push("vegetarian options");
    if (place.halal) extras.push("halal food");
    const extra = extras.length ? ` It offers ${extras.join(" and ")}.` : "";
    return (
      `${place.type} popular with students, rated ${place.rating.toFixed(1)} ` +
      `by ${place.reviews.toLocaleString()} people. A typical meal costs around ${place.price} PLN.${extra}`
    );
  }

  // Titled block inside the popup.
  function makeSection(title) {
    const section = makeEl("section", "px-5 pt-5 space-y-2");
    section.appendChild(
      makeEl(
        "h3",
        "text-xs font-extrabold uppercase tracking-wider text-[#64748B]",
        title,
      ),
    );
    return section;
  }

  // Builds and opens the popup for one restaurant.
  function openDetails(place) {
    if (!dialog) return;
    const content = document.getElementById("restaurant-dialog-content");
    const cuisineImage = `assets/cuisines/${place.cuisine}.jpg`;

    // 1) Header: type, name and close button.
    const header = makeEl(
      "div",
      "flex items-start justify-between gap-3 p-5 pb-3",
    );
    const titles = makeEl("div");
    titles.appendChild(
      makeEl(
        "p",
        "text-xs font-bold uppercase tracking-wider text-[#AC002B]",
        place.type,
      ),
    );
    const title = makeEl("h2", "text-xl font-bold text-[#1F2937]", place.name);
    title.id = "restaurant-dialog-title";
    titles.appendChild(title);
    const close = makeEl(
      "button",
      "w-9 h-9 shrink-0 rounded-full border border-slate-200 flex items-center justify-center hover:bg-[#FDE8E8]",
    );
    close.type = "button";
    close.setAttribute("aria-label", "Close details");
    close.appendChild(
      makeEl("span", "material-symbols-outlined text-[20px]", "close"),
    );
    close.addEventListener("click", () => dialog.close());
    header.append(titles, close);

    // 2) Photos: assets/restaurants/<id>.jpg, <id>-2.jpg, <id>-3.jpg.
    //    The first falls back to the cuisine photo; missing extra photos are hidden.
    const gallery = makeEl("div", "grid grid-cols-2 gap-2 px-5");
    ["", "-2", "-3"].forEach((suffix, i) => {
      const img = makeEl(
        "img",
        i === 0
          ? "col-span-2 w-full h-52 object-cover rounded-xl bg-slate-100"
          : "w-full h-28 object-cover rounded-xl bg-slate-100",
      );
      img.src =
        i === 0 && place.image
          ? place.image
          : `assets/restaurants/${place.id}${suffix}.jpg`;
      img.alt = `${place.name} photo ${i + 1}`;
      img.onerror = () => {
        img.onerror = null;
        if (i === 0) img.src = cuisineImage;
        else img.remove();
      };
      gallery.appendChild(img);
    });

    // 3) Practical info: open/closed, walking time, price, address.
    const info = makeSection("Info");
    const open = isOpenNow(place);
    info.appendChild(
      makeInfoRow(
        "schedule",
        `${open ? "Open now" : "Closed"} · ${hoursLabel(place)}`,
      ),
    );
    info.appendChild(makeInfoRow("directions_walk", walkLabel(place.distance)));
    info.appendChild(makeInfoRow("payments", priceLabel(place)));
    info.appendChild(makeInfoRow("location_on", place.address));

    // 4) Description.
    const about = makeSection("About");
    about.appendChild(
      makeEl(
        "p",
        "text-sm text-[#475569] leading-relaxed",
        descriptionFor(place),
      ),
    );

    // 5) Google Maps directions: walking, public transport, car.
    const directions = makeSection("Get directions (Google Maps)");
    const links = makeEl("div", "grid grid-cols-3 gap-2");
    [
      ["walking", "directions_walk", "Walking"],
      ["transit", "directions_bus", "Public transport"],
      ["driving", "directions_car", "Car"],
    ].forEach(([mode, icon, label]) => {
      const link = makeEl(
        "a",
        "flex flex-col items-center gap-1 rounded-xl border border-slate-200 py-3 text-xs font-bold text-[#1F2937] hover:bg-[#FDE8E8] no-underline",
      );
      link.href = directionsUrl(place, mode);
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.appendChild(
        makeEl(
          "span",
          "material-symbols-outlined text-[22px] text-[#AC002B]",
          icon,
        ),
      );
      link.appendChild(document.createTextNode(label));
      links.appendChild(link);
    });
    directions.appendChild(links);

    // 6) Student reviews (demo).
    const reviews = makeSection("Student reviews (demo)");
    reviewsFor(place).forEach((review) => {
      const item = makeEl(
        "article",
        "rounded-xl border border-slate-200 p-3 space-y-1",
      );
      item.appendChild(
        makeEl(
          "p",
          "text-xs font-bold text-[#1F2937]",
          `${review.author} · ${review.course}`,
        ),
      );
      item.appendChild(
        makeEl(
          "p",
          "text-xs text-[#AC002B]",
          "★".repeat(review.rating) + "☆".repeat(5 - review.rating),
        ),
      );
      item.appendChild(
        makeEl("p", "text-xs text-[#475569] leading-relaxed", review.text),
      );
      reviews.appendChild(item);
    });

    content.replaceChildren(header, gallery, info, about, directions, reviews);
    document.body.style.overflow = "hidden"; // lock page scroll behind the popup
    dialog.showModal();
  }

  // ------------------------------- render ------------------------------------

  function render() {
    if (loadingGrid) loadingGrid.hidden = true;
    const visible = getVisiblePlaces();

    if (resultsCount) {
      resultsCount.textContent = `Showing ${visible.length} restaurant${visible.length === 1 ? "" : "s"}`;
    }

    if (!visible.length) {
      const empty = makeEl(
        "div",
        "col-span-full bg-white rounded-2xl border border-slate-200 p-6 text-center space-y-2",
      );
      empty.appendChild(
        makeEl(
          "p",
          "text-base font-bold text-[#1F2937]",
          "No restaurants matched this filter",
        ),
      );
      const reset = makeEl(
        "button",
        "rest-search-submit mx-auto mt-2",
        "Show all restaurants",
      );
      reset.type = "button";
      reset.addEventListener("click", resetAll);
      empty.appendChild(reset);
      resultsGrid.replaceChildren(empty);
    } else {
      resultsGrid.replaceChildren(...visible.map(buildCard));
    }

    // "Student highlights": the 3 cheapest restaurants overall.
    if (studentSection && studentGrid) {
      const cheapest = DEMO_PLACES.slice()
        .sort((a, b) => a.price - b.price)
        .slice(0, 3);
      studentGrid.replaceChildren(...cheapest.map(buildCard));
      studentSection.hidden = false;
    }

    if (window.lucide && window.lucide.createIcons) window.lucide.createIcons();
  }

  // ------------------------------- UI state ----------------------------------

  function updateButtons() {
    if (cuisinesContainer) {
      cuisinesContainer
        .querySelectorAll("button[data-cuisine]")
        .forEach((btn) => {
          btn.setAttribute(
            "aria-pressed",
            String(btn.dataset.cuisine === activeCuisineId),
          );
        });
    }
    if (filtersContainer) {
      filtersContainer
        .querySelectorAll("button[data-filter]")
        .forEach((btn) => {
          btn.setAttribute(
            "aria-pressed",
            String(btn.dataset.filter === activeFilterId),
          );
        });
    }
    if (resetCuisineBtn) resetCuisineBtn.hidden = !activeCuisineId;
    if (clearButton) clearButton.hidden = !searchText;
  }

  function update() {
    updateButtons();
    render();
  }

  function resetAll() {
    activeFilterId = "all";
    activeCuisineId = "";
    searchText = "";
    if (searchInput) searchInput.value = "";
    update();
  }

  function renderCuisinesAndFilters() {
    if (cuisinesContainer) {
      cuisinesContainer.replaceChildren();
      CUISINES.forEach((cuisine) => {
        const btn = makeEl("button", "rest-cuisine-btn");
        btn.type = "button";
        btn.dataset.cuisine = cuisine.id;
        const circle = makeEl("span", "rest-cuisine-circle");
        const img = makeEl("img");
        img.src = cuisine.image;
        img.alt = cuisine.label;
        img.loading = "lazy";
        circle.appendChild(img);
        btn.appendChild(circle);
        btn.appendChild(makeEl("span", "rest-cuisine-label", cuisine.label));
        btn.addEventListener("click", () => {
          // Clicking the active cuisine again turns it off.
          activeCuisineId = activeCuisineId === cuisine.id ? "" : cuisine.id;
          update();
        });
        cuisinesContainer.appendChild(btn);
      });
    }

    if (filtersContainer) {
      filtersContainer.replaceChildren();
      FILTERS.forEach((filter) => {
        const btn = makeEl("button", "rest-filter-chip", filter.label);
        btn.type = "button";
        btn.dataset.filter = filter.id;
        btn.addEventListener("click", () => {
          activeFilterId = filter.id;
          update();
        });
        filtersContainer.appendChild(btn);
      });
    }
  }

  function setupSidebarDrawer() {
    const menuBtn = document.getElementById("rest-mobile-menu-btn");
    const sidebar = document.getElementById("rest-sidebar");
    const backdrop = document.getElementById("rest-sidebar-backdrop");
    if (!menuBtn || !sidebar || !backdrop) return;

    const close = () => {
      sidebar.classList.add("-translate-x-full");
      backdrop.hidden = true;
      menuBtn.setAttribute("aria-expanded", "false");
    };
    menuBtn.addEventListener("click", () => {
      const opening = sidebar.classList.contains("-translate-x-full");
      sidebar.classList.toggle("-translate-x-full", !opening);
      backdrop.hidden = !opening;
      menuBtn.setAttribute("aria-expanded", String(opening));
    });
    backdrop.addEventListener("click", close);
    document.addEventListener("keydown", (e) => e.key === "Escape" && close());
  }

  // ------------------------------- init --------------------------------------

  // Live text search: filters as you type.
  if (searchInput) {
    searchInput.addEventListener("input", () => {
      searchText = searchInput.value.trim();
      update();
    });
  }
  if (submitButton) submitButton.addEventListener("click", update);
  if (clearButton) clearButton.addEventListener("click", resetAll);
  if (resetCuisineBtn) {
    resetCuisineBtn.addEventListener("click", () => {
      activeCuisineId = "";
      update();
    });
  }

  // Popup: Escape already closes a <dialog>; also close on a click outside it,
  // and always give the page its scroll back when it closes.
  if (dialog) {
    dialog.addEventListener(
      "click",
      (e) => e.target === dialog && dialog.close(),
    );
    dialog.addEventListener("close", () => {
      document.body.style.overflow = "";
    });
  }

  setupSidebarDrawer();
  renderCuisinesAndFilters();
  update();
})();
