begin;

alter table resq.campaigns
  add column platform_fee_bps integer check (
    platform_fee_bps is null
    or (platform_fee_bps between 0 and 10000)
  );

comment on column resq.campaigns.platform_fee_bps is
  'Fee de plataforma por campaña en puntos básicos (0..10000). '
  'NULL = usa el default global del entorno (PLATFORM_FEE_BPS).';

commit;
