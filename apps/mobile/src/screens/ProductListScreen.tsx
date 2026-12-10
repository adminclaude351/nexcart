import { formatMoney, type Page, type ProductSummary } from '@nexcart/shared';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { api } from '../api/client';
import type { RootStackParamList } from '../navigation/types';
import { colors } from '../theme';

type Props = NativeStackScreenProps<RootStackParamList, 'Products'>;

export function ProductListScreen({ navigation }: Props) {
  const [items, setItems] = useState<ProductSummary[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (nextPage: number, query: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await api<Page<ProductSummary>>(
        `/products?page=${nextPage}&limit=20${query ? `&q=${encodeURIComponent(query)}` : ''}`,
      );
      setItems((prev) => (nextPage === 1 ? res.items : [...prev, ...res.items]));
      setPage(res.page);
      setTotalPages(res.totalPages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => void load(1, q), 300);
    return () => clearTimeout(t);
  }, [q, load]);

  return (
    <View style={styles.screen}>
      <TextInput
        style={styles.search}
        placeholder="Search products"
        value={q}
        onChangeText={setQ}
      />
      {error && <Text style={styles.error}>{error}</Text>}
      <FlatList
        data={items}
        keyExtractor={(p) => p.id}
        numColumns={2}
        columnWrapperStyle={{ gap: 12 }}
        contentContainerStyle={{ gap: 12, padding: 12 }}
        onEndReachedThreshold={0.4}
        onEndReached={() => {
          if (!loading && page < totalPages) void load(page + 1, q);
        }}
        ListFooterComponent={loading ? <ActivityIndicator style={{ margin: 16 }} /> : null}
        renderItem={({ item }) => (
          <Pressable
            style={styles.card}
            onPress={() =>
              navigation.navigate('ProductDetail', { slug: item.slug, name: item.name })
            }
          >
            <Image source={{ uri: item.imageUrl ?? undefined }} style={styles.image} />
            <Text numberOfLines={2} style={styles.name}>
              {item.name}
            </Text>
            <Text style={styles.price}>{formatMoney(item.priceMinor, item.currency)}</Text>
            {!item.inStock && <Text style={styles.error}>Out of stock</Text>}
          </Pressable>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  search: {
    margin: 12,
    marginBottom: 0,
    padding: 12,
    backgroundColor: '#fff',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.line,
  },
  card: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: colors.line,
  },
  image: { width: '100%', aspectRatio: 1, borderRadius: 8, backgroundColor: colors.line },
  name: { marginTop: 8, fontWeight: '600', color: colors.ink },
  price: { marginTop: 4, fontWeight: '700', color: colors.ink },
  error: { color: colors.danger, marginHorizontal: 12 },
});
