-- The Planets, in its own schema: the Supabase project is shared by the portfolio's apps.
create schema if not exists planets;
grant usage on schema planets to anon, authenticated, service_role;

create table planets.planets (
  slug text primary key,
  position smallint not null unique,
  name_en text not null,
  name_ar text not null,
  colour text not null,
  -- The name of its picture in the quiz, which mustn't give the answer away.
  surface text not null unique,
  radius_km numeric not null,
  rotation numeric not null,
  rotation_unit text not null check (rotation_unit in ('hours', 'days')),
  revolution numeric not null,
  revolution_unit text not null check (revolution_unit in ('days', 'years')),
  celsius smallint not null,
  -- In metres a second, each second.
  gravity numeric not null,
  overview_en text not null,
  structure_en text not null,
  surface_en text not null,
  overview_ar text not null,
  structure_ar text not null,
  surface_ar text not null,
  overview_source text not null,
  structure_source text not null,
  surface_source text not null,
  day_hours numeric not null generated always as (case rotation_unit when 'hours' then rotation else rotation * 24 end) stored,
  year_days numeric not null generated always as (case revolution_unit when 'days' then revolution else revolution * 365.25 end) stored
);

create table planets.rounds (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  name text check (char_length(name) between 1 and 24),
  score integer not null default 0,
  correct smallint not null default 0,
  started_at timestamptz not null default now(),
  finished_at timestamptz
);
create index rounds_owner on planets.rounds (user_id, score desc);
create index rounds_best on planets.rounds (score desc, finished_at) where name is not null;

create table planets.questions (
  round uuid not null references planets.rounds on delete cascade,
  n smallint not null check (n between 1 and 10),
  kind text not null,
  picture text,
  choices text[] not null,
  answer text not null,
  picked text,
  asked_at timestamptz,
  points smallint,
  primary key (round, n)
);

alter table planets.planets enable row level security;
alter table planets.rounds enable row level security;
alter table planets.questions enable row level security;
create policy "everyone reads" on planets.planets for select to anon, authenticated using (true);
-- Everything but `surface`. Rounds and questions are reached only through the functions: the questions hold the answers.
grant select (slug, position, name_en, name_ar, colour, radius_km, rotation, rotation_unit, revolution, revolution_unit, celsius, gravity,
  overview_en, structure_en, surface_en, overview_ar, structure_ar, surface_ar, overview_source, structure_source, surface_source)
  on planets.planets to anon, authenticated;

-- Ten questions, made up on the spot from the facts: seven that compare four planets, and three pictures.
create function planets.play() returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := (select auth.uid());
  v_round uuid;
  v_kind text;
  v_n integer := 0;
  v_choices text[];
  v_answer text;
  v_picture text;
begin
  if v_user is null then raise exception 'signed out' using errcode = '42501'; end if;
  if (select count(*) from planets.rounds where user_id = v_user and started_at > now() - interval '1 hour') >= 30 then raise exception 'too many' using errcode = 'P0001'; end if;
  delete from planets.rounds where user_id = v_user and finished_at is null;
  insert into planets.rounds (user_id) values (v_user) returning id into v_round;
  for v_kind in
    select k from unnest(
      (select array_agg(c) from (select c from unnest(array['biggest', 'smallest', 'shortest-day', 'longest-day', 'longest-year', 'hottest', 'coldest', 'heaviest', 'lightest']) c order by random() limit 7) picked)
      || array['surface', 'surface', 'surface']
    ) k order by random()
  loop
    v_n := v_n + 1;
    v_picture := null;
    if v_kind = 'surface' then
      -- Never the same picture twice.
      select p.slug, p.surface into v_answer, v_picture from planets.planets p
      where not exists (select 1 from planets.questions x where x.round = v_round and x.picture = p.surface) order by random() limit 1;
      select array_agg(slug order by random()) into v_choices from (
        (select slug from planets.planets where slug <> v_answer order by random() limit 3) union all select v_answer) c(slug);
    else
      -- Again, until one is clearly ahead: nobody should lose to the second decimal.
      loop
        with four as (
          select slug, case v_kind when 'biggest' then radius_km when 'smallest' then -radius_km when 'shortest-day' then -day_hours when 'longest-day' then day_hours
            when 'longest-year' then year_days when 'hottest' then celsius when 'coldest' then -celsius when 'heaviest' then gravity else -gravity end as weight
          from planets.planets order by random() limit 4
        ), ranked as (select slug, weight, row_number() over (order by weight desc) as place from four)
        select array_agg(slug order by random()), max(slug) filter (where place = 1) into v_choices, v_answer from ranked
        having max(weight) filter (where place = 1) - max(weight) filter (where place = 2) > 0.05 * abs(max(weight) filter (where place = 1));
        exit when v_answer is not null;
      end loop;
    end if;
    insert into planets.questions (round, n, kind, picture, choices, answer) values (v_round, v_n, v_kind, v_picture, v_choices, v_answer);
  end loop;
  return v_round;
end $$;

-- The next question, without its answer. The clock starts when it is asked, here.
create function planets.ask(p_round uuid) returns table (n smallint, kind text, picture text, choices text[], seconds_left numeric) language plpgsql security definer set search_path = '' as $$
declare v_n smallint;
begin
  select min(x.n) into v_n from planets.questions x join planets.rounds r on r.id = x.round
  where x.round = p_round and r.user_id = (select auth.uid()) and x.points is null;
  update planets.questions x set asked_at = coalesce(x.asked_at, now()) where x.round = p_round and x.n = v_n;
  return query select x.n, x.kind, x.picture, x.choices, greatest(0, 15 - extract(epoch from now() - x.asked_at))::numeric from planets.questions x where x.round = p_round and x.n = v_n;
end $$;

-- 50 for being right, and up to 50 more for being quick. After fifteen seconds it's gone.
create function planets.answer(p_round uuid, p_n integer, p_pick text) returns table (answer text, points smallint, score integer, correct smallint, is_over boolean) language plpgsql security definer set search_path = '' as $$
declare
  v planets.questions;
  v_seconds numeric;
  v_points integer := 0;
begin
  select x.* into v from planets.questions x join planets.rounds r on r.id = x.round
  where x.round = p_round and x.n = p_n and r.user_id = (select auth.uid()) for update of x;
  if v.round is null or v.asked_at is null then raise exception 'not asked' using errcode = 'P0001'; end if;
  if v.points is null then
    v_seconds := extract(epoch from now() - v.asked_at);
    -- A second and a half for the line.
    if p_pick = v.answer and v_seconds <= 16.5 then v_points := 50 + round(50 * greatest(0, 1 - v_seconds / 15)); end if;
    update planets.questions x set picked = left(p_pick, 20), points = v_points where x.round = p_round and x.n = p_n;
    update planets.rounds r set score = r.score + v_points, correct = r.correct + (v_points > 0)::integer,
      finished_at = case when p_n = 10 then now() end where r.id = p_round;
  end if;
  return query select v.answer, coalesce(v.points, v_points::smallint), r.score, r.correct, r.finished_at is not null from planets.rounds r where r.id = p_round;
end $$;

-- Puts a name on a finished round, for the board.
create function planets.sign(p_round uuid, p_name text) returns void language plpgsql security definer set search_path = '' as $$
begin
  update planets.rounds set name = btrim(p_name) where id = p_round and user_id = (select auth.uid()) and finished_at is not null;
  if not found then raise exception 'not finished' using errcode = 'P0001'; end if;
end $$;

-- Each person's best round.
create function planets.board() returns table (place bigint, name text, score integer, correct smallint, is_mine boolean) language sql stable security definer set search_path = '' as $$
  select row_number() over (order by b.score desc, b.finished_at), b.name, b.score, b.correct, b.user_id is not distinct from (select auth.uid())
  from (select distinct on (user_id) * from planets.rounds where name is not null and finished_at is not null order by user_id, score desc, finished_at) b
  order by b.score desc, b.finished_at limit 10
$$;

revoke execute on all functions in schema planets from public;
grant execute on function planets.board to anon, authenticated;
grant execute on function planets.play, planets.ask, planets.answer, planets.sign to authenticated;

insert into planets.planets (slug, position, name_en, name_ar, colour, surface, radius_km, rotation, rotation_unit, revolution, revolution_unit, celsius, gravity,
  overview_en, structure_en, surface_en, overview_ar, structure_ar, surface_ar, overview_source, structure_source, surface_source) values
  ('mercury', 1, 'Mercury', 'عطارد', '#419ebb', 'q7', 2439.7, 58.6, 'days', 87.97, 'days', 430, 3.7,
   'Mercury is the smallest planet in the Solar System and the closest to the Sun. Its orbit around the Sun takes 87.97 Earth days, the shortest of all the Sun’s planets. Mercury is one of four terrestrial planets in the Solar System, and is a rocky body like Earth.',
   'Mercury appears to have a solid silicate crust and mantle overlying a solid, iron sulfide outer core layer, a deeper liquid core layer, and a solid inner core. The planet’s density is the second highest in the Solar System at 5.427 g/cm³, only slightly less than Earth’s density.',
   'Mercury’s surface is similar in appearance to that of the Moon, showing extensive mare-like plains and heavy cratering, indicating that it has been geologically inactive for billions of years. It is more heterogeneous than either Mars’s or the Moon’s.',
   'عطارد أصغر كوكب في المجموعة الشمسية وأقربهم للشمس. بيلف حوالين الشمس في 87.97 يوم من أيام الأرض، ودي أقصر سنة بين كل الكواكب. وهو واحد من أربع كواكب صخرية، وجسمه صخري زي الأرض.',
   'غالبًا عطارد ليه قشرة ووشاح من السيليكات الصلبة، تحتهم طبقة صلبة من كبريتيد الحديد، وبعدها لب سايل، وفي القلب لب صلب. وكثافته 5.427 جم/سم³، تاني أعلى كثافة في المجموعة الشمسية بعد الأرض على طول.',
   'سطح عطارد شبه سطح القمر: سهول واسعة وفوهات كتير، وده معناه إنه جيولوجيًا ساكت من مليارات السنين. ومع كده فيه تنوع أكتر من المريخ ومن القمر.',
   'https://en.wikipedia.org/wiki/Mercury_(planet)',
   'https://en.wikipedia.org/wiki/Mercury_(planet)#Internal_structure',
   'https://en.wikipedia.org/wiki/Mercury_(planet)#Surface_geology'),
  ('venus', 2, 'Venus', 'الزهرة', '#eda249', 'b2', 6051.8, 243, 'days', 224.7, 'days', 471, 8.87,
   'Venus is the second planet from the Sun. It is named after the Roman goddess of love and beauty. As the brightest natural object in Earth’s night sky after the Moon, Venus can cast shadows and can be, on rare occasions, visible to the naked eye in broad daylight.',
   'The similarity in size and density between Venus and Earth suggests they share a similar internal structure: a core, mantle, and crust. Like that of Earth, Venusian core is most likely at least partially liquid because the two planets have been cooling at about the same rate.',
   'Much of the Venusian surface appears to have been shaped by volcanic activity. Venus has several times as many volcanoes as Earth, and it has 167 large volcanoes that are over 100 km (60 mi) across. The only volcanic complex of this size on Earth is the Big Island of Hawaii.',
   'الزهرة تاني كوكب من الشمس، واسمها في الغرب على اسم إلهة الحب والجمال عند الرومان. وهي ألمع حاجة طبيعية في سما الأرض بالليل بعد القمر، ونورها ممكن يعمل ضل، وأوقات نادرة تتشاف بالعين في عز النهار.',
   'الشبه بين الزهرة والأرض في الحجم والكثافة بيقول إن تركيبهم من جوه متقارب: لب ووشاح وقشرة. وغالبًا لب الزهرة سايل ولو جزء منه، لأن الكوكبين بيبردوا بنفس السرعة تقريبًا.',
   'البراكين هي اللي شكّلت معظم سطح الزهرة. فيها أضعاف براكين الأرض، منهم 167 بركان كبير عرضهم فوق 100 كم. والحاجة الوحيدة على الأرض بالحجم ده هي جزيرة هاواي الكبيرة.',
   'https://en.wikipedia.org/wiki/Venus',
   'https://en.wikipedia.org/wiki/Venus#Internal_structure',
   'https://en.wikipedia.org/wiki/Venus#Surface_geology'),
  ('earth', 3, 'Earth', 'الأرض', '#6d2ed5', 'x9', 6371, 0.99, 'days', 365.26, 'days', 16, 9.8,
   'Third planet from the Sun and the only known planet to harbor life. About 29.2% of Earth’s surface is land with remaining 70.8% is covered with water. Earth’s distance from the Sun, physical properties and geological history have allowed life to evolve and thrive.',
   'Earth’s interior, like that of the other terrestrial planets, is divided into layers by their chemical or physical (rheological) properties. The outer layer is a chemically distinct silicate solid crust, which is underlain by a highly viscous solid mantle.',
   'The total surface area of Earth is about 510 million km². The continental crust consists of lower density material such as the igneous rocks granite and andesite. Less common is basalt, a denser volcanic rock that is the primary constituent of the ocean floors.',
   'تالت كوكب من الشمس، والوحيد اللي نعرف إن عليه حياة. حوالي 29.2% من سطحه أرض، والـ 70.8% الباقية مغطياها المية. وبُعده عن الشمس وطبيعته وتاريخه الجيولوجي سمحوا للحياة إنها تتطور وتزدهر.',
   'الأرض من جوه طبقات زي باقي الكواكب الصخرية، حسب خواصها الكيميائية والفيزيائية. الطبقة اللي بره قشرة صلبة من السيليكات، وتحتها وشاح صلب لزج جدًا.',
   'مساحة سطح الأرض حوالي 510 مليون كم². القشرة القارية معمولة من صخور أخف زي الجرانيت والأنديزيت. والبازلت أقل فيها، وهو صخر بركاني أتقل وبيكوّن معظم قاع المحيطات.',
   'https://en.wikipedia.org/wiki/Earth',
   'https://en.wikipedia.org/wiki/Earth#Internal_structure',
   'https://en.wikipedia.org/wiki/Earth#Surface'),
  ('mars', 4, 'Mars', 'المريخ', '#d14c32', 'h4', 3389.5, 1.03, 'days', 1.88, 'years', -28, 3.71,
   'Mars is the fourth planet from the Sun and the second-smallest planet in the Solar System, being larger than only Mercury. In English, Mars carries the name of the Roman god of war and is often referred to as the “Red Planet”.',
   'Like Earth, Mars has differentiated into a dense metallic core overlaid by less dense materials. Scientists initially determined that the core is at least partially liquid. Current models of its interior imply a core consisting primarily of iron and nickel with about 16–17% sulfur.',
   'Mars is a terrestrial planet whose surface consists of minerals containing silicon and oxygen, metals, and other elements that typically make up rock. The surface is primarily composed of tholeiitic basalt, although parts are more silica-rich than typical basalt.',
   'المريخ رابع كوكب من الشمس، وتاني أصغر كوكب في المجموعة الشمسية، ومفيش أصغر منه غير عطارد. اسمه في الغرب على اسم إله الحرب عند الرومان، وكتير بيسمّوه "الكوكب الأحمر".',
   'زي الأرض، المريخ اتقسم من جوه للب معدني كثيف فوقه مواد أخف. العلماء عرفوا الأول إن اللب سايل ولو جزء منه. والنماذج الحالية بتقول إنه حديد ونيكل بالأساس ومعاهم حوالي 16 لـ 17% كبريت.',
   'المريخ كوكب صخري، سطحه معادن فيها سيليكون وأكسجين وفلزات، والعناصر اللي الصخور بتتكوّن منها عادة. ومعظم السطح بازلت ثولييتي، وفي أجزاء منه سيليكا أكتر من البازلت العادي.',
   'https://en.wikipedia.org/wiki/Mars',
   'https://en.wikipedia.org/wiki/Mars#Internal_structure',
   'https://en.wikipedia.org/wiki/Mars#Surface_geology'),
  ('jupiter', 5, 'Jupiter', 'المشتري', '#d83a34', 'm1', 69911, 9.93, 'hours', 11.86, 'years', -108, 24.79,
   'Jupiter is the fifth planet from the Sun and the largest in the Solar System. It is a gas giant with a mass two and a half times that of all the other planets in the Solar System combined, but less than one-thousandth the mass of the Sun.',
   'When the Juno arrived in 2016, it found that Jupiter has a very diffuse core that mixes into its mantle. A possible cause is an impact from a planet of about ten Earth masses a few million years after Jupiter’s formation, which would have disrupted an originally solid Jovian core.',
   'The best known feature of Jupiter is the Great Red Spot, a persistent anticyclonic storm located 22° south of the equator. It is known to have existed since at least 1831, and possibly since 1665.',
   'المشتري خامس كوكب من الشمس وأكبر كوكب في المجموعة الشمسية. عملاق غازي كتلته مرتين ونص قد كل الكواكب التانية مع بعض، ومع كده أقل من واحد على ألف من كتلة الشمس.',
   'لما المسبار جونو وصل سنة 2016 لقى إن لب المشتري منتشر جدًا وداخل في الوشاح. وممكن السبب خبطة من كوكب كتلته عشر أضعاف الأرض، بعد ما المشتري اتكوّن بكام مليون سنة، فكّت لبه اللي كان صلب.',
   'أشهر حاجة في المشتري هي البقعة الحمرا العظيمة، عاصفة ما بتقفش على 22 درجة جنوب خط الاستوا. معروف إنها موجودة من سنة 1831 على الأقل، ويمكن من 1665.',
   'https://en.wikipedia.org/wiki/Jupiter',
   'https://en.wikipedia.org/wiki/Jupiter#Internal_structure',
   'https://en.wikipedia.org/wiki/Jupiter#Great_Red_Spot_and_other_vortices'),
  ('saturn', 6, 'Saturn', 'زحل', '#b87d43', 't6', 58232, 10.8, 'hours', 29.46, 'years', -138, 10.44,
   'Saturn is the sixth planet from the Sun and the second-largest in the Solar System, after Jupiter. It is a gas giant with an average radius of about nine and a half times that of Earth. It only has one-eighth the average density of Earth.',
   'Despite consisting mostly of hydrogen and helium, most of Saturn’s mass is not in the gas phase, because hydrogen becomes a non-ideal liquid when the density is above 0.01 g/cm³, which is reached at a radius containing 99.9% of Saturn’s mass.',
   'The outer atmosphere of Saturn contains 96.3% molecular hydrogen and 3.25% helium by volume. The planet’s most famous feature is its prominent ring system, which is composed mostly of ice particles with a smaller amount of rocky debris and dust.',
   'زحل سادس كوكب من الشمس، وتاني أكبر كوكب في المجموعة الشمسية بعد المشتري. عملاق غازي نص قطره حوالي تسع مرات ونص قد الأرض، بس متوسط كثافته تُمن كثافتها.',
   'مع إن زحل معظمه هيدروجين وهيليوم، معظم كتلته مش غاز، لأن الهيدروجين بيتحول لسايل لما كثافته تعدّي 0.01 جم/سم³، وده بيحصل عند نص قطر جواه 99.9% من كتلة زحل.',
   'الغلاف الجوي الخارجي لزحل فيه 96.3% هيدروجين جزيئي و3.25% هيليوم من حجمه. وأشهر حاجة فيه حلقاته، ومعظمها حبيبات تلج ومعاها شوية صخور وتراب.',
   'https://en.wikipedia.org/wiki/Saturn',
   'https://en.wikipedia.org/wiki/Saturn#Internal_structure',
   'https://en.wikipedia.org/wiki/Saturn#Atmosphere'),
  ('uranus', 7, 'Uranus', 'أورانوس', '#1ec1a2', 'c8', 25362, 17.2, 'hours', 84, 'years', -195, 8.69,
   'Uranus is the seventh planet from the Sun. Its name is a reference to the Greek god of the sky, Uranus according to Greek mythology, was the great-grandfather of Ares. It has the third-largest planetary radius and fourth-largest planetary mass in the Solar System.',
   'The standard model of Uranus’s structure is that it consists of three layers: a rocky (silicate/iron–nickel) core in the centre, an icy mantle in the middle and an outer gaseous hydrogen/helium envelope. The core is relatively small, with a mass of only 0.55 Earth masses.',
   'The composition of Uranus’s atmosphere is different from its bulk, consisting mainly of molecular hydrogen and helium. The helium molar fraction, i.e. the number of helium atoms per molecule of gas, is 0.15±0.03 in the upper troposphere.',
   'أورانوس سابع كوكب من الشمس. اسمه من إله السما عند اليونانيين، اللي كان الجد الأكبر لآريس في الأساطير. وهو تالت أكبر كوكب في نص القطر ورابع أكبر كوكب في الكتلة.',
   'النموذج المعروف لأورانوس تلات طبقات: لب صخري (سيليكات وحديد ونيكل) في النص، ووشاح جليدي حواليه، وغلاف من غاز الهيدروجين والهيليوم بره. واللب صغير، كتلته 0.55 بس من كتلة الأرض.',
   'تركيب الغلاف الجوي لأورانوس مختلف عن باقي الكوكب، ومعظمه هيدروجين جزيئي وهيليوم. ونسبة جزيئات الهيليوم في الغاز 0.15±0.03 في طبقة التروبوسفير العليا.',
   'https://en.wikipedia.org/wiki/Uranus',
   'https://en.wikipedia.org/wiki/Uranus#Internal_structure',
   'https://en.wikipedia.org/wiki/Uranus#Atmosphere'),
  ('neptune', 8, 'Neptune', 'نبتون', '#2d68f0', 'r3', 24622, 16.08, 'hours', 164.79, 'years', -201, 11.15,
   'Neptune is the eighth and farthest-known Solar planet from the Sun. In the Solar System, it is the fourth-largest planet by diameter, the third-most-massive planet, and the densest giant planet. It is 17 times the mass of Earth, more massive than its near-twin Uranus.',
   'Neptune’s internal structure resembles that of Uranus. Its atmosphere forms about 5% to 10% of its mass and extends perhaps 10% to 20% of the way towards the core. Increasing concentrations of methane, ammonia and water are found in the lower regions.',
   'Neptune’s atmosphere is 80% hydrogen and 19% helium. A trace amount of methane is also present. Prominent absorption bands of methane exist at wavelengths above 600 nm, in the red and infrared portion of the spectrum.',
   'نبتون تامن كوكب، وأبعد كوكب معروف عن الشمس. رابع أكبر كوكب في القطر، وتالت أكبر كوكب في الكتلة، وأكثف الكواكب العملاقة. كتلته 17 مرة قد الأرض، وأتقل من توأمه تقريبًا أورانوس.',
   'نبتون من جوه شبه أورانوس. غلافه الجوي من 5 لـ 10% من كتلته، وبيمتد يمكن من 10 لـ 20% من المسافة لحد اللب. وكل ما ننزل لتحت بيزيد تركيز الميثان والأمونيا والمية.',
   'الغلاف الجوي لنبتون 80% هيدروجين و19% هيليوم، وفيه أثر بسيط من الميثان. والميثان ليه نطاقات امتصاص واضحة عند أطوال موجية فوق 600 نانومتر، في الأحمر وتحت الأحمر.',
   'https://en.wikipedia.org/wiki/Neptune',
   'https://en.wikipedia.org/wiki/Neptune#Internal_structure',
   'https://en.wikipedia.org/wiki/Neptune#Atmosphere');
