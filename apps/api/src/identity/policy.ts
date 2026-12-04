import type {
  Action,
  OrganizationKind,
  ResourceScope,
} from '@humanitarian-platform/shared';
export const capabilities: Record<OrganizationKind, Action[]> = {
  authority: [
    'validateEmergency',
    'reportNeed',
    'assignSupplier',
    'approve',
    'manageCampaign',
  ],
  ngo: ['reportNeed', 'assignSupplier', 'receive', 'approve', 'manageCampaign'],
  shelter: ['reportNeed', 'receive', 'manageCampaign'],
  association: ['reportNeed', 'manageCampaign'],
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
    case 'manageCampaign':
      return org === scope.responsibleOrg;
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
