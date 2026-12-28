// src/data/seededRecipes.js
// Curated starter cache of authentic multi-cuisine recipes (Indian/Kerala, Arabic, Western,
// Italian, Asian, Mexican, breakfast, snacks, desserts) so most users get instant, $0 recipes
// with zero AI call. Any dish NOT in this starter cache is generated via free Gemini/Groq AI
// on the backend and cached for everyone.

export const SEEDED_RECIPES = [
  {
    aliases: ["sadya", "kerala sadya", "onam sadya"],
    dishName: "Sadya",
    cuisine: "Kerala / South Indian",
    prepTime: "45 mins",
    cookTime: "60 mins",
    servings: 2,
    difficulty: "Hard",
    caloriesApprox: 680,
    ingredients: [
      { name: "Kerala Matta rice", quantity: "1", unit: "cup" },
      { name: "Toor dal (Parippu)", quantity: "0.5", unit: "cup" },
      { name: "Mixed vegetables (carrot, beans, drumstick, yam)", quantity: "2", unit: "cups" },
      { name: "Fresh grated coconut", quantity: "1", unit: "cup" },
      { name: "Thick curd / yogurt", quantity: "0.5", unit: "cup" },
      { name: "Coconut oil", quantity: "2", unit: "tbsp" },
      { name: "Curry leaves", quantity: "2", unit: "sprigs" },
      { name: "Mustard seeds", quantity: "1", unit: "tsp" },
      { name: "Green chillies", quantity: "3", unit: "pieces" },
      { name: "Jaggery & vermicelli (for payasam)", quantity: "0.5", unit: "cup" },
    ],
    steps: [
      "Rinse and cook Kerala Matta rice in plenty of water until tender; drain and keep warm.",
      "Simmer toor dal with turmeric and salt until soft; blend with cumin-coconut paste and top with ghee for Parippu.",
      "Steam mixed vegetables with turmeric, fold in coarsely ground coconut-cumin-green chilli paste, curd, and raw coconut oil for Avial.",
      "Cook tamarind-dal Sambar with shallots and sambar powder; finish with mustard seed and curry leaf tadka.",
      "Simmer roasted vermicelli in milk with melted jaggery and cardamom for a quick payasam.",
      "Arrange rice, parippu, sambar, avial, pickle, papadam, and payasam on a banana leaf and serve.",
    ],
  },
  {
    aliases: ["dosa", "masala dosa", "plain dosa"],
    dishName: "Dosa",
    cuisine: "South Indian",
    prepTime: "20 mins (+ overnight ferment)",
    cookTime: "15 mins",
    servings: 2,
    difficulty: "Medium",
    caloriesApprox: 290,
    ingredients: [
      { name: "Parboiled rice (idli rice)", quantity: "1.5", unit: "cups" },
      { name: "Urad dal (split black gram)", quantity: "0.5", unit: "cup" },
      { name: "Fenugreek seeds (methi)", quantity: "0.5", unit: "tsp" },
      { name: "Salt", quantity: "0.75", unit: "tsp" },
      { name: "Ghee or sesame oil", quantity: "2", unit: "tbsp" },
      { name: "Fresh coconut chutney & sambar", quantity: "0.5", unit: "cup" },
    ],
    steps: [
      "Soak rice, urad dal, and fenugreek seeds separately for 4–5 hours.",
      "Grind urad dal until fluffy and rice until smooth; combine with salt and ferment overnight (8 hours).",
      "Heat a cast-iron tawa over medium-high heat and lightly grease with oil.",
      "Pour a ladle of batter in the center and swirl outward into a thin crisp crepe.",
      "Drizzle ghee around the edges, cook until golden brown underneath, fold, and serve hot with coconut chutney and sambar.",
    ],
  },
  {
    aliases: ["chicken biryani", "biryani", "hyderabadi biryani", "malabar biryani"],
    dishName: "Chicken Biryani",
    cuisine: "Indian",
    prepTime: "30 mins",
    cookTime: "45 mins",
    servings: 2,
    difficulty: "Medium",
    caloriesApprox: 620,
    ingredients: [
      { name: "Chicken thighs (bone-in)", quantity: "400", unit: "g" },
      { name: "Aged Basmati rice", quantity: "1.5", unit: "cups" },
      { name: "Plain yogurt", quantity: "0.5", unit: "cup" },
      { name: "Large onions (thinly sliced)", quantity: "2", unit: "pieces" },
      { name: "Ginger-garlic paste", quantity: "1.5", unit: "tbsp" },
      { name: "Biryani masala powder", quantity: "1.5", unit: "tbsp" },
      { name: "Fresh mint & coriander leaves", quantity: "0.5", unit: "cup" },
      { name: "Ghee", quantity: "2", unit: "tbsp" },
      { name: "Saffron soaked in warm milk", quantity: "3", unit: "tbsp" },
    ],
    steps: [
      "Marinate chicken with yogurt, ginger-garlic paste, biryani masala, half the fried onions, mint, and salt for 25 minutes.",
      "Fry sliced onions in ghee until deep golden brown; set half aside for layering.",
      "Cook soaked basmati rice with whole cardamom and cloves in salted boiling water until 70% done; drain.",
      "Cook marinated chicken in a heavy pot for 12 minutes until partially tender.",
      "Layer parboiled rice over chicken, drizzle saffron milk, remaining fried onions, herbs, and ghee.",
      "Cover tightly and steam on very low heat (dum) for 20 minutes; fluff gently and serve with raita.",
    ],
  },
  {
    aliases: ["pasta", "tomato pasta", "spaghetti", "penne pasta", "italian pasta"],
    dishName: "Pasta",
    cuisine: "Italian",
    prepTime: "10 mins",
    cookTime: "20 mins",
    servings: 2,
    difficulty: "Easy",
    caloriesApprox: 470,
    ingredients: [
      { name: "Penne or spaghetti pasta", quantity: "200", unit: "g" },
      { name: "Ripe tomatoes or crushed San Marzano tomatoes", quantity: "400", unit: "g" },
      { name: "Garlic cloves (minced)", quantity: "3", unit: "cloves" },
      { name: "Extra virgin olive oil", quantity: "2", unit: "tbsp" },
      { name: "Fresh basil leaves", quantity: "8", unit: "leaves" },
      { name: "Grated Parmesan cheese", quantity: "0.25", unit: "cup" },
      { name: "Red chilli flakes", quantity: "0.25", unit: "tsp" },
      { name: "Black pepper & sea salt", quantity: "1", unit: "tsp" },
    ],
    steps: [
      "Bring a large pot of salted water to a boil and cook pasta until al dente; reserve 0.5 cup pasta water.",
      "Warm olive oil in a skillet over medium heat and gently sauté minced garlic and chilli flakes until fragrant.",
      "Pour in crushed tomatoes, season with salt and pepper, and simmer for 12 minutes until thickened.",
      "Toss drained pasta directly into the sauce with a splash of reserved pasta water to gloss the sauce.",
      "Tear in fresh basil, finish with grated Parmesan, and serve immediately.",
    ],
  },
  {
    aliases: ["chicken shawarma", "shawarma", "shawarma wrap"],
    dishName: "Chicken Shawarma",
    cuisine: "Arabic / Middle Eastern",
    prepTime: "20 mins",
    cookTime: "15 mins",
    servings: 2,
    difficulty: "Easy",
    caloriesApprox: 510,
    ingredients: [
      { name: "Boneless chicken thighs (sliced thin)", quantity: "350", unit: "g" },
      { name: "Greek yogurt", quantity: "2", unit: "tbsp" },
      { name: "Lemon juice", quantity: "2", unit: "tbsp" },
      { name: "Shawarma spice blend (cumin, coriander, paprika, turmeric, cinnamon)", quantity: "1.5", unit: "tbsp" },
      { name: "Garlic cloves (crushed)", quantity: "3", unit: "cloves" },
      { name: "Arabic khubz / pita flatbread", quantity: "2", unit: "pieces" },
      { name: "Toum (garlic sauce)", quantity: "3", unit: "tbsp" },
      { name: "Pickled cucumbers & sliced tomatoes", quantity: "0.5", unit: "cup" },
    ],
    steps: [
      "Toss sliced chicken with yogurt, lemon juice, olive oil, crushed garlic, shawarma spices, and salt; marinate 20 minutes.",
      "Heat a cast-iron skillet over high heat and sear chicken in a single layer until charred on edges and juicy inside (7–8 mins).",
      "Warm Arabic flatbreads briefly on the pan for pliability.",
      "Spread toum garlic sauce down the center of each flatbread, pile on spiced chicken, pickles, and tomato.",
      "Roll tightly, toast seam-side down for 1 minute until crisp, slice diagonally, and serve.",
    ],
  },
  {
    aliases: ["ramen", "chicken ramen", "japanese ramen"],
    dishName: "Ramen",
    cuisine: "Japanese",
    prepTime: "15 mins",
    cookTime: "25 mins",
    servings: 2,
    difficulty: "Medium",
    caloriesApprox: 490,
    ingredients: [
      { name: "Fresh ramen noodles", quantity: "2", unit: "bundles" },
      { name: "Chicken or vegetable broth", quantity: "4", unit: "cups" },
      { name: "Soy sauce (shoyu)", quantity: "2", unit: "tbsp" },
      { name: "White miso paste", quantity: "1", unit: "tbsp" },
      { name: "Fresh ginger & garlic (grated)", quantity: "1", unit: "tbsp" },
      { name: "Soft-boiled eggs (halved)", quantity: "2", unit: "pieces" },
      { name: "Green onions (sliced) & nori sheets", quantity: "2", unit: "stalks" },
      { name: "Sesame oil", quantity: "1", unit: "tsp" },
    ],
    steps: [
      "Boil eggs gently for 6.5 minutes, plunge into ice water, peel, and halve.",
      "Sauté ginger and garlic in sesame oil in a pot for 1 minute until aromatic.",
      "Pour in broth, soy sauce, and whisk in miso paste; simmer gently for 15 minutes (do not boil furiously).",
      "Cook ramen noodles in a separate pot per package timing (2–3 minutes); drain well.",
      "Divide noodles between two warm bowls, ladle steaming broth over top, and garnish with jammy eggs, scallions, and nori.",
    ],
  },
  {
    aliases: ["falafel wrap", "falafel", "falafel sandwich"],
    dishName: "Falafel Wrap",
    cuisine: "Middle Eastern",
    prepTime: "20 mins",
    cookTime: "15 mins",
    servings: 2,
    difficulty: "Medium",
    caloriesApprox: 440,
    ingredients: [
      { name: "Dried chickpeas (soaked overnight)", quantity: "1", unit: "cup" },
      { name: "Fresh parsley & cilantro", quantity: "0.75", unit: "cup" },
      { name: "Small onion & garlic cloves", quantity: "3", unit: "cloves" },
      { name: "Ground cumin & coriander", quantity: "1.5", unit: "tsp" },
      { name: "Baking powder", quantity: "0.5", unit: "tsp" },
      { name: "Tahini sauce with lemon", quantity: "3", unit: "tbsp" },
      { name: "Pita or lavash wraps", quantity: "2", unit: "pieces" },
      { name: "Crisp lettuce, tomato & pickled turnips", quantity: "1", unit: "cup" },
    ],
    steps: [
      "Drain soaked uncooked chickpeas well and pulse in a food processor with herbs, onion, garlic, cumin, coriander, and salt until coarse.",
      "Fold in baking powder, chill mixture 15 minutes, then shape into compact patties.",
      "Pan-fry or air-fry falafel at 190°C until deeply golden and crisp outside (4–5 mins per side).",
      "Warm pita wraps, drizzle lemon-tahini sauce, add shredded lettuce, tomato, and pickled turnips.",
      "Nestle warm falafel patties inside, roll snugly, and serve right away.",
    ],
  },
  {
    aliases: ["butter chicken", "murgh makhani"],
    dishName: "Butter Chicken",
    cuisine: "North Indian",
    prepTime: "25 mins",
    cookTime: "30 mins",
    servings: 2,
    difficulty: "Medium",
    caloriesApprox: 580,
    ingredients: [
      { name: "Boneless chicken breast or thighs (cubed)", quantity: "350", unit: "g" },
      { name: "Tomato puree", quantity: "1.25", unit: "cups" },
      { name: "Unsalted butter", quantity: "2.5", unit: "tbsp" },
      { name: "Heavy cream", quantity: "0.33", unit: "cup" },
      { name: "Yogurt (for marinade)", quantity: "3", unit: "tbsp" },
      { name: "Ginger-garlic paste", quantity: "1.5", unit: "tbsp" },
      { name: "Kashmiri red chilli powder & garam masala", quantity: "1.5", unit: "tsp" },
      { name: "Dried fenugreek leaves (kasuri methi)", quantity: "1", unit: "tsp" },
      { name: "Raw cashews (soaked & blended)", quantity: "10", unit: "pieces" },
    ],
    steps: [
      "Marinate cubed chicken in yogurt, ginger-garlic paste, chilli powder, and salt for 20 minutes.",
      "Sear marinated chicken in a hot skillet with 0.5 tbsp butter until lightly charred; set aside.",
      "Melt remaining butter, cook ginger-garlic paste, then simmer tomato puree with blended cashews and spices for 12 minutes.",
      "Add seared chicken into the velvety gravy and simmer 8 minutes until cooked through.",
      "Swirl in heavy cream and crushed kasuri methi; serve hot with butter naan or steamed basmati rice.",
    ],
  },
  {
    aliases: ["pancakes", "fluffy pancakes", "breakfast pancakes"],
    dishName: "Pancakes",
    cuisine: "American / Breakfast",
    prepTime: "10 mins",
    cookTime: "12 mins",
    servings: 2,
    difficulty: "Easy",
    caloriesApprox: 360,
    ingredients: [
      { name: "All-purpose flour", quantity: "1", unit: "cup" },
      { name: "Whole milk", quantity: "0.75", unit: "cup" },
      { name: "Large egg", quantity: "1", unit: "piece" },
      { name: "Baking powder", quantity: "2", unit: "tsp" },
      { name: "Sugar", quantity: "1.5", unit: "tbsp" },
      { name: "Melted unsalted butter", quantity: "2", unit: "tbsp" },
      { name: "Vanilla extract", quantity: "0.5", unit: "tsp" },
      { name: "Maple syrup & fresh berries", quantity: "3", unit: "tbsp" },
    ],
    steps: [
      "Whisk flour, baking powder, sugar, and a pinch of salt together in a mixing bowl.",
      "Beat milk, egg, melted butter, and vanilla in a separate jug, then fold gently into dry ingredients until just combined (lumps are fine).",
      "Heat a lightly buttered nonstick griddle over medium-low heat.",
      "Pour 1/4 cup batter per pancake; cook until surface bubbles form and edges set (~2 mins).",
      "Flip once and cook 1–2 minutes until golden; stack and serve with maple syrup and berries.",
    ],
  },
  {
    aliases: ["avial", "kerala avial"],
    dishName: "Avial",
    cuisine: "Kerala",
    prepTime: "20 mins",
    cookTime: "20 mins",
    servings: 2,
    difficulty: "Easy",
    caloriesApprox: 260,
    ingredients: [
      { name: "Drumstick, raw banana, carrot, yam & ash gourd (batons)", quantity: "2.5", unit: "cups" },
      { name: "Fresh grated coconut", quantity: "1", unit: "cup" },
      { name: "Cumin seeds", quantity: "0.5", unit: "tsp" },
      { name: "Green chillies", quantity: "3", unit: "pieces" },
      { name: "Sour curd / yogurt", quantity: "0.33", unit: "cup" },
      { name: "Curry leaves", quantity: "2", unit: "sprigs" },
      { name: "Cold-pressed coconut oil", quantity: "1.5", unit: "tbsp" },
      { name: "Turmeric powder", quantity: "0.25", unit: "tsp" },
    ],
    steps: [
      "Cut all vegetables into even 2-inch batons and simmer with turmeric, salt, and minimal water until tender yet firm.",
      "Pulse grated coconut, cumin seeds, and green chillies coarsely (do not make a watery puree).",
      "Fold the coconut mixture gently into the cooked vegetables and cook 3 minutes on low heat.",
      "Remove from heat, whisk curd, and stir gently into the avial so it coats evenly without splitting.",
      "Drizzle raw coconut oil and scatter fresh curry leaves on top; cover 5 minutes before serving.",
    ],
  },
  {
    aliases: ["tacos", "chicken tacos", "mexican tacos"],
    dishName: "Tacos",
    cuisine: "Mexican",
    prepTime: "15 mins",
    cookTime: "12 mins",
    servings: 2,
    difficulty: "Easy",
    caloriesApprox: 430,
    ingredients: [
      { name: "Small corn or flour tortillas", quantity: "6", unit: "pieces" },
      { name: "Spiced chicken or black beans", quantity: "250", unit: "g" },
      { name: "Taco seasoning (cumin, smoked paprika, oregano)", quantity: "1", unit: "tbsp" },
      { name: "Fresh tomato & red onion (diced for salsa)", quantity: "0.75", unit: "cup" },
      { name: "Ripe avocado (sliced)", quantity: "1", unit: "piece" },
      { name: "Fresh lime wedges & cilantro", quantity: "1", unit: "lime" },
      { name: "Shredded cheddar or feta cheese", quantity: "0.25", unit: "cup" },
    ],
    steps: [
      "Toss chicken or black beans with taco seasoning and lime juice; sear in a hot skillet until golden.",
      "Combine diced tomato, red onion, cilantro, salt, and lime to make quick pico de gallo.",
      "Char tortillas directly over a dry skillet for 30 seconds per side until warm and spotted.",
      "Fill tortillas with seasoned protein/beans, top with salsa, sliced avocado, and shredded cheese.",
      "Serve immediately with extra lime wedges.",
    ],
  },
  {
    aliases: ["sushi", "sushi rolls", "maki"],
    dishName: "Sushi",
    cuisine: "Japanese",
    prepTime: "30 mins",
    cookTime: "20 mins",
    servings: 2,
    difficulty: "Hard",
    caloriesApprox: 390,
    ingredients: [
      { name: "Japanese short-grain sushi rice", quantity: "1", unit: "cup" },
      { name: "Nori seaweed sheets", quantity: "4", unit: "sheets" },
      { name: "Rice vinegar, sugar & salt", quantity: "2", unit: "tbsp" },
      { name: "English cucumber (julienned)", quantity: "0.5", unit: "piece" },
      { name: "Ripe avocado (sliced)", quantity: "1", unit: "piece" },
      { name: "Fresh salmon or crab sticks (optional)", quantity: "150", unit: "g" },
      { name: "Soy sauce, pickled ginger & wasabi", quantity: "2", unit: "tbsp" },
    ],
    steps: [
      "Rinse sushi rice until water runs clear, cook gently, then fold in warmed rice vinegar seasoning and cool to room temperature.",
      "Place a nori sheet shiny-side down on a bamboo rolling mat and spread a thin layer of rice, leaving a 1-inch top border.",
      "Arrange cucumber, avocado, and salmon/filling horizontally near the bottom edge.",
      "Roll tightly using the mat, seal the top border with a dab of water, and rest 2 minutes.",
      "Slice cleanly with a wet sharp knife into bite-sized pieces and serve with soy sauce, ginger, and wasabi.",
    ],
  },
  {
    aliases: ["hummus", "hummus and pita", "hummus & pita"],
    dishName: "Hummus & Pita",
    cuisine: "Arabic / Levantine",
    prepTime: "10 mins",
    cookTime: "0 mins",
    servings: 2,
    difficulty: "Easy",
    caloriesApprox: 320,
    ingredients: [
      { name: "Cooked chickpeas (rinsed)", quantity: "1.5", unit: "cups" },
      { name: "Smooth tahini", quantity: "0.25", unit: "cup" },
      { name: "Fresh lemon juice", quantity: "2.5", unit: "tbsp" },
      { name: "Garlic clove", quantity: "1", unit: "clove" },
      { name: "Ice-cold water", quantity: "3", unit: "tbsp" },
      { name: "Extra virgin olive oil & sumac/paprika", quantity: "1.5", unit: "tbsp" },
      { name: "Warm pita bread", quantity: "2", unit: "pieces" },
    ],
    steps: [
      "Blend tahini and lemon juice first for 1 minute until whipped, pale, and fluffy.",
      "Add garlic, cumin, salt, and drained chickpeas; blend until smooth.",
      "Stream in ice-cold water gradually while blending until silky and creamy.",
      "Swirl onto a shallow plate, top with olive oil and paprika/sumac, and serve with warm pita.",
    ],
  },
  {
    aliases: ["vegetable stir fry", "veg stir fry", "stir fry"],
    dishName: "Vegetable Stir Fry",
    cuisine: "Asian",
    prepTime: "15 mins",
    cookTime: "10 mins",
    servings: 2,
    difficulty: "Easy",
    caloriesApprox: 310,
    ingredients: [
      { name: "Broccoli florets, bell peppers & snap peas", quantity: "3", unit: "cups" },
      { name: "Carrot (thinly sliced)", quantity: "1", unit: "piece" },
      { name: "Garlic & fresh ginger (minced)", quantity: "1", unit: "tbsp" },
      { name: "Low-sodium soy sauce", quantity: "2", unit: "tbsp" },
      { name: "Toasted sesame oil", quantity: "1.5", unit: "tsp" },
      { name: "Cornstarch slurry", quantity: "1", unit: "tsp" },
      { name: "Cooked jasmine rice & sesame seeds", quantity: "1", unit: "cup" },
    ],
    steps: [
      "Whisk soy sauce, sesame oil, a splash of water, and cornstarch together in a small cup.",
      "Heat a wok over high heat and stir-fry carrots and broccoli for 3 minutes until bright.",
      "Toss in bell peppers, snap peas, garlic, and ginger; stir-fry 2 more minutes until crisp-tender.",
      "Pour sauce over veggies and toss 1 minute until glossy; sprinkle sesame seeds and serve over jasmine rice.",
    ],
  },
  {
    aliases: ["shakshuka", "eggs shakshuka"],
    dishName: "Shakshuka",
    cuisine: "Middle Eastern / North African",
    prepTime: "10 mins",
    cookTime: "20 mins",
    servings: 2,
    difficulty: "Easy",
    caloriesApprox: 340,
    ingredients: [
      { name: "Large eggs", quantity: "4", unit: "pieces" },
      { name: "Crushed tomatoes", quantity: "1.5", unit: "cups" },
      { name: "Red bell pepper & onion (diced)", quantity: "1", unit: "cup" },
      { name: "Garlic cloves (sliced)", quantity: "3", unit: "cloves" },
      { name: "Smoked paprika & ground cumin", quantity: "1.5", unit: "tsp" },
      { name: "Olive oil", quantity: "1.5", unit: "tbsp" },
      { name: "Crumbled feta cheese & crusty bread", quantity: "2", unit: "slices" },
    ],
    steps: [
      "Sauté diced onion and red bell pepper in olive oil until softened (6 mins).",
      "Stir in garlic, cumin, and smoked paprika until fragrant.",
      "Add crushed tomatoes and simmer 10 minutes until thick enough to hold a dimple.",
      "Make 4 wells, crack an egg into each, cover, and poach 5–6 minutes until whites set and yolks stay runny.",
      "Top with crumbled feta and serve directly from the skillet with crusty bread.",
    ],
  },
  {
    aliases: ["gulab jamun", "gulab jamoon"],
    dishName: "Gulab Jamun",
    cuisine: "Indian Dessert",
    prepTime: "15 mins",
    cookTime: "25 mins",
    servings: 2,
    difficulty: "Medium",
    caloriesApprox: 380,
    ingredients: [
      { name: "Full-cream milk powder", quantity: "0.75", unit: "cup" },
      { name: "All-purpose flour", quantity: "2", unit: "tbsp" },
      { name: "Ghee", quantity: "1", unit: "tbsp" },
      { name: "Warm milk (for kneading)", quantity: "3", unit: "tbsp" },
      { name: "Sugar & water (for syrup)", quantity: "1", unit: "cup" },
      { name: "Green cardamom pods & rose water", quantity: "3", unit: "pods" },
      { name: "Oil or ghee for deep frying", quantity: "1", unit: "cup" },
    ],
    steps: [
      "Boil sugar, water, and crushed cardamom for 8 minutes until lightly sticky; stir in rose water and keep warm.",
      "Mix milk powder, flour, ghee, and warm milk into a soft crack-free dough; roll into smooth small balls.",
      "Fry balls on very low heat, turning gently until evenly deep golden brown.",
      "Drain and soak in warm sugar syrup for at least 30 minutes until plump and juicy.",
    ],
  },
  {
    aliases: ["grilled salmon", "salmon"],
    dishName: "Grilled Salmon",
    cuisine: "Western",
    prepTime: "10 mins",
    cookTime: "12 mins",
    servings: 2,
    difficulty: "Easy",
    caloriesApprox: 410,
    ingredients: [
      { name: "Salmon fillets (skin-on)", quantity: "2", unit: "fillets" },
      { name: "Olive oil", quantity: "1.5", unit: "tbsp" },
      { name: "Lemon (zested & juiced)", quantity: "1", unit: "piece" },
      { name: "Garlic powder & dried dill", quantity: "1", unit: "tsp" },
      { name: "Asparagus or steamed broccoli", quantity: "1.5", unit: "cups" },
      { name: "Sea salt & cracked black pepper", quantity: "0.5", unit: "tsp" },
    ],
    steps: [
      "Pat salmon dry and rub with olive oil, lemon zest, garlic powder, dill, salt, and pepper.",
      "Preheat grill or skillet over medium-high heat.",
      "Grill salmon skin-side down for 5–6 minutes until crisp, then flip and cook 3 minutes until flaky.",
      "Toss asparagus lightly on the grill alongside salmon until charred and tender.",
      "Finish with fresh lemon juice and serve immediately.",
    ],
  },
  {
    aliases: ["puttu", "puttu and kadala curry", "kadala curry"],
    dishName: "Puttu & Kadala Curry",
    cuisine: "Kerala",
    prepTime: "20 mins (+ soak)",
    cookTime: "30 mins",
    servings: 2,
    difficulty: "Medium",
    caloriesApprox: 460,
    ingredients: [
      { name: "Roasted rice flour (puttu podi)", quantity: "1.5", unit: "cups" },
      { name: "Black chickpeas (kadala, soaked overnight)", quantity: "0.75", unit: "cup" },
      { name: "Fresh grated coconut", quantity: "1", unit: "cup" },
      { name: "Shallots & onion (sliced)", quantity: "1", unit: "cup" },
      { name: "Ginger-garlic paste & green chilli", quantity: "1", unit: "tbsp" },
      { name: "Coriander, chilli & turmeric powders", quantity: "2", unit: "tsp" },
      { name: "Coconut oil & curry leaves", quantity: "1.5", unit: "tbsp" },
    ],
    steps: [
      "Pressure-cook soaked black chickpeas with salt and turmeric until soft.",
      "Sauté shallots, ginger-garlic, curry leaves, and spices in coconut oil; blend in lightly roasted coconut and simmer with chickpeas.",
      "Dampen puttu podi with salted water until crumbly and holds shape when squeezed.",
      "Layer grated coconut and moistened flour inside a puttu maker and steam for 6–8 minutes.",
      "Serve steaming puttu cylinders alongside aromatic kadala curry.",
    ],
  },
];

const PROTEIN_MODIFIERS = [
  { key: "chicken", label: "Chicken breast (diced)", quantity: "250", unit: "g", stepHint: "Sear diced chicken breast until golden before combining with the dish." },
  { key: "shrimp", label: "Peeled shrimp / prawns", quantity: "220", unit: "g", stepHint: "Sauté shrimp for 2–3 minutes until pink before folding into the dish." },
  { key: "prawn", label: "Peeled prawns", quantity: "220", unit: "g", stepHint: "Sauté prawns for 2–3 minutes until pink before folding into the dish." },
  { key: "beef", label: "Thinly sliced beef", quantity: "250", unit: "g", stepHint: "Sear beef strips over high heat until browned before combining." },
  { key: "mutton", label: "Mutton pieces", quantity: "300", unit: "g", stepHint: "Cook mutton pieces until tender before folding into the base." },
  { key: "salmon", label: "Salmon fillet (cubed)", quantity: "240", unit: "g", stepHint: "Pan-sear salmon cubes gently and fold in at the end." },
  { key: "fish", label: "Firm white fish fillets", quantity: "250", unit: "g", stepHint: "Cook fish gently until flaky and combine with the sauce." },
  { key: "paneer", label: "Paneer cubes", quantity: "200", unit: "g", stepHint: "Lightly brown paneer cubes before simmering in the sauce." },
  { key: "tofu", label: "Firm tofu (cubed)", quantity: "200", unit: "g", stepHint: "Pan-fry tofu cubes until crisp on the edges before tossing in." },
  { key: "egg", label: "Eggs", quantity: "2", unit: "pieces", stepHint: "Scramble or soft-cook eggs and add just before serving." },
  { key: "mushroom", label: "Sliced mushrooms", quantity: "150", unit: "g", stepHint: "Sauté sliced mushrooms until golden and tender." },
];

const RECIPE_TYPOS = [
  [/\bchiken|chikn|chcken|chickn\b/g, "chicken"],
  [/\bpsta|pastaa\b/g, "pasta"],
  [/\bbiriyani|briyani|biryni\b/g, "biryani"],
  [/\bshawrma|shwarma|shawerma\b/g, "shawarma"],
  [/\bsalmn|samon\b/g, "salmon"],
  [/\bpanckes|pancak\b/g, "pancakes"],
  [/\bsadyaa|sadhya\b/g, "sadya"],
  [/\bdosaa|dhosa\b/g, "dosa"],
  [/\bramn|ramin\b/g, "ramen"],
  [/\bfalafal|falafle\b/g, "falafel"],
];

const normalizeRecipeKey = (val = "") => {
  let out = String(val || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  for (const [rx, rep] of RECIPE_TYPOS) {
    out = out.replace(rx, rep);
  }
  return out;
};

const toDisplayTitle = (val = "") =>
  String(val || "")
    .trim()
    .split(/\s+/)
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1).toLowerCase() : ""))
    .join(" ");

export function findSeededRecipe(dishName = "", servings = 2) {
  const q = normalizeRecipeKey(dishName);
  if (!q) return null;

  // 1. Exact match on normalized dishName or alias
  let match = SEEDED_RECIPES.find(
    (r) =>
      normalizeRecipeKey(r.dishName) === q ||
      (r.aliases || []).some((a) => normalizeRecipeKey(a) === q)
  );
  let isFuzzyVariant = false;

  // 2. Contained-word fuzzy match (e.g. "chicken pasta" -> "Pasta", "spicy dosa" -> "Dosa")
  if (!match) {
    const qWords = new Set(q.split(" ").filter((w) => w.length >= 2));
    let bestScore = 0;
    for (const r of SEEDED_RECIPES) {
      const candidates = [r.dishName, ...(r.aliases || [])].map(normalizeRecipeKey).filter(Boolean);
      for (const cand of candidates) {
        const cWords = cand.split(" ").filter((w) => w.length >= 2);
        if (!cWords.length) continue;
        // Full candidate phrase contained in user query (word-boundary safe)
        const escaped = cand.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        if (new RegExp(`\\b${escaped}\\b`, "i").test(q)) {
          const score = cand.length + 100;
          if (score > bestScore) {
            bestScore = score;
            match = r;
            isFuzzyVariant = true;
          }
        } else if (cWords.every((w) => qWords.has(w)) && cWords.length >= 1) {
          const score = cWords.join(" ").length + 50;
          if (score > bestScore) {
            bestScore = score;
            match = r;
            isFuzzyVariant = true;
          }
        }
      }
    }
  }

  if (!match) return null;

  const baseServings = match.servings || 2;
  const factor = (Number(servings) || baseServings) / baseServings;
  const scaleQty = (rawQty) => {
    const n = parseFloat(rawQty);
    if (!Number.isFinite(n) || factor === 1) return rawQty;
    const scaled = Math.round(n * factor * 100) / 100;
    return String(scaled);
  };

  let ingredients = match.ingredients.map((i) => ({ ...i, quantity: scaleQty(i.quantity) }));
  let steps = [...match.steps];
  let displayName = match.dishName;
  let caloriesApprox = match.caloriesApprox;

  if (isFuzzyVariant) {
    displayName = toDisplayTitle(dishName);
    const existingText = ingredients.map((i) => i.name.toLowerCase()).join(" ");
    for (const mod of PROTEIN_MODIFIERS) {
      if (new RegExp(`\\b${mod.key}s?\\b`, "i").test(q) && !existingText.includes(mod.key)) {
        ingredients = [
          { name: mod.label, quantity: scaleQty(mod.quantity), unit: mod.unit },
          ...ingredients,
        ];
        steps = [mod.stepHint, ...steps];
        caloriesApprox = (Number(caloriesApprox) || 400) + 110;
        break;
      }
    }
  }

  return {
    source: isFuzzyVariant ? "seed_cache_variant" : "seed_cache",
    recognized: true,
    isApprox: isFuzzyVariant,
    cached: true,
    dishName: displayName,
    cuisine: match.cuisine,
    prepTime: match.prepTime,
    cookTime: match.cookTime,
    servings: Number(servings) || baseServings,
    difficulty: match.difficulty,
    caloriesApprox,
    ingredients,
    steps,
  };
}
