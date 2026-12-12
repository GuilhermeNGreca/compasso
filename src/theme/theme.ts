import { createTheme, type MantineColorsTuple } from '@mantine/core';

// Violeta do Compasso: puxado para o ameixa, do mais claro (0) ao mais escuro (9)
const violeta: MantineColorsTuple = [
  '#f4f0fd',
  '#e6defa',
  '#cbbaf3',
  '#ae94ec',
  '#9573e5',
  '#8460df',
  '#6a3fd1',
  '#5a32b5',
  '#4a2994',
  '#3a2075',
];

// Tons neutros levemente arroxeados, para o cinza conversar com o violeta
const cinza: MantineColorsTuple = [
  '#f8f7fb',
  '#efedf4',
  '#e2dfea',
  '#cbc6d6',
  '#a59fb4',
  '#7f788f',
  '#5f586f',
  '#463f55',
  '#2f2840',
  '#21172f',
];

export const theme = createTheme({
  primaryColor: 'violeta',
  primaryShade: { light: 6, dark: 4 },
  colors: { violeta, gray: cinza },
  black: '#21172f',
  white: '#ffffff',
  defaultRadius: 'md',
  fontFamily: 'var(--font-jakarta), system-ui, sans-serif',
  headings: {
    fontFamily: 'var(--font-jakarta), system-ui, sans-serif',
    fontWeight: '800',
    sizes: {
      h1: { fontSize: '2.5rem', lineHeight: '1.1' },
      h2: { fontSize: '1.75rem', lineHeight: '1.2' },
      h3: { fontSize: '1.35rem', lineHeight: '1.3' },
      h4: { fontSize: '1.1rem', lineHeight: '1.4' },
    },
  },
  defaultGradient: { from: 'violeta.6', to: 'violeta.8', deg: 135 },
});
