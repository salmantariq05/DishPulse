export type BranchName = 'Peshawar — University Road (Demo)';
export type DishCategory = 'Pizza' | 'Burgers' | 'BBQ' | 'Karahi' | 'Sides' | 'Drinks' | 'Desserts' | 'Rolls & Shawarma';
export type RigKind = 'pizza' | 'burger' | 'ramen';
export interface DishLayer { indexLabel:string; shortLabel:string; name:string; metricSummary:string; detailScore:string; consistencyPct:number; notes:string; }
export interface BranchBenchmark { branch:BranchName; restaurant:string; live2h:number; liveN:number; recent7d:number; recentN:number; hist90d:number; histN:number; avgPassMinutes:number; }
export interface DishRecord { id:string; name:string; restaurant:string; branch:BranchName; category:DishCategory; price:number; station:string; imageUrl:string; imageAlt:string; rigKind:RigKind; hasDedicated3D:boolean; live2h:number; liveN:number; recent7d:number; recentN:number; hist90d:number; histN:number; passMinutes:number; tastingThesis:string; layers:DishLayer[]; branchBenchmarks:BranchBenchmark[]; }
export interface PulseEvent { id:string; timestamp:string; branch:BranchName; restaurant:string; dishId:string; dishName:string; score:number; passMinutes:number; signalNote:string; status:'above'|'baseline'|'watch'; }
export interface BranchSummary { branch:BranchName; flagshipRestaurant:string; activeStations:number; live2hAvg:number; recent7dAvg:number; hist90dAvg:number; liveSamples:number; avgPassMinutes:number; kitchenNote:string; }
export const BRANCH_LIST:BranchName[]=['Peshawar — University Road (Demo)'];
const DEMO_RESTAURANT='Khyber Table — Fictional Demo';
const branch=BRANCH_LIST[0];
const image=(id:string)=>`https://images.unsplash.com/${id}?auto=format&fit=crop&w=1000&q=85`;
const makeDish=(id:string,name:string,category:DishCategory,description:string,layers:string[],photo:string,rigKind:RigKind='pizza'):DishRecord=>({id,name,restaurant:DEMO_RESTAURANT,branch,category,price:0,station:'Demo menu item',imageUrl:image(photo),imageAlt:`${name} — illustrative food photography`,rigKind,hasDedicated3D:rigKind==='pizza'||rigKind==='burger',live2h:0,liveN:0,recent7d:0,recentN:0,hist90d:0,histN:0,passMinutes:0,tastingThesis:description,layers:layers.map((layer,i)=>({indexLabel:String(i+1).padStart(2,'0'),shortLabel:`${String(i+1).padStart(2,'0')}. ${layer}`,name:layer,metricSummary:'Awaiting reviews',detailScore:'No verified data',consistencyPct:0,notes:`Describe the ${layer.toLowerCase()} based on your own visit. This is a menu anatomy prompt, not a customer rating.`})),branchBenchmarks:[]});
export const INITIAL_DISHES:DishRecord[]=[
makeDish('chicken-tikka-pizza','Chicken Tikka Pizza','Pizza','Pakistani-style pizza concept with chicken tikka, mozzarella, onion and green pepper. Sample menu item; not tied to a real restaurant.',['Golden baked crust','Seasoned pizza base','Pizza sauce','Mozzarella cheese','Chicken tikka pieces','Onion & capsicum','Green chilli & coriander'],'photo-1579751626657-72bc17010498'),
makeDish('chicken-fajita-pizza','Chicken Fajita Pizza','Pizza','Chicken, capsicum, onion, cheese and fajita-style seasoning. Sample menu item.',['Chicken fajita','Mozzarella','Fajita sauce','Capsicum & onion','Baked crust'],'photo-1513104890138-7c749659a591'),
makeDish('malai-boti-pizza','Malai Boti Pizza','Pizza','Creamy malai-boti inspired chicken with cheese and herbs. Sample menu item.',['Malai boti chicken','Mozzarella','Creamy sauce','Onion & herbs','Baked crust'],'photo-1571407970349-bc81e7e96d47'),
makeDish('zinger-burger','Zinger Burger','Burgers','Crispy chicken fillet, lettuce and sauce in a burger bun. Sample menu item.',['Sesame bun','Crispy chicken fillet','Lettuce','Mayo sauce'],'photo-1568901346375-23c9450c58cd','burger'),
makeDish('beef-burger','Beef Burger','Burgers','Beef patty with cheese, salad and sauce. Sample menu item.',['Burger bun','Beef patty','Cheese','Tomato & lettuce','Burger sauce'],'photo-1550547660-d9450f859349','burger'),
makeDish('chapli-kebab-burger','Chapli Kebab Burger','Burgers','Chapli-kebab inspired patty served in a bun with fresh salad. Sample menu item.',['Bun','Chapli kebab patty','Tomato & onion','Chutney'],'photo-1553979459-d2229ba7433a','burger'),
makeDish('chicken-broast','Chicken Broast','Sides','Crispy fried chicken served with sides. Sample menu item.',['Crispy coating','Chicken','Seasoning'],'photo-1626082927389-6cd097cdc6ec'),
makeDish('chicken-malai-boti','Chicken Malai Boti','BBQ','Creamy marinated chicken cooked on a grill. Sample menu item.',['Creamy marinade','Chicken pieces','Charred edges','Mint chutney'],'photo-1544025162-d76694265947'),
makeDish('chicken-karahi','Chicken Karahi','Karahi','Tomato-based chicken karahi with ginger, green chilli and coriander. Sample menu item.',['Chicken','Tomato masala','Ginger & green chilli','Fresh coriander'],'photo-1603894584373-5ac82b2ae398'),
makeDish('chicken-shawarma','Chicken Shawarma','Rolls & Shawarma','Chicken shawarma wrap with salad and garlic sauce. Sample menu item.',['Flatbread','Shawarma chicken','Pickles & salad','Garlic sauce'],'photo-1529006557810-274b9b2fc783'),
makeDish('loaded-fries','Loaded Fries','Sides','Fries with cheese sauce and optional chicken topping. Sample menu item.',['Crispy fries','Cheese sauce','Chicken topping','Seasoning'],'photo-1573080496219-bb080dd4f877'),
makeDish('mint-margarita','Mint Margarita','Drinks','Mint and lime cooler. Sample menu item.',['Mint','Lime','Chilled drink'],'photo-1513558161293-cdaf765edfd4'),
makeDish('gulab-jamun','Gulab Jamun','Desserts','Milk-solid dumplings in fragrant sugar syrup. Sample menu item.',['Milk-solid dumpling','Sugar syrup','Cardamom'],'photo-1666190092159-3a4f7f1b0b4a'),
makeDish('mango-shake','Mango Shake','Drinks','Mango blended with chilled milk. Sample menu item.',['Mango','Milk','Chilled blend'],'photo-1623065422902-30a2d299bbe4'),
];
export const BRANCH_SUMMARIES:BranchSummary[]=[];
export const INITIAL_PULSE_EVENTS:PulseEvent[]=[];
