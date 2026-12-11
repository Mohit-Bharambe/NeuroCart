import { createHash } from 'node:crypto';

const seedProductId = (id) => {
  if (/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)) return id;

  const bytes = createHash('sha1').update(`neurocart-seed:${id}`).digest().subarray(0, 16);
  bytes[6] = (bytes[6] & 0x0f) | 0x50;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = bytes.toString('hex');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
};

const productSeed = [
  {
    "id": "e43638ce-6aa0-4b85-b27f-e1d07eb678c6",
    "image": "images/products/athletic-cotton-socks-6-pairs.jpg",
    "name": "Black and Gray Athletic Cotton Socks - 6 Pairs",
    "rating": {
      "stars": 4.5,
      "count": 87
    },
    "priceCents": 87200,
    "keywords": [
      "socks",
      "sports",
      "apparel"
    ]
  },
  {
    "id": "15b6fc6f-327a-4ec4-896f-486349e85a3d",
    "image": "images/products/intermediate-composite-basketball.jpg",
    "name": "Intermediate Size Basketball",
    "rating": {
      "stars": 4,
      "count": 127
    },
    "priceCents": 167600,
    "keywords": [
      "sports",
      "basketballs"
    ]
  },
  {
    "id": "83d4ca15-0f35-48f5-b7a3-1ea210004f2e",
    "image": "images/products/adults-plain-cotton-tshirt-2-pack-teal.jpg",
    "name": "Adults Plain Cotton T-Shirt - 2 Pack",
    "rating": {
      "stars": 4.5,
      "count": 56
    },
    "priceCents": 63920,
    "keywords": [
      "tshirts",
      "apparel",
      "mens"
    ]
  },
  {
    "id": "54e0eccd-8f36-462b-b68a-8182611d9add",
    "image": "images/products/2-slot-toaster-white.jpg",
    "name": "2 Slot Toaster - White",
    "rating": {
      "stars": 5,
      "count": 2197
    },
    "priceCents": 151920,
    "keywords": [
      "toaster",
      "kitchen",
      "appliances"
    ]
  },
  {
    "id": "3ebe75dc-64d2-4137-8860-1f5a963e534b",
    "image": "images/products/elegant-white-dinner-plate-set.jpg",
    "name": "2 Piece White Dinner Plate Set",
    "rating": {
      "stars": 4,
      "count": 37
    },
    "priceCents": 165360,
    "keywords": [
      "plates",
      "kitchen",
      "dining"
    ]
  },
  {
    "id": "8c9c52b5-5a19-4bcb-a5d1-158a74287c53",
    "image": "images/products/3-piece-cooking-set.jpg",
    "name": "3 Piece Non-Stick, Black Cooking Pot Set",
    "rating": {
      "stars": 4.5,
      "count": 175
    },
    "priceCents": 279920,
    "keywords": [
      "kitchen",
      "cookware"
    ]
  },
  {
    "id": "dd82ca78-a18b-4e2a-9250-31e67412f98d",
    "image": "images/products/women-plain-cotton-oversized-sweater-gray.jpg",
    "name": "Cotton Oversized Sweater - Gray",
    "rating": {
      "stars": 4.5,
      "count": 317
    },
    "priceCents": 192000,
    "keywords": [
      "sweaters",
      "apparel"
    ]
  },
  {
    "id": "77919bbe-0e56-475b-adde-4f24dfed3a04",
    "image": "images/products/luxury-towel-set.jpg",
    "name": "2 Piece Luxury Towel Set - White",
    "rating": {
      "stars": 4.5,
      "count": 144
    },
    "priceCents": 287920,
    "keywords": [
      "bathroom",
      "washroom",
      "restroom",
      "towels",
      "bath towels"
    ]
  },
  {
    "id": "6b07d4e7-f540-454e-8a1e-363f25dbae7d",
    "image": "images/products/facial-tissue-2-ply-8-boxes.jpg",
    "name": "Ultra Soft Tissue 2-Ply - 8 Boxes",
    "rating": {
      "stars": 4,
      "count": 99
    },
    "priceCents": 189920,
    "keywords": [
      "kleenex",
      "tissues",
      "kitchen",
      "napkins"
    ]
  },
  {
    "id": "5968897c-4d27-4872-89f6-5bcb052746d7",
    "image": "images/products/women-striped-beach-dress.jpg",
    "name": "Women's Striped Beach Dress",
    "rating": {
      "stars": 4.5,
      "count": 235
    },
    "priceCents": 237600,
    "keywords": [
      "robe",
      "swimsuit",
      "swimming",
      "bathing",
      "apparel"
    ]
  },
  {
    "id": "b86ddc8b-3501-4b17-9889-a3bad6fb585f",
    "image": "images/products/women-sandal-heels-white-pink.jpg",
    "name": "Women's Sandal Heels - Pink",
    "rating": {
      "stars": 4.5,
      "count": 2286
    },
    "priceCents": 424000,
    "keywords": [
      "womens",
      "shoes",
      "heels",
      "sandals"
    ]
  },
  {
    "id": "aad29d11-ea98-41ee-9285-b916638cac4a",
    "image": "images/products/round-sunglasses-gold.jpg",
    "name": "Round Sunglasses",
    "rating": {
      "stars": 4.5,
      "count": 30
    },
    "priceCents": 284800,
    "keywords": [
      "accessories",
      "shades"
    ]
  },
  {
    "id": "901eb2ca-386d-432e-82f0-6fb1ee7bf969",
    "image": "images/products/blackout-curtain-set-beige.jpg",
    "name": "Blackout Curtains Set - Beige",
    "rating": {
      "stars": 4.5,
      "count": 232
    },
    "priceCents": 367920,
    "keywords": [
      "bedroom",
      "curtains",
      "home"
    ]
  },
  {
    "id": "82bb68d7-ebc9-476a-989c-c78a40ee5cd9",
    "image": "images/products/women-summer-jean-shorts.jpg",
    "name": "Women's Summer Jean Shorts",
    "rating": {
      "stars": 4,
      "count": 160
    },
    "priceCents": 135920,
    "keywords": [
      "shorts",
      "apparel",
      "womens"
    ]
  },
  {
    "id": "c2a82c5e-aff4-435f-9975-517cfaba2ece",
    "image": "images/products/electric-steel-hot-water-kettle-white.jpg",
    "name": "Electric Hot Water Kettle - White",
    "rating": {
      "stars": 5,
      "count": 846
    },
    "priceCents": 405920,
    "keywords": [
      "water kettle",
      "appliances",
      "kitchen"
    ]
  },
  {
    "id": "58b4fc92-e98c-42aa-8c55-b6b79996769a",
    "image": "images/products/knit-athletic-sneakers-gray.jpg",
    "name": "Waterproof Knit Athletic Sneakers - Gray",
    "rating": {
      "stars": 4,
      "count": 89
    },
    "priceCents": 431200,
    "keywords": [
      "shoes",
      "running shoes",
      "footwear"
    ]
  },
  {
    "id": "a82c6bac-3067-4e68-a5ba-d827ac0be010",
    "image": "images/products/straw-sunhat.jpg",
    "name": "Straw Wide Brim Sun Hat",
    "rating": {
      "stars": 4,
      "count": 215
    },
    "priceCents": 176000,
    "keywords": [
      "hats",
      "straw hats",
      "summer",
      "apparel"
    ]
  },
  {
    "id": "1c079479-8586-494f-ab53-219325432536",
    "image": "images/products/men-athletic-shoes-white.jpg",
    "name": "Men's Athletic Sneaker - White",
    "rating": {
      "stars": 4,
      "count": 229
    },
    "priceCents": 367200,
    "keywords": [
      "shoes",
      "running shoes",
      "footwear",
      "mens"
    ]
  },
  {
    "id": "b0f17cc5-8b40-4ca5-9142-b61fe3d98c85",
    "image": "images/products/men-stretch-wool-sweater-black.jpg",
    "name": "Men's Wool Sweater - Black",
    "rating": {
      "stars": 4.5,
      "count": 2465
    },
    "priceCents": 269920,
    "keywords": [
      "sweaters",
      "apparel"
    ]
  },
  {
    "id": "a93a101d-79ef-4cf3-a6cf-6dbe532a1b4a",
    "image": "images/products/bathroom-mat.jpg",
    "name": "Bathroom Bath Mat 16 x 32 Inch - Grey",
    "rating": {
      "stars": 4.5,
      "count": 119
    },
    "priceCents": 148000,
    "keywords": [
      "bathmat",
      "bathroom",
      "home"
    ]
  },
  {
    "id": "4f4fbcc2-4e72-45cc-935c-9e13d79cc57f",
    "image": "images/products/women-knit-ballet-flat-white.jpg",
    "name": "Women's Ballet Flat - White",
    "rating": {
      "stars": 4,
      "count": 326
    },
    "priceCents": 211200,
    "keywords": [
      "shoes",
      "flats",
      "womens",
      "footwear"
    ]
  },
  {
    "id": "8b5a2ee1-6055-422a-a666-b34ba28b76d4",
    "image": "images/products/men-golf-polo-t-shirt-gray.jpg",
    "name": "Men's Golf Polo Shirt - Gray",
    "rating": {
      "stars": 4.5,
      "count": 2556
    },
    "priceCents": 127920,
    "keywords": [
      "tshirts",
      "shirts",
      "apparel",
      "mens"
    ]
  },
  {
    "id": "3fdfe8d6-9a15-4979-b459-585b0d0545b9",
    "image": "images/products/laundry-detergent-tabs.jpg",
    "name": "Laundry Detergent Tabs, 50 Loads",
    "rating": {
      "stars": 4.5,
      "count": 305
    },
    "priceCents": 231920,
    "keywords": [
      "bathroom",
      "cleaning"
    ]
  },
  {
    "id": "e4f64a65-1377-42bc-89a5-e572d19252e2",
    "image": "images/products/sky-leaf-branch-earrings.jpg",
    "name": "Sterling Silver Leaf Branch Earrings",
    "rating": {
      "stars": 4.5,
      "count": 52
    },
    "priceCents": 543920,
    "keywords": [
      "jewelry",
      "accessories",
      "womens"
    ]
  },
  {
    "id": "19c6a64a-5463-4d45-9af8-e41140a4100c",
    "image": "images/products/duvet-cover-set-gray-queen.jpg",
    "name": "Duvet Cover Set, Diamond Pattern",
    "rating": {
      "stars": 4,
      "count": 456
    },
    "priceCents": 351920,
    "keywords": [
      "bedroom",
      "bed sheets",
      "sheets",
      "covers",
      "home"
    ]
  },
  {
    "id": "d2785924-743d-49b3-8f03-ec258e640503",
    "image": "images/products/women-knit-beanie-pom-pom-blue.jpg",
    "name": "Women's Knit Winter Beanie - Blue",
    "rating": {
      "stars": 5,
      "count": 83
    },
    "priceCents": 156000,
    "keywords": [
      "hats",
      "winter hats",
      "beanies",
      "apparel",
      "womens"
    ]
  },
  {
    "id": "ee1f7c56-f977-40a4-9642-12ba5072e2b0",
    "image": "images/products/men-chino-pants-beige.jpg",
    "name": "Men's Chino Pants - Beige",
    "rating": {
      "stars": 4.5,
      "count": 9017
    },
    "priceCents": 183200,
    "keywords": [
      "pants",
      "apparel",
      "mens"
    ]
  },
  {
    "id": "4df68c27-fd59-4a6a-bbd1-e754ddb6d53c",
    "image": "images/products/men-navigator-sunglasses-black.jpg",
    "name": "Men's Navigator Sunglasses",
    "rating": {
      "stars": 3.5,
      "count": 42
    },
    "priceCents": 295200,
    "keywords": [
      "sunglasses",
      "glasses",
      "accessories",
      "shades"
    ]
  },
  {
    "id": "04701903-bc79-49c6-bc11-1af7e3651358",
    "image": "images/products/men-brown-flat-sneakers.jpg",
    "name": "Men's Brown Flat Sneakers",
    "rating": {
      "stars": 4.5,
      "count": 562
    },
    "priceCents": 199920,
    "keywords": [
      "footwear",
      "men",
      "sneakers"
    ]
  },
  {
    "id": "4e37dd03-3b23-4bc6-9ff8-44e112a92c64",
    "image": "images/products/non-stick-cooking-set-4-pieces.jpg",
    "name": "Non-Stick Cook Set With Lids - 4 Pieces",
    "rating": {
      "stars": 4.5,
      "count": 511
    },
    "priceCents": 543760,
    "keywords": [
      "cooking set",
      "kitchen"
    ]
  },
  {
    "id": "a434b69f-1bc1-482d-9ce7-cd7f4a66ce8d",
    "image": "images/products/vanity-mirror-pink.jpg",
    "name": "Vanity Mirror with LED Lights - Pink",
    "rating": {
      "stars": 4.5,
      "count": 130
    },
    "priceCents": 203920,
    "keywords": [
      "bathroom",
      "washroom",
      "mirrors",
      "home"
    ]
  },
  {
    "id": "a45cfa0a-66d6-4dc7-9475-e2b01595f7d7",
    "image": "images/products/women-relaxed-lounge-pants-pink.jpg",
    "name": "Women's Relaxed Lounge Pants - Pink",
    "rating": {
      "stars": 4.5,
      "count": 248
    },
    "priceCents": 272000,
    "keywords": [
      "pants",
      "apparel",
      "womens"
    ]
  },
  {
    "id": "d339adf3-e004-4c20-a120-40e8874c66cb",
    "image": "images/products/crystal-zirconia-stud-earrings-pink.jpg",
    "name": "Crystal Zirconia Stud Earrings - Pink",
    "rating": {
      "stars": 4.5,
      "count": 117
    },
    "priceCents": 277360,
    "keywords": [
      "accessories",
      "womens"
    ]
  },
  {
    "id": "d37a651a-d501-483b-aae6-a9659b0757a0",
    "image": "images/products/glass-screw-lid-food-containers.jpg",
    "name": "Glass Screw Lid Containers - 3 Pieces",
    "rating": {
      "stars": 4,
      "count": 126
    },
    "priceCents": 231920,
    "keywords": [
      "food containers",
      "kitchen"
    ]
  },
  {
    "id": "0d7f9afa-2efe-4fd9-b0fd-ba5663e0a524",
    "image": "images/products/black-and-silver-espresso-maker.jpg",
    "name": "Black and Silver Espresso Maker",
    "rating": {
      "stars": 4.5,
      "count": 1211
    },
    "priceCents": 660000,
    "keywords": [
      "espresso makers",
      "kitchen",
      "appliances"
    ]
  },
  {
    "id": "02e3a47e-dd68-467e-9f71-8bf6f723fdae",
    "image": "images/products/blackout-curtains-set-teal.jpg",
    "name": "Blackout Curtains Set 42 x 84-Inch - Teal",
    "rating": {
      "stars": 4.5,
      "count": 363
    },
    "priceCents": 247920,
    "keywords": [
      "bedroom",
      "home",
      "curtains"
    ]
  },
  {
    "id": "8a53b080-6d40-4a65-ab26-b24ecf700bce",
    "image": "images/products/bath-towel-set-gray-rosewood.jpg",
    "name": "Bath Towels 2 Pack - Gray, Rosewood",
    "rating": {
      "stars": 4.5,
      "count": 93
    },
    "priceCents": 239200,
    "keywords": [
      "bathroom",
      "home",
      "towels"
    ]
  },
  {
    "id": "10ed8504-57db-433c-b0a3-fc71a35c88a1",
    "image": "images/products/athletic-skateboard-shoes-gray.jpg",
    "name": "Athletic Skateboard Shoes - Gray",
    "rating": {
      "stars": 4,
      "count": 89
    },
    "priceCents": 271200,
    "keywords": [
      "shoes",
      "running shoes",
      "footwear"
    ]
  },
  {
    "id": "77a845b1-16ed-4eac-bdf9-5b591882113d",
    "image": "images/products/countertop-push-blender-black.jpg",
    "name": "Countertop Push Blender - Black",
    "rating": {
      "stars": 4,
      "count": 3
    },
    "priceCents": 859760,
    "keywords": [
      "food blenders",
      "kitchen",
      "appliances"
    ]
  },
  {
    "id": "bc2847e9-5323-403f-b7cf-57fde044a955",
    "image": "images/products/men-cozy-fleece-hoodie-light-teal.jpg",
    "name": "Men's Fleece Hoodie - Light Teal",
    "rating": {
      "stars": 4.5,
      "count": 3157
    },
    "priceCents": 304000,
    "keywords": [
      "sweaters",
      "hoodies",
      "apparel",
      "mens"
    ]
  },
  {
    "id": "new-prod-0-1777864584103",
    "image": "images/products/2-slot-toaster-white.jpg",
    "name": "Smart Electric Toaster 68",
    "rating": {
      "stars": 3.2,
      "count": 230
    },
    "priceCents": 509100,
    "keywords": [
      "Kitchen"
    ]
  },
  {
    "id": "new-prod-1-1777864584103",
    "image": "images/products/countertop-push-blender-black.jpg",
    "name": "High-Speed Countertop Blender 94",
    "rating": {
      "stars": 4.4,
      "count": 26
    },
    "priceCents": 491300,
    "keywords": [
      "Kitchen"
    ]
  },
  {
    "id": "new-prod-2-1777864584103",
    "image": "images/products/men-stretch-wool-sweater-black.jpg",
    "name": "Merino Wool Blend Sweater 65",
    "rating": {
      "stars": 3.3,
      "count": 151
    },
    "priceCents": 200800,
    "keywords": [
      "Apparel"
    ]
  },
  {
    "id": "new-prod-3-1777864584103",
    "image": "images/products/bathroom-mat.jpg",
    "name": "Plush Bathroom Bath Mat 67",
    "rating": {
      "stars": 4.3,
      "count": 318
    },
    "priceCents": 162300,
    "keywords": [
      "Home"
    ]
  },
  {
    "id": "new-prod-4-1777864584103",
    "image": "images/products/women-striped-beach-dress.jpg",
    "name": "Striped Summer Beach Dress 11",
    "rating": {
      "stars": 3.7,
      "count": 448
    },
    "priceCents": 196400,
    "keywords": [
      "Apparel"
    ]
  },
  {
    "id": "new-prod-5-1777864584103",
    "image": "images/products/men-brown-flat-sneakers.jpg",
    "name": "Casual Flat Sneakers 47",
    "rating": {
      "stars": 3.2,
      "count": 342
    },
    "priceCents": 233400,
    "keywords": [
      "Footwear"
    ]
  },
  {
    "id": "new-prod-6-1777864584104",
    "image": "images/products/countertop-push-blender-black.jpg",
    "name": "High-Speed Countertop Blender 80",
    "rating": {
      "stars": 4.8,
      "count": 225
    },
    "priceCents": 373300,
    "keywords": [
      "Kitchen"
    ]
  },
  {
    "id": "new-prod-7-1777864584104",
    "image": "images/products/adults-plain-cotton-tshirt-2-pack-teal.jpg",
    "name": "Premium Cotton T-Shirt 3",
    "rating": {
      "stars": 3.8,
      "count": 339
    },
    "priceCents": 80900,
    "keywords": [
      "Apparel"
    ]
  },
  {
    "id": "new-prod-8-1777864584104",
    "image": "images/products/sky-leaf-branch-earrings.jpg",
    "name": "Crystal Zirconia Stud Earrings 66",
    "rating": {
      "stars": 3.6,
      "count": 501
    },
    "priceCents": 115600,
    "keywords": [
      "Accessories"
    ]
  },
  {
    "id": "new-prod-9-1777864584104",
    "image": "images/products/men-chino-pants-beige.jpg",
    "name": "Classic Fit Chino Pants 2",
    "rating": {
      "stars": 3.1,
      "count": 206
    },
    "priceCents": 154200,
    "keywords": [
      "Apparel"
    ]
  },
  {
    "id": "new-prod-10-1777864584104",
    "image": "images/products/artistic-bowl-set-6-piece.jpg",
    "name": "Artistic Ceramic Bowl Set 58",
    "rating": {
      "stars": 4.3,
      "count": 149
    },
    "priceCents": 273400,
    "keywords": [
      "Kitchen"
    ]
  },
  {
    "id": "new-prod-11-1777864584104",
    "image": "images/products/blackout-curtains-set-teal - Copy.jpg",
    "name": "Premium Blackout Curtains 30",
    "rating": {
      "stars": 4.8,
      "count": 316
    },
    "priceCents": 238700,
    "keywords": [
      "Home"
    ]
  },
  {
    "id": "new-prod-12-1777864584104",
    "image": "images/products/women-knit-beanie-pom-pom-blue.jpg",
    "name": "Winter Knit Pom Beanie 73",
    "rating": {
      "stars": 3.5,
      "count": 351
    },
    "priceCents": 71300,
    "keywords": [
      "Accessories"
    ]
  },
  {
    "id": "new-prod-13-1777864584104",
    "image": "images/products/athletic-skateboard-shoes-gray.jpg",
    "name": "Pro Athletic Running Shoes 63",
    "rating": {
      "stars": 4.3,
      "count": 166
    },
    "priceCents": 270300,
    "keywords": [
      "Footwear"
    ]
  },
  {
    "id": "new-prod-14-1777864584104",
    "image": "images/products/vanity-mirror-pink.jpg",
    "name": "Premium Item 99",
    "rating": {
      "stars": 3,
      "count": 294
    },
    "priceCents": 57700,
    "keywords": [
      "General"
    ]
  },
  {
    "id": "new-prod-15-1777864584104",
    "image": "images/products/non-stick-cooking-set-4-pieces.jpg",
    "name": "Non-Stick Cooking Pot Set 59",
    "rating": {
      "stars": 3.3,
      "count": 133
    },
    "priceCents": 335000,
    "keywords": [
      "Kitchen"
    ]
  },
  {
    "id": "new-prod-16-1777864584104",
    "image": "images/products/men-golf-polo-t-shirt-gray.jpg",
    "name": "Performance Golf Polo 61",
    "rating": {
      "stars": 3.3,
      "count": 467
    },
    "priceCents": 96200,
    "keywords": [
      "Apparel"
    ]
  },
  {
    "id": "new-prod-17-1777864584104",
    "image": "images/products/knit-athletic-sneakers-gray.jpg",
    "name": "Pro Athletic Running Shoes 30",
    "rating": {
      "stars": 3.4,
      "count": 452
    },
    "priceCents": 252700,
    "keywords": [
      "Footwear"
    ]
  },
  {
    "id": "new-prod-18-1777864584104",
    "image": "images/products/glass-screw-lid-food-containers.jpg",
    "name": "Premium Item 95",
    "rating": {
      "stars": 3.8,
      "count": 158
    },
    "priceCents": 53500,
    "keywords": [
      "General"
    ]
  },
  {
    "id": "new-prod-19-1777864584104",
    "image": "images/products/adults-plain-cotton-tshirt-2-pack-teal.jpg",
    "name": "Premium Cotton T-Shirt 17",
    "rating": {
      "stars": 3.9,
      "count": 408
    },
    "priceCents": 104900,
    "keywords": [
      "Apparel"
    ]
  },
  {
    "id": "new-prod-20-1777864584104",
    "image": "images/products/men-stretch-wool-sweater-black.jpg",
    "name": "Merino Wool Blend Sweater 91",
    "rating": {
      "stars": 3.1,
      "count": 262
    },
    "priceCents": 230900,
    "keywords": [
      "Apparel"
    ]
  },
  {
    "id": "new-prod-21-1777864584104",
    "image": "images/products/women-relaxed-lounge-pants-pink.jpg",
    "name": "Relaxed Lounge Pants 23",
    "rating": {
      "stars": 3.8,
      "count": 435
    },
    "priceCents": 171900,
    "keywords": [
      "Apparel"
    ]
  },
  {
    "id": "new-prod-22-1777864584104",
    "image": "images/products/non-stick-cooking-set-4-pieces.jpg",
    "name": "Non-Stick Cooking Pot Set 75",
    "rating": {
      "stars": 3.4,
      "count": 311
    },
    "priceCents": 328900,
    "keywords": [
      "Kitchen"
    ]
  },
  {
    "id": "new-prod-23-1777864584104",
    "image": "images/products/round-sunglasses-gold.jpg",
    "name": "Vintage Round Sunglasses 97",
    "rating": {
      "stars": 3.6,
      "count": 419
    },
    "priceCents": 103300,
    "keywords": [
      "Accessories"
    ]
  },
  {
    "id": "new-prod-24-1777864584104",
    "image": "images/products/women-plain-cotton-oversized-sweater-gray.jpg",
    "name": "Cozy Fleece Winter Hoodie 55",
    "rating": {
      "stars": 4.5,
      "count": 126
    },
    "priceCents": 253900,
    "keywords": [
      "Apparel"
    ]
  },
  {
    "id": "new-prod-25-1777864584104",
    "image": "images/products/sky-leaf-branch-earrings.jpg",
    "name": "Crystal Zirconia Stud Earrings 58",
    "rating": {
      "stars": 4.5,
      "count": 26
    },
    "priceCents": 124200,
    "keywords": [
      "Accessories"
    ]
  },
  {
    "id": "new-prod-26-1777864584104",
    "image": "images/products/adults-plain-cotton-tshirt-2-pack-teal.jpg",
    "name": "Premium Cotton T-Shirt 77",
    "rating": {
      "stars": 3.8,
      "count": 470
    },
    "priceCents": 96700,
    "keywords": [
      "Apparel"
    ]
  },
  {
    "id": "new-prod-27-1777864584104",
    "image": "images/products/women-sandal-heels-white-pink.jpg",
    "name": "Elegant Women's Sandals 91",
    "rating": {
      "stars": 3.4,
      "count": 396
    },
    "priceCents": 148600,
    "keywords": [
      "Footwear"
    ]
  },
  {
    "id": "new-prod-28-1777864584104",
    "image": "images/products/men-stretch-wool-sweater-black.jpg",
    "name": "Merino Wool Blend Sweater 28",
    "rating": {
      "stars": 3.2,
      "count": 179
    },
    "priceCents": 241900,
    "keywords": [
      "Apparel"
    ]
  },
  {
    "id": "new-prod-29-1777864584104",
    "image": "images/products/straw-sunhat.jpg",
    "name": "Classic Straw Sun Hat 67",
    "rating": {
      "stars": 3.5,
      "count": 152
    },
    "priceCents": 60700,
    "keywords": [
      "Accessories"
    ]
  },
  {
    "id": "new-prod-30-1777864584104",
    "image": "images/products/women-plain-cotton-oversized-sweater-gray.jpg",
    "name": "Cozy Fleece Winter Hoodie 72",
    "rating": {
      "stars": 3.6,
      "count": 111
    },
    "priceCents": 248700,
    "keywords": [
      "Apparel"
    ]
  },
  {
    "id": "new-prod-31-1777864584104",
    "image": "images/products/kitchen-paper-towels-8-pack.jpg",
    "name": "Luxury Cotton Bath Towel Set 21",
    "rating": {
      "stars": 3.3,
      "count": 311
    },
    "priceCents": 204400,
    "keywords": [
      "Home"
    ]
  },
  {
    "id": "new-prod-32-1777864584104",
    "image": "images/products/luxury-towel-set.jpg",
    "name": "Luxury Cotton Bath Towel Set 97",
    "rating": {
      "stars": 3.2,
      "count": 373
    },
    "priceCents": 160800,
    "keywords": [
      "Home"
    ]
  },
  {
    "id": "new-prod-33-1777864584104",
    "image": "images/products/elegant-white-dinner-plate-set.jpg",
    "name": "Ceramic Dining Plate Set 47",
    "rating": {
      "stars": 4.1,
      "count": 147
    },
    "priceCents": 282800,
    "keywords": [
      "Kitchen"
    ]
  },
  {
    "id": "new-prod-34-1777864584104",
    "image": "images/products/duvet-cover-set-gray-queen.jpg",
    "name": "Diamond Pattern Duvet Cover 51",
    "rating": {
      "stars": 4.1,
      "count": 146
    },
    "priceCents": 196400,
    "keywords": [
      "Home"
    ]
  },
  {
    "id": "new-prod-35-1777864584104",
    "image": "images/products/men-navigator-sunglasses-black.jpg",
    "name": "Vintage Round Sunglasses 99",
    "rating": {
      "stars": 4.2,
      "count": 213
    },
    "priceCents": 104600,
    "keywords": [
      "Accessories"
    ]
  },
  {
    "id": "new-prod-36-1777864584104",
    "image": "images/products/non-stick-cooking-set-4-pieces.jpg",
    "name": "Non-Stick Cooking Pot Set 8",
    "rating": {
      "stars": 3.3,
      "count": 479
    },
    "priceCents": 354500,
    "keywords": [
      "Kitchen"
    ]
  },
  {
    "id": "new-prod-37-1777864584104",
    "image": "images/products/countertop-push-blender-black.jpg",
    "name": "High-Speed Countertop Blender 24",
    "rating": {
      "stars": 3.6,
      "count": 420
    },
    "priceCents": 405000,
    "keywords": [
      "Kitchen"
    ]
  },
  {
    "id": "new-prod-38-1777864584104",
    "image": "images/products/countertop-push-blender-black.jpg",
    "name": "High-Speed Countertop Blender 29",
    "rating": {
      "stars": 3.2,
      "count": 271
    },
    "priceCents": 387000,
    "keywords": [
      "Kitchen"
    ]
  },
  {
    "id": "new-prod-39-1777864584104",
    "image": "images/products/women-relaxed-lounge-pants-pink.jpg",
    "name": "Relaxed Lounge Pants 72",
    "rating": {
      "stars": 4.2,
      "count": 478
    },
    "priceCents": 161400,
    "keywords": [
      "Apparel"
    ]
  },
  {
    "id": "new-prod-40-1777864584104",
    "image": "images/products/facial-tissue-2-ply-8-boxes.jpg",
    "name": "Ultra Soft Facial Tissues 98",
    "rating": {
      "stars": 4.1,
      "count": 106
    },
    "priceCents": 57800,
    "keywords": [
      "Household"
    ]
  },
  {
    "id": "new-prod-41-1777864584104",
    "image": "images/products/round-sunglasses-gold.jpg",
    "name": "Vintage Round Sunglasses 92",
    "rating": {
      "stars": 4.1,
      "count": 497
    },
    "priceCents": 109900,
    "keywords": [
      "Accessories"
    ]
  },
  {
    "id": "new-prod-42-1777864584104",
    "image": "images/products/women-plain-cotton-oversized-sweater-gray.jpg",
    "name": "Cozy Fleece Winter Hoodie 81",
    "rating": {
      "stars": 4,
      "count": 154
    },
    "priceCents": 262100,
    "keywords": [
      "Apparel"
    ]
  },
  {
    "id": "new-prod-43-1777864584104",
    "image": "images/products/women-knit-beanie-pom-pom-blue.jpg",
    "name": "Winter Knit Pom Beanie 45",
    "rating": {
      "stars": 3.1,
      "count": 370
    },
    "priceCents": 70700,
    "keywords": [
      "Accessories"
    ]
  },
  {
    "id": "new-prod-44-1777864584104",
    "image": "images/products/women-relaxed-lounge-pants-pink.jpg",
    "name": "Relaxed Lounge Pants 28",
    "rating": {
      "stars": 4.9,
      "count": 434
    },
    "priceCents": 132800,
    "keywords": [
      "Apparel"
    ]
  }
];

export const defaultProducts = productSeed.map((product) => ({
  ...product,
  id: seedProductId(product.id)
}));
