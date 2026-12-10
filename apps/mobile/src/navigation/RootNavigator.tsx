import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Pressable, Text } from 'react-native';
import { CartScreen } from '../screens/CartScreen';
import { LoginScreen } from '../screens/LoginScreen';
import { OrdersScreen } from '../screens/OrdersScreen';
import { ProductDetailScreen } from '../screens/ProductDetailScreen';
import { ProductListScreen } from '../screens/ProductListScreen';
import { colors } from '../theme';
import type { RootStackParamList } from './types';

const Stack = createNativeStackNavigator<RootStackParamList>();

export function RootNavigator() {
  return (
    <Stack.Navigator
      screenOptions={({ navigation }) => ({
        headerTintColor: colors.brand,
        headerRight: () => (
          <Pressable onPress={() => navigation.navigate('Cart')} hitSlop={12}>
            <Text style={{ color: colors.brand, fontWeight: '600' }}>Cart</Text>
          </Pressable>
        ),
      })}
    >
      <Stack.Screen name="Products" component={ProductListScreen} options={{ title: 'NexCart' }} />
      <Stack.Screen name="ProductDetail" component={ProductDetailScreen} options={{ title: '' }} />
      <Stack.Screen name="Cart" component={CartScreen} options={{ headerRight: undefined }} />
      <Stack.Screen
        name="Login"
        component={LoginScreen}
        options={{ title: 'Sign in', headerRight: undefined }}
      />
      <Stack.Screen name="Orders" component={OrdersScreen} options={{ title: 'My orders' }} />
    </Stack.Navigator>
  );
}
