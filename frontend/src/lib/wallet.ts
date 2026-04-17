import { BrowserProvider } from "ethers";

declare global {
  interface Window {
    ethereum?: {
      request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
    };
  }
}

export async function connectWallet(): Promise<string> {
  if (!window.ethereum) {
    throw new Error("未检测到钱包插件，请安装 MetaMask 或兼容钱包");
  }

  const provider = new BrowserProvider(window.ethereum);
  await provider.send("eth_requestAccounts", []);
  const signer = await provider.getSigner();
  return signer.getAddress();
}

export async function signMessage(message: string): Promise<string> {
  if (!window.ethereum) {
    throw new Error("未检测到钱包插件，请安装 MetaMask 或兼容钱包");
  }

  const provider = new BrowserProvider(window.ethereum);
  await provider.send("eth_requestAccounts", []);
  const signer = await provider.getSigner();
  return signer.signMessage(message);
}

export async function getWalletProvider(): Promise<BrowserProvider> {
  if (!window.ethereum) {
    throw new Error("未检测到钱包插件");
  }

  return new BrowserProvider(window.ethereum);
}
