import type {
  Action,
  OrganizationKind,
  ResourceScope,
} from '@humanitarian-platform/shared';
export const capabilities: Record<OrganizationKind, Action[]> = {
  authority: ['validateEmergency', 'reportNeed', 'assignSupplier', 'approve'],
  ngo: ['reportNeed', 'assignSupplier', 'receive', 'approve'],
  shelter: ['reportNeed', 'receive'],
  association: ['reportNeed'],
  supplier: ['deliver'],
};
export function permits(
  action: Action,
  user: string,
  org: string,
  kind: OrganizationKind,
  scope: ResourceScope,
  representsSupplier: boolean,
) {
  if (!capabilities[kind].includes(action)) return false;
  switch (action) {
    case 'validateEmergency':
    case 'assignSupplier':
      return org === scope.responsibleOrg;
    case 'reportNeed':
      return org === scope.reportingOrg;
    case 'deliver':
      return org === scope.supplierOrg;
    case 'receive':
      return org === scope.receivingOrg;
    case 'approve':
      return (
        org === scope.responsibleOrg &&
        !!scope.supplierOrg &&
        !!scope.deliveryAuthor &&
        scope.deliveryAuthor !== user &&
        !representsSupplier &&
        scope.supplierOrg !== org
      );
  }
}
