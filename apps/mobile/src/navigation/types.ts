export type RootStackParamList = {
  Products: undefined;
  ProductDetail: { slug: string; name: string };
  Cart: undefined;
  Login: { redirectTo?: keyof RootStackParamList } | undefined;
  Orders: undefined;
};
