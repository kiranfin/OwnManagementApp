import { useMemo } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { ArrowLeft, CloudSun, Droplets, MapPin, Navigation, Pencil, RefreshCw, Sun, Wind } from "../../components/ui/icons";
import { Screen } from "../../components/layout/Screen";
import { Card } from "../../components/ui/Card";
import { StateView } from "../../components/ui/StateView";
import { useWeatherForecast } from "../../hooks/useWeatherForecast";
import { useThemeColors } from "../../store/theme.store";
import { selectActiveWeatherLocation, useWeatherSettingsStore } from "../../store/weather.store";
import { AppColors } from "../../theme/colors";
import { WeatherDay, WeatherHour } from "../../types";
import { formatPercent, formatTemperature, formatWeatherDay, formatWeatherTime, weatherIconForCode } from "../../utils/weather";

function valueOrDash(value: number | null | undefined, suffix = "") {
  if (typeof value !== "number") return "--";
  return `${Math.round(value)}${suffix}`;
}

function SectionHeader({ title, subtitle, colors }: { colors: AppColors; subtitle?: string; title: string }) {
  return (
    <View style={styles.sectionHeader}>
      <Text style={[styles.sectionTitle, { color: colors.muted }]}>{title}</Text>
      {subtitle ? <Text style={[styles.sectionSubtitle, { color: colors.muted }]}>{subtitle}</Text> : null}
    </View>
  );
}

function HourCard({ colors, hour }: { colors: AppColors; hour: WeatherHour }) {
  const Icon = weatherIconForCode(hour.weatherCode);

  return (
    <View style={[styles.hourCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <Text style={[styles.hourTime, { color: colors.muted }]}>{formatWeatherTime(hour.time)}</Text>
      <Icon color={colors.primary} size={22} />
      <Text style={[styles.hourTemp, { color: colors.text }]}>{formatTemperature(hour.temperatureC)}</Text>
      <Text style={[styles.hourRain, { color: colors.muted }]}>{formatPercent(hour.precipitationProbabilityPercent)}</Text>
    </View>
  );
}

function DayRow({ colors, day }: { colors: AppColors; day: WeatherDay }) {
  const Icon = weatherIconForCode(day.weatherCode);

  return (
    <View style={styles.dayRow}>
      <View style={styles.dayName}>
        <Icon color={colors.primary} size={18} />
        <Text style={[styles.dayText, { color: colors.text }]}>{formatWeatherDay(day.date)}</Text>
      </View>
      <Text style={[styles.dayCondition, { color: colors.muted }]} numberOfLines={1}>
        {day.weatherLabel}
      </Text>
      <Text style={[styles.dayTemp, { color: colors.text }]}>
        {formatTemperature(day.temperatureMinC)} / {formatTemperature(day.temperatureMaxC)}
      </Text>
    </View>
  );
}

export function WeatherScreen({ navigation }: { navigation?: any }) {
  const colors = useThemeColors();
  const queryClient = useQueryClient();
  const savedLocation = useWeatherSettingsStore(selectActiveWeatherLocation);
  const forecast = useWeatherForecast(72);

  const now = new Date();
  const current = forecast.data?.current ?? null;
  const currentDay = forecast.data?.daily[0] ?? null;
  const nextHours = useMemo(() => {
    const nowTime = now.getTime();
    return (forecast.data?.hourly ?? []).filter((hour) => new Date(hour.time).getTime() >= nowTime - 60 * 60 * 1000).slice(0, 24);
  }, [forecast.data?.hourly, now]);
  const Icon = weatherIconForCode(current?.weatherCode);

  if (forecast.isLoading) {
    return <StateView title="Wetter wird geladen" type="loading" />;
  }

  if (forecast.isError) {
    return <StateView message={forecast.error.message} title="Wetter konnte nicht geladen werden" type="error" />;
  }

  return (
    <Screen>
      <View style={styles.header}>
        <Pressable accessibilityRole="button" onPress={() => navigation?.goBack()} style={[styles.backButton, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <ArrowLeft color={colors.muted} size={18} />
        </Pressable>
        <View style={[styles.headerIcon, { backgroundColor: "#06B6D4" }]}>
          <CloudSun color="#FFFFFF" size={18} />
        </View>
        <View style={styles.headerText}>
          <Text style={[styles.title, { color: colors.text }]}>Wetter</Text>
          <Text style={[styles.locationLine, { color: colors.muted }]} numberOfLines={1}>
            {savedLocation.name}
          </Text>
        </View>
        <View style={styles.headerActions}>
          <Pressable
            accessibilityRole="button"
            onPress={() => navigation?.navigate("WeatherLocations")}
            style={[styles.iconButton, { backgroundColor: colors.card, borderColor: colors.border }]}
          >
            <Pencil color={colors.muted} size={17} />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Wetter aktualisieren"
            onPress={() => {
              queryClient.invalidateQueries({ queryKey: ["weather"] });
              forecast.refetch();
            }}
            style={[styles.iconButton, { backgroundColor: colors.card, borderColor: colors.border }]}
          >
            <RefreshCw color={forecast.isFetching ? colors.primary : colors.muted} size={17} />
          </Pressable>
        </View>
      </View>

      <Card style={[styles.heroCard, { backgroundColor: colors.card }]}>
        <View style={styles.heroTop}>
          <View style={styles.heroPlace}>
            <MapPin color={colors.muted} size={16} />
            <Text style={[styles.heroPlaceText, { color: colors.muted }]}>{savedLocation.label}</Text>
          </View>
          <Text style={[styles.heroUpdated, { color: colors.muted }]}>{current ? formatWeatherTime(current.time) : "--"}</Text>
        </View>
        <View style={styles.heroMain}>
          <View>
            <Text style={[styles.heroTemp, { color: colors.text }]}>{formatTemperature(current?.temperatureC)}</Text>
            <Text style={[styles.heroCondition, { color: colors.text }]}>{current?.weatherLabel ?? "Unbekannt"}</Text>
            <Text style={[styles.heroFeels, { color: colors.muted }]}>Gefühlt {formatTemperature(current?.apparentTemperatureC)}</Text>
          </View>
          <View style={[styles.heroIconWrap, { backgroundColor: `${colors.primary}16` }]}>
            <Icon color={colors.primary} size={48} />
          </View>
        </View>
        <View style={styles.heroStats}>
          <View style={styles.heroStat}>
            <Text style={[styles.statLabel, { color: colors.muted }]}>Max</Text>
            <Text style={[styles.statValue, { color: colors.text }]}>{formatTemperature(currentDay?.temperatureMaxC)}</Text>
          </View>
          <View style={styles.heroStat}>
            <Text style={[styles.statLabel, { color: colors.muted }]}>Min</Text>
            <Text style={[styles.statValue, { color: colors.text }]}>{formatTemperature(currentDay?.temperatureMinC)}</Text>
          </View>
          <View style={styles.heroStat}>
            <Text style={[styles.statLabel, { color: colors.muted }]}>Regen</Text>
            <Text style={[styles.statValue, { color: colors.text }]}>{formatPercent(currentDay?.precipitationProbabilityMaxPercent)}</Text>
          </View>
        </View>
      </Card>

      <View>
        <SectionHeader colors={colors} subtitle="nächste 24 Stunden" title="Stündlich" />
        <ScrollView contentContainerStyle={styles.hourList} horizontal showsHorizontalScrollIndicator={false}>
          {nextHours.map((hour) => (
            <HourCard key={hour.time} colors={colors} hour={hour} />
          ))}
        </ScrollView>
      </View>

      <View>
        <SectionHeader colors={colors} title="Details" />
        <View style={styles.detailGrid}>
          <Card style={styles.detailCard}>
            <Sun color={colors.warning} size={19} />
            <Text style={[styles.detailLabel, { color: colors.muted }]}>UV-Index</Text>
            <Text style={[styles.detailValue, { color: colors.text }]}>{valueOrDash(current?.uvIndex)}</Text>
          </Card>
          <Card style={styles.detailCard}>
            <Droplets color="#0EA5E9" size={19} />
            <Text style={[styles.detailLabel, { color: colors.muted }]}>Luftfeuchte</Text>
            <Text style={[styles.detailValue, { color: colors.text }]}>{formatPercent(current?.relativeHumidityPercent)}</Text>
          </Card>
          <Card style={styles.detailCard}>
            <Wind color={colors.success} size={19} />
            <Text style={[styles.detailLabel, { color: colors.muted }]}>Wind</Text>
            <Text style={[styles.detailValue, { color: colors.text }]}>{valueOrDash(current?.windSpeedKmh, " km/h")}</Text>
          </Card>
          <Card style={styles.detailCard}>
            <Navigation color={colors.primary} size={19} />
            <Text style={[styles.detailLabel, { color: colors.muted }]}>Richtung</Text>
            <Text style={[styles.detailValue, { color: colors.text }]}>{valueOrDash(current?.windDirectionDegrees, "°")}</Text>
          </Card>
        </View>
      </View>

      <View>
        <SectionHeader colors={colors} title="Tage" />
        <Card style={styles.dayList}>
          {(forecast.data?.daily ?? []).slice(0, 7).map((day, index) => (
            <View key={day.date}>
              {index > 0 ? <View style={[styles.divider, { backgroundColor: colors.border }]} /> : null}
              <DayRow colors={colors} day={day} />
            </View>
          ))}
        </Card>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  backButton: {
    alignItems: "center",
    borderRadius: 12,
    borderWidth: 1,
    height: 36,
    justifyContent: "center",
    width: 36
  },
  dayCondition: {
    flex: 1,
    fontSize: 12,
    fontWeight: "700",
    textAlign: "right"
  },
  dayList: {
    gap: 0
  },
  dayName: {
    alignItems: "center",
    flexDirection: "row",
    gap: 8,
    width: 108
  },
  dayRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 8,
    minHeight: 46
  },
  dayTemp: {
    fontSize: 13,
    fontWeight: "900",
    textAlign: "right",
    width: 76
  },
  dayText: {
    fontSize: 13,
    fontWeight: "900"
  },
  detailCard: {
    gap: 7,
    minHeight: 104,
    padding: 14,
    width: "48%"
  },
  detailGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12
  },
  detailLabel: {
    fontSize: 12,
    fontWeight: "800"
  },
  detailValue: {
    fontSize: 18,
    fontWeight: "900"
  },
  divider: {
    height: 1
  },
  header: {
    alignItems: "center",
    flexDirection: "row",
    gap: 10,
    marginBottom: 2,
    paddingTop: 8
  },
  headerActions: {
    alignItems: "center",
    flexDirection: "row",
    gap: 8
  },
  headerIcon: {
    alignItems: "center",
    borderRadius: 12,
    height: 36,
    justifyContent: "center",
    width: 36
  },
  headerText: {
    flex: 1
  },
  heroCard: {
    gap: 16
  },
  heroCondition: {
    fontSize: 18,
    fontWeight: "900"
  },
  heroFeels: {
    fontSize: 13,
    fontWeight: "700",
    marginTop: 4
  },
  heroIconWrap: {
    alignItems: "center",
    borderRadius: 26,
    height: 88,
    justifyContent: "center",
    width: 88
  },
  heroMain: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between"
  },
  heroPlace: {
    alignItems: "center",
    flexDirection: "row",
    flex: 1,
    gap: 6
  },
  heroPlaceText: {
    flex: 1,
    fontSize: 13,
    fontWeight: "800"
  },
  heroStat: {
    flex: 1,
    gap: 3
  },
  heroStats: {
    flexDirection: "row",
    gap: 14
  },
  heroTemp: {
    fontSize: 58,
    fontWeight: "900",
    lineHeight: 64
  },
  heroTop: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between"
  },
  heroUpdated: {
    fontSize: 12,
    fontWeight: "800"
  },
  hourCard: {
    alignItems: "center",
    borderRadius: 16,
    borderWidth: 1,
    gap: 8,
    minHeight: 112,
    padding: 12,
    width: 76
  },
  hourList: {
    flexDirection: "row",
    gap: 10
  },
  hourRain: {
    fontSize: 11,
    fontWeight: "800"
  },
  hourTemp: {
    fontSize: 17,
    fontWeight: "900"
  },
  hourTime: {
    fontSize: 11,
    fontWeight: "800"
  },
  iconButton: {
    alignItems: "center",
    borderRadius: 12,
    borderWidth: 1,
    height: 36,
    justifyContent: "center",
    width: 36
  },
  locationButton: {
    alignItems: "center",
    borderRadius: 14,
    flexDirection: "row",
    gap: 10,
    minHeight: 46,
    paddingHorizontal: 14
  },
  locationButtonText: {
    fontSize: 14,
    fontWeight: "900"
  },
  locationCard: {
    gap: 12
  },
  locationLine: {
    fontSize: 13,
    fontWeight: "700",
    marginTop: 1
  },
  pressed: {
    opacity: 0.7
  },
  resultMeta: {
    fontSize: 12,
    fontWeight: "900"
  },
  resultRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 12,
    minHeight: 48
  },
  resultSubtitle: {
    fontSize: 12,
    fontWeight: "700"
  },
  resultText: {
    flex: 1,
    gap: 2
  },
  resultTitle: {
    fontSize: 14,
    fontWeight: "900"
  },
  searchBox: {
    alignItems: "center",
    borderRadius: 14,
    flexDirection: "row",
    gap: 8,
    minHeight: 46,
    paddingHorizontal: 14
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    fontWeight: "800",
    minHeight: 44
  },
  sectionHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 12
  },
  sectionSubtitle: {
    fontSize: 12,
    fontWeight: "800"
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: "900",
    textTransform: "uppercase"
  },
  statLabel: {
    fontSize: 11,
    fontWeight: "800",
    textTransform: "uppercase"
  },
  statValue: {
    fontSize: 15,
    fontWeight: "900"
  },
  title: {
    fontSize: 30,
    fontWeight: "900"
  }
});
