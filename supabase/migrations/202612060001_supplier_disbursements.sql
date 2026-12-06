begin;

-- Opción 1 (issue #28): earmark off-chain de un desembolso hacia un proveedor aprobado.
-- El pago on-chain no cambia: el receptor del escrow sigue siendo la billetera de
-- custodia de la organización. Estas columnas registran quién es el proveedor
-- destinatario de la solicitud (organización verificada + su billetera designada
-- en testnet), para que el gate de aprobación y la transparencia distingan el
-- pago a proveedor del desembolso a cuenta general.
alter table resq.campaign_disbursements
  add column recipient_org_id uuid references resq.organizations(id) on delete restrict,
  add column recipient_wallet text check (
    recipient_wallet is null or recipient_wallet ~ '^G[A-Z2-7]{55}$'
  );

-- Un destinatario proveedor requiere organización y billetera juntas; un
-- desembolso a cuenta general las deja ambas en null.
alter table resq.campaign_disbursements
  add constraint campaign_disbursements_supplier_earmark_check
  check ((recipient_org_id is null) = (recipient_wallet is null));

create index campaign_disbursements_supplier_idx
  on resq.campaign_disbursements (recipient_org_id)
  where recipient_org_id is not null;

grant select, insert, update on resq.campaign_disbursements to resq_api;

commit;
