import js from '@eslint/js';
import prettierPlugin from 'eslint-plugin-prettier/recommended';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import globals from 'globals';
import tseslint from 'typescript-eslint';

// The layers described in AGENTS.md, lowest first. A layer may import from the ones before it.
const LAYERS = ['types', 'lib', 'workers', 'store', 'hooks', 'components', 'pages'];

const restrict = (files, regex, message) => ({
  files,
  rules: {
    'no-restricted-imports': [
      'error',
      {
        patterns: [
          { regex, message: `${message} See AGENTS.md.` },
          { regex: '^\\.\\./', message: 'Use the @/ alias to reach another folder.' },
        ],
      },
    ],
  },
});

const layerRules = [
  ...LAYERS.slice(0, -1).map((layer, i) =>
    restrict(
      [`src/${layer}/**`],
      `^@/(${LAYERS.slice(i + 1).join('|')})(/|$)`,
      `${layer} is a lower layer and cannot import from a higher one.`,
    ),
  ),
  // Reusable building blocks: no app state, no feature components
  restrict(
    ['src/components/ui/**', 'src/components/illustrations/**'],
    '^@/(workers|store|hooks|pages|components/(?!ui/|illustrations/))',
    'Reusable components take props only.',
  ),
];

export default tseslint.config(
  { ignores: ['dist', 'e2e', 'test'] },
  {
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    files: ['**/*.{ts,tsx}'],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
    },
    plugins: {
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
    },
  },
  ...layerRules,
  prettierPlugin,
);
