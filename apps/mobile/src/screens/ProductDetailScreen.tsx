import { formatMoney, type ProductDetail } from '@nexcart/shared';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { api, setCartToken } from '../api/client';
import { ZoomableImage } from '../components/ZoomableImage';
import type { RootStackParamList } from '../navigation/types';
import { colors } from '../theme';

type Props = NativeStackScreenProps<RootStackParamList, 'ProductDetail'>;

export function ProductDetailScreen({ route, navigation }: Props) {
  const [product, setProduct] = useState<ProductDetail | null>(null);
  const [active, setActive] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    navigation.setOptions({ title: route.params.name });
    api<ProductDetail>(`/products/${route.params.slug}`)
      .then(setProduct)
      .catch((e: Error) => setError(e.message));
  }, [route.params, navigation]);

  async function addToCart() {
    if (!product) return;
    setBusy(true);
    try {
      const cart = await api<{ guestToken: string | null }>('/cart/items', {
        method: 'POST',
        body: JSON.stringify({ productId: product.id, quantity: 1 }),
      });
      if (cart.guestToken) await setCartToken(cart.guestToken);
      navigation.navigate('Cart');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (!product)
    return error ? (
      <Text style={styles.error}>{error}</Text>
    ) : (
      <ActivityIndicator style={{ marginTop: 40 }} />
    );

  return (
    <ScrollView style={{ backgroundColor: '#fff' }} contentContainerStyle={{ padding: 16 }}>
      <Pressable onPress={() => setZoomOpen(true)}>
        <Image source={{ uri: product.images[active] }} style={styles.hero} />
      </Pressable>
      <View style={styles.thumbs}>
        {product.images.map((uri, i) => (
          <Pressable key={uri} onPress={() => setActive(i)}>
            <Image source={{ uri }} style={[styles.thumb, i === active && styles.thumbActive]} />
          </Pressable>
        ))}
      </View>
      <Text style={styles.title}>{product.name}</Text>
      <Text style={styles.muted}>Sold by {product.vendorName}</Text>
      <Text style={styles.price}>{formatMoney(product.priceMinor, product.currency)}</Text>
      <Text style={styles.body}>{product.description}</Text>
      {error && <Text style={styles.error}>{error}</Text>}
      <Pressable
        style={[styles.button, (busy || !product.inStock) && { opacity: 0.5 }]}
        disabled={busy || !product.inStock}
        onPress={addToCart}
      >
        <Text style={styles.buttonText}>{product.inStock ? 'Add to cart' : 'Out of stock'}</Text>
      </Pressable>

      <Modal visible={zoomOpen} animationType="fade" onRequestClose={() => setZoomOpen(false)}>
        <ZoomableImage uri={product.images[active]} />
        <Pressable style={styles.close} onPress={() => setZoomOpen(false)}>
          <Text style={{ color: '#fff', fontSize: 16 }}>Close</Text>
        </Pressable>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  hero: { width: '100%', aspectRatio: 1, borderRadius: 12, backgroundColor: colors.line },
  thumbs: { flexDirection: 'row', gap: 8, marginTop: 8 },
  thumb: { width: 56, height: 56, borderRadius: 6, borderWidth: 1, borderColor: colors.line },
  thumbActive: { borderColor: colors.brand, borderWidth: 2 },
  title: { fontSize: 22, fontWeight: '700', marginTop: 16, color: colors.ink },
  muted: { color: colors.muted, marginTop: 4 },
  price: { fontSize: 20, fontWeight: '700', marginTop: 8 },
  body: { marginTop: 12, lineHeight: 20, color: colors.ink },
  button: {
    backgroundColor: colors.brand,
    padding: 14,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 20,
  },
  buttonText: { color: '#fff', fontWeight: '700' },
  error: { color: colors.danger, margin: 12 },
  close: { position: 'absolute', top: 48, right: 20, padding: 8 },
});
