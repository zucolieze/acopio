import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import tseslint from 'typescript-eslint'

// Reglas de importación de docs/ARQUITECTURA.md.
const SUPABASE = [
  '@supabase/supabase-js',
  '@supabase/*',
  '@/shared/lib/supabase',
  '**/shared/lib/supabase',
]

function sinImportar(grupos, mensaje) {
  return { patterns: grupos.map((group) => ({ group: [group], message: mensaje })) }
}

const soloIndexDeLaFeature = {
  group: ['@/features/*/*'],
  message:
    'Una feature solo se importa por su index.ts: usá "@/features/<feature>" y exportá ahí lo que haga falta. Dentro de la misma feature, usá rutas relativas.',
}
const entreFeatures = {
  group: ['../../*'],
  message: 'No importes de otra feature con rutas relativas: usá "@/features/<feature>".',
}
const noSupabase = {
  group: SUPABASE,
  allowTypeImports: true,
  message:
    'Solo features/*/model y shared/lib hablan con Supabase. Las vistas y los hooks reciben los datos o llaman a funciones de model/ (los tipos sí se pueden importar).',
}

const noTiposDeBase = {
  group: ["@/shared/lib/database.types", "**/database.types"],
  message:
    "Las filas de la base no salen de features/*/model y shared/lib. Usá los tipos del dominio (features/<feature>/types.ts o shared/types).",
}

export default tseslint.config(
  { ignores: ['dist', 'node_modules', 'supabase', 'public', 'src/shared/lib/database.types.ts'] },
  {
    files: ['**/*.{ts,tsx}'],
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    languageOptions: { ecmaVersion: 2022, globals: globals.browser },
    plugins: { 'react-hooks': reactHooks },
    rules: {
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'error',
      '@typescript-eslint/no-restricted-imports': ['error', { patterns: [soloIndexDeLaFeature, noSupabase, noTiposDeBase] }],
      'no-restricted-imports': 'off',
    },
  },
  {
    // shared nunca importa de las features ni de app
    files: ['src/shared/**/*.{ts,tsx}'],
    rules: {
      '@typescript-eslint/no-restricted-imports': [
        'error',
        {
          patterns: [
            { group: ['@/features', '@/features/**', '**/features/**'], message: 'shared/ no puede importar de features/.' },
            { group: ['@/app', '@/app/**', '**/app/**'], message: 'shared/ no puede importar de app/.' },
            soloIndexDeLaFeature,
            noSupabase,
            noTiposDeBase,
          ],
        },
      ],
    },
  },
  {
    // shared/lib es el único lugar fuera de model/ que habla con Supabase
    files: ['src/shared/lib/**/*.{ts,tsx}'],
    rules: {
      '@typescript-eslint/no-restricted-imports': [
        'error',
        {
          patterns: [
            { group: ['@/features', '@/features/**', '**/features/**'], message: 'shared/ no puede importar de features/.' },
            { group: ['@/app', '@/app/**', '**/app/**'], message: 'shared/ no puede importar de app/.' },
            soloIndexDeLaFeature,
          ],
        },
      ],
    },
  },
  {
    // las features no importan de app
    files: ['src/features/**/*.{ts,tsx}'],
    rules: {
      '@typescript-eslint/no-restricted-imports': [
        'error',
        {
          patterns: [
            { group: ['@/app', '@/app/**', '**/app/**'], message: 'Las features no pueden importar de app/.' },
            soloIndexDeLaFeature,
            entreFeatures,
            noSupabase,
            noTiposDeBase,
          ],
        },
      ],
    },
  },
  {
    // model/ es el único lugar de una feature que habla con Supabase
    files: ['src/features/*/model/**/*.{ts,tsx}'],
    rules: {
      '@typescript-eslint/no-restricted-imports': [
        'error',
        {
          patterns: [
            { group: ['@/app', '@/app/**', '**/app/**'], message: 'Las features no pueden importar de app/.' },
            soloIndexDeLaFeature,
            entreFeatures,
          ],
        },
      ],
    },
  },
)
