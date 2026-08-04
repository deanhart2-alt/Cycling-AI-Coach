import { Link, Stack } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useColors } from '@/hooks/useColors';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function NotFoundScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();

  return (
    <>
      <Stack.Screen options={{ title: 'Not Found', headerShown: false }} />
      <View style={[styles.container, {
        backgroundColor: c.background,
        paddingTop: insets.top,
        paddingBottom: insets.bottom,
      }]}>
        <Feather name="compass" size={48} color={c.mutedForeground} style={styles.icon} />
        <Text style={[styles.title, { color: c.foreground, fontFamily: 'Inter_700Bold' }]}>
          Page not found
        </Text>
        <Text style={[styles.sub, { color: c.mutedForeground, fontFamily: 'Inter_400Regular' }]}>
          This screen doesn't exist.
        </Text>
        <Link href="/" style={styles.link}>
          <Text style={[styles.linkText, { color: c.primary, fontFamily: 'Inter_600SemiBold' }]}>
            Go to home screen
          </Text>
        </Link>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    gap: 8,
  },
  icon: {
    marginBottom: 8,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    textAlign: 'center',
  },
  sub: {
    fontSize: 15,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 8,
  },
  link: {
    marginTop: 12,
    paddingVertical: 14,
    paddingHorizontal: 28,
  },
  linkText: {
    fontSize: 15,
    fontWeight: '600',
  },
});
