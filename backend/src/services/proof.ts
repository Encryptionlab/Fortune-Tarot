import { createHash, randomUUID } from "node:crypto";
import { verifyMessage } from "ethers";
import type { ProofRecord } from "../types.js";

const proofRecords = new Map<string, ProofRecord>();

function formatProofMessage(walletAddress: string, textHash: string, timestamp: number) {
  return [
    "Fortune Tarot Reading Proof",
    `Address: ${walletAddress}`,
    `Timestamp: ${timestamp}`,
    `TextHash: ${textHash}`,
    "This signature proves the reading text hash was acknowledged by this wallet."
  ].join("\n");
}

export function hashReadingText(text: string) {
  return `0x${createHash("sha256").update(text, "utf8").digest("hex")}`;
}

export function prepareProof(params: {
  walletAddress: string;
  text: string;
  readingId?: string;
}) {
  const timestamp = Date.now();
  const textHash = hashReadingText(params.text);
  const proofId = randomUUID();
  const message = formatProofMessage(params.walletAddress, textHash, timestamp);

  const record: ProofRecord = {
    proofId,
    readingId: params.readingId,
    textHash,
    walletAddress: params.walletAddress,
    timestamp,
    message,
    status: "prepared",
    createdAt: timestamp
  };

  proofRecords.set(proofId, record);
  return record;
}

export function getProofRecord(proofId: string) {
  return proofRecords.get(proofId) ?? null;
}

export function confirmProofSignature(params: { proofId: string; signature: string }) {
  const record = getProofRecord(params.proofId);
  if (!record) {
    throw new Error("证明记录不存在，请重新生成可验证证明");
  }

  const recoveredAddress = verifyMessage(record.message, params.signature).toLowerCase();
  if (recoveredAddress !== record.walletAddress.toLowerCase()) {
    throw new Error("签名地址与证明记录不匹配");
  }

  const signedRecord: ProofRecord = {
    ...record,
    signature: params.signature,
    status: "signed"
  };

  proofRecords.set(record.proofId, signedRecord);
  return signedRecord;
}

export function attachProofAnchor(params: {
  proofId: string;
  chainId: number;
  txHash: string;
  explorerUrl?: string;
}) {
  const record = getProofRecord(params.proofId);
  if (!record) {
    throw new Error("证明记录不存在，请重新生成可验证证明");
  }

  if (!record.signature) {
    throw new Error("请先完成 proof 签名，再登记链上存证结果");
  }

  const anchoredRecord: ProofRecord = {
    ...record,
    chainId: params.chainId,
    txHash: params.txHash,
    explorerUrl: params.explorerUrl,
    anchoredAt: Date.now(),
    status: "anchored"
  };

  proofRecords.set(record.proofId, anchoredRecord);
  return anchoredRecord;
}

export function verifyProof(params: { proofId: string; text: string }) {
  const record = getProofRecord(params.proofId);
  if (!record) {
    throw new Error("证明记录不存在");
  }

  const inputHash = hashReadingText(params.text);
  const hashMatched = inputHash === record.textHash;
  const signatureMatched = record.signature
    ? verifyMessage(record.message, record.signature).toLowerCase() === record.walletAddress.toLowerCase()
    : false;

  return {
    proofId: record.proofId,
    status: record.status,
    hashMatched,
    signatureMatched,
    onchainAnchored: Boolean(record.txHash && record.chainId),
    textHash: record.textHash,
    walletAddress: record.walletAddress,
    timestamp: record.timestamp,
    signature: record.signature,
    chainId: record.chainId,
    txHash: record.txHash,
    explorerUrl: record.explorerUrl
  };
}
