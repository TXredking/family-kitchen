import type { RecipeInput } from '#lib/core/types.ts';

/** Optional starter recipes, offered at setup. */
export const SAMPLES: (RecipeInput & { art: string })[] = [
	{
		"art": "steak",
		"name": "Pan-seared steak",
		"kind": "Main",
		"serves": 2,
		"sourceUrl": "",
		"ingredients": [
			{
				"qty": 2,
				"unit": "",
				"name": "boneless ribeye steaks, 1 inch thick",
				"word": "steaks"
			},
			{
				"qty": 1,
				"unit": "tsp",
				"name": "kosher salt",
				"word": "salt"
			},
			{
				"qty": 0.5,
				"unit": "tsp",
				"name": "black pepper",
				"word": "pepper"
			},
			{
				"qty": 1,
				"unit": "tbsp",
				"name": "canola oil",
				"word": "oil"
			},
			{
				"qty": 2,
				"unit": "tbsp",
				"name": "butter",
				"word": "butter"
			},
			{
				"qty": 3,
				"unit": "",
				"name": "garlic cloves",
				"word": "garlic"
			},
			{
				"qty": 4,
				"unit": "",
				"name": "fresh thyme sprigs",
				"word": "thyme"
			}
		],
		"steps": [
			{
				"text": "Pat the steaks dry and season both sides with the salt and pepper.",
				"minutes": 3,
				"handsOff": false,
				"tight": false,
				"loose": false
			},
			{
				"text": "Let the steaks sit while you get everything else ready.",
				"minutes": 30,
				"handsOff": true,
				"tight": false,
				"loose": true
			},
			{
				"text": "Heat a cast-iron pan over medium-high until very hot.",
				"minutes": 5,
				"handsOff": true,
				"tight": false,
				"loose": false
			},
			{
				"text": "Add the oil, then lay the steaks in the pan.",
				"minutes": 1,
				"handsOff": false,
				"tight": false,
				"loose": false
			},
			{
				"text": "Sear the first side without moving it.",
				"minutes": 4,
				"handsOff": true,
				"tight": false,
				"loose": false
			},
			{
				"text": "Flip the steaks.",
				"minutes": 1,
				"handsOff": false,
				"tight": false,
				"loose": false
			},
			{
				"text": "Sear the second side.",
				"minutes": 3,
				"handsOff": true,
				"tight": false,
				"loose": false
			},
			{
				"text": "Lower the heat. Add the butter, garlic and thyme, and spoon the butter over the steaks.",
				"minutes": 2,
				"handsOff": false,
				"tight": false,
				"loose": false
			},
			{
				"text": "Check the thickest part. USDA advises 145°F, then a rest of at least 3 minutes. Move to a board.",
				"minutes": 1,
				"handsOff": false,
				"tight": true,
				"loose": false
			},
			{
				"text": "Rest the steaks.",
				"minutes": 5,
				"handsOff": true,
				"tight": false,
				"loose": false
			},
			{
				"text": "Slice across the grain and serve.",
				"minutes": 2,
				"handsOff": false,
				"tight": false,
				"loose": false
			}
		]
	},
	{
		"art": "potatoes",
		"name": "Roasted potatoes",
		"kind": "Side",
		"serves": 4,
		"sourceUrl": "",
		"ingredients": [
			{
				"qty": 2,
				"unit": "lb",
				"name": "baby potatoes",
				"word": "potatoes"
			},
			{
				"qty": 2,
				"unit": "tbsp",
				"name": "olive oil",
				"word": "oil"
			},
			{
				"qty": 1,
				"unit": "tsp",
				"name": "kosher salt",
				"word": "salt"
			},
			{
				"qty": 0.5,
				"unit": "tsp",
				"name": "garlic powder",
				"word": "garlic powder"
			},
			{
				"qty": 2,
				"unit": "tbsp",
				"name": "chopped parsley",
				"word": "parsley"
			}
		],
		"steps": [
			{
				"text": "Turn the oven on to 425°F.",
				"minutes": 1,
				"handsOff": false,
				"tight": false,
				"loose": false
			},
			{
				"text": "Cut the potatoes into 1-inch pieces.",
				"minutes": 10,
				"handsOff": false,
				"tight": false,
				"loose": false
			},
			{
				"text": "Toss with the oil, salt and garlic powder.",
				"minutes": 3,
				"handsOff": false,
				"tight": false,
				"loose": false
			},
			{
				"text": "Spread on a sheet pan, cut side down, and put it in the oven.",
				"minutes": 1,
				"handsOff": false,
				"tight": false,
				"loose": false
			},
			{
				"text": "Roast the potatoes.",
				"minutes": 20,
				"handsOff": true,
				"tight": false,
				"loose": false
			},
			{
				"text": "Turn the potatoes.",
				"minutes": 2,
				"handsOff": false,
				"tight": false,
				"loose": false
			},
			{
				"text": "Roast until browned and tender.",
				"minutes": 15,
				"handsOff": true,
				"tight": false,
				"loose": false
			},
			{
				"text": "Take the potatoes out of the oven.",
				"minutes": 1,
				"handsOff": false,
				"tight": false,
				"loose": false
			},
			{
				"text": "Scatter with the parsley and serve.",
				"minutes": 1,
				"handsOff": false,
				"tight": false,
				"loose": false
			}
		]
	},
	{
		"art": "pancakes",
		"name": "Buttermilk pancakes",
		"kind": "Breakfast",
		"serves": 4,
		"sourceUrl": "",
		"ingredients": [
			{
				"qty": 2,
				"unit": "cup",
				"name": "all-purpose flour",
				"word": "flour"
			},
			{
				"qty": 2,
				"unit": "tbsp",
				"name": "sugar",
				"word": "sugar"
			},
			{
				"qty": 2,
				"unit": "tsp",
				"name": "baking powder",
				"word": "baking powder"
			},
			{
				"qty": 0.5,
				"unit": "tsp",
				"name": "baking soda",
				"word": "baking soda"
			},
			{
				"qty": 0.5,
				"unit": "tsp",
				"name": "salt",
				"word": "salt"
			},
			{
				"qty": 2,
				"unit": "cup",
				"name": "buttermilk",
				"word": "buttermilk"
			},
			{
				"qty": 2,
				"unit": "",
				"name": "eggs",
				"word": "eggs"
			},
			{
				"qty": 3,
				"unit": "tbsp",
				"name": "melted butter",
				"word": "butter"
			}
		],
		"steps": [
			{
				"text": "Whisk the flour, sugar, baking powder, baking soda and salt.",
				"minutes": 3,
				"handsOff": false,
				"tight": false,
				"loose": false
			},
			{
				"text": "In another bowl, whisk the buttermilk, eggs and butter.",
				"minutes": 2,
				"handsOff": false,
				"tight": false,
				"loose": false
			},
			{
				"text": "Stir the wet mix into the dry until just combined. Lumps are fine.",
				"minutes": 1,
				"handsOff": false,
				"tight": false,
				"loose": false
			},
			{
				"text": "Let the batter rest while the griddle heats over medium.",
				"minutes": 5,
				"handsOff": true,
				"tight": false,
				"loose": false
			},
			{
				"text": "Pour ¼ cup of batter for each pancake.",
				"minutes": 1,
				"handsOff": false,
				"tight": false,
				"loose": false
			},
			{
				"text": "Cook until bubbles form and the edges look dry.",
				"minutes": 3,
				"handsOff": true,
				"tight": false,
				"loose": false
			},
			{
				"text": "Flip the pancakes.",
				"minutes": 1,
				"handsOff": false,
				"tight": false,
				"loose": false
			},
			{
				"text": "Cook the second side.",
				"minutes": 2,
				"handsOff": true,
				"tight": false,
				"loose": false
			},
			{
				"text": "Serve. Repeat with the rest of the batter.",
				"minutes": 8,
				"handsOff": false,
				"tight": false,
				"loose": false
			}
		]
	},
	{
		"art": "chili",
		"name": "Weeknight beef chili",
		"kind": "Main",
		"serves": 6,
		"sourceUrl": "",
		"ingredients": [
			{
				"qty": 1.5,
				"unit": "lb",
				"name": "ground beef",
				"word": "beef"
			},
			{
				"qty": 1,
				"unit": "",
				"name": "large onion",
				"word": "onion"
			},
			{
				"qty": 3,
				"unit": "",
				"name": "garlic cloves",
				"word": "garlic"
			},
			{
				"qty": 2,
				"unit": "tbsp",
				"name": "chili powder",
				"word": "chili powder"
			},
			{
				"qty": 2,
				"unit": "tsp",
				"name": "ground cumin",
				"word": "cumin"
			},
			{
				"qty": 28,
				"unit": "oz",
				"name": "canned crushed tomatoes",
				"word": "tomatoes"
			},
			{
				"qty": 30,
				"unit": "oz",
				"name": "canned kidney beans, drained",
				"word": "kidney beans"
			},
			{
				"qty": 1,
				"unit": "cup",
				"name": "beef broth",
				"word": "broth"
			}
		],
		"steps": [
			{
				"text": "Chop the onion and garlic.",
				"minutes": 5,
				"handsOff": false,
				"tight": false,
				"loose": false
			},
			{
				"text": "Brown the beef in a large pot until no pink is left (160°F).",
				"minutes": 8,
				"handsOff": false,
				"tight": false,
				"loose": false
			},
			{
				"text": "Add the onion and cook until soft.",
				"minutes": 5,
				"handsOff": false,
				"tight": false,
				"loose": false
			},
			{
				"text": "Stir in the garlic, chili powder and cumin.",
				"minutes": 1,
				"handsOff": false,
				"tight": false,
				"loose": false
			},
			{
				"text": "Add the tomatoes, kidney beans and broth. Bring to a simmer.",
				"minutes": 4,
				"handsOff": false,
				"tight": false,
				"loose": false
			},
			{
				"text": "Simmer partly covered.",
				"minutes": 30,
				"handsOff": true,
				"tight": false,
				"loose": true
			},
			{
				"text": "Taste, adjust the salt and serve.",
				"minutes": 2,
				"handsOff": false,
				"tight": false,
				"loose": false
			}
		]
	},
	{
		"art": "beans",
		"name": "Garlicky green beans",
		"kind": "Side",
		"serves": 4,
		"sourceUrl": "",
		"ingredients": [
			{
				"qty": 1,
				"unit": "lb",
				"name": "green beans",
				"word": "beans"
			},
			{
				"qty": 1,
				"unit": "tbsp",
				"name": "olive oil",
				"word": "oil"
			},
			{
				"qty": 0.25,
				"unit": "cup",
				"name": "water",
				"word": "water"
			},
			{
				"qty": 2,
				"unit": "",
				"name": "garlic cloves",
				"word": "garlic"
			},
			{
				"qty": 1,
				"unit": "tbsp",
				"name": "lemon juice",
				"word": "lemon juice"
			},
			{
				"qty": 0.5,
				"unit": "tsp",
				"name": "salt",
				"word": "salt"
			}
		],
		"steps": [
			{
				"text": "Trim the beans and slice the garlic.",
				"minutes": 6,
				"handsOff": false,
				"tight": false,
				"loose": false
			},
			{
				"text": "Heat the oil in a wide pan. Add the beans, water and salt, and cover.",
				"minutes": 2,
				"handsOff": false,
				"tight": false,
				"loose": false
			},
			{
				"text": "Steam the beans.",
				"minutes": 4,
				"handsOff": true,
				"tight": false,
				"loose": false
			},
			{
				"text": "Uncover, add the garlic and stir until the water is gone.",
				"minutes": 3,
				"handsOff": false,
				"tight": false,
				"loose": false
			},
			{
				"text": "Add the lemon juice and serve.",
				"minutes": 1,
				"handsOff": false,
				"tight": true,
				"loose": false
			}
		]
	},
	{
		"art": "chicken",
		"name": "Lemon chicken thighs",
		"kind": "Main",
		"serves": 4,
		"sourceUrl": "",
		"ingredients": [
			{
				"qty": 8,
				"unit": "",
				"name": "bone-in chicken thighs",
				"word": "chicken"
			},
			{
				"qty": 2,
				"unit": "tbsp",
				"name": "olive oil",
				"word": "oil"
			},
			{
				"qty": 3,
				"unit": "tbsp",
				"name": "lemon juice",
				"word": "lemon juice"
			},
			{
				"qty": 4,
				"unit": "",
				"name": "garlic cloves",
				"word": "garlic"
			},
			{
				"qty": 1,
				"unit": "tsp",
				"name": "dried oregano",
				"word": "oregano"
			},
			{
				"qty": 1.5,
				"unit": "tsp",
				"name": "kosher salt",
				"word": "salt"
			}
		],
		"steps": [
			{
				"text": "Turn the oven on to 425°F.",
				"minutes": 1,
				"handsOff": false,
				"tight": false,
				"loose": false
			},
			{
				"text": "Pat the chicken dry. Grate the garlic.",
				"minutes": 5,
				"handsOff": false,
				"tight": false,
				"loose": false
			},
			{
				"text": "Coat the chicken with the oil, lemon juice, garlic, oregano and salt.",
				"minutes": 3,
				"handsOff": false,
				"tight": false,
				"loose": false
			},
			{
				"text": "Leave to marinate while the oven heats.",
				"minutes": 10,
				"handsOff": true,
				"tight": false,
				"loose": true
			},
			{
				"text": "Put the chicken in the oven, skin side up.",
				"minutes": 1,
				"handsOff": false,
				"tight": false,
				"loose": false
			},
			{
				"text": "Roast the chicken.",
				"minutes": 35,
				"handsOff": true,
				"tight": false,
				"loose": false
			},
			{
				"text": "Check the thickest part reaches 165°F and take the pan out.",
				"minutes": 2,
				"handsOff": false,
				"tight": false,
				"loose": false
			},
			{
				"text": "Rest the chicken.",
				"minutes": 5,
				"handsOff": true,
				"tight": false,
				"loose": false
			},
			{
				"text": "Spoon over the pan juices and serve.",
				"minutes": 1,
				"handsOff": false,
				"tight": false,
				"loose": false
			}
		]
	}
];
