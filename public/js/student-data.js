(function initializeStudentDataLayer(global) {
  "use strict";

  const REVIEWS_STORAGE_KEY = "navi_wroclawska_student_reviews_v1";
  const DATA_META = Object.freeze({
    label: "Demonstration / Reference Data",
    lastUpdated: "2026-11-30",
    note: "Menus, basket prices, and curated student offers are clearly labeled reference data. Live hours, ratings, and addresses come from Google Maps Places API.",
  });

  // Curated restaurant menus & verified/official student discounts (matched by lowercase name keyword)
  const RESTAURANT_REFERENCE = [
    {
      match: ["bar mleczny", "miś", "mis", "jacek", "agata", "milk bar"],
      facilities: ["Dine-in", "Takeaway", "Budget-friendly counter service"],
      dietary: ["Vegetarian options"],
      menu: [
        {
          name: "Pierogi Ruskie (8 pcs)",
          description:
            "Traditional potato and cottage cheese dumplings with caramelized onion.",
          price: "15.00 PLN",
          dietary: "Vegetarian",
        },
        {
          name: "Barszcz Czerwony z Uszkami",
          description: "Classic Polish beetroot soup with mushroom dumplings.",
          price: "10.50 PLN",
          dietary: "Vegetarian",
        },
        {
          name: "Kotlet Schabowy Set",
          description:
            "Breaded pork cutlet, boiled potatoes, and fresh cabbage salad.",
          price: "23.00 PLN",
          dietary: "Standard",
        },
      ],
      discounts: [
        {
          title: "Subsidized Polish Milk Bar Pricing",
          description:
            "Everyday student-friendly meal prices without needing a separate voucher.",
          eligibility: "Open to all students & visitors",
          expires: "Ongoing",
          howToRedeem: "Order directly at the counter.",
        },
      ],
    },
    {
      match: ["pizza", "pizzeria", "bravo", "piecem", "napoli", "happy little"],
      facilities: ["Dine-in", "Takeaway", "Group tables"],
      dietary: ["Vegetarian options"],
      menu: [
        {
          name: "Margherita (32 cm)",
          description:
            "San Marzano tomato sauce, mozzarella fior di latte, fresh basil.",
          price: "32.00 PLN",
          dietary: "Vegetarian",
        },
        {
          name: "Diavola (32 cm)",
          description: "Spicy salami, tomato sauce, mozzarella, oregano.",
          price: "38.00 PLN",
          dietary: "Standard",
        },
        {
          name: "Garlic Bread & Dip",
          description: "Oven-baked pizza dough strips with garlic butter.",
          price: "14.00 PLN",
          dietary: "Vegetarian",
        },
      ],
      discounts: [],
    },
    {
      match: ["kebab", "zahira", "berlin", "doner", "amrit"],
      facilities: ["Takeaway", "Late-night hours", "Quick service"],
      dietary: ["Halal options", "Vegetarian falafel"],
      menu: [
        {
          name: "Rollo Classic (Chicken / Beef)",
          description:
            "Grilled meat, fresh salad, garlic or spicy sauce in tortilla wrap.",
          price: "24.00 PLN",
          dietary: "Halal",
        },
        {
          name: "Falafel Wrap",
          description:
            "Crispy chickpea falafel with hummus, vegetables, and tahini.",
          price: "21.00 PLN",
          dietary: "Vegan",
        },
        {
          name: "Kebab Box with Fries",
          description: "Sliced meat or falafel over crispy fries with sauce.",
          price: "26.00 PLN",
          dietary: "Halal",
        },
      ],
      discounts: [],
    },
    {
      match: ["pasibus", "burger", "soczewka"],
      facilities: ["Dine-in", "Takeaway", "English menu"],
      dietary: ["Vegetarian patties available"],
      menu: [
        {
          name: "Classic Cheeseburger",
          description:
            "100% beef patty, cheddar, lettuce, tomato, house sauce.",
          price: "31.00 PLN",
          dietary: "Standard",
        },
        {
          name: "Veggie Halloumi Burger",
          description:
            "Grilled halloumi cheese, roasted pepper, arugula, herb mayo.",
          price: "32.00 PLN",
          dietary: "Vegetarian",
        },
        {
          name: "Belgian Fries",
          description: "Crispy double-fried potatoes with choice of sauce.",
          price: "13.00 PLN",
          dietary: "Vegan",
        },
      ],
      discounts: [],
    },
  ];

  // Supermarket & Mall reference metadata
  const SUPERMARKET_CHAINS = [
    {
      match: ["biedronka"],
      categories: [
        "Fresh Produce",
        "Bakery",
        "Dairy & Eggs",
        "Snacks & Drinks",
        "Household",
      ],
      loyalty: "Moja Biedronka (App / Card)",
      payments: [
        "Visa / Mastercard",
        "BLIK",
        "Apple Pay / Google Pay",
        "Cash (PLN)",
      ],
      promoUrl: "https://www.biedronka.pl/pl/gazetki",
    },
    {
      match: ["lidl"],
      categories: [
        "Fresh Produce",
        "Lidl Bakery",
        "Bio / Organic",
        "Dairy & Meat",
        "International Weeks",
      ],
      loyalty: "Lidl Plus App",
      payments: [
        "Visa / Mastercard",
        "BLIK",
        "Apple Pay / Google Pay",
        "Cash (PLN)",
      ],
      promoUrl: "https://www.lidl.pl/c/gazetki-promocyjne/s10008677",
    },
    {
      match: ["aldi"],
      categories: [
        "Groceries",
        "Bakery",
        "Dairy",
        "Frozen Food",
        "Weekly Specials",
      ],
      loyalty: "Weekly leaflet discounts (no card required)",
      payments: ["Visa / Mastercard", "BLIK", "Contactless", "Cash (PLN)"],
      promoUrl: "https://www.aldi.pl/gazetki.html",
    },
    {
      match: ["auchan", "carrefour", "kaufland"],
      categories: [
        "Full Hypermarket",
        "International Food Aisle",
        "Fresh Bakery & Butcher",
        "Home & Electronics",
      ],
      loyalty: "Skarbonka / Mój Carrefour / Kaufland Card",
      payments: [
        "Visa / Mastercard",
        "BLIK",
        "Apple Pay / Google Pay",
        "Cash (PLN)",
      ],
      promoUrl: "https://www.kaufland.pl/gazetka-promocyjna.html",
    },
    {
      match: ["żabka", "zabka"],
      categories: [
        "Convenience",
        "Hot Snacks (Żabka Café)",
        "Drinks",
        "Parcel Pickup",
      ],
      loyalty: "Żappka App (Żappsy points)",
      payments: ["Visa / Mastercard", "BLIK", "Contactless", "Cash (PLN)"],
      promoUrl: "https://www.zabka.pl/gazetka-promocyjna",
    },
  ];

  // Manual supermarket recommendations. Add store-specific recommendations
  // to SUPERMARKET_RECOMMENDATIONS before the fallback entries, or update
  // the category arrays below. Recommendations are prototype content until
  // an offer or store claim is verified.
  const SUPERMARKET_RECOMMENDATIONS = [
    {
      match: ["biedronka", "lidl", "aldi", "netto"],
      recommendations: [
        "Affordable groceries for your weekly student budget.",
        "Great selection of everyday cooking essentials.",
        "Save more with weekly promotions and loyalty programs.",
      ],
    },
    {
      match: ["żabka", "zabka"],
      recommendations: [
        "Perfect for quick shopping between lectures.",
        "Convenient for purchasing snacks and daily essentials.",
        "Great for last-minute grocery shopping.",
      ],
    },
    {
      match: ["african", "indian", "asian", "international"],
      recommendations: [
        "Find familiar ingredients from your home country.",
        "Discover authentic international spices and food products.",
        "Perfect for preparing traditional meals away from home.",
      ],
    },
  ];
  const SUPERMARKET_RECOMMENDATIONS_FALLBACK = [
    "Find everything you need for your weekly shopping in one place.",
    "Great selection of fresh produce and household essentials.",
    "Discover weekly discounts on everyday products.",
  ];
  const SHOPPING_CATEGORY_RECOMMENDATIONS = [
    {
      match: [
        "shopping_mall",
        "pasaz",
        "pasaż",
        "wroclavia",
        "galeria",
        "renoma",
        "sky tower",
      ],
      recommendations: [
        "Explore multiple shops and restaurants in one location.",
        "Discover seasonal sales and available student discounts.",
        "Great for weekend shopping and meeting friends.",
      ],
    },
    {
      match: [
        "clothing_store",
        "clothes",
        "fashion",
        "apparel",
        "tk maxx",
        "tkmaxx",
        "shoes",
      ],
      recommendations: [
        "Discover stylish clothing that suits your student budget.",
        "Explore seasonal sales and fashion promotions.",
        "Find outfits for university, interviews and special occasions.",
      ],
    },
    {
      match: ["electronics_store", "electronics", "computer", "hardware_store"],
      recommendations: [
        "Find useful technology for your university studies.",
        "Explore laptops, headphones and everyday accessories.",
        "Discover available discounts on selected electronics.",
      ],
    },
    {
      match: ["beauty_salon", "cosmetics", "beauty", "drugstore", "pharmacy"],
      recommendations: [
        "Discover everyday personal care essentials.",
        "Explore skincare and beauty products.",
        "Save more with available loyalty promotions.",
      ],
    },
    {
      match: ["home_goods_store", "furniture_store", "household", "home"],
      recommendations: [
        "Find useful essentials for your student accommodation.",
        "Discover practical products for organizing your room.",
        "Great for purchasing kitchen and household accessories.",
      ],
    },
  ];

  const MALL_REFERENCE = [
    {
      match: ["pasaż grunwaldzki", "pasaz grunwaldzki"],
      categories: [
        "Fashion & Apparel",
        "Electronics",
        "Supermarket (Auchan)",
        "Beauty & Pharmacy",
        "Bookstores",
      ],
      facilities: [
        "Free Wi-Fi",
        "ATMs & Currency Exchange",
        "Step-free elevators",
        "Lockers",
        "Restrooms",
      ],
      entertainment: ["Multikino Cinema", "Fitness Club"],
      foodCourt:
        "Level 2 Food Court — Polish, Asian, burgers, cafés, and quick campus lunches (steps from PWr).",
      accessibility:
        "Step-free entrance from Plac Grunwaldzki, elevators to all floors, accessible restrooms.",
      promoUrl: "https://pasazgrunwaldzki.pl/",
    },
    {
      match: ["wroclavia"],
      categories: [
        "Fashion",
        "Tech & Home",
        "Carrefour Hypermarket",
        "Cosmetics",
        "Sports",
      ],
      facilities: [
        "Main Bus Terminal (Dworzec Wrocław)",
        "Wi-Fi",
        "ATMs",
        "Baggage Lockers",
        "Elevators",
      ],
      entertainment: ["Cinema City (IMAX / 4DX)", "Gaming & Leisure"],
      foodCourt:
        "Grand Kitchen Food Court & Outdoor Terrace — 20+ dining concepts.",
      accessibility:
        "Step-free access from PKP Wrocław Główny, tactile paths, accessible restrooms.",
      promoUrl: "https://www.wroclavia.pl/",
    },
    {
      match: ["galeria dominikańska", "galeria dominikanska"],
      categories: [
        "Fashion",
        "Grocery (Carrefour Market)",
        "Electronics",
        "Gifts & Books",
      ],
      facilities: ["City-centre tram hub", "ATMs", "Wi-Fi", "Elevators"],
      entertainment: ["Seasonal city events & pop-ups"],
      foodCourt: "Level +2 Food Court & cafés overlooking Plac Dominikański.",
      accessibility: "Elevators and ramps connecting all retail levels.",
      promoUrl: "https://www.galeria-dominikanska.pl/",
    },
    {
      match: ["magnolia park"],
      categories: [
        "250+ Retail Stores",
        "Castorama / Tech",
        "Carrefour",
        "Sports & Outdoor",
      ],
      facilities: ["Parking", "Wi-Fi", "ATMs", "Family rooms", "Bike racks"],
      entertainment: ["Helios Cinema", "Bowling & Trampoline Zone"],
      foodCourt: "Large food court + sit-down restaurants.",
      accessibility: "Single-level wide corridors and elevators.",
      promoUrl: "https://magnoliapark.pl/",
    },
  ];

  // Essential Grocery Basket Reference Prices (PLN) - Clearly labeled Demonstration / Reference Data
  const BASKET_PRODUCTS = [
    { id: "milk", name: "Milk 3.2% (1L)", defaultSelected: true },
    { id: "bread", name: "Wheat-Rye Bread (500g)", defaultSelected: true },
    { id: "eggs", name: "Free-Range Eggs (10 pcs)", defaultSelected: true },
    { id: "chicken", name: "Chicken Breast (500g)", defaultSelected: true },
    { id: "pasta", name: "Spaghetti Pasta (500g)", defaultSelected: false },
    { id: "apples", name: "Polish Apples (1 kg)", defaultSelected: true },
    { id: "water", name: "Mineral Water (1.5L)", defaultSelected: false },
    { id: "coffee", name: "Ground Coffee (250g)", defaultSelected: false },
  ];

  const SUPERMARKET_BASKET_PRICES = [
    {
      id: "biedronka",
      retailer: "Biedronka",
      sourceUrl: "https://www.biedronka.pl/pl/gazetki",
      prices: {
        milk: 3.49,
        bread: 3.99,
        eggs: 9.99,
        chicken: 11.99,
        pasta: 3.49,
        apples: 4.49,
        water: 1.99,
        coffee: 15.99,
      },
    },
    {
      id: "lidl",
      retailer: "Lidl",
      sourceUrl: "https://www.lidl.pl/c/gazetki-promocyjne/s10008677",
      prices: {
        milk: 3.59,
        bread: 4.19,
        eggs: 10.49,
        chicken: 12.29,
        pasta: 3.69,
        apples: 4.69,
        water: 2.09,
        coffee: 16.49,
      },
    },
    {
      id: "aldi",
      retailer: "ALDI",
      sourceUrl: "https://www.aldi.pl/gazetki.html",
      prices: {
        milk: 3.49,
        bread: 3.89,
        eggs: 9.79,
        chicken: 12.49,
        pasta: 3.29,
        apples: 4.29,
        water: 1.89,
        coffee: 15.49,
      },
    },
    {
      id: "auchan",
      retailer: "Auchan",
      sourceUrl: "https://www.auchan.pl/pl/gazetki",
      prices: {
        milk: 3.39,
        bread: 4.29,
        eggs: 9.49,
        chicken: 11.49,
        pasta: 3.19,
        apples: 3.99,
        water: 1.79,
        coffee: 14.99,
      },
    },
  ];

  // Student Deals Catalog (Verified Official Programs + Reference Deals)
  // -----------------------------------------------------------------------------
  // - `id` debe ser IGUAL al de OFFER_PRESENTATION en deals.js.
  // - `category` debe ser: "restaurants" | "supermarkets" | "shopping" | "entertainment".
  // - Si no hay `sourceUrl`, simplemente no se muestra el botón "Official Source".
  // -----------------------------------------------------------------------------

  const STUDENT_DEALS = [
    {
      id: "deal-mpk-wroclaw",
      category: "entertainment",
      title: "50% Student Discount on Wrocław MPK Public Transport",
      partner: "MPK Wrocław / Urbancard",
      discountBadge: "50% OFF",
      description:
        "Valid Polish student ID (Legitymacja Studencka / PWr) entitles full-time students up to age 26 to half-price single and semester Urbancard tickets.",
      eligibility: "Valid PWr Student ID (Legitymacja)",
      expires: "Ongoing (Academic Year)",
      howToRedeem:
        'Select "Ulgowy" (reduced) fare at ticket machines, Urbancard app, or Jakdojade.',
      sourceUrl: "https://www.urbancard.pl/",
      verifiedLabel: "Official Municipal Program",
    },
    {
      id: "deal-pkp-intercity",
      category: "entertainment",
      title: "51% Student Discount on PKP Polish Trains",
      partner: "PKP Intercity / Koleje Dolnośląskie",
      discountBadge: "51% OFF",
      description:
        "Students under 26 with a Polish university ID receive a statutory 51% fare discount on regional and Intercity rail across Poland.",
      eligibility: "Polish Student ID (Legitymacja) under age 26",
      expires: "Ongoing",
      howToRedeem:
        'Choose "Student 51%" concession when buying tickets online or at Wrocław Główny.',
      sourceUrl: "https://www.intercity.pl/",
      verifiedLabel: "Official Statutory Concession",
    },
    {
      id: "deal-lidl-plus",
      category: "supermarkets",
      title: "Lidl Plus Weekly Student & App Coupons",
      partner: "Lidl Polska",
      discountBadge: "APP COUPONS",
      description:
        "Weekly digital coupons, multi-buy grocery offers, and bakery discounts near Plac Grunwaldzki and across Wrocław.",
      eligibility: "Free Lidl Plus mobile app",
      expires: "Refreshed weekly",
      howToRedeem:
        "Activate coupons in Lidl Plus before scanning at self-checkout.",
      sourceUrl: "https://www.lidl.pl/c/gazetki-promocyjne/s10008677",
      verifiedLabel: "Official Retailer Offer",
    },
    {
      id: "deal-moja-biedronka",
      category: "supermarkets",
      title: "Moja Biedronka Daily Shakeomat & Bundle Deals",
      partner: "Biedronka",
      discountBadge: "UP TO 50%",
      description:
        "Personalized daily deals and 2+1 offers on essentials, dairy, snacks, and produce.",
      eligibility: "Moja Biedronka app or phone number",
      expires: "Refreshed weekly",
      howToRedeem:
        "Scan your Moja Biedronka barcode or enter your phone number at checkout.",
      sourceUrl: "https://www.biedronka.pl/pl/gazetki",
      verifiedLabel: "Official Retailer Offer",
    },
    {
      id: "deal-milk-bars",
      category: "restaurants",
      title: "Subsidized Traditional Meals at Wrocław Milk Bars",
      partner: "Bar Mleczny (Miś, Jacek i Agatka, Turystyczny)",
      discountBadge: "10–25 PLN",
      description:
        "State-subsidized Polish home-style soups, pierogi, and lunch sets at unbeatable student prices near campus and Rynek.",
      eligibility: "Everyone (no card needed)",
      expires: "Ongoing",
      howToRedeem:
        "Order directly at the counter; cash and card accepted at most locations.",
      sourceUrl: "https://visitwroclaw.eu/",
      verifiedLabel: "Reference Campus Guide",
    },
    {
      id: "deal-cinema-city",
      category: "entertainment",
      title: "Reduced Student Cinema Tickets (Wroclavia / Korona)",
      partner: "Cinema City & Multikino (Pasaż Grunwaldzki)",
      discountBadge: "STUDENT FARE",
      description:
        "Discounted student tickets available Monday–Sunday with a valid university ID.",
      eligibility: "Valid Student ID / ISIC",
      expires: "Ongoing",
      howToRedeem:
        'Select "Bilet Studencki" online or present your student ID at the cinema.',
      sourceUrl: "https://www.multikino.pl/",
      verifiedLabel: "Official Cinema Concession",
    },
    {
      id: "deal-pasaz-grunwaldzki",
      category: "shopping",
      title: "Pasaż Grunwaldzki Campus-Adjacent Promotions",
      partner: "Pasaż Grunwaldzki",
      discountBadge: "MALL OFFERS",
      description:
        "Seasonal retail discounts, bookstore deals, and food-court specials directly across from PWr campus.",
      eligibility: "Varies by store (ISIC / Student ID)",
      expires: "Seasonal",
      howToRedeem:
        "Check current store promotions on the official mall website.",
      sourceUrl: "https://pasazgrunwaldzki.pl/",
      verifiedLabel: "Official Mall Portal",
    },
    {
      id: "deal-wroclaw-bike-share",
      category: "entertainment",
      partner: "Wrocław Bike Share (demo)",
      description: "Monthly bike-share passes at a reduced price for students.",
      discountBadge: "30% off",
      eligibility: "Student ID · full-time · under 26",
      expires: "Ongoing · academic year",
      howToRedeem:
        "Choose the student plan in the app and upload your student ID.",
      verifiedLabel: "Demo offer",
      terms: "Demo content. Not a real offer.",
    },
    {
      id: "deal-wroclaw-gym",
      category: "entertainment",
      partner: "Partner Gyms near campus (demo)",
      description: "Discounted monthly gym memberships with no joining fee.",
      discountBadge: "From 79 zł",
      eligibility: "Valid Student ID",
      expires: "Semester-based",
      howToRedeem: "Show your student ID at the front desk when signing up.",
      verifiedLabel: "Demo offer",
      terms: "Demo content. Not a real offer.",
    },
    {
      id: "deal-wroclaw-cafe-rynek",
      category: "restaurants",
      partner: "Market Square Cafés (demo)",
      description: "Buy one specialty coffee and get a second one free.",
      discountBadge: "2-for-1",
      eligibility: "Valid Student ID · before 11:00",
      expires: "Weekdays · ongoing",
      howToRedeem: "Show your student ID when ordering before 11:00.",
      verifiedLabel: "Demo offer",
      terms: "Demo content. Not a real offer.",
    },
    {
      id: "deal-wroclaw-museums",
      category: "entertainment",
      partner: "Wrocław City Museums (demo)",
      description: "Free entry to permanent exhibitions every Thursday.",
      discountBadge: "Free entry",
      eligibility: "Open to everyone · ID may be requested",
      expires: "Every Thursday",
      howToRedeem: "Ask for a free Thursday ticket at the museum box office.",
      verifiedLabel: "Demo offer",
      terms: "Demo content. Not a real offer.",
    },
    {
      id: "deal-wroclaw-odra-cruise",
      category: "entertainment",
      partner: "Odra Boat Tours (demo)",
      description:
        "Reduced fares on sightseeing boat trips through the city centre.",
      discountBadge: "25% off",
      eligibility: "Student ID · under 30",
      expires: "April–October",
      howToRedeem: "Show your student ID at the pier before boarding.",
      verifiedLabel: "Demo offer",
      terms: "Demo content. Not a real offer.",
    },
    {
      id: "deal-wroclaw-bookshop",
      category: "shopping",
      partner: "Student Bookshops (demo)",
      description: "Discount on textbooks, novels and study supplies.",
      discountBadge: "15% off",
      eligibility: "Valid Student ID",
      expires: "Ongoing",
      howToRedeem: "Show your student ID at the checkout.",
      verifiedLabel: "Demo offer",
      terms: "Demo content. Not a real offer.",
    },
    {
      id: "deal-wroclaw-theatre",
      category: "entertainment",
      partner: "City Theatre & Opera (demo)",
      description:
        "Discounted same-day seats for theatre and opera performances.",
      discountBadge: "From 20 zł",
      eligibility: "Student ID · same-day purchase",
      expires: "Performance season",
      howToRedeem:
        "Buy at the box office on the day of the show with your student ID.",
      verifiedLabel: "Demo offer",
      terms: "Demo content. Not a real offer.",
    },
    {
      id: "deal-wroclaw-laundry",
      category: "shopping",
      partner: "Self-service Laundromats (demo)",
      description: "Buy 4 washes and get the 5th one free.",
      discountBadge: "5th wash free",
      eligibility: "Valid Student ID",
      expires: "Ongoing",
      howToRedeem: "Ask for the student wash card at the laundromat.",
      verifiedLabel: "Demo offer",
      terms: "Demo content. Not a real offer.",
    },
    {
      id: "deal-wroclaw-street-food",
      category: "restaurants",
      partner: "Nadodrze Street Food (demo)",
      description:
        "Meal-and-drink combos at street food spots, rotating weekly.",
      discountBadge: "Combo deal",
      eligibility: "Open to everyone · show the app",
      expires: "Weekly rotation",
      howToRedeem: "Show this offer in the app when ordering.",
      verifiedLabel: "Demo offer",
      terms: "Demo content. Not a real offer.",
    },
    {
      id: "deal-wroclaw-climbing",
      category: "entertainment",
      partner: "Indoor Climbing Walls (demo)",
      description: "Half-price day entry with gear rental on weekdays.",
      discountBadge: "50% off",
      eligibility: "Student ID · weekdays before 17:00",
      expires: "Ongoing",
      howToRedeem: "Show your student ID at the reception before 17:00.",
      verifiedLabel: "Demo offer",
      terms: "Demo content. Not a real offer.",
    },
  ];

  // --- Student Reviews Storage ---

  function loadAllReviewsMap() {
    try {
      const raw = global.localStorage.getItem(REVIEWS_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : {};
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch {
      return {};
    }
  }

  function saveAllReviewsMap(map) {
    try {
      global.localStorage.setItem(REVIEWS_STORAGE_KEY, JSON.stringify(map));
    } catch {
      // Ignore storage quota errors
    }
  }

  // Demo student identities reused from the Community page. These reviews are
  // illustrative only and are labelled as mock content in the restaurant UI.
  const MOCK_STUDENT_PROFILES = [
    {
      author: "Alex M.",
      profilePhoto:
        "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=160&q=80",
    },
    {
      author: "Julia K.",
      profilePhoto:
        "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=160&q=80",
    },
    {
      author: "Daniel A.",
      profilePhoto:
        "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=160&q=80",
    },
    {
      author: "Sofia L.",
      profilePhoto:
        "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&w=160&q=80",
    },
    {
      author: "Erika N.",
      profilePhoto: "assets/profiles/profile-01.jfif",
    },
    {
      author: "Priya D.",
      profilePhoto: "assets/profiles/profile-02.jfif",
    },
  ];

  const MOCK_RESTAURANT_REVIEWS = [
    "The student lunch was reasonably priced and the service was quick between lectures.",
    "Good atmosphere for a relaxed meal or coffee with classmates.",
    "Convenient location, friendly staff, and a solid choice for a study break.",
    "A comfortable spot to meet friends after class. The portion sizes felt good value.",
    "Easy to find near campus and useful for a quick meal before the next lecture.",
  ];

  function hashPlaceId(placeId) {
    let hash = 0;
    String(placeId || "")
      .split("")
      .forEach((char) => {
        hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
      });
    return hash;
  }

  function getMockStudentReviews(placeId) {
    const hash = hashPlaceId(placeId);
    const firstProfile =
      MOCK_STUDENT_PROFILES[hash % MOCK_STUDENT_PROFILES.length];
    const secondProfile =
      MOCK_STUDENT_PROFILES[(hash + 2) % MOCK_STUDENT_PROFILES.length];
    const firstText =
      MOCK_RESTAURANT_REVIEWS[hash % MOCK_RESTAURANT_REVIEWS.length];
    const secondText =
      MOCK_RESTAURANT_REVIEWS[(hash + 3) % MOCK_RESTAURANT_REVIEWS.length];
    return [
      {
        id: `mock_${String(placeId || "restaurant")}_1`,
        author: firstProfile.author,
        profilePhoto: firstProfile.profilePhoto,
        overall: 5 - (hash % 2),
        affordability: 4 + (hash % 2),
        quality: 4 + ((hash + 1) % 2),
        accessibility: 4,
        englishFriendly: 5 - ((hash + 1) % 2),
        comment: firstText,
        createdAt: "2026-11-28T12:00:00.000Z",
        isMock: true,
      },
      {
        id: `mock_${String(placeId || "restaurant")}_2`,
        author: secondProfile.author,
        profilePhoto: secondProfile.profilePhoto,
        overall: 4,
        affordability: 4,
        quality: 4 + ((hash + 1) % 2),
        accessibility: 4,
        englishFriendly: 4,
        comment: secondText,
        createdAt: "2026-11-24T12:00:00.000Z",
        isMock: true,
      },
    ];
  }

  function getStudentReviews(placeId) {
    if (!placeId) return [];
    const map = loadAllReviewsMap();
    const stored = Array.isArray(map[placeId]) ? map[placeId] : [];
    return [...stored, ...getMockStudentReviews(placeId)];
  }

  async function addStudentReview(placeId, review) {
    if (!placeId) return [];
    const entry = {
      id: `rev_${Date.now()}`,
      author: String(review.author || "PWr Student").trim() || "PWr Student",
      affordability: clampRating(review.affordability),
      quality: clampRating(review.quality),
      accessibility: clampRating(review.accessibility),
      englishFriendly: clampRating(review.englishFriendly),
      overall: clampRating(review.overall),
      comment: String(review.comment || "").trim(),
      createdAt: new Date().toISOString(),
    };

    const map = loadAllReviewsMap();
    const list = Array.isArray(map[placeId]) ? map[placeId] : [];
    list.unshift(entry);
    map[placeId] = list;
    saveAllReviewsMap(map);

    // Best-effort sync to optional local backend if running
    try {
      const apiBase = String(
        global.NAVI_API_BASE_URL || "http://127.0.0.1:3000",
      ).replace(/\/+$/, "");
      await fetch(`${apiBase}/api/student-reviews`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ placeId, review: entry }),
      });
    } catch {
      // LocalStorage persistence already succeeded
    }

    return list;
  }

  function clampRating(val) {
    const num = Number(val);
    if (!Number.isFinite(num)) return 5;
    return Math.min(5, Math.max(1, Math.round(num)));
  }

  function computeStudentSummary(placeId) {
    const reviews = getStudentReviews(placeId);
    if (!reviews.length) return null;
    const avg = (key) =>
      reviews.reduce((sum, r) => sum + (Number(r[key]) || 0), 0) /
      reviews.length;
    return {
      count: reviews.length,
      overall: avg("overall"),
      affordability: avg("affordability"),
      quality: avg("quality"),
      accessibility: avg("accessibility"),
      englishFriendly: avg("englishFriendly"),
    };
  }

  function matchByName(list, name) {
    const lower = String(name || "").toLowerCase();
    return (
      list.find((item) => item.match.some((kw) => lower.includes(kw))) || null
    );
  }

  global.NaviStudentData = Object.freeze({
    DATA_META,
    BASKET_PRODUCTS,
    SUPERMARKET_BASKET_PRICES,
    STUDENT_DEALS,
    getRestaurantEnrichment: (placeName) =>
      matchByName(RESTAURANT_REFERENCE, placeName),
    getSupermarketEnrichment: (placeName) =>
      matchByName(SUPERMARKET_CHAINS, placeName),
    getSupermarketRecommendations: (placeOrName) => {
      const place =
        placeOrName && typeof placeOrName === "object"
          ? placeOrName
          : { displayName: String(placeOrName || "") };
      const searchText = [
        place.displayName,
        place.primaryTypeDisplayName,
        place.primaryType,
        ...(Array.isArray(place.types) ? place.types : []),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      const supermarketMatch = SUPERMARKET_RECOMMENDATIONS.find((item) =>
        item.match.some((keyword) => searchText.includes(keyword)),
      );
      if (supermarketMatch) return supermarketMatch.recommendations;
      const categoryMatch = SHOPPING_CATEGORY_RECOMMENDATIONS.find((item) =>
        item.match.some((keyword) => searchText.includes(keyword)),
      );
      return (
        (categoryMatch && categoryMatch.recommendations) ||
        SUPERMARKET_RECOMMENDATIONS_FALLBACK
      );
    },
    getMallEnrichment: (placeName) => matchByName(MALL_REFERENCE, placeName),
    getStudentReviews,
    addStudentReview,
    computeStudentSummary,
  });
})(window);
