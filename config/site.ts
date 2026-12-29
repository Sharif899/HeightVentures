export const site = {
  name: "Height Ventures",
  tagline: "Premium Frozen Foods",
  location: "Osogbo, Nigeria",
  whatsappDisplay: "0806 278 3258",
  whatsappNumber: "2348062783258",
  email: "",
  address: "Osogbo, Nigeria",
  socials: [] as {label:string;href:string}[],
};
export const whatsappLink = (message = "Hello Height Ventures, I want to order frozen foods in Osogbo.") =>
  `https://wa.me/${site.whatsappNumber}?text=${encodeURIComponent(message)}`;
