import 'framer-motion';

// Fix framer-motion ease type compatibility with TypeScript 5.x
// The `ease` property expects `Easing` but number[] isn't directly assignable
declare module 'framer-motion' {
  interface Transition {
    ease?: number[] | string | [number, number, number, number];
  }
}
