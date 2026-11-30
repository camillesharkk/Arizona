set local lock_timeout = '5s';

alter table users add column avatar_url text;
alter table users add constraint users_avatar_url_format check (
  avatar_url ~ '^/api/profile-avatars/[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}/$'
);
create unique index users_profile_avatar_url on users (avatar_url) where avatar_url is not null;

create table profile_avatar_cleanup (
  avatar_url text primary key,
  queued_at timestamptz not null default now()
);

create function queue_previous_profile_avatar() returns trigger language plpgsql as $$
begin
  if new.deleted_at is not null then
    new.avatar_url := null;
  end if;
  if old.avatar_url is not null and new.avatar_url is distinct from old.avatar_url then
    insert into profile_avatar_cleanup (avatar_url) values (old.avatar_url) on conflict do nothing;
  end if;
  return new;
end;
$$;

create trigger users_previous_profile_avatar
before update of avatar_url, deleted_at on users
for each row execute function queue_previous_profile_avatar();
