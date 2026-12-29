import type { Metadata } from "next"; import PageHero from "@/components/ui/PageHero"; import { Why, Wholesale } from "@/components/home/Sections";
export const metadata:Metadata={title:"About Us"};
export default function Page(){return <><PageHero eyebrow="About Height Ventures" title="Quality Frozen Foods, Modern Shopping" text="Height Ventures serves households and businesses in Osogbo with frozen chicken, turkey, fish, seafood, meat and vegetables. Our verified company story will be added by the business." image="/images/chicken.webp" alt="Frozen whole chicken"/><Why/><Wholesale/></>}
