import { formatMoney, type OrderView } from '@nexcart/shared';
import { useEffect, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { api } from '../api/client';
import { colors } from '../theme';

/** NEX-193/194 (in progress): order detail with tracking timeline and profile editing. */
export function OrdersScreen() {
  const [orders, setOrders] = useState<OrderView[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api<OrderView[]>('/orders')
      .then(setOrders)
      .catch((e: Error) => setError(e.message));
  }, []);

  if (error) return <Text style={styles.msg}>{error}</Text>;
  if (!orders) return <Text style={styles.msg}>Loading…</Text>;

  return (
    <FlatList
      data={orders}
      keyExtractor={(o) => o.id}
      contentContainerStyle={{ padding: 12, gap: 8 }}
      ListEmptyComponent={<Text style={styles.msg}>No orders yet.</Text>}
      renderItem={({ item }) => (
        <View style={styles.row}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontWeight: '700' }}>{item.number}</Text>
            <Text style={{ color: colors.muted }}>{new Date(item.createdAt).toDateString()}</Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text>{formatMoney(item.totalMinor, item.currency)}</Text>
            <Text style={{ color: colors.brand }}>{item.status.replace('_', ' ')}</Text>
          </View>
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  msg: { textAlign: 'center', marginTop: 40, color: colors.muted },
  row: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.line,
  },
});
