import assert from 'node:assert/strict';
import test from 'node:test';
import { Account, Asset, Keypair, Networks, Operation, TransactionBuilder } from '@stellar/stellar-sdk';
import { verifyPreparedTestnetTransaction } from '../dist/index.js';

test('Given a prepared Testnet transaction, when its signer signs exactly that XDR, then accept it', () => {
  const signer = Keypair.random();
  const destination = Keypair.random();
  const unsigned = new TransactionBuilder(new Account(signer.publicKey(), '1'), {
    fee: '100', networkPassphrase: Networks.TESTNET,
  }).addOperation(Operation.payment({ destination: destination.publicKey(), asset: Asset.native(), amount: '1' }))
    .setTimeout(30).build();
  const preparedXdr = unsigned.toXDR();
  const preparedHash = Buffer.from(unsigned.hash()).toString('hex');
  unsigned.sign(signer);
  assert.equal(verifyPreparedTestnetTransaction(preparedXdr, unsigned.toXDR(), signer.publicKey(), preparedHash), true);
  assert.equal(verifyPreparedTestnetTransaction(preparedXdr, unsigned.toXDR(), destination.publicKey(), preparedHash), false);
  assert.equal(verifyPreparedTestnetTransaction(preparedXdr, unsigned.toXDR(), signer.publicKey(), '0'.repeat(64)), false);
  assert.equal(verifyPreparedTestnetTransaction(preparedXdr, 'not-xdr', signer.publicKey(), preparedHash), false);
});
