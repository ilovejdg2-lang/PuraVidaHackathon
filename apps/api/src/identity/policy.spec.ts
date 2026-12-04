import { permits } from './policy.js';
import { verifyCavosMessage } from '@humanitarian-platform/stellar';
import type { Action, OrganizationKind } from '@humanitarian-platform/shared';
const resource = {
  responsibleOrg: 'ong',
  supplierOrg: 'proveedor',
  deliveryAuthor: 'autor',
  reportingOrg: 'albergue',
  receivingOrg: 'albergue',
};
it.each<[Action, string, OrganizationKind, boolean]>([
  ['reportNeed', 'albergue', 'shelter', true],
  ['validateEmergency', 'ong', 'authority', true],
  ['assignSupplier', 'ong', 'ngo', true],
  ['deliver', 'proveedor', 'supplier', true],
  ['receive', 'albergue', 'shelter', true],
  ['approve', 'ong', 'ngo', true],
  ['approve', 'otra', 'ngo', false],
  ['deliver', 'otro', 'supplier', false],
  ['validateEmergency', 'ong', 'ngo', false],
])('Given %s and %s as %s, then access is %s', (action, org, kind, allowed) => {
  expect(permits(action, 'usuario', org, kind, resource, false)).toBe(allowed);
});
it('Given dual membership or the original author, when approving, then denies both', () => {
  expect(permits('approve', 'usuario', 'ong', 'ngo', resource, true)).toBe(
    false,
  );
  expect(permits('approve', 'autor', 'ong', 'ngo', resource, false)).toBe(
    false,
  );
});
it('Given bytes from Cavos 0.7.0, when a UTF-8 challenge changes, then only the original verifies', () => {
  const address = 'GC3K26PMBNTXKWWOJ2VBIOHFEGFSMZHAJYMBV7LPPMYJH56SZMNHUPQ3';
  const sig = Buffer.from(
    '5Fn8x+lWCLA53xjYV13xeJ+o+klyUDsaczIu8XH2axCl630BrortksUKiO5/CqEvakIK/h0AGWOlLGApPE1tDw==',
    'base64',
  );
  expect(verifyCavosMessage(address, 'Guanacaste · 200 paquetes', sig)).toBe(
    true,
  );
  expect(verifyCavosMessage(address, 'Guanacaste · 201 paquetes', sig)).toBe(
    false,
  );
});
