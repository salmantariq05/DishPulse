export type BranchName = 'SoHo' | 'West Loop' | 'Midtown East' | 'Tribeca';
export type DishCategory = 'Wood-Fired' | 'Butcher & Grill' | 'Handmade Pasta' | 'Broth & Seafood';
export type RigKind = 'pizza' | 'burger' | 'ramen';

export interface DishLayer {
  indexLabel: string;
  shortLabel: string;
  name: string;
  metricSummary: string;
  detailScore: string;
  consistencyPct: number;
  notes: string;
}

export interface BranchBenchmark {
  branch: BranchName;
  restaurant: string;
  live2h: number;
  liveN: number;
  recent7d: number;
  recentN: number;
  hist90d: number;
  histN: number;
  avgPassMinutes: number;
}

export interface DishRecord {
  id: string;
  name: string;
  restaurant: string;
  branch: BranchName;
  category: DishCategory;
  price: number;
  station: string;
  imageUrl: string;
  imageAlt: string;
  rigKind: RigKind;
  hasDedicated3D: boolean;
  live2h: number;
  liveN: number;
  recent7d: number;
  recentN: number;
  hist90d: number;
  histN: number;
  passMinutes: number;
  tastingThesis: string;
  layers: DishLayer[];
  branchBenchmarks: BranchBenchmark[];
}

export interface PulseEvent {
  id: string;
  timestamp: string;
  branch: BranchName;
  restaurant: string;
  dishId: string;
  dishName: string;
  score: number;
  passMinutes: number;
  signalNote: string;
  status: 'above' | 'baseline' | 'watch';
}

export interface BranchSummary {
  branch: BranchName;
  flagshipRestaurant: string;
  activeStations: number;
  live2hAvg: number;
  recent7dAvg: number;
  hist90dAvg: number;
  liveSamples: number;
  avgPassMinutes: number;
  kitchenNote: string;
}

export const BRANCH_LIST: BranchName[] = ['SoHo', 'West Loop', 'Midtown East', 'Tribeca'];

export const INITIAL_DISHES: DishRecord[] = [
  {
    id: 'wood-fired-artisan-pizza',
    name: 'Wood-Fired Artisan Pizza',
    restaurant: 'Ember & Rye',
    branch: 'SoHo',
    category: 'Wood-Fired',
    price: 28,
    station: '900°F Oak Hearth',
    imageUrl: '/src/assets/images/dish_artisan_pizza_1797156302850.jpg',
    imageAlt: 'Wood-Fired Artisan Pizza with blistered sourdough crust and cup-and-char pepperoni',
    rigKind: 'pizza',
    hasDedicated3D: true,
    live2h: 4.9,
    liveN: 24,
    recent7d: 4.7,
    recentN: 186,
    hist90d: 4.6,
    histN: 1420,
    passMinutes: 7.4,
    tastingThesis:
      '72-hour cold-fermented sourdough base blistered at 900°F, layered with crushed San Marzano DOP tomato, drained Fior di Latte, crisp cup-and-char pepperoni, and finishing Calabrian chili oil.',
    layers: [
      {
        indexLabel: '01',
        shortLabel: '01. Fresh Basil',
        name: 'Sweet Basil & Chili Oil',
        metricSummary: '97% • Live 2h',
        detailScore: '97% Aroma • n = 24',
        consistencyPct: 97,
        notes: 'Hand-torn sweet basil applied post-hearth with cold-infused Calabrian chili oil.',
      },
      {
        indexLabel: '02',
        shortLabel: '02. Cup Pepperoni',
        name: 'Cup-and-Char Pepperoni',
        metricSummary: '96% • Live 2h',
        detailScore: '96% Crisp Edge • n = 24',
        consistencyPct: 96,
        notes: 'Natural casing Ezzo pepperoni curling into crisp fat-rendered cups with ruffled prosciutto.',
      },
      {
        indexLabel: '03',
        shortLabel: '03. Cremini & Onion',
        name: 'Cremini & Red Onion',
        metricSummary: '94% • Live 2h',
        detailScore: '94% Caramelized • n = 24',
        consistencyPct: 94,
        notes: 'Thin-sliced cremini roasted dry prior to firing alongside shaved sweet red onion arcs.',
      },
      {
        indexLabel: '04',
        shortLabel: '04. Olives & Peppers',
        name: 'Kalamata & Bell Peppers',
        metricSummary: '93% • Live 2h',
        detailScore: '93% Brine & Char • n = 24',
        consistencyPct: 93,
        notes: 'Halved brined Kalamata olives balanced by blistered yellow and red bell pepper strips.',
      },
      {
        indexLabel: '05',
        shortLabel: '05. Fior di Latte',
        name: 'Fior di Latte Mozzarella',
        metricSummary: '95% • Live 2h',
        detailScore: '95% Blister Melt • n = 24',
        consistencyPct: 95,
        notes: 'Overnight-drained curd giving clean Maillard browning without pooling excess whey.',
      },
      {
        indexLabel: '06',
        shortLabel: '06. San Marzano',
        name: 'San Marzano Tomato',
        metricSummary: '94% • Live 2h',
        detailScore: '94% Bright Acidity • n = 24',
        consistencyPct: 94,
        notes: 'Uncooked hand-milled DOP plum tomatoes seasoned solely with Trapani sea salt.',
      },
      {
        indexLabel: '07',
        shortLabel: '07. Wood-Fired Sourdough Crust',
        name: 'Wood-Fired Sourdough',
        metricSummary: '98% Char & Blister • Live 2h',
        detailScore: '98% Leopard Char • n = 24',
        consistencyPct: 98,
        notes: 'High-hydration stone-milled dough with honeycomb alveoli cornicione and crisp undercarriage.',
      },
    ],
    branchBenchmarks: [
      { branch: 'SoHo', restaurant: 'Ember & Rye', live2h: 4.9, liveN: 24, recent7d: 4.7, recentN: 186, hist90d: 4.6, histN: 1420, avgPassMinutes: 7.4 },
      { branch: 'Tribeca', restaurant: 'Ember & Rye', live2h: 4.7, liveN: 18, recent7d: 4.6, recentN: 152, hist90d: 4.6, histN: 1180, avgPassMinutes: 8.1 },
      { branch: 'West Loop', restaurant: 'Osteria Brava', live2h: 4.6, liveN: 15, recent7d: 4.5, recentN: 129, hist90d: 4.5, histN: 940, avgPassMinutes: 8.6 },
    ],
  },
  {
    id: 'dry-aged-wagyu-smash',
    name: 'Dry-Aged Wagyu Smash',
    restaurant: 'Ember & Rye',
    branch: 'SoHo',
    category: 'Butcher & Grill',
    price: 31,
    station: 'Seasoned Plancha',
    imageUrl:
      'https://lh3.googleusercontent.com/aida/ALJJyrABKlvOUYgYZFiRT-PXgbrdXLM7gYbG6EVc8pugAnRvVxJvukDIIAw8CnZ-wXoLwbY-T4xzKNj29VEBBLNtjHDzI-atgtRLbSrvv9GlepHyGw8pdQtd_bEMuaYnLp5gtauiOI3E9yLagHGSuEAo16OB_Q7A00xtCqgXhdRuBt9KNEUp0Jj5kZHDKllFnV86GPOxCJK4HuqeYwd6o4CfXarHJDchc3FSBb8u4euorYa9BDnJJPveoIxlawI',
    imageAlt: 'Dry-Aged Wagyu Smash Burger on dark charcoal plate',
    rigKind: 'burger',
    hasDedicated3D: true,
    live2h: 4.9,
    liveN: 24,
    recent7d: 4.7,
    recentN: 186,
    hist90d: 4.6,
    histN: 1420,
    passMinutes: 6.8,
    tastingThesis:
      'Double 45-day dry-aged Wagyu chuck patties pressed paper-thin for lacy caramelized edges, stacked with aged Vermont sharp cheddar, smoked shallot jam, house dill pickles, and toasted Hokkaido milk brioche.',
    layers: [
      {
        indexLabel: '01',
        shortLabel: '01. Milk Brioche Crown',
        name: 'Toasted Milk Brioche Crown',
        metricSummary: '96% • Live 2h',
        detailScore: '96% Glaze & Crumb • n = 24',
        consistencyPct: 96,
        notes: 'Clarified butter toasted crown holding structural steam without collapsing.',
      },
      {
        indexLabel: '02',
        shortLabel: '02. Shallot & Pickles',
        name: 'Smoked Shallot & Dill Pickles',
        metricSummary: '95% • Live 2h',
        detailScore: '95% Acid Balance • n = 24',
        consistencyPct: 95,
        notes: 'Crisp brined kosher dill coins cutting the rich marrow-forward beef fat.',
      },
      {
        indexLabel: '03',
        shortLabel: '03. Aged Cheddar',
        name: '24-Month Aged Cheddar',
        metricSummary: '97% • Live 2h',
        detailScore: '97% Emulsion Melt • n = 24',
        consistencyPct: 97,
        notes: 'Double-draped sharp cheddar steamed directly onto the seared crust.',
      },
      {
        indexLabel: '04',
        shortLabel: '04. Wagyu Smash Patties',
        name: '45-Day Dry-Aged Wagyu Patties',
        metricSummary: '98% • Live 2h',
        detailScore: '98% Lace Sear • n = 24',
        consistencyPct: 98,
        notes: '500°F plancha smash yielding crisp filigree edges and juicy ruby center.',
      },
      {
        indexLabel: '05',
        shortLabel: '05. Ember Sauce & Heel',
        name: 'Black Garlic Aioli & Brioche Heel',
        metricSummary: '94% • Live 2h',
        detailScore: '94% Base Crisp • n = 24',
        consistencyPct: 94,
        notes: 'Fermented black garlic emulsion shielding the toasted heel from meat juices.',
      },
    ],
    branchBenchmarks: [
      { branch: 'SoHo', restaurant: 'Ember & Rye', live2h: 4.9, liveN: 24, recent7d: 4.7, recentN: 186, hist90d: 4.6, histN: 1420, avgPassMinutes: 6.8 },
      { branch: 'Tribeca', restaurant: 'Ember & Rye', live2h: 4.8, liveN: 21, recent7d: 4.7, recentN: 174, hist90d: 4.6, histN: 1310, avgPassMinutes: 7.2 },
      { branch: 'Midtown East', restaurant: 'Ember & Rye', live2h: 4.5, liveN: 16, recent7d: 4.5, recentN: 140, hist90d: 4.4, histN: 1095, avgPassMinutes: 8.5 },
    ],
  },
  {
    id: 'charred-octopus-nduja',
    name: 'Charred Octopus & Nduja',
    restaurant: 'Osteria Brava',
    branch: 'West Loop',
    category: 'Broth & Seafood',
    price: 29,
    station: 'Binchotan Grill',
    imageUrl:
      'https://lh3.googleusercontent.com/aida/ALJJyrD0x9uuhIbhXK8zKE3NSZUlN0nnbq-T1v_5jesUBqXaAHbAW62ygJj0giSioxY99meLp9i1YmPwM5sJaqtcECNCBxGiuoSMD0p0P5-nTcH3vGUKqYXzMDYF4yKDCnRwo8eU3jKU8_8NCgv0duB_qEu_2l_0RzHJ8KJDW5YuqqLEVhIDa685vsSh_c6UdwXXu1nXqNOGsFsubEK7JAxPGhLvXJvh_sEO5u5irWuXct3Eliwn9SnUPja8p9JEcg',
    imageAlt: 'Charred Octopus with Calabrian Nduja glaze',
    rigKind: 'pizza',
    hasDedicated3D: false,
    live2h: 4.8,
    liveN: 19,
    recent7d: 4.7,
    recentN: 142,
    hist90d: 4.5,
    histN: 980,
    passMinutes: 9.1,
    tastingThesis:
      'Braised Spanish octopus finished over glowing binchotan until blistered, glossed with warm Calabrian nduja butter, heirloom fingerling coins, and preserved Meyer lemon.',
    layers: [
      {
        indexLabel: '01',
        shortLabel: '01. Lemon & Fennel Pollen',
        name: 'Preserved Lemon & Fennel Pollen',
        metricSummary: '96% • Live 2h',
        detailScore: '96% Citrus Lift • n = 19',
        consistencyPct: 96,
        notes: 'Bright aromatic finish cutting the smoky pork-chili richness.',
      },
      {
        indexLabel: '02',
        shortLabel: '02. Binchotan Tentacle',
        name: 'Charred Mediterranean Octopus',
        metricSummary: '97% • Live 2h',
        detailScore: '97% Tender Bite • n = 19',
        consistencyPct: 97,
        notes: 'Cork-braised 3 hours then hard-seared over white oak charcoal.',
      },
      {
        indexLabel: '03',
        shortLabel: '03. Nduja Emulsion',
        name: 'Spilinga Nduja Glaze',
        metricSummary: '95% • Live 2h',
        detailScore: '95% Heat Calibration • n = 19',
        consistencyPct: 95,
        notes: 'Whipped Calabrian chili salami emulsion clinging evenly to blistered skin.',
      },
      {
        indexLabel: '04',
        shortLabel: '04. Fingerling Base',
        name: 'Confit Fingerling & Chickpea Puree',
        metricSummary: '92% • Live 2h',
        detailScore: '92% Silky Texture • n = 19',
        consistencyPct: 92,
        notes: 'Warm olive-oil whipped cecina base anchoring the plate.',
      },
    ],
    branchBenchmarks: [
      { branch: 'West Loop', restaurant: 'Osteria Brava', live2h: 4.8, liveN: 19, recent7d: 4.7, recentN: 142, hist90d: 4.5, histN: 980, avgPassMinutes: 9.1 },
      { branch: 'SoHo', restaurant: 'Osteria Brava', live2h: 4.7, liveN: 14, recent7d: 4.6, recentN: 118, hist90d: 4.5, histN: 845, avgPassMinutes: 9.6 },
      { branch: 'Tribeca', restaurant: 'Osteria Brava', live2h: 4.6, liveN: 11, recent7d: 4.6, recentN: 96, hist90d: 4.4, histN: 710, avgPassMinutes: 10.2 },
    ],
  },
  {
    id: 'smoked-bone-marrow-ramen',
    name: 'Smoked Bone Marrow Ramen',
    restaurant: 'Kurogane',
    branch: 'Midtown East',
    category: 'Broth & Seafood',
    price: 27,
    station: 'Broth & Noodle Kettle',
    imageUrl:
      'https://lh3.googleusercontent.com/aida/ALJJyrBSXRG5x4vAwIWeAdXmagmkuOYJLkgkTbr46NlQ3vEFRbcKl6LjLQDPPip8atQEfVKbKDRujyNq1cjo4AJACjmQyvXzwisCFoNNqxW9JB1xHA9tQsRNi2A0WvmEkD9eK1KtQhJ6udwJzYRiub7-IVn_hO4rH575Ae-0a0jYWCKdKCsjoJspCeMyCqjVhZLa6yE5wWxKivOh4bKcIW-_DyUd_hHMOvzxNkfblW3v7SO40t1_tuuKr-LEjTac',
    imageAlt: 'Smoked Bone Marrow Ramen in matte black bowl',
    rigKind: 'ramen',
    hasDedicated3D: true,
    live2h: 4.5,
    liveN: 14,
    recent7d: 4.6,
    recentN: 211,
    hist90d: 4.7,
    histN: 1890,
    passMinutes: 5.9,
    tastingThesis:
      '18-hour roasted femur tonkotsu enriched with applewood-smoked bone marrow, springy high-alkaline Tokyo wave noodles, torched pork belly chashu, and soy-cured Ajitama yolk.',
    layers: [
      {
        indexLabel: '01',
        shortLabel: '01. Scallion & Nori',
        name: 'Charred Negi, Nori & Black Garlic Oil',
        metricSummary: '94% • Live 2h',
        detailScore: '94% Aromatic Cap • n = 14',
        consistencyPct: 94,
        notes: 'Mayu burnt garlic oil droplets layered atop crisp Ariake nori and Tokyo scallions.',
      },
      {
        indexLabel: '02',
        shortLabel: '02. Chashu & Ajitama',
        name: 'Torched Chashu & Jammy Ajitama',
        metricSummary: '93% • Live 2h',
        detailScore: '93% Yolk Viscosity • n = 14',
        consistencyPct: 93,
        notes: '6m30s soft-boiled soy egg paired with binchotan-kissed heritage pork belly.',
      },
      {
        indexLabel: '03',
        shortLabel: '03. Smoked Marrow',
        name: 'Applewood-Smoked Bone Marrow',
        metricSummary: '95% • Live 2h',
        detailScore: '95% Emulsion Melt • n = 14',
        consistencyPct: 95,
        notes: 'Torched canoe-cut marrow butter dissolving into the tare-seasoned broth.',
      },
      {
        indexLabel: '04',
        shortLabel: '04. Alkaline Noodles',
        name: '36% Hydration Kansui Noodles',
        metricSummary: '96% • Live 2h',
        detailScore: '96% Snap & Pull • n = 14',
        consistencyPct: 96,
        notes: 'House-extruded rye-blended noodles pulled at exactly 65 seconds.',
      },
      {
        indexLabel: '05',
        shortLabel: '05. 18h Broth & Tare',
        name: '18-Hour Tonkotsu & Shoyu Tare',
        metricSummary: '91% • Live 2h',
        detailScore: '91% Temp 188°F • n = 14',
        consistencyPct: 91,
        notes: 'Slightly lighter collagen body noted in tonight’s second kettle batch vs 90d peak.',
      },
    ],
    branchBenchmarks: [
      { branch: 'Midtown East', restaurant: 'Kurogane', live2h: 4.5, liveN: 14, recent7d: 4.6, recentN: 211, hist90d: 4.7, histN: 1890, avgPassMinutes: 5.9 },
      { branch: 'Tribeca', restaurant: 'Kurogane', live2h: 4.8, liveN: 19, recent7d: 4.7, recentN: 178, hist90d: 4.7, histN: 1510, avgPassMinutes: 5.6 },
      { branch: 'SoHo', restaurant: 'Kurogane', live2h: 4.7, liveN: 16, recent7d: 4.7, recentN: 165, hist90d: 4.6, histN: 1340, avgPassMinutes: 6.1 },
    ],
  },
  {
    id: 'black-truffle-tagliolini',
    name: 'Black Truffle Tagliolini',
    restaurant: 'Osteria Brava',
    branch: 'Tribeca',
    category: 'Handmade Pasta',
    price: 36,
    station: 'Sauté & Pasta Pass',
    imageUrl: '/src/assets/images/dish_truffle_tagliolini_1797156302414.jpg',
    imageAlt: 'Handmade black truffle tagliolini pasta in dark stoneware bowl',
    rigKind: 'pizza',
    hasDedicated3D: false,
    live2h: 4.8,
    liveN: 22,
    recent7d: 4.8,
    recentN: 164,
    hist90d: 4.7,
    histN: 1120,
    passMinutes: 7.9,
    tastingThesis:
      '40-yolk hand-cut tagliolini emulsified in Normandy cultured butter, 36-month Parmigiano Vacche Rosse, and tableside shaved Périgord black winter truffle.',
    layers: [
      {
        indexLabel: '01',
        shortLabel: '01. Périgord Shavings',
        name: 'Freshly Shaved Black Truffle',
        metricSummary: '98% • Live 2h',
        detailScore: '98% Volatile Aroma • n = 22',
        consistencyPct: 98,
        notes: '3g per plate shaved at pass temperature to bloom aromatic esters.',
      },
      {
        indexLabel: '02',
        shortLabel: '02. Butter Emulsion',
        name: 'Vacche Rosse & Cultured Butter',
        metricSummary: '96% • Live 2h',
        detailScore: '96% Gloss Coat • n = 22',
        consistencyPct: 96,
        notes: 'Starch-bound velvety glaze with zero oil separation at the bowl rim.',
      },
      {
        indexLabel: '03',
        shortLabel: '03. 40-Yolk Tagliolini',
        name: 'Hand-Cut Egg Yolk Pasta',
        metricSummary: '97% • Live 2h',
        detailScore: '97% Al Dente Core • n = 22',
        consistencyPct: 97,
        notes: '2mm square-cut ribbons extruded daily at 4 PM prep.',
      },
    ],
    branchBenchmarks: [
      { branch: 'Tribeca', restaurant: 'Osteria Brava', live2h: 4.8, liveN: 22, recent7d: 4.8, recentN: 164, hist90d: 4.7, histN: 1120, avgPassMinutes: 7.9 },
      { branch: 'West Loop', restaurant: 'Osteria Brava', live2h: 4.7, liveN: 17, recent7d: 4.7, recentN: 149, hist90d: 4.6, histN: 1005, avgPassMinutes: 8.2 },
    ],
  },
  {
    id: 'miso-glazed-black-cod',
    name: 'Miso-Glazed Black Cod',
    restaurant: 'Kurogane',
    branch: 'Tribeca',
    category: 'Broth & Seafood',
    price: 42,
    station: 'Salamander & Robata',
    imageUrl: '/src/assets/images/dish_miso_black_cod_1797156303670.jpg',
    imageAlt: 'Caramelized miso-glazed black cod with charred scallions and pickled ginger',
    rigKind: 'ramen',
    hasDedicated3D: false,
    live2h: 4.7,
    liveN: 17,
    recent7d: 4.6,
    recentN: 128,
    hist90d: 4.5,
    histN: 865,
    passMinutes: 10.4,
    tastingThesis:
      '72-hour Saikyo sweet white miso and mirin-cured Alaskan sablefish blistered under high-heat salamander, served with charred negi and house-pickled hajikami ginger.',
    layers: [
      {
        indexLabel: '01',
        shortLabel: '01. Chives & Sesame',
        name: 'Toasted White Sesame & Chive',
        metricSummary: '95% • Live 2h',
        detailScore: '95% Crunch Finish • n = 17',
        consistencyPct: 95,
        notes: 'Micro-diced scallion crown adding crisp green snap.',
      },
      {
        indexLabel: '02',
        shortLabel: '02. Caramelized Lacquer',
        name: 'Saikyo Miso Caramelization',
        metricSummary: '96% • Live 2h',
        detailScore: '96% Blister Lacquer • n = 17',
        consistencyPct: 96,
        notes: 'Even mahogany char without bitter sugar scorching.',
      },
      {
        indexLabel: '03',
        shortLabel: '03. Alaskan Sablefish',
        name: '72h Cured Black Cod Loin',
        metricSummary: '97% • Live 2h',
        detailScore: '97% Petal Flake • n = 17',
        consistencyPct: 97,
        notes: 'High-fat center separating cleanly into silky translucent petals.',
      },
    ],
    branchBenchmarks: [
      { branch: 'Tribeca', restaurant: 'Kurogane', live2h: 4.7, liveN: 17, recent7d: 4.6, recentN: 128, hist90d: 4.5, histN: 865, avgPassMinutes: 10.4 },
      { branch: 'Midtown East', restaurant: 'Kurogane', live2h: 4.6, liveN: 13, recent7d: 4.5, recentN: 112, hist90d: 4.5, histN: 790, avgPassMinutes: 11.1 },
    ],
  },
];

export const BRANCH_SUMMARIES: BranchSummary[] = [
  {
    branch: 'SoHo',
    flagshipRestaurant: 'Ember & Rye',
    activeStations: 6,
    live2hAvg: 4.87,
    recent7dAvg: 4.71,
    hist90dAvg: 4.61,
    liveSamples: 64,
    avgPassMinutes: 7.1,
    kitchenNote: 'Wood-fired hearth & plancha running +0.26 above 90-day baseline across dinner service.',
  },
  {
    branch: 'Tribeca',
    flagshipRestaurant: 'Osteria Brava / Kurogane',
    activeStations: 5,
    live2hAvg: 4.75,
    recent7dAvg: 4.69,
    hist90dAvg: 4.62,
    liveSamples: 58,
    avgPassMinutes: 8.4,
    kitchenNote: 'Fresh truffle tagliolini and sablefish pass holding tightest consistency variance tonight.',
  },
  {
    branch: 'West Loop',
    flagshipRestaurant: 'Osteria Brava',
    activeStations: 5,
    live2hAvg: 4.74,
    recent7dAvg: 4.65,
    hist90dAvg: 4.53,
    liveSamples: 49,
    avgPassMinutes: 8.9,
    kitchenNote: 'Binchotan grill station peaking on charred octopus texture and nduja glaze balance.',
  },
  {
    branch: 'Midtown East',
    flagshipRestaurant: 'Kurogane',
    activeStations: 4,
    live2hAvg: 4.53,
    recent7dAvg: 4.57,
    hist90dAvg: 4.61,
    liveSamples: 37,
    avgPassMinutes: 7.3,
    kitchenNote: 'Broth kettle #2 slightly lighter than 90d peak; monitor bone marrow ramen scores.',
  },
];

export const INITIAL_PULSE_EVENTS: PulseEvent[] = [
  {
    id: 'evt-1',
    timestamp: '2 min ago',
    branch: 'SoHo',
    restaurant: 'Ember & Rye',
    dishId: 'wood-fired-artisan-pizza',
    dishName: 'Wood-Fired Artisan Pizza',
    score: 5.0,
    passMinutes: 6.9,
    signalNote: 'Leopard char 98%, Fior di Latte blister spot-on with crisp pepperoni cups.',
    status: 'above',
  },
  {
    id: 'evt-2',
    timestamp: '6 min ago',
    branch: 'SoHo',
    restaurant: 'Ember & Rye',
    dishId: 'dry-aged-wagyu-smash',
    dishName: 'Dry-Aged Wagyu Smash',
    score: 4.9,
    passMinutes: 6.5,
    signalNote: 'Lacy sear and warm cheddar emulsion; zero bun collapse.',
    status: 'above',
  },
  {
    id: 'evt-3',
    timestamp: '11 min ago',
    branch: 'West Loop',
    restaurant: 'Osteria Brava',
    dishId: 'charred-octopus-nduja',
    dishName: 'Charred Octopus & Nduja',
    score: 4.8,
    passMinutes: 8.8,
    signalNote: 'Binchotan blister clean, nduja heat calibrated with preserved lemon lift.',
    status: 'above',
  },
  {
    id: 'evt-4',
    timestamp: '16 min ago',
    branch: 'Tribeca',
    restaurant: 'Osteria Brava',
    dishId: 'black-truffle-tagliolini',
    dishName: 'Black Truffle Tagliolini',
    score: 4.9,
    passMinutes: 7.6,
    signalNote: 'Silky Vacche Rosse butter glaze and generous tableside Périgord shave.',
    status: 'above',
  },
  {
    id: 'evt-5',
    timestamp: '21 min ago',
    branch: 'Midtown East',
    restaurant: 'Kurogane',
    dishId: 'smoked-bone-marrow-ramen',
    dishName: 'Smoked Bone Marrow Ramen',
    score: 4.3,
    passMinutes: 6.4,
    signalNote: 'Noodles al dente, broth temperature 184°F — slightly lighter body than 90d avg.',
    status: 'watch',
  },
  {
    id: 'evt-6',
    timestamp: '27 min ago',
    branch: 'Tribeca',
    restaurant: 'Kurogane',
    dishId: 'miso-glazed-black-cod',
    dishName: 'Miso-Glazed Black Cod',
    score: 4.7,
    passMinutes: 10.1,
    signalNote: 'Even Saikyo miso lacquer caramelization; translucent petal flake.',
    status: 'baseline',
  },
];
