import { ServiceUnavailableException } from '@nestjs/common';

export type DemoEscrowRoles = {
  approver: string;
  releaseSigner: string;
  disputeResolver: string;
  platform: string;
};

const stellarPublicKey = /^G[A-Z2-7]{55}$/;
const roleEnvironment = {
  approver: 'ESCROW_DEMO_APPROVER_ADDRESS',
  releaseSigner: 'ESCROW_DEMO_RELEASE_SIGNER_ADDRESS',
  disputeResolver: 'ESCROW_DEMO_DISPUTE_RESOLVER_ADDRESS',
  platform: 'ESCROW_DEMO_PLATFORM_ADDRESS',
} as const;

/**
 * These are public Testnet addresses, but keeping them in server configuration
 * lets the team rotate the demo role accounts without changing application code.
 */
export function demoEscrowRoles(): DemoEscrowRoles {
  const roles = Object.fromEntries(
    Object.entries(roleEnvironment).map(([role, variable]) => {
      const value = process.env[variable]?.trim();
      if (!value) {
        throw new ServiceUnavailableException(
          `Falta configurar ${variable} para los roles del escrow de demo`,
        );
      }
      if (!stellarPublicKey.test(value)) {
        throw new ServiceUnavailableException(
          `${variable} no contiene una direcci├│n Stellar v├ílida`,
        );
      }
      return [role, value];
    }),
  ) as DemoEscrowRoles;

  if (new Set(Object.values(roles)).size !== Object.values(roles).length) {
    throw new ServiceUnavailableException(
      'Las billeteras de roles del escrow de demo deben ser distintas',
    );
  }
  return roles;
}
