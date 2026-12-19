import { useEffect, useState } from "react";
import { financeApi } from "../../api/finance.api";
import { useFinanceActions } from "../../hooks/useFinanceActions";
import { useFinanceDialog } from "../../hooks/useFinanceDialog";
import { useAuthStore } from "../../store/auth.store";
import { FintsConnected, FintsConnectForm } from "../../types";
import { connectFormErrors } from "../../utils/financeConnectForm";
import { DIALOG_TIMEOUT_MS } from "../../utils/financeDialog";
import { BottomSheet, BottomSheetScrollView } from "../ui/BottomSheet";
import { StepBar } from "../ui/StepBar";
import { AccountPickStep } from "./AccountPickStep";
import { ApprovalStep } from "./ApprovalStep";
import { FintsAccessStep } from "./FintsAccessStep";

const STEP_TITLES = ["Zugang", "Freigabe", "Konten"] as const;
const EMPTY_FORM: FintsConnectForm = { bankUrl: "", blz: "", loginName: "", pin: "" };

/**
 * Connects the bank in three steps: login, approval in the banking app, choice of accounts. The parent gives it a new
 * `key` for every opening, so a new opening starts with an empty form and no waiting dialog.
 */
export function FintsConnectSheet({ onClose, visible }: { onClose: () => void; visible: boolean }) {
  const token = useAuthStore((state) => state.accessToken) ?? "";
  const dialog = useFinanceDialog<FintsConnected>();
  const { reload, setVisible } = useFinanceActions();
  const [form, setForm] = useState(EMPTY_FORM);
  const [waitingSince, setWaitingSince] = useState<number | null>(null);
  const phase = dialog.state;

  useEffect(() => {
    if (phase.phase === "approval") setWaitingSince((since) => since ?? Date.now());
    // The PIN has done its job once the bank answered, it does not stay in memory longer.
    if (phase.phase === "done") setForm((current) => ({ ...current, pin: "" }));
  }, [phase.phase]);

  const step = phase.phase === "done" ? 3 : phase.phase === "working" || phase.phase === "approval" ? 2 : 1;

  const close = () => {
    dialog.reset();
    // A connection that was created but whose accounts were never chosen keeps its default (the current account).
    if (phase.phase === "done") reload();
    onClose();
  };

  const submit = () => {
    setWaitingSince(null);
    void dialog.run(() => financeApi.connectFints(token, { ...form, bankUrl: form.bankUrl.trim() }));
  };

  return (
    <BottomSheet onClose={close} title="Kreissparkasse verbinden" visible={visible}>
      <StepBar step={step} titles={STEP_TITLES} />
      <BottomSheetScrollView contentContainerStyle={{ paddingBottom: 32, paddingHorizontal: 20 }}>
        {step === 1 ? (
          <FintsAccessStep errors={connectFormErrors(form)} failure={phase.phase === "failed" ? phase.message : null} form={form} onChange={setForm} onSubmit={submit} />
        ) : null}
        {step === 2 ? (
          <ApprovalStep
            challenge={phase.phase === "approval" ? phase.challenge : null}
            deadline={waitingSince === null ? null : waitingSince + DIALOG_TIMEOUT_MS}
            onCancel={() => {
              dialog.reset();
              setWaitingSince(null);
            }}
          />
        ) : null}
        {phase.phase === "done" ? (
          <AccountPickStep
            accounts={phase.result.accounts}
            institution={phase.result.accounts[0]?.institution ?? "Die Bank"}
            onDone={(visibleIds) => setVisible.mutate({ connectionId: phase.result.connectionId, visibleIds }, { onSuccess: onClose })}
            saving={setVisible.isPending}
          />
        ) : null}
      </BottomSheetScrollView>
    </BottomSheet>
  );
}
