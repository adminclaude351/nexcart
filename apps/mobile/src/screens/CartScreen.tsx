import { formatMoney, type CartView } from '@nexcart/shared';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { api, getTokens } from '../api/client';
import type { RootStackParamList } from '../navigation/types';
import { colors } from '../theme';

type Props = NativeStackScreenProps<RootStackParamList, 'Cart'>;

export function CartScreen({ navigation }: Props) {
  const [cart, setCart] = useState<CartView | null>(null);
  const [error, setError] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      api<CartView>('/cart')
        .then(setCart)
        .catch((e: Error) => setError(e.message));
    }, []),
  );

  async function checkout() {
    if (!(await getTokens())) {
      navigation.navigate('Login', { redirectTo: 'Cart' });
      return;
    }
    // NEX-182 (in progress): address form + native payment sheet.
    setError('Mobile checkout is coming soon. Please use the website for now.');
  }

  if (!cart) return <Text style={styles.empty}>{error ?? 'Loading…'}</Text>;
  if (!cart.lines.length) return <Text style={styles.empty}>Your cart is empty.</Text>;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <FlatList
        data={cart.lines}
        keyExtractor={(l) => l.id}
        contentContainerStyle={{ padding: 12, gap: 8 }}
        renderItem={({ item }) => (
          <View style={styles.line}>
            <Text style={{ flex: 1 }}>
              {item.name} × {item.quantity}
            </Text>
            <Text style={{ fontWeight: '600' }}>
              {formatMoney(item.unitPriceMinor * item.quantity)}
            </Text>
          </View>
        )}
      />
      <View style={styles.footer}>
        {cart.discountMinor > 0 && <Text>Discount: −{formatMoney(cart.discountMinor)}</Text>}
        <Text style={styles.total}>Total {formatMoney(cart.totalMinor)}</Text>
        {error && <Text style={{ color: colors.danger }}>{error}</Text>}
        <Pressable style={styles.button} onPress={checkout}>
          <Text style={{ color: '#fff', fontWeight: '700' }}>Checkout</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  empty: { textAlign: 'center', marginTop: 40, color: colors.muted },
  line: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.line,
  },
  footer: {
    padding: 16,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderColor: colors.line,
    gap: 8,
  },
  total: { fontSize: 18, fontWeight: '700' },
  button: { backgroundColor: colors.brand, padding: 14, borderRadius: 10, alignItems: 'center' },
});
