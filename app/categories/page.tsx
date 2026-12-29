import type { Metadata } from "next"; import PageHero from "@/components/ui/PageHero"; import { Categories } from "@/components/home/Sections";
export const metadata:Metadata={title:"Frozen Food Categories"};
export default function Page(){return <><PageHero eyebrow="Categories" title="Every Frozen Favourite" text="Chicken, turkey, fish, seafood, meat and vegetables, organised for easy shopping." image="/images/mixedveg.webp" alt="Frozen vegetables"/><Categories/></>}
