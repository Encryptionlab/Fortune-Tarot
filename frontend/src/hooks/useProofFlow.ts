import { useState } from "react";
import type { ReadingProofState } from "../types/tarot";

export function useProofFlow() {
  const [proofLoading, setProofLoading] = useState(false);
  const [proofDetailLoading, setProofDetailLoading] = useState(false);
  const [anchorLoading, setAnchorLoading] = useState(false);
  const [proofState, setProofState] = useState<ReadingProofState | null>(null);
  const [proofDetailVisible, setProofDetailVisible] = useState(false);
  const [anchorForm, setAnchorForm] = useState({
    chainId: "84532",
    txHash: "",
    explorerUrl: ""
  });

  return {
    proofLoading,
    setProofLoading,
    proofDetailLoading,
    setProofDetailLoading,
    anchorLoading,
    setAnchorLoading,
    proofState,
    setProofState,
    proofDetailVisible,
    setProofDetailVisible,
    anchorForm,
    setAnchorForm
  };
}
