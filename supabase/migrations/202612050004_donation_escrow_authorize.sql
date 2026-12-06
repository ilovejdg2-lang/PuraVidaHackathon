begin;

-- Org operators may attest the deployed escrow → donation target link via Nest.
-- Previously only manual SQL (provision role) could insert donation_escrows.
grant select, insert, update on resq.donation_escrows to resq_api;

commit;
