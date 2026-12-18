// Typecheck-only stand-in: the app provides react-native at run time.
declare module "react-native" {
  import type { ComponentType } from "react";
  export const Pressable: ComponentType<any>;
  export const Text: ComponentType<any>;
  export const View: ComponentType<any>;
  export const ActivityIndicator: ComponentType<any>;
}
