(function initializeRestaurantCardDemoData(global) {
  "use strict";

  const IMAGES = Object.freeze({
    african: "assets/cuisines/african.jpg",
    asian: "assets/cuisines/asian.jpg",
    cafe: "assets/cuisines/cafes.jpg",
    fastFood: "assets/cuisines/fast-food.jpg",
    indian: "assets/cuisines/indian.jpg",
    italian: "assets/cuisines/pizza.jpg",
    polish: "assets/cuisines/polish.jpg",
    pastry: "assets/cuisines/desserts.jpg",
    turkish: "assets/cuisines/fast-food.jpg",
    vegetarian: "assets/cuisines/vegetarian.jpg",
    generic: "assets/cuisines/polish.jpg",
  });

  const MENU_PHOTOS = Object.freeze([
    "assets/restaurant-menu/menu-food-01.jpg",
    "assets/restaurant-menu/menu-food-02.jpg",
    "assets/restaurant-menu/menu-food-03.jpg",
    "assets/restaurant-menu/menu-food-04.jpg",
    "assets/restaurant-menu/menu-food-05.jpg",
    "assets/restaurant-menu/menu-food-06.jpg",
    "assets/restaurant-menu/menu-food-07.jpg",
    "assets/restaurant-menu/menu-food-08.jpg",
    "assets/restaurant-menu/menu-food-09.jpg",
    "assets/restaurant-menu/menu-food-10.jpg",
    "assets/restaurant-menu/menu-food-11.jpg",
    "assets/restaurant-menu/menu-food-12.jpg",
    "assets/restaurant-menu/menu-food-13.jpg",
    "assets/restaurant-menu/menu-food-14.jpg",
    "assets/restaurant-menu/menu-food-15.jpg",
    "assets/restaurant-menu/menu-food-16.jpg",
    "assets/restaurant-menu/menu-food-17.jpg",
    "assets/restaurant-menu/menu-food-18.jpg",
    "assets/restaurant-menu/menu-food-19.jpg",
    "assets/restaurant-menu/menu-food-20.jpg",
  ]);
  let nextMenuPhoto = 0;

  const ROUTE_PROFILES = [
    {
      walkingMinutes: 7,
      walkingDistanceMeters: 500,
      transit: {
        kind: "direct",
        mode: "tram",
        lines: ["4"],
        durationMinutes: 10,
      },
    },
    {
      walkingMinutes: 11,
      walkingDistanceMeters: 850,
      transit: {
        kind: "direct",
        mode: "bus",
        lines: ["145"],
        durationMinutes: 13,
      },
    },
    {
      walkingMinutes: 17,
      walkingDistanceMeters: 1300,
      transit: {
        kind: "transfer",
        mode: "mixed",
        lines: ["115", "128"],
        durationMinutes: 21,
      },
    },
    {
      walkingMinutes: 14,
      walkingDistanceMeters: 1100,
      transit: {
        kind: "direct",
        mode: "bus",
        lines: ["115"],
        durationMinutes: 16,
      },
    },
  ];

  function dish(name, description, pricePln, cuisine) {
    return {
      name,
      description,
      pricePln,
      image:
        MENU_PHOTOS[nextMenuPhoto++ % MENU_PHOTOS.length] ||
        IMAGES[cuisine] ||
        IMAGES.generic,
    };
  }

  function menu(cuisine, groups) {
    return groups.map(([category, items]) => ({
      category,
      items: items.map((item) => dish(...item, cuisine)),
    }));
  }

  const MENUS = {
    pastry: menu("pastry", [
      ["Starters", [
        ["Mini tart selection", "Three bite-size seasonal fruit tarts.", 18],
        ["Butter croissant", "Flaky croissant baked in the demonstration menu.", 9],
      ]],
      ["Main dishes", [
        ["Chocolate eclair", "Choux pastry with chocolate cream.", 14],
        ["Strawberry sponge cake", "Layered sponge with cream and berries.", 18],
        ["Apple tart slice", "Baked apple with a crisp pastry base.", 16],
      ]],
      ["Side dishes", [
        ["Whipped cream", "A small side portion for cakes.", 4],
      ]],
      ["Desserts", [
        ["Cheesecake slice", "Creamy baked cheesecake, sample serving.", 17],
        ["Macaron box", "Four assorted demonstration macarons.", 20],
      ]],
      ["Drinks", [
        ["Flat white", "Espresso with steamed milk.", 14],
        ["Black tea", "A pot of classic black tea.", 10],
      ]],
    ]),
    cafe: menu("cafe", [
      ["Starters", [
        ["Granola yoghurt cup", "Yoghurt, granola and seasonal fruit.", 16],
        ["Avocado toast", "Toast with avocado and herbs.", 24],
      ]],
      ["Main dishes", [
        ["Tomato focaccia sandwich", "Focaccia with tomato, greens and cheese.", 27],
        ["Pancakes with fruit", "Fluffy pancakes with seasonal fruit.", 29],
        ["Roasted vegetable quiche", "Savory quiche with a side salad.", 28],
      ]],
      ["Side dishes", [
        ["Side salad", "Leafy greens with a light dressing.", 12],
      ]],
      ["Desserts", [
        ["Carrot cake", "A slice of spiced carrot cake.", 18],
        ["Cinnamon roll", "Soft roll with cinnamon glaze.", 14],
      ]],
      ["Drinks", [
        ["Cappuccino", "Espresso with steamed milk foam.", 15],
        ["Iced latte", "Chilled espresso with milk.", 17],
      ]],
    ]),
    polish: menu("polish", [
      ["Starters", [
        ["Żurek soup", "Sour rye soup with a sample garnish.", 19],
        ["Tomato soup", "Polish-style tomato soup.", 12],
      ]],
      ["Main dishes", [
        ["Pierogi ruskie", "Potato and cheese dumplings with onion.", 24],
        ["Pork schnitzel", "Breaded cutlet with potatoes and salad.", 39],
        ["Potato pancakes", "Crisp pancakes with a sample topping.", 26],
      ]],
      ["Side dishes", [
        ["Cabbage salad", "Shredded cabbage with a light dressing.", 8],
      ]],
      ["Desserts", [
        ["Apple cake", "A slice of traditional-style apple cake.", 18],
        ["Poppy seed cake", "A slice of poppy seed cake.", 17],
      ]],
      ["Drinks", [
        ["Fruit compote", "Chilled fruit drink.", 7],
        ["Black tea", "A cup of hot black tea.", 7],
      ]],
    ]),
    turkish: menu("turkish", [
      ["Starters", [
        ["Lentil soup", "Red lentils with a mild spice blend.", 12],
        ["Hummus and flatbread", "Hummus served with warm flatbread.", 15],
      ]],
      ["Main dishes", [
        ["Chicken döner wrap", "Chicken, salad and sauce in flatbread.", 24],
        ["Beef kebab plate", "Grilled beef with salad and flatbread.", 32],
        ["Falafel wrap", "Falafel, salad and tahini-style sauce.", 22],
      ]],
      ["Side dishes", [
        ["French fries", "A portion of crisp fries.", 10],
      ]],
      ["Desserts", [
        ["Baklava", "Layered pastry with nuts and syrup.", 12],
        ["Rice pudding", "A small serving of baked rice pudding.", 13],
      ]],
      ["Drinks", [
        ["Ayran", "Chilled yoghurt drink.", 6],
        ["Turkish tea", "A small glass of black tea.", 7],
      ]],
    ]),
    italian: menu("italian", [
      ["Starters", [
        ["Bruschetta", "Toasted bread with tomato and basil.", 18],
        ["Caprese salad", "Tomato, mozzarella and basil.", 23],
      ]],
      ["Main dishes", [
        ["Margherita pizza", "Tomato, mozzarella and basil.", 32],
        ["Penne pomodoro", "Penne with a tomato and herb sauce.", 29],
        ["Mushroom risotto", "Creamy rice with mushrooms.", 36],
      ]],
      ["Side dishes", [
        ["Garlic bread", "Oven-baked bread with garlic butter.", 14],
      ]],
      ["Desserts", [
        ["Tiramisu", "Coffee-soaked layers with mascarpone cream.", 19],
        ["Panna cotta", "Vanilla cream dessert with fruit sauce.", 18],
      ]],
      ["Drinks", [
        ["Espresso", "A single shot of espresso.", 9],
        ["Lemon soda", "Sparkling lemon drink.", 12],
      ]],
    ]),
    indian: menu("indian", [
      ["Starters", [
        ["Vegetable samosa", "Crisp pastry filled with spiced vegetables.", 14],
        ["Lentil soup", "A warming spiced lentil soup.", 16],
      ]],
      ["Main dishes", [
        ["Butter chicken", "Chicken in a mild tomato cream sauce.", 34],
        ["Chana masala", "Chickpeas in a tomato and spice sauce.", 28],
        ["Palak paneer", "Paneer with spinach and mild spices.", 32],
      ]],
      ["Side dishes", [
        ["Garlic naan", "Soft flatbread with garlic.", 10],
      ]],
      ["Desserts", [
        ["Gulab jamun", "Two milk-solid dumplings in syrup.", 14],
        ["Mango kulfi", "A small portion of mango ice cream.", 13],
      ]],
      ["Drinks", [
        ["Mango lassi", "Yoghurt drink with mango.", 14],
        ["Masala chai", "Tea brewed with milk and spices.", 10],
      ]],
    ]),
    asian: menu("asian", [
      ["Starters", [
        ["Edamame", "Steamed soybeans with a light seasoning.", 15],
        ["Vegetable spring rolls", "Crisp rolls with vegetables.", 18],
      ]],
      ["Main dishes", [
        ["Chicken ramen", "Noodles in a sample chicken broth.", 36],
        ["Vegetable pad thai", "Rice noodles with vegetables and sauce.", 32],
        ["Tofu rice bowl", "Rice, tofu and seasonal vegetables.", 29],
      ]],
      ["Side dishes", [
        ["Steamed rice", "A small bowl of steamed rice.", 8],
      ]],
      ["Desserts", [
        ["Mochi selection", "Two assorted demonstration mochi.", 16],
        ["Mango sticky rice", "Rice with mango and coconut.", 20],
      ]],
      ["Drinks", [
        ["Jasmine tea", "A pot of jasmine tea.", 10],
        ["Yuzu lemonade", "Chilled citrus lemonade.", 14],
      ]],
    ]),
    african: menu("african", [
      ["Starters", [
        ["Spiced lentil soup", "Lentils simmered with warm spices.", 18],
        ["Samosa bites", "Crisp pastry with a vegetable filling.", 16],
      ]],
      ["Main dishes", [
        ["Jollof rice bowl", "Tomato rice with vegetables.", 31],
        ["Peanut stew", "A sample peanut and vegetable stew with rice.", 34],
        ["Grilled chicken plate", "Seasoned chicken with rice and greens.", 39],
      ]],
      ["Side dishes", [
        ["Plantain", "A side of fried sweet plantain.", 15],
      ]],
      ["Desserts", [
        ["Coconut cake", "A slice of coconut cake.", 17],
        ["Fried dough bites", "Small sweet dough bites.", 14],
      ]],
      ["Drinks", [
        ["Ginger juice", "Chilled ginger and citrus drink.", 13],
        ["Hibiscus tea", "A chilled hibiscus infusion.", 12],
      ]],
    ]),
    fastFood: menu("fastFood", [
      ["Starters", [
        ["Onion rings", "A small portion of crisp onion rings.", 13],
        ["Chicken bites", "Breaded chicken bites with dip.", 19],
      ]],
      ["Main dishes", [
        ["Classic cheeseburger", "Beef patty, cheese, salad and sauce.", 31],
        ["Crispy chicken wrap", "Chicken, greens and sauce in a tortilla.", 26],
        ["Veggie burger", "Vegetable patty with salad and sauce.", 28],
      ]],
      ["Side dishes", [
        ["French fries", "A portion of crisp fries.", 10],
      ]],
      ["Desserts", [
        ["Chocolate brownie", "A small chocolate brownie.", 13],
        ["Vanilla ice cream", "A scoop of vanilla ice cream.", 9],
      ]],
      ["Drinks", [
        ["Lemon soda", "Chilled sparkling lemon drink.", 9],
        ["Still water", "Bottled still water.", 6],
      ]],
    ]),
    vegetarian: menu("vegetarian", [
      ["Starters", [
        ["Hummus with vegetables", "Hummus served with fresh vegetables.", 18],
        ["Roasted tomato soup", "A warm tomato soup with herbs.", 16],
      ]],
      ["Main dishes", [
        ["Lentil curry bowl", "Lentils in a gently spiced sauce.", 27],
        ["Grilled halloumi plate", "Halloumi with grains and salad.", 31],
        ["Vegetable pasta", "Pasta with seasonal vegetables.", 28],
      ]],
      ["Side dishes", [
        ["Couscous salad", "Couscous with herbs and vegetables.", 12],
      ]],
      ["Desserts", [
        ["Carrot cake", "A slice of spiced carrot cake.", 16],
        ["Fruit sorbet", "A scoop of seasonal fruit sorbet.", 12],
      ]],
      ["Drinks", [
        ["Fresh lemonade", "Chilled citrus drink.", 12],
        ["Herbal tea", "A hot herbal infusion.", 8],
      ]],
    ]),
    generic: menu("generic", [
      ["Starters", [
        ["Soup of the day", "A warm soup from this sample menu.", 14],
        ["Garden salad", "Leafy greens with a sample dressing.", 17],
      ]],
      ["Main dishes", [
        ["Chicken plate", "Chicken with potatoes and vegetables.", 31],
        ["Tomato pasta", "Pasta with a slow-cooked tomato-style sauce.", 27],
        ["Grilled vegetable bowl", "Grains with grilled vegetables.", 28],
      ]],
      ["Side dishes", [
        ["Roasted potatoes", "A portion of herb potatoes.", 9],
      ]],
      ["Desserts", [
        ["Chocolate cake", "A slice of chocolate cake.", 16],
        ["Apple tart", "A slice of baked apple tart.", 15],
      ]],
      ["Drinks", [
        ["Lemonade", "A chilled citrus drink.", 10],
        ["Tea", "A cup of hot tea.", 7],
      ]],
    ]),
  };

  const PROTOTYPE_MODE = true;

  // Edit CATEGORY_OFFERS and TEMPLATES to manage prototype discounts and recommendations.
  // Add confirmed category discounts in VERIFIED_OFFERS; named records can override them.
  const CATEGORY_OFFERS = {
    cafe: [
      [
        "Enjoy 10% off with a valid student ID.",
        "Coffee and pastry combination for only 25 PLN.",
      ],
      [
        "Get a free coffee with selected breakfast meals.",
        "Enjoy special discounts on weekday brunches.",
      ],
    ],
    polish: [
      [
        "Enjoy a traditional student lunch for only 19 PLN.",
        "Get 10% off selected meals with your student ID.",
      ],
      ["Save more with discounted lunch combinations."],
    ],
    african: [
      [
        "Enjoy 15% off selected meals with your student ID.",
        "Special discounts for group dining.",
      ],
      [
        "Enjoy affordable African lunch combinations.",
        "Get a free drink with selected traditional meals.",
      ],
    ],
    indian: [
      [
        "Enjoy 10% off selected student meals.",
        "Affordable curry and rice lunch combinations.",
      ],
      [
        "Get free naan with selected main dishes.",
        "Special discounts for group dining.",
      ],
    ],
    turkish: [
      [
        "Enjoy a student kebab combination for 25 PLN.",
        "Get a free drink with selected kebab meals.",
      ],
      [
        "Save 10% with your student ID.",
        "Special discounts on selected takeaway meals.",
      ],
    ],
    asian: [
      [
        "Enjoy 15% off selected student lunch meals.",
        "Affordable rice and noodle meal combinations.",
      ],
      [
        "Get free spring rolls with selected meals.",
        "Enjoy discounted weekday lunch specials.",
      ],
    ],
    italian: [
      ["Enjoy 15% off selected pizzas with your student ID."],
      [
        "Buy two pizzas and enjoy a complimentary drink.",
        "Affordable student pasta combinations.",
      ],
    ],
    fastFood: [
      [
        "Enjoy student meal combinations under 25 PLN.",
        "Get free fries with selected burgers.",
      ],
      [
        "Save 15% on selected takeaway orders.",
        "Enjoy exclusive student meal deals.",
      ],
    ],
    pastry: [
      [
        "Enjoy 15% off selected desserts with your student ID.",
        "Coffee and cake combinations at affordable prices.",
      ],
      [
        "Buy two pastries and get a complimentary coffee.",
        "Enjoy special weekday dessert discounts.",
      ],
    ],
    vegetarian: [
      [
        "Enjoy 10% off selected plant-based meals.",
        "Affordable student lunch combinations.",
      ],
      [
        "Get a free smoothie with selected meals.",
        "Enjoy special weekday student discounts.",
      ],
    ],
    generic: [
      ["10% discount with a student ID"],
      ["Student lunch set for 25 PLN"],
    ],
  };

  const VERIFIED_OFFERS = {};

  const TEMPLATES = {
    pastry: {
      category: "Pastry shop",
      hours: ["8:00–20:00", "9:00–19:00"],
      price: ["15–35 PLN", "18–40 PLN"],
      offers: CATEGORY_OFFERS.pastry,
      recommendations: [
        [
          CATEGORY_OFFERS.pastry[0][0],
          "Reward yourself with something sweet after exams.",
          CATEGORY_OFFERS.pastry[0][1],
        ],
        [
          CATEGORY_OFFERS.pastry[1][0],
          "Perfect for celebrating small wins with friends.",
          CATEGORY_OFFERS.pastry[1][1],
        ],
      ],
    },
    cafe: {
      category: "Coffee shop",
      hours: ["7:30–19:30", "8:00–20:00"],
      price: ["20–40 PLN", "18–38 PLN"],
      offers: CATEGORY_OFFERS.cafe,
      recommendations: [
        [
          CATEGORY_OFFERS.cafe[0][0],
          "A cozy atmosphere for studying and assignments.",
          CATEGORY_OFFERS.cafe[0][1],
        ],
        [
          CATEGORY_OFFERS.cafe[1][0],
          "Perfect for meeting friends after lectures.",
          CATEGORY_OFFERS.cafe[1][1],
        ],
      ],
    },
    polish: {
      category: "Polish restaurant",
      hours: ["11:00–22:00", "12:00–21:00"],
      price: ["18–45 PLN", "20–48 PLN"],
      offers: CATEGORY_OFFERS.polish,
      recommendations: [
        [
          CATEGORY_OFFERS.polish[0][0],
          "Experience authentic Polish cuisine.",
          CATEGORY_OFFERS.polish[0][1],
        ],
        [
          "Generous portions at student-friendly prices.",
          CATEGORY_OFFERS.polish[1][0],
          "Perfect for exploring traditional Polish dishes.",
        ],
      ],
    },
    turkish: {
      category: "Turkish restaurant",
      hours: ["11:00–23:00", "12:00–00:00"],
      price: ["20–40 PLN", "22–45 PLN"],
      offers: CATEGORY_OFFERS.turkish,
      recommendations: [
        [
          CATEGORY_OFFERS.turkish[0][0],
          CATEGORY_OFFERS.turkish[0][1],
          "Perfect for a quick lunch between lectures.",
        ],
        [
          CATEGORY_OFFERS.turkish[1][0],
          "Enjoy generous portions at affordable prices.",
          CATEGORY_OFFERS.turkish[1][1],
        ],
      ],
    },
    italian: {
      category: "Italian restaurant",
      hours: ["11:00–22:00", "12:00–23:00"],
      price: ["25–50 PLN", "28–55 PLN"],
      offers: CATEGORY_OFFERS.italian,
      recommendations: [
        [
          CATEGORY_OFFERS.italian[0][0],
          "Share a delicious pizza and split the cost with friends.",
          "Perfect for casual dates and group dinners.",
        ],
        [
          CATEGORY_OFFERS.italian[1][0],
          CATEGORY_OFFERS.italian[1][1],
          "Special discounts for group celebrations.",
        ],
      ],
    },
    indian: {
      category: "Indian restaurant",
      hours: ["12:00–22:00", "11:30–22:30"],
      price: ["25–50 PLN", "28–55 PLN"],
      offers: CATEGORY_OFFERS.indian,
      recommendations: [
        [
          CATEGORY_OFFERS.indian[0][0],
          "Discover rich spices and authentic Indian flavors.",
          CATEGORY_OFFERS.indian[0][1],
        ],
        [
          CATEGORY_OFFERS.indian[1][0],
          CATEGORY_OFFERS.indian[1][1],
          "Explore delicious vegetarian meal options.",
        ],
      ],
    },
    asian: {
      category: "Asian restaurant",
      hours: ["11:30–22:00", "12:00–22:30"],
      price: ["22–45 PLN", "25–50 PLN"],
      offers: CATEGORY_OFFERS.asian,
      recommendations: [
        [
          CATEGORY_OFFERS.asian[0][0],
          "Discover exciting flavors from across Asia.",
          CATEGORY_OFFERS.asian[0][1],
        ],
        [
          CATEGORY_OFFERS.asian[1][0],
          "Perfect for food adventures with classmates.",
          CATEGORY_OFFERS.asian[1][1],
        ],
      ],
    },
    african: {
      category: "African restaurant",
      hours: ["12:00–22:00", "13:00–22:00"],
      price: ["25–50 PLN", "28–55 PLN"],
      offers: CATEGORY_OFFERS.african,
      recommendations: [
        [
          CATEGORY_OFFERS.african[0][0],
          "Experience authentic African flavors away from home.",
          CATEGORY_OFFERS.african[0][1],
        ],
        [
          CATEGORY_OFFERS.african[1][0],
          CATEGORY_OFFERS.african[1][1],
          "Perfect for sharing familiar meals with friends.",
        ],
      ],
    },
    fastFood: {
      category: "Fast food",
      hours: ["10:00–23:00", "11:00–00:00"],
      price: ["15–35 PLN", "18–38 PLN"],
      offers: CATEGORY_OFFERS.fastFood,
      recommendations: [
        [
          CATEGORY_OFFERS.fastFood[0][0],
          CATEGORY_OFFERS.fastFood[0][1],
          "Quick meals that fit your university schedule.",
        ],
        [
          CATEGORY_OFFERS.fastFood[1][0],
          CATEGORY_OFFERS.fastFood[1][1],
          "Perfect for a quick bite after lectures.",
        ],
      ],
    },
    vegetarian: {
      category: "Vegetarian restaurant",
      hours: ["11:00–21:00", "12:00–22:00"],
      price: ["20–40 PLN", "22–45 PLN"],
      offers: CATEGORY_OFFERS.vegetarian,
      recommendations: [
        [
          CATEGORY_OFFERS.vegetarian[0][0],
          "Discover creative and delicious vegetarian dishes.",
          CATEGORY_OFFERS.vegetarian[0][1],
        ],
        [
          CATEGORY_OFFERS.vegetarian[1][0],
          CATEGORY_OFFERS.vegetarian[1][1],
          "Explore exciting alternatives to everyday fast food.",
        ],
      ],
    },
    generic: {
      category: "Restaurant",
      hours: ["11:00–22:00", "12:00–22:00"],
      price: ["20–45 PLN", "22–48 PLN"],
      offers: CATEGORY_OFFERS.generic,
      recommendations: [
        ["Sample menu choices for lunch or dinner.", "A casual place to meet friends.", "Several price points in the demo menu."],
        ["A relaxed meal after lectures.", "Try the sample dishes shown in the menu.", "Suitable for a study break with classmates."],
      ],
    },
  };

  // Add restaurant-specific recommendation or offer overrides here.
  const NAMED = [
    {
      match: ["dessert boutique", "cukiernia premium"],
      cuisine: "pastry",
      category: "Pastry shop",
      route: {
        walkingMinutes: 8,
        walkingDistanceMeters: 600,
        transit: { kind: "direct", mode: "bus", lines: ["115"], durationMinutes: 9 },
      },
      hours: "8:00–20:00",
      price: "15–35 PLN",
      offer: "10% discount with a student ID",
      recommendations: [
        "Premium desserts and fresh pastries.",
        "Great place to study or meet friends.",
        "Convenient takeaway and delivery options.",
      ],
    },
    {
      match: ["poko bakery", "poko bakery cafe", "poko bakery & cafe"],
      cuisine: "cafe",
      category: "Coffee shop",
      route: {
        walkingMinutes: 12,
        walkingDistanceMeters: 900,
        transit: { kind: "direct", mode: "bus", lines: ["145"], durationMinutes: 14 },
      },
      hours: "7:30–19:30",
      price: "20–40 PLN",
      offers: CATEGORY_OFFERS.cafe,
      recommendations: [
        [
          CATEGORY_OFFERS.cafe[0][0],
          "A cozy atmosphere for studying and assignments.",
          CATEGORY_OFFERS.cafe[0][1],
        ],
        [
          CATEGORY_OFFERS.cafe[1][0],
          "Perfect for meeting friends after lectures.",
          CATEGORY_OFFERS.cafe[1][1],
        ],
      ],
    },
    {
      match: ["tortownia na bema"],
      cuisine: "pastry",
      category: "Pastry shop",
      route: {
        walkingMinutes: 18,
        walkingDistanceMeters: 1400,
        transit: { kind: "transfer", mode: "bus", lines: ["115", "128"], durationMinutes: 22 },
      },
      hours: "9:00–21:00",
      price: "20–45 PLN",
      offer: "15% discount on all desserts",
      recommendations: [
        "Wide selection of cakes and pastries.",
        "Perfect for a sweet break after lectures.",
        "Suitable for meeting friends.",
      ],
    },
  ];

  function normalize(value) {
    return String(value || "")
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
  }

  function hash(value) {
    const text = normalize(value);
    let result = 0;
    for (let index = 0; index < text.length; index += 1) {
      result = (result * 31 + text.charCodeAt(index)) >>> 0;
    }
    return result;
  }

  function inferCuisine(place) {
    const text = normalize([
      place.displayName,
      place.primaryType,
      place.primaryTypeDisplayName,
      ...(Array.isArray(place.types) ? place.types : []),
    ].join(" "));
    if (/dessert|pastry|cake|cukiernia|tortownia/.test(text)) return "pastry";
    if (/cafe|coffee|bakery|brunch/.test(text)) return "cafe";
    if (/polish|pierogi|milk bar|bar mleczny|zurek/.test(text)) return "polish";
    if (/turkish|kebab|doner|shawarma/.test(text)) return "turkish";
    if (/italian|pizza|pizzeria|pasta|trattoria/.test(text)) return "italian";
    if (/indian|curry|tandoori/.test(text)) return "indian";
    if (/african|ethiopian|ghanaian|moroccan|nigerian/.test(text)) return "african";
    if (/asian|sushi|ramen|wok|japanese|korean|chinese|thai|vietnamese|pho/.test(text)) return "asian";
    if (/vegetarian|vegan|plant based/.test(text)) return "vegetarian";
    if (/burger|hamburger|fast food|fastfood|takeaway/.test(text)) return "fastFood";
    return "generic";
  }

  function copyMenu(menuData) {
    return menuData.map((category) => ({
      category: category.category,
      items: category.items.map((item) => ({ ...item })),
    }));
  }

  function makeDetails(place, cuisine, values, variant) {
    const template = TEMPLATES[cuisine] || TEMPLATES.generic;
    const route = values.route || ROUTE_PROFILES[hash(place.displayName) % ROUTE_PROFILES.length];
    const hoursLabel = values.hours || template.hours[variant % template.hours.length];
    const hoursMatch = hoursLabel.match(/(\d{1,2}):(\d{2})[–-](\d{1,2}):(\d{2})/);
    const offerVariants = Array.isArray(values.offers)
      ? values.offers
      : values.offer
        ? [[values.offer]]
        : template.offers;
    const prototypeOffers = offerVariants[variant % offerVariants.length] || [];
    const verifiedOffers = Array.isArray(values.verifiedOffers)
      ? values.verifiedOffers
      : Array.isArray(VERIFIED_OFFERS[cuisine])
        ? VERIFIED_OFFERS[cuisine]
        : [];
    const prototypeOfferTexts = new Set(
      offerVariants.reduce(
        (all, offerGroup) => all.concat(Array.isArray(offerGroup) ? offerGroup : []),
        [],
      ),
    );
    const recommendationData = values.recommendations || template.recommendations;
    const recommendationGroups = Array.isArray(recommendationData[0])
      ? recommendationData
      : [recommendationData];
    const selectedGroupIndex = variant % recommendationGroups.length;
    const isEligibleRecommendation = (recommendation) =>
      PROTOTYPE_MODE ||
      !prototypeOfferTexts.has(recommendation) ||
      verifiedOffers.includes(recommendation);
    const recommendations = recommendationGroups[selectedGroupIndex]
      .filter(isEligibleRecommendation)
      .slice(0, 3);
    if (!PROTOTYPE_MODE && recommendations.length < 3) {
      for (
        let offset = 1;
        offset < recommendationGroups.length && recommendations.length < 3;
        offset += 1
      ) {
        const group =
          recommendationGroups[
            (selectedGroupIndex + offset) % recommendationGroups.length
          ];
        group.forEach((recommendation) => {
          if (
            recommendations.length < 3 &&
            isEligibleRecommendation(recommendation) &&
            !recommendations.includes(recommendation)
          ) {
            recommendations.push(recommendation);
          }
        });
      }
    }
    const visibleOffers = PROTOTYPE_MODE ? prototypeOffers : verifiedOffers;
    return {
      category: values.category || template.category,
      cuisine,
      transport: {
        ...route,
        priority:
          route.walkingDistanceMeters <= 1000 ? "walking" : "transit",
        isDemo: true,
      },
      openingHours: {
        label: hoursLabel,
        openMinutes: hoursMatch
          ? Number(hoursMatch[1]) * 60 + Number(hoursMatch[2])
          : null,
        closeMinutes: hoursMatch
          ? Number(hoursMatch[3]) * 60 + Number(hoursMatch[4])
          : null,
      },
      averagePrice: values.price || template.price[variant % template.price.length],
      offers: visibleOffers,
      offer: visibleOffers.join(" · "),
      recommendations,
      menu: copyMenu(MENUS[cuisine] || MENUS.generic),
      imageFallback: IMAGES[cuisine] || IMAGES.generic,
      isPrototypeMode: PROTOTYPE_MODE,
      isDemo: true,
    };
  }

  function getDetails(place) {
    if (!place) return null;
    const name = String(place.displayName || "Restaurant");
    const normalized = normalize(name);
    const named = NAMED.find((record) =>
      record.match.some((alias) => normalized.includes(normalize(alias))),
    );
    if (named) {
      const variant = hash(name) % 2;
      return makeDetails(place, named.cuisine, named, variant);
    }

    const cuisine = inferCuisine(place);
    return makeDetails(place, cuisine, {}, hash(name) % 2);
  }

  global.NaviRestaurantCardDemoData = Object.freeze({ getDetails });
})(window);
