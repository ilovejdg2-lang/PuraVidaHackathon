export type StellarNetwork = "testnet" | "public";

const explorers: Record<StellarNetwork, string> = {
  testnet: "https://stellar.expert/explorer/testnet",
  public: "https://stellar.expert/explorer/public",
};

export function stellarExplorerTxUrl(
  txHash: string,
  network: StellarNetwork = "testnet",
): string {
  const hash = txHash.trim();
  if (!/^[a-fA-F0-9]{64}$/.test(hash)) {
    throw new Error("Hash de transacción inválido");
  }
  return `${explorers[network]}/tx/${hash}`;
}

export function stellarExplorerAccountUrl(
  address: string,
  network: StellarNetwork = "testnet",
): string {
  const value = address.trim();
  if (!/^G[A-Z2-7]{55}$/.test(value)) {
    throw new Error("Cuenta Stellar inválida");
  }
  return `${explorers[network]}/account/${value}`;
}

export function stellarExplorerContractUrl(
  contractId: string,
  network: StellarNetwork = "testnet",
): string {
  const value = contractId.trim();
  if (!/^C[A-Z2-7]{55}$/.test(value)) {
    throw new Error("Contrato Stellar inválido");
  }
  return `${explorers[network]}/contract/${value}`;
}

export function trustlessWorkViewerUrl(contractId: string): string {
  const value = contractId.trim();
  if (!/^C[A-Z2-7]{55}$/.test(value)) {
    throw new Error("Contrato Stellar inválido");
  }
  return `https://viewer.trustlesswork.com/?contract=${encodeURIComponent(value)}`;
}

export function abbreviateId(value: string, edge = 4): string {
  const trimmed = value.trim();
  if (trimmed.length <= edge * 2 + 1) return trimmed;
  return `${trimmed.slice(0, edge)}…${trimmed.slice(-edge)}`;
}

export function safeExplorerTxUrl(
  txHash: string | null | undefined,
  network: StellarNetwork = "testnet",
): string | null {
  if (!txHash) return null;
  try {
    return stellarExplorerTxUrl(txHash, network);
  } catch {
    return null;
  }
}
