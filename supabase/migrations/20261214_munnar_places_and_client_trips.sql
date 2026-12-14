-- 1. Munnar and the rest of Idukki (Kerala), same shape and rules as the Tamil Nadu places_<district> tables.
-- Locations checked against OpenStreetMap on 2026-12-14. Photos: Wikimedia Commons, credited on /legal/photo-credits.
create table if not exists public.places_idukki (like public.places_theni including all);
alter table public.places_idukki enable row level security;
revoke all on public.places_idukki from anon, authenticated;
grant select on public.places_idukki to anon, authenticated;
drop policy if exists public_read_places_idukki on public.places_idukki;
create policy public_read_places_idukki on public.places_idukki for select using (true);

insert into public.places_idukki
  (name, slug, category, sub_category, description, address, latitude, longitude, entry_fee, timings, best_season, image_url)
values
  ('Attukad Waterfalls', 'attukad-waterfalls', 'falls', 'waterfall', 'Waterfall among tea slopes between Munnar and Pallivasal. Fullest during and just after the monsoon.', 'Pallivasal, near Munnar', 10.0535, 77.0586, null, null, null, 'https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8e/Attukad_Waterfalls1.jpg/1280px-Attukad_Waterfalls1.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail'),
  ('Lakkam Waterfalls', 'lakkam-waterfalls', 'falls', 'waterfall', 'Roadside waterfall on the Munnar to Marayoor road, next to Eravikulam National Park.', 'Munnar–Marayoor road, Idukki', 10.189, 77.1112, null, null, null, 'https://thumb.wikimedia.org/wikipedia/commons/thumb/d/dc/Lakkam_waterfalls_-_munnar.jpg/1280px-Lakkam_waterfalls_-_munnar.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail'),
  ('Cheeyappara Waterfalls', 'cheeyappara-waterfalls', 'falls', 'waterfall', 'Stepped waterfall right beside the Kochi to Munnar highway. A common stop on the drive up to Munnar.', 'Kochi–Munnar highway, near Adimali, Idukki', 10.0541, 76.8299, null, null, null, 'https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b9/Cheeyappara_Falls_in_2021.jpg/1280px-Cheeyappara_Falls_in_2021.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail'),
  ('Valara Waterfalls', 'valara-waterfalls', 'falls', 'waterfall', 'Forest waterfall seen from the Kochi to Munnar highway, close to Cheeyappara.', 'Kochi–Munnar highway, near Adimali, Idukki', 10.0466, 76.8395, null, null, null, null),
  ('Thoovanam Waterfalls', 'thoovanam-waterfalls', 'falls', 'waterfall', 'Waterfall on the Pambar river inside Chinnar Wildlife Sanctuary, reached on a guided forest trek.', 'Chinnar Wildlife Sanctuary, Munnar–Udumalpet road', 10.287, 77.1878, null, null, null, 'https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d5/Thoovanam_Waterfalls.jpg/1280px-Thoovanam_Waterfalls.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail'),
  ('Periyakanal Waterfalls', 'periyakanal-waterfalls', 'falls', 'waterfall', 'Waterfall in the tea country on the Munnar to Thekkady side, also called Power House Waterfalls.', 'Periyakanal, near Munnar', 10.0377, 77.1554, null, null, null, null),
  ('Perumbankuthu Waterfalls', 'perumbankuthu-waterfalls', 'falls', 'waterfall', 'Wide waterfall in the Mankulam forest area west of Munnar.', 'Mankulam, near Munnar', 10.1386, 76.914, null, null, null, null),
  ('Pothamedu Viewpoint', 'pothamedu-viewpoint', 'viewpoint', 'viewpoint', 'Viewpoint over tea, coffee and cardamom plantations a few kilometres from Munnar town.', 'Pothamedu, near Munnar', 10.0596, 77.0641, null, null, null, 'https://thumb.wikimedia.org/wikipedia/commons/thumb/7/77/Pothamedu_Viewpoint%2C_Munnar.jpg/1280px-Pothamedu_Viewpoint%2C_Munnar.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail'),
  ('Top Station', 'top-station', 'viewpoint', 'viewpoint', 'High viewpoint on the Kerala and Tamil Nadu border, looking down to the Theni plains. Mornings are usually clearest.', 'Munnar–Top Station road', 10.1183, 77.2447, null, null, null, 'https://upload.wikimedia.org/wikipedia/commons/c/c5/Munnar_Top_station.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail_unscaled'),
  ('Echo Point', 'echo-point', 'viewpoint', 'viewpoint', 'Lakeside stop on the Top Station road where voices echo off the facing hills.', 'Munnar–Top Station road', 10.1208, 77.1517, null, null, null, 'https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d2/Echo_Point_Munnar-Kerala.jpg/1280px-Echo_Point_Munnar-Kerala.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail'),
  ('Anamudi', 'anamudi', 'hill', 'peak', 'Highest peak in South India at 2,695 m, inside Eravikulam National Park. Best seen from the park; climbing is restricted.', 'Eravikulam National Park, near Munnar', 10.17, 77.0617, null, null, null, 'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/64/Anamudi_peak_-_Elephants_head.jpg/1280px-Anamudi_peak_-_Elephants_head.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail'),
  ('Meesapulimala', 'meesapulimala', 'hill', 'peak', 'One of the highest peaks in the Western Ghats, known for sunrise treks above the clouds. Treks need a booking.', 'Near Munnar', 10.0876, 77.2044, null, null, null, 'https://thumb.wikimedia.org/wikipedia/commons/thumb/0/0c/Meesapulimala.jpg/1280px-Meesapulimala.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail'),
  ('Chokramudi', 'chokramudi', 'hill', 'peak', 'Grassy peak near Gap Road, south-east of Munnar. Check access rules before you go.', 'Near Munnar', 10.0355, 77.1058, null, null, null, null),
  ('Mattupetty Dam', 'mattupetty-dam', 'lake', 'dam', 'Dam and reservoir ringed by tea gardens and forest on the Top Station road, with boating.', 'Mattupetty, near Munnar', 10.1063, 77.1239, null, null, null, 'https://thumb.wikimedia.org/wikipedia/commons/thumb/f/fa/Mattupetty_Dam.jpg/1280px-Mattupetty_Dam.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail'),
  ('Kundala Dam & Lake', 'kundala-dam-lake', 'lake', 'dam', 'Quiet dam and lake between Mattupetty and Top Station, with boating.', 'Kundala, Munnar–Top Station road', 10.1437, 77.1986, null, null, null, 'https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8f/Kundala_Dam_and_Lake.JPG/1280px-Kundala_Dam_and_Lake.JPG?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail'),
  ('Anayirangal Dam', 'anayirangal-dam', 'lake', 'dam', 'Reservoir below tea estates and forest. Wild elephants are sometimes seen around the water.', 'Anayirangal, near Munnar', 10.0094, 77.2074, null, null, null, 'https://upload.wikimedia.org/wikipedia/commons/c/c7/Anayirankal-1.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail_unscaled'),
  ('Eravikulam National Park', 'eravikulam-national-park', 'wildlife', 'national park', 'Home of the Nilgiri tahr and of the neelakurinji, which flowers once in twelve years. The park closes for the calving season, usually February and March.', 'Rajamala, near Munnar', 10.196, 77.0043, null, null, null, 'https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a6/Eravikulam_National_Park-WUS07189.jpg/1280px-Eravikulam_National_Park-WUS07189.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail'),
  ('Chinnar Wildlife Sanctuary', 'chinnar-wildlife-sanctuary', 'wildlife', 'wildlife sanctuary', 'Dry forest sanctuary on the road to Udumalpet, known for the grizzled giant squirrel and star tortoise.', 'Munnar–Udumalpet road', 10.3052, 77.1794, null, null, null, 'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/49/Chinnar5175.jpg/1280px-Chinnar5175.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail'),
  ('Anamudi Shola National Park', 'anamudi-shola-national-park', 'wildlife', 'national park', 'Protected shola forest and grassland north-east of Munnar.', 'Mannavan Shola, near Munnar', 10.2087, 77.1992, null, null, null, 'https://upload.wikimedia.org/wikipedia/commons/9/9d/Anamudi_shola_national_park.JPG?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail_unscaled'),
  ('Pampadum Shola National Park', 'pampadum-shola-national-park', 'wildlife', 'national park', 'Small shola forest park beyond Top Station on the road to Vattavada.', 'Near Top Station, Munnar', 10.1428, 77.2598, null, null, null, 'https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a4/Pampadum_Shola_National_Park-WUS07337.jpg/1280px-Pampadum_Shola_National_Park-WUS07337.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail'),
  ('KDHP Tea Museum', 'kdhp-tea-museum', 'museum', 'museum', 'Museum on Munnar''s tea history, with old machinery and a working tea processing demonstration.', 'Nullatanni, Munnar', 10.0943, 77.0505, null, null, null, 'https://thumb.wikimedia.org/wikipedia/commons/thumb/5/52/Munnar_Tea_Museum_-_Model_Tea_Factory_-_3.jpg/1280px-Munnar_Tea_Museum_-_Model_Tea_Factory_-_3.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail')
on conflict (slug) do nothing;

-- 2. Trip plans staff build for a client in the admin portal and share as a link.
create table if not exists public.client_trips (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  client_name text,
  interests text[] not null default '{}',
  note text,
  days jsonb not null, -- [{ "places": [{ name, category, description, latitude, longitude, image_url }] }]
  created_by text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- No policies: only the staff API (secret key) can list or change plans.
alter table public.client_trips enable row level security;
revoke all on public.client_trips from anon, authenticated;

-- A client opens one plan by its random id; plans cannot be listed.
create or replace function public.get_client_trip(trip_id uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('title', title, 'client_name', client_name, 'note', note, 'days', days)
  from public.client_trips where id = trip_id
$$;
revoke all on function public.get_client_trip(uuid) from public;
grant execute on function public.get_client_trip(uuid) to anon, authenticated;
