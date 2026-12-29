export type Category = { slug:string; name:string; description:string; image:string; alt:string };
export type Product = { id:string; name:string; category:string; price:number; originalPrice?:number; image:string; alt:string; available:boolean; bestSeller?:boolean; unit:string };
