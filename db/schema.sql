-- The tables of the site. Safe to run again: psql "$DATABASE_URL_UNPOOLED" -f db/schema.sql

-- Those who get the newsletter. The token stands in their unsubscribe links.
create table if not exists subscribers (
  email text primary key,
  token text not null unique
);

-- New activities in the calendar. A weekly series is one row.
create table if not exists events (
  series text primary key,
  name text not null,
  told boolean not null default false,   -- the club has had a mail about it
  decided boolean not null default false -- the administrator has decided if subscribers get a mail
);

-- Who already has the mail about an activity, until it is decided.
create table if not exists mailed (
  series text not null,
  token text not null,
  primary key (series, token)
);

-- Counts and locks that end by themselves. ends_at is in milliseconds.
create table if not exists marks (
  name text primary key,
  value text not null,
  ends_at bigint not null
);
