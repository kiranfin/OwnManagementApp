import { useState } from "react";
import { View } from "react-native";
import { useClubSearch, useClubTeams } from "../../hooks/useTischtennis";
import { useTischtennisStore } from "../../store/tischtennis.store";
import { TischtennisClub } from "../../types";
import { ALL_TEAMS_VALUE, teamOptions } from "../../utils/tischtennis";
import { Button } from "../ui/Button";
import { LoadingLine } from "../ui/LoadingLine";
import { RadioList } from "../ui/RadioList";
import { SearchField } from "../ui/SearchField";
import { SkeletonRows } from "../ui/Skeleton";
import { Text } from "../ui/Text";

type SetupProps = {
  /** Leaves the setup without saving, only offered when a club is already saved. */
  onCancel?: () => void;
  onDone: () => void;
};

const MIN_SEARCH_LENGTH = 3;

function clubKey(club: TischtennisClub) {
  return `${club.organization}/${club.clubNumber}`;
}

const STEP_COUNT = 2;

/** Step bars, "Schritt 1 von 2", the question as a large title and a hint. */
function StepHeading({ hint, step, title }: { hint: string; step: number; title: string }) {
  return (
    <View className="gap-2">
      <View accessibilityLabel={`Schritt ${step} von ${STEP_COUNT}`} accessible className="flex-row gap-1.5">
        {Array.from({ length: STEP_COUNT }, (_, index) => (
          <View className={`h-1 flex-1 rounded-full ${index < step ? "bg-accent" : "bg-line"}`} key={index} />
        ))}
      </View>
      <Text className="mt-1.5 uppercase" importantForAccessibility="no" tone="accent" variant="caption">
        Schritt {step} von {STEP_COUNT}
      </Text>
      <Text accessibilityRole="header" variant="h2">
        {title}
      </Text>
      <Text tone="soft" variant="bodyS">
        {hint}
      </Text>
    </View>
  );
}

function ClubStep({ onCancel, onPick }: { onCancel?: () => void; onPick: (club: TischtennisClub) => void }) {
  const [text, setText] = useState("");
  const [picked, setPicked] = useState<TischtennisClub | null>(null);
  const search = useClubSearch(text);
  const clubs = search.data ?? [];

  return (
    <View className="gap-4">
      <StepHeading hint="Suche ab 3 Buchstaben. Die Spiele kommen aus click-tt." step={1} title="Welcher Verein?" />
      <SearchField onChangeText={setText} placeholder="Verein suchen" value={text} />
      {search.isError ? (
        <Text tone="danger" variant="bodyS">
          {search.error.message}
        </Text>
      ) : search.isFetching ? (
        <LoadingLine label="Verein wird gesucht" tone="muted" variant="bodyS" />
      ) : clubs.length ? (
        <RadioList
          onChange={(value) => setPicked(clubs.find((club) => clubKey(club) === value) ?? null)}
          options={clubs.map((club) => ({ label: club.name, subtitle: `${club.organization}, Vereinsnummer ${club.clubNumber}`, value: clubKey(club) }))}
          value={picked ? clubKey(picked) : ""}
        />
      ) : text.trim().length >= MIN_SEARCH_LENGTH && search.isSuccess ? (
        <Text tone="muted" variant="bodyS">
          Kein Verein gefunden.
        </Text>
      ) : null}
      <Button block disabled={!picked} onPress={() => picked && onPick(picked)}>
        Weiter
      </Button>
      {onCancel ? (
        <Button block onPress={onCancel} variant="ghost">
          Abbrechen
        </Button>
      ) : null}
    </View>
  );
}

function TeamStep({ club, onBack, onDone }: { club: TischtennisClub; onBack: () => void; onDone: () => void }) {
  const [teamId, setTeamId] = useState(ALL_TEAMS_VALUE);
  const teams = useClubTeams(club.organization, club.clubNumber);
  const setClub = useTischtennisStore((state) => state.setClub);
  const setTeam = useTischtennisStore((state) => state.setTeam);

  const save = () => {
    setClub(club);
    setTeam(teams.data?.find((team) => team.id === teamId) ?? null);
    onDone();
  };

  return (
    <View className="gap-4">
      <StepHeading hint={`Optional. Ohne Auswahl siehst du alle Spiele von ${club.name}.`} step={2} title="Welche Mannschaft?" />
      {teams.isPending ? (
        <SkeletonRows count={3} />
      ) : teams.isError ? (
        <Text tone="danger" variant="bodyS">
          {teams.error.message}
        </Text>
      ) : (
        <RadioList onChange={setTeamId} options={teamOptions(teams.data)} value={teamId} />
      )}
      <Button block onPress={save}>
        Speichern
      </Button>
      <Button block onPress={onBack} variant="ghost">
        Zurück
      </Button>
    </View>
  );
}

/** Two steps: find the club, then optionally pick one team. Saves club and team to the Tischtennis store. */
export function TischtennisSetup({ onCancel, onDone }: SetupProps) {
  const [club, setClub] = useState<TischtennisClub | null>(null);

  return club ? <TeamStep club={club} onBack={() => setClub(null)} onDone={onDone} /> : <ClubStep onCancel={onCancel} onPick={setClub} />;
}
