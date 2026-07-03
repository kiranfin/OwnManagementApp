import { StyleSheet, Text, View } from "react-native";
import { Screen } from "../../components/layout/Screen";
import { Card } from "../../components/ui/Card";
import { StateView } from "../../components/ui/StateView";
import { Muted, SectionTitle, Title } from "../../components/ui/Typography";
import { useDashboardToday } from "../../hooks/useDashboardToday";
import { colors } from "../../theme/colors";
import { Todo } from "../../types";

function TodoLine({ todo }: { todo: Todo }) {
  return (
    <View style={styles.row}>
      <Text style={styles.itemTitle}>{todo.title}</Text>
      <Muted>{todo.priorityLane.replace("_", " ")}</Muted>
    </View>
  );
}

export function TodayScreen() {
  const dashboard = useDashboardToday();

  if (dashboard.isLoading) {
    return <StateView title="Dashboard wird geladen" type="loading" />;
  }

  if (dashboard.isError) {
    return <StateView message={dashboard.error.message} title="Dashboard konnte nicht geladen werden" type="error" />;
  }

  const data = dashboard.data;

  return (
    <Screen>
      <View style={styles.header}>
        <Title>Heute</Title>
        <Muted>{data?.date}</Muted>
      </View>
      <Card>
        <SectionTitle>Main</SectionTitle>
        {data?.todos.main.length ? data.todos.main.map((todo) => <TodoLine key={todo.id} todo={todo} />) : <Muted>Keine Main Todos.</Muted>}
      </Card>
      <Card>
        <SectionTitle>Faellig heute</SectionTitle>
        {data?.todos.dueToday.length ? data.todos.dueToday.map((todo) => <TodoLine key={todo.id} todo={todo} />) : <Muted>Nichts faellig heute.</Muted>}
      </Card>
      <Card>
        <SectionTitle>Ueberfaellig</SectionTitle>
        {data?.todos.overdue.length ? data.todos.overdue.map((todo) => <TodoLine key={todo.id} todo={todo} />) : <Muted>Alles im gruenen Bereich.</Muted>}
      </Card>
      <Card>
        <SectionTitle>Haushalt</SectionTitle>
        {data?.household.dueToday.length ? data.household.dueToday.map((task) => <Text key={task.id} style={styles.itemTitle}>{task.title}</Text>) : <Muted>Keine Aufgaben fuer heute.</Muted>}
      </Card>
      <Card>
        <SectionTitle>Shopping</SectionTitle>
        {data?.shopping.preview.length ? data.shopping.preview.map((list) => <Muted key={list.id}>{list.name}: {list.items.length} offen</Muted>) : <Muted>Keine offenen Einkaufslisten.</Muted>}
      </Card>
      <Card>
        <SectionTitle>Gepinnte Notes</SectionTitle>
        {data?.notes.pinned.length ? data.notes.pinned.map((note) => <Text key={note.id} style={styles.itemTitle}>{note.title}</Text>) : <Muted>Keine gepinnten Notes.</Muted>}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    gap: 4
  },
  itemTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: "700"
  },
  row: {
    gap: 2,
    paddingVertical: 4
  }
});
