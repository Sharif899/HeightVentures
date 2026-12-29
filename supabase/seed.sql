-- Height Ventures seed: real category names only. No products, prices or stock
-- are invented here. The owner adds verified products in the admin dashboard.
insert into public.categories (name, slug, description, image, display_order) values
  ('Chicken','chicken','Whole chicken and favourite portions for home and business.','/images/chicken.webp',1),
  ('Turkey','turkey','Quality turkey selections for soups, grills and celebrations.','/images/turkey.webp',2),
  ('Fish','fish','Titus, catfish and more, carefully kept frozen.','/images/titus.webp',3),
  ('Seafood','seafood','Prawns and seafood choices for rich, flavourful meals.','/images/prawns.webp',4),
  ('Meat','meat','Frozen meat options for everyday cooking and bulk buying.','/images/turkeywings.webp',5),
  ('Frozen Vegetables','vegetables','Colourful vegetables ready when your kitchen needs them.','/images/mixedveg.webp',6),
  ('Other Frozen Foods','other','More frozen essentials for households and food businesses.','/images/vegetables.webp',7)
on conflict (slug) do nothing;
