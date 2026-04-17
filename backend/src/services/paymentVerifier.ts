import { Contract, Interface, JsonRpcProvider, parseUnits } from "ethers";
import { tokenConfigs } from "../config/tokens.js";

const transferEvent = new Interface([
  "event Transfer(address indexed from, address indexed to, uint256 value)"
]);

const erc20Abi = ["function decimals() view returns (uint8)"];
const verifiedTransactions = new Map<string, number>();

function cleanupVerifiedTransactions(ttlMinutes: number) {
  const now = Date.now();
  for (const [txHash, verifiedAt] of verifiedTransactions.entries()) {
    if (now - verifiedAt > ttlMinutes * 60_000) {
      verifiedTransactions.delete(txHash);
    }
  }
}

export async function verifyErc20Payment(params: {
  txHash: string;
  tokenAddress: string;
  expectedAmount: string;
}) {
  const rpcUrl = process.env.RPC_URL;
  const receiver = process.env.RECEIVER_ADDRESS;
  const ttlMinutes = Number(process.env.PAYMENT_TTL_MINUTES || "30");

  if (!rpcUrl || !receiver) {
    throw new Error("服务端缺少 RPC_URL 或 RECEIVER_ADDRESS 配置");
  }

  cleanupVerifiedTransactions(ttlMinutes);
  if (verifiedTransactions.has(params.txHash.toLowerCase())) {
    throw new Error("该交易已被使用，请勿重复提交");
  }

  const supportedToken = tokenConfigs.find(
    (token) => token.address.toLowerCase() === params.tokenAddress.toLowerCase()
  );

  if (!supportedToken) {
    throw new Error("当前代币未在白名单中");
  }

  const provider = new JsonRpcProvider(rpcUrl);
  const receipt = await provider.getTransactionReceipt(params.txHash);
  if (!receipt || receipt.status !== 1) {
    throw new Error("交易不存在或尚未成功");
  }

  const currentBlock = await provider.getBlock("latest");
  const txBlock = await provider.getBlock(receipt.blockNumber);
  if (!currentBlock || !txBlock) {
    throw new Error("无法读取区块信息");
  }

  const ageSeconds = currentBlock.timestamp - txBlock.timestamp;
  if (ageSeconds > ttlMinutes * 60) {
    throw new Error("交易已超过允许验证时效");
  }

  const tokenContract = new Contract(supportedToken.address, erc20Abi, provider);
  const decimals = Number(await tokenContract.decimals());
  const expectedValue = parseUnits(params.expectedAmount, decimals);

  const matchingTransfer = receipt.logs
    .filter((log) => log.address.toLowerCase() === supportedToken.address.toLowerCase())
    .map((log) => {
      try {
        return transferEvent.parseLog(log);
      } catch {
        return null;
      }
    })
    .find((event) => {
      if (!event) {
        return false;
      }

      const toAddress = String(event.args.to).toLowerCase();
      const value = BigInt(event.args.value);
      return toAddress === receiver.toLowerCase() && value >= expectedValue;
    });

  if (!matchingTransfer) {
    throw new Error("未在交易回执中找到符合要求的 ERC20 转账记录");
  }

  verifiedTransactions.set(params.txHash.toLowerCase(), Date.now());

  return {
    success: true,
    message: "支付验证通过"
  };
}
