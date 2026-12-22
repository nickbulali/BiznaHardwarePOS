begin;
select plan(2);

select ok(
  exists (select 1 from pg_publication where pubname = 'powersync'),
  'the powersync publication exists'
);

select ok(
  not exists (select 1 from pg_publication where pubname = 'powersync' and puballtables),
  'the powersync publication lists tables explicitly instead of publishing every table'
);

select * from finish();
rollback;
