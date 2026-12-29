import type { Category, Product } from "@/types";
// Illustrative demonstration data only. Replace with verified Supabase inventory in Phase 2.
export const categories: Category[] = [
 {slug:"chicken",name:"Chicken",description:"Whole chicken and favourite portions for home and business.",image:"/images/chicken.webp",alt:"Frozen whole chicken on ice"},
 {slug:"turkey",name:"Turkey",description:"Quality turkey selections for soups, grills and celebrations.",image:"/images/turkey.webp",alt:"Frozen turkey portions"},
 {slug:"fish",name:"Fish",description:"Titus, catfish and more, carefully kept frozen.",image:"/images/titus.webp",alt:"Frozen titus fish on ice"},
 {slug:"seafood",name:"Seafood",description:"Prawns and seafood choices for rich, flavourful meals.",image:"/images/prawns.webp",alt:"Frozen prawns on ice"},
 {slug:"meat",name:"Meat",description:"Frozen meat options for everyday cooking and bulk buying.",image:"/images/turkeywings.webp",alt:"Frozen meat portions"},
 {slug:"vegetables",name:"Frozen Vegetables",description:"Colourful vegetables ready when your kitchen needs them.",image:"/images/mixedveg.webp",alt:"Mixed frozen vegetables"},
 {slug:"other",name:"Other Frozen Foods",description:"More frozen essentials for households and food businesses.",image:"/images/vegetables.webp",alt:"Frozen vegetables and ice"},
];
export const products: Product[] = [
 {id:"whole-chicken",name:"Whole Chicken",category:"Chicken",price:6500,originalPrice:7200,image:"/images/chicken.webp",alt:"Whole frozen chicken",available:true,bestSeller:true,unit:"1 kg pack"},
 {id:"chicken-wings",name:"Chicken Wings",category:"Chicken",price:5200,image:"/images/wings.webp",alt:"Frozen chicken wings",available:true,unit:"1 kg pack"},
 {id:"turkey-wings",name:"Turkey Wings",category:"Turkey",price:7200,image:"/images/turkeywings.webp",alt:"Frozen turkey wings",available:true,bestSeller:true,unit:"1 kg pack"},
 {id:"titus-fish",name:"Frozen Titus Fish",category:"Fish",price:5800,originalPrice:6400,image:"/images/titus.webp",alt:"Frozen titus fish",available:true,unit:"1 kg pack"},
 {id:"catfish",name:"Frozen Catfish",category:"Fish",price:4800,image:"/images/catfish2.webp",alt:"Frozen catfish",available:true,unit:"1 kg pack"},
 {id:"prawns",name:"Frozen Prawns",category:"Seafood",price:9500,image:"/images/prawns.webp",alt:"Frozen prawns",available:true,unit:"500 g pack"},
 {id:"mixed-vegetables",name:"Mixed Vegetables",category:"Frozen Vegetables",price:2800,image:"/images/mixedveg.webp",alt:"Mixed frozen vegetables",available:true,unit:"1 kg pack"},
 {id:"turkey-portions",name:"Turkey Portions",category:"Turkey",price:7800,image:"/images/turkey.webp",alt:"Frozen turkey portions",available:false,unit:"1 kg pack"},
];
