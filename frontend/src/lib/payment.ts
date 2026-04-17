import { Contract, parseUnits } from "ethers";
import { getWalletProvider } from "./wallet";
import type { TokenConfig } from "../types/tarot";

const erc20Abi = [
  "function transfer(address to, uint256 value) returns (bool)"
];

export async function payWithToken(token: TokenConfig, amount: string, receiver: string): Promise<string> {
  const provider = await getWalletProvider();
  const signer = await provider.getSigner();
  const contract = new Contract(token.address, erc20Abi, signer);
  const tx = await contract.transfer(receiver, parseUnits(amount, token.decimals));
  const receipt = await tx.wait();

  if (!receipt) {
    throw new Error("交易未上链确认");
  }

  return receipt.hash;
}

