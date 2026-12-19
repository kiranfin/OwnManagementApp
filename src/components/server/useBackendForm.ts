import { useState } from "react";
import { ServiceInput, ServiceTestInput } from "../../api/server.api";
import { CheckKind, CheckOptions, DiscoveredService, MonitoredService, ServiceExpect } from "../../types";
import { isServiceKind } from "../../utils/checkKinds";
import { DEFAULT_TIMEOUT_MS, draftOf, EMPTY_TARGET, isTargetValid, MINECRAFT_PORT, optionsFor, TargetDraft, targetOf } from "./backendForm";

/** What a find or a link fills into the form before it opens. */
export type BackendFormPrefill = { kind: CheckKind; name: string; target: string; serverId: string; source: "manual" | "discovered" };

type Params = {
  defaultServerId: string;
  onServerChange: (serverId: string) => void;
  onTest: (input: ServiceTestInput) => void;
  prefill: BackendFormPrefill | null;
  service: MonitoredService | null;
}

function startDraft(kind: CheckKind): TargetDraft {
  return kind === "minecraft" ? { ...EMPTY_TARGET, host: "localhost", port: MINECRAFT_PORT } : EMPTY_TARGET;
}

/** All fields of the backend form. Mount the sheet with a new `key` per opening, the initial values are read once. */
export function useBackendForm({ defaultServerId, onServerChange, onTest, prefill, service }: Params) {
  const initialKind = service?.kind ?? prefill?.kind ?? "http";
  const [kind, setKindState] = useState<CheckKind>(initialKind);
  const [name, setName] = useState(service?.name ?? prefill?.name ?? "");
  const [draft, setDraft] = useState<TargetDraft>(() => {
    const target = service?.target ?? prefill?.target;
    return target ? draftOf(initialKind, target) : startDraft(initialKind);
  });
  const [options, setOptions] = useState<CheckOptions>(() => optionsFor(initialKind, service?.options));
  const [expect, setExpect] = useState<ServiceExpect>(service?.expect ?? "2xx");
  const [timeoutMs, setTimeoutMs] = useState(service?.timeoutMs ?? DEFAULT_TIMEOUT_MS);
  const [source, setSource] = useState<"manual" | "discovered">(prefill?.source ?? "manual");
  const [serverId, setServerId] = useState(service?.serverId ?? prefill?.serverId ?? defaultServerId);
  const [pickedKey, setPickedKey] = useState<string | null>(null);
  /** The target the shown test result belongs to. A changed target hides the result until a field is left again. */
  const [testedTarget, setTestedTarget] = useState<string | null>(null);

  const target = targetOf(kind, draft);
  const valid = isTargetValid(kind, target);

  const runTest = (nextKind: CheckKind, nextTarget: string, nextServerId = serverId, nextOptions = options) => {
    setTestedTarget(nextTarget);
    onTest({
      expect: nextKind === "http" ? expect : undefined,
      kind: nextKind,
      options: nextOptions,
      serverId: nextServerId,
      target: nextTarget,
      timeoutMs: isServiceKind(nextKind) ? undefined : timeoutMs
    });
  };

  const setKind = (next: CheckKind) => {
    if (next === kind) return;
    setKindState(next);
    setDraft(startDraft(next));
    setOptions(optionsFor(next, undefined));
    setTestedTarget(null);
    setPickedKey(null);
  };

  const adopt = (item: DiscoveredService) => {
    setKindState(item.kind);
    setOptions(optionsFor(item.kind, undefined));
    setDraft(draftOf(item.kind, item.suggestedTarget));
    setName(item.name);
    setSource("discovered");
    setPickedKey(item.key);
    runTest(item.kind, item.suggestedTarget);
  };

  const pickServer = (id: string) => {
    setServerId(id);
    setTestedTarget(null);
    setPickedKey(null);
    onServerChange(id);
  };

  const testOnBlur = () => {
    if (valid && testedTarget !== target) runTest(kind, target);
  };

  const toInput = (): ServiceInput => ({
    expect: kind === "http" ? expect : undefined,
    kind,
    name: name.trim(),
    options,
    serverId,
    source,
    target,
    timeoutMs: isServiceKind(kind) ? undefined : timeoutMs
  });

  return {
    adopt,
    draft,
    expect,
    kind,
    name,
    options,
    pickedKey,
    pickServer,
    serverId,
    setDraft,
    setExpect,
    setKind,
    setName,
    setOptions,
    setTimeoutMs,
    showsResult: testedTarget === target,
    testOnBlur,
    timeoutMs,
    toInput,
    valid
  };
}
