import { useFinanceActions } from "../../hooks/useFinanceActions";
import { useScalableLogin } from "../../hooks/useScalableLogin";
import { openInAppBrowser } from "../../utils/news";
import { BottomSheet, BottomSheetScrollView } from "../ui/BottomSheet";
import { StepBar } from "../ui/StepBar";
import { ScalableAllowStep } from "./ScalableAllowStep";
import { ScalableCodeStep } from "./ScalableCodeStep";
import { ScalablePortfolioStep } from "./ScalablePortfolioStep";

const STEP_TITLES = ["Erlauben", "Code", "Depot"] as const;
const SCALABLE_URL = "https://de.scalable.capital";

/** Connects Scalable in three steps without any password in the app: allow it there, confirm a code there, choose the depot. */
export function ScalableConnectSheet({ onClose, visible }: { onClose: () => void; visible: boolean }) {
  const login = useScalableLogin();
  const { chooseDepot } = useFinanceActions();
  const phase = login.state;
  // Starting the login takes a few seconds (the server waits for the code of the CLI), the first step stays on screen with a spinner on its button.
  const step = phase.phase === "choose" ? 3 : phase.phase === "waiting" ? 2 : 1;

  const close = () => {
    login.reset();
    onClose();
  };

  const startLogin = () => void login.start();

  return (
    <BottomSheet onClose={close} title="Scalable verbinden" visible={visible}>
      <StepBar step={step} titles={STEP_TITLES} />
      <BottomSheetScrollView contentContainerStyle={{ gap: 16, paddingBottom: 32, paddingHorizontal: 20 }}>
        {step === 1 ? <ScalableAllowStep failure={phase.phase === "failed" ? phase.message : null} onNext={startLogin} onOpenScalable={() => void openInAppBrowser(SCALABLE_URL)} starting={phase.phase === "starting"} /> : null}
        {phase.phase === "waiting" ? <ScalableCodeStep login={phase.login} onCancel={close} onOpen={() => void openInAppBrowser(phase.login.url)} /> : null}
        {phase.phase === "choose" ? (
          <ScalablePortfolioStep
            onDone={(portfolioId) => chooseDepot.mutate({ connectionId: phase.connectionId, portfolioId }, { onSuccess: close })}
            portfolios={phase.portfolios}
            saving={chooseDepot.isPending}
          />
        ) : null}
      </BottomSheetScrollView>
    </BottomSheet>
  );
}
