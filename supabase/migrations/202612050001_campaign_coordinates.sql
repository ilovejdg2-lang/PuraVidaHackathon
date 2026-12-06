begin;

alter table resq.campaigns
  add column if not exists latitude numeric(9, 6),
  add column if not exists longitude numeric(9, 6);

alter table resq.campaigns
  drop constraint if exists campaigns_coordinates_pair;

alter table resq.campaigns
  add constraint campaigns_coordinates_pair check (
    (latitude is null and longitude is null)
    or (
      latitude is not null
      and longitude is not null
      and latitude between -90 and 90
      and longitude between -180 and 180
    )
  );

create index if not exists campaigns_geo_idx
  on resq.campaigns (latitude, longitude)
  where latitude is not null and longitude is not null;

commit;
