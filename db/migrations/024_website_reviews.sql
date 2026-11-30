set local lock_timeout = '5s';

create table if not exists website_reviews (
  id text primary key,
  source text not null check (source in ('external_import', 'website')),
  user_id text references users(id) on delete cascade,
  import_key text unique,
  featured_order smallint unique,
  nickname text not null check (char_length(nickname) between 2 and 32),
  rating smallint not null check (rating between 1 and 5),
  body text not null check (char_length(body) between 20 and 1500),
  state text check (state ~ '^[A-Z]{2}$'),
  city text check (char_length(city) between 1 and 80),
  show_avatar boolean not null default false,
  imported_avatar_path text,
  paraphrased boolean not null default false,
  import_authorization text,
  consent_at timestamptz,
  submitted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  hidden_at timestamptz,
  deleted_at timestamptz,
  check (
    (source = 'website' and user_id is not null and import_key is null and featured_order is null
      and import_authorization is null and imported_avatar_path is null and not paraphrased and submitted_at is not null)
    or
    (source = 'external_import' and user_id is null and import_key is not null and featured_order is not null
      and import_authorization = 'owner_confirmed' and not show_avatar)
  )
);

create unique index if not exists website_reviews_one_active_user_idx
  on website_reviews(user_id) where deleted_at is null and source = 'website';
create index if not exists website_reviews_public_listing_idx
  on website_reviews(source, submitted_at desc, id)
  where hidden_at is null and deleted_at is null and consent_at is not null;

create table if not exists website_review_audit (
  id bigint generated always as identity primary key,
  review_id text not null,
  actor_id text not null,
  action text not null check (action in ('hide', 'restore', 'delete')),
  reason text not null check (char_length(reason) between 1 and 400),
  created_at timestamptz not null default now()
);
create index if not exists website_review_audit_review_idx on website_review_audit(review_id, id desc);

create or replace function protect_website_review_audit() returns trigger language plpgsql as $$
begin
  raise exception 'Website review audit log is append-only';
end
$$;

drop trigger if exists website_review_audit_append_only on website_review_audit;
create trigger website_review_audit_append_only
before update or delete or truncate on website_review_audit
for each statement execute function protect_website_review_audit();

-- The site owner confirmed permission to use the eight supplied reviews and matched photos.
-- consent_at records that permission when imported; submitted_at remains unknown.
insert into website_reviews (id, source, import_key, featured_order, nickname, rating, body, state, city, imported_avatar_path, paraphrased, import_authorization, consent_at) values
  ('lila-rose', 'external_import', 'home-learner-v1:lila-rose', 1, 'Lila Rose', 5, 'The practice bank covered state-specific rules, oath procedures and record-keeping rules. The clear explanations helped me understand every notary requirement.', 'FL', 'Miami', '/images/learner-reviews/lila-rose.webp', false, 'owner_confirmed', now()),
  ('karim-el-said', 'external_import', 'home-learner-v1:karim-el-said', 2, 'Karim El Said', 4, 'The Texas Notary exam is very state-specific, and common sense won’t get you through. This question bank walked me through bond rules, journal requirements and acceptable ID rules perfectly. I felt fully prepared!', 'TX', 'Dallas', '/images/learner-reviews/karim-el-said.webp', false, 'owner_confirmed', now()),
  ('hannah-bennett', 'external_import', 'home-learner-v1:hannah-bennett', 3, 'Hannah Bennett', 3, 'This study set was a lifesaver for my Illinois Notary Public test. The questions about notarial certificates, prohibited acts and seal rules matched the exam style closely. I would recommend it to anyone getting ready.', 'IL', 'Chicago', '/images/learner-reviews/hannah-bennett.webp', false, 'owner_confirmed', now()),
  ('megan-cole', 'external_import', 'home-learner-v1:megan-cole', 4, 'Megan Cole', 4, 'Washington’s notary rules have a lot of unique details, and this resource hit all of them. The practice questions on remote online notarization and ID verification were spot-on.', 'WA', 'Seattle', '/images/learner-reviews/megan-cole.webp', false, 'owner_confirmed', now()),
  ('sofia-mendez', 'external_import', 'home-learner-v1:sofia-mendez', 5, 'Sofia Mendez', 5, 'I was nervous about the Arizona Notary commission test, but this question bank made all the difference. It covered acknowledgments, jurats and record retention with easy-to-follow explanations. I passed with no stress!', 'AZ', 'Phoenix', '/images/learner-reviews/sofia-mendez.webp', false, 'owner_confirmed', now()),
  ('travis-hale', 'external_import', 'home-learner-v1:travis-hale', 6, 'Travis Hale', 4, 'I studied using this platform for my Colorado Notary exam. The questions focused on state laws, notary seal standards and what you cannot notarize. The practice quizzes helped me lock in all the key details.', 'CO', 'Denver', '/images/learner-reviews/travis-hale.webp', false, 'owner_confirmed', now()),
  ('clara-voss', 'external_import', 'home-learner-v1:clara-voss', 7, 'Clara Voss', 5, 'California’s Notary exam is tricky and heavily focused on state regulations. This bank gave me tons of practice on journal entries, fees and identification rules. This is exactly what I needed to pass!', 'CA', 'San Diego', '/images/learner-reviews/clara-voss.webp', false, 'owner_confirmed', now()),
  ('ethan-ward', 'external_import', 'home-learner-v1:ethan-ward', 8, 'Ethan Ward', 4, 'This question bank helped me study notarial acts, certificate wording and record keeping. Great study tool!', 'MA', 'Boston', '/images/learner-reviews/ethan-ward.webp', true, 'owner_confirmed', now())
on conflict (import_key) do nothing;
