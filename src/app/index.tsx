import { useEffect, useRef, useState } from "react";
import {
  Alert,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  Vibration,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useTheme } from "@/hooks/use-theme";

type Mode = "work" | "break";

const DURATIONS: Record<Mode, number> = {
  work: 25 * 60,
  break: 5 * 60,
};

const MODE_INFO: Record<
  Mode,
  { label: string; color: string; doneMessage: string }
> = {
  work: {
    label: "Trabajo",
    color: "#E5484D",
    doneMessage: "¡Pomodoro terminado! Toca descansar 5 minutos.",
  },
  break: {
    label: "Descanso",
    color: "#30A46C",
    doneMessage: "¡Descanso terminado! A trabajar 25 minutos.",
  },
};

function formatTime(totalSeconds: number) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function notifyFinished(message: string) {
  Vibration.vibrate([0, 500, 200, 500, 200, 500]);
  if (Platform.OS === "web") {
    window.alert(message);
  } else {
    Alert.alert("Tiempo cumplido", message);
  }
}

export default function PomodoroScreen() {
  const theme = useTheme();
  const [mode, setMode] = useState<Mode>("work");
  const [secondsLeft, setSecondsLeft] = useState(DURATIONS.work);
  const [isRunning, setIsRunning] = useState(false);
  // Instante (ms) en el que acaba el periodo; así el tiempo es exacto aunque la app se suspenda.
  const endTimeRef = useRef<number | null>(null);

  useEffect(() => {
    if (!isRunning) return;

    const id = setInterval(() => {
      const remaining = Math.max(
        0,
        Math.round((endTimeRef.current! - Date.now()) / 1000),
      );
      setSecondsLeft(remaining);

      if (remaining === 0) {
        clearInterval(id);
        setIsRunning(false);
        endTimeRef.current = null;
        notifyFinished(MODE_INFO[mode].doneMessage);
        const next: Mode = mode === "work" ? "break" : "work";
        setMode(next);
        setSecondsLeft(DURATIONS[next]);
      }
    }, 250);

    return () => clearInterval(id);
  }, [isRunning, mode]);

  const start = () => {
    endTimeRef.current = Date.now() + secondsLeft * 1000;
    setIsRunning(true);
  };

  const pause = () => {
    setIsRunning(false);
    endTimeRef.current = null;
  };

  const reset = () => {
    pause();
    setSecondsLeft(DURATIONS[mode]);
  };

  const switchMode = (next: Mode) => {
    pause();
    setMode(next);
    setSecondsLeft(DURATIONS[next]);
  };

  const accent = MODE_INFO[mode].color;
  const progress = 1 - secondsLeft / DURATIONS[mode];

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: theme.background }]}
    >
      <Text style={[styles.title, { color: theme.text }]}>Pomodoro</Text>

      <View
        style={[
          styles.modeSelector,
          { backgroundColor: theme.backgroundElement },
        ]}
      >
        {(Object.keys(DURATIONS) as Mode[]).map((m) => {
          const selected = m === mode;
          return (
            <Pressable
              key={m}
              onPress={() => switchMode(m)}
              style={[
                styles.modeButton,
                selected && { backgroundColor: MODE_INFO[m].color },
              ]}
            >
              <Text
                style={[
                  styles.modeText,
                  { color: selected ? "#fff" : theme.textSecondary },
                ]}
              >
                {MODE_INFO[m].label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={[styles.timerCircle, { borderColor: accent }]}>
        <Text style={[styles.timerText, { color: theme.text }]}>
          {formatTime(secondsLeft)}
        </Text>
        <Text style={[styles.timerLabel, { color: theme.textSecondary }]}>
          {isRunning ? MODE_INFO[mode].label : "En pausa"}
        </Text>
      </View>

      <View
        style={[
          styles.progressTrack,
          { backgroundColor: theme.backgroundElement },
        ]}
      >
        <View
          style={[
            styles.progressFill,
            { backgroundColor: accent, width: `${progress * 100}%` },
          ]}
        />
      </View>

      <View style={styles.controls}>
        <Pressable
          onPress={isRunning ? pause : start}
          style={({ pressed }) => [
            styles.mainButton,
            { backgroundColor: accent, opacity: pressed ? 0.8 : 1 },
          ]}
        >
          <Text style={styles.mainButtonText}>
            {isRunning ? "Pausar" : "Iniciar"}
          </Text>
        </Pressable>
        <Pressable
          onPress={reset}
          style={({ pressed }) => [
            styles.secondaryButton,
            { borderColor: theme.textSecondary, opacity: pressed ? 0.6 : 1 },
          ]}
        >
          <Text style={[styles.secondaryButtonText, { color: theme.text }]}>
            Reiniciar
          </Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 32,
    paddingHorizontal: 24,
  },
  title: {
    fontSize: 32,
    fontWeight: "700",
  },
  modeSelector: {
    flexDirection: "row",
    borderRadius: 999,
    padding: 4,
  },
  modeButton: {
    paddingVertical: 8,
    paddingHorizontal: 20,
    borderRadius: 999,
  },
  modeText: {
    fontSize: 16,
    fontWeight: "600",
  },
  timerCircle: {
    width: 260,
    height: 260,
    borderRadius: 130,
    borderWidth: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  timerText: {
    fontSize: 64,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  },
  timerLabel: {
    fontSize: 16,
    marginTop: 4,
  },
  progressTrack: {
    width: "100%",
    maxWidth: 320,
    height: 8,
    borderRadius: 4,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
  },
  controls: {
    flexDirection: "row",
    gap: 16,
  },
  mainButton: {
    paddingVertical: 16,
    paddingHorizontal: 40,
    borderRadius: 999,
  },
  mainButtonText: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "700",
  },
  secondaryButton: {
    paddingVertical: 16,
    paddingHorizontal: 28,
    borderRadius: 999,
    borderWidth: 2,
  },
  secondaryButtonText: {
    fontSize: 18,
    fontWeight: "600",
  },
});
