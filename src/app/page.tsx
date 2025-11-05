"use client";

import { Button } from '@/components/ui/button';
import { 
  Address, 
  createTransactionMessage, 
  appendTransactionMessageInstructions,
  pipe,
  setTransactionMessageLifetimeUsingBlockhash,
  generateKeyPairSigner,
  setTransactionMessageFeePayer,
  signTransactionMessageWithSigners,
  sendAndConfirmTransactionFactory,
  getSignatureFromTransaction,
  TransactionWithBlockhashLifetime,
  Transaction
} from 'gill'
import {
  getMintSize, 
  getInitializeMintInstruction,
  TOKEN_PROGRAM_ADDRESS
} from '@solana-program/token'
import {
  getMintSize as gillGetMintSize, 
  getInitializeMintInstruction as gillGetInitializeMintInstruction,
  TOKEN_PROGRAM_ADDRESS as GILL_TOKEN_PROGRAM_ADDRESS
} from 'gill/programs/token'
import {
  getCreateAccountInstruction,
} from '@solana-program/system'
import { toast } from 'sonner';
import { useWalletAccountTransactionSigner } from '@wallet-ui/react'
import { useSolana } from '@/components/solana/use-solana';


export default function Home() {
  const { account, client, cluster } = useSolana();
  const signer = account && cluster ? useWalletAccountTransactionSigner(account!, cluster!.id) : undefined

  if (!account || !signer || !cluster) {
    return (
    <main className="flex min-h-screen flex-col items-center justify-center p-24">
      <h1 className="text-4xl font-bold">Gill token bug reprex</h1>
      <div className="w-full max-w-md mt-8">
        <Button className='min-w-full' disabled>Connect wallet</Button>
      </div>
      <div className="w-full max-w-md mt-8">
        <Button className='min-w-full' disabled>Connect wallet</Button>
      </div>
    </main>

    )
  }

  const createAndSignTransaction = async () => {
    try {
      const mintSize = BigInt(getMintSize());
      const [mint, mintRent] = await Promise.all([
          generateKeyPairSigner(),
          client.rpc.getMinimumBalanceForRentExemption(BigInt(mintSize)).send(),
      ]);

      const createAccountInstruction = getCreateAccountInstruction({
        payer: signer,
        newAccount: mint,
        lamports: mintRent,
        space: mintSize,
        programAddress: TOKEN_PROGRAM_ADDRESS,
      });

      const initializeMintInstruction = getInitializeMintInstruction({
        mint: mint.address,
        decimals: 9,
        mintAuthority: signer.address,
      });

      const { value: latestBlockhash } = await client.rpc.getLatestBlockhash().send();

      const transactionMessage = pipe(
        createTransactionMessage({ version: 0 }), 
        (tx) => setTransactionMessageFeePayer(signer.address as Address, tx),
        (tx) => setTransactionMessageLifetimeUsingBlockhash(latestBlockhash, tx),
        (tx) => appendTransactionMessageInstructions([
          createAccountInstruction,
          initializeMintInstruction,
        ], tx),
      );
      
      const transaction = await signTransactionMessageWithSigners(transactionMessage);
      const transactionWithLifetime: Transaction & TransactionWithBlockhashLifetime = {
          ...transaction,
          lifetimeConstraint: latestBlockhash
      }
      const sendAndConfirm = sendAndConfirmTransactionFactory({ 
        rpc: client!.rpc, 
        rpcSubscriptions: client!.rpcSubscriptions 
      })
      await sendAndConfirm(
        // @ts-expect-error bug on gill, resolved in next version
        transactionWithLifetime, 
        { commitment: 'confirmed' }
      );
      console.log("Mint Address:", mint.address);
      console.log("Transaction Signature:", getSignatureFromTransaction(transaction));
      toast.success('Transaction confirmed!');

    } catch (error) {
      console.error('Error:', error);
      toast.error('Transaction failed: ' + (error as Error).message);
    }
  };

  const createAndSignGillTransaction = async () => {
    try {
      const mintSize = BigInt(getMintSize());
      const [mint, mintRent] = await Promise.all([
          generateKeyPairSigner(),
          client.rpc.getMinimumBalanceForRentExemption(BigInt(mintSize)).send(),
      ]);

      const createAccountInstruction = getCreateAccountInstruction({
        payer: signer,
        newAccount: mint,
        lamports: mintRent,
        space: mintSize,
        programAddress: GILL_TOKEN_PROGRAM_ADDRESS,
      });

      const initializeMintInstruction = gillGetInitializeMintInstruction({
        mint: mint.address,
        decimals: 9,
        mintAuthority: signer.address,
      });

      const { value: latestBlockhash } = await client.rpc.getLatestBlockhash().send();

      const transactionMessage = pipe(
        createTransactionMessage({ version: 0 }), 
        (tx) => setTransactionMessageFeePayer(signer.address as Address, tx),
        (tx) => setTransactionMessageLifetimeUsingBlockhash(latestBlockhash, tx),
        (tx) => appendTransactionMessageInstructions([
          createAccountInstruction,
          initializeMintInstruction,
        ], tx),
      );
      
      const transaction = await signTransactionMessageWithSigners(transactionMessage);
      const transactionWithLifetime: Transaction & TransactionWithBlockhashLifetime = {
          ...transaction,
          lifetimeConstraint: latestBlockhash
      }
      const sendAndConfirm = sendAndConfirmTransactionFactory({ 
        rpc: client!.rpc, 
        rpcSubscriptions: client!.rpcSubscriptions 
      })
      await sendAndConfirm(
        // @ts-expect-error bug on gill, resolved in next version
        transactionWithLifetime, 
        { commitment: 'confirmed' }
      );
      console.log("Mint Address:", mint.address);
      console.log("Transaction Signature:", getSignatureFromTransaction(transaction));
      toast.success('Transaction confirmed!');

    } catch (error) {
      console.error('Error:', error);
      toast.error('Transaction failed: ' + (error as Error).message);
    }
  };

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-24">
      <h1 className="text-4xl font-bold">Token Program Test</h1>
      <div className="w-full max-w-md mt-8">
        <Button onClick={async () => await createAndSignTransaction()} className='min-w-full'>Create Token with @solana-program/token</Button>
      </div>
      <div className="w-full max-w-md mt-8">
        <Button onClick={async () => await createAndSignGillTransaction()} className='min-w-full'>Create Token with gill/programs/token</Button>
      </div>
    </main>
  )

}
