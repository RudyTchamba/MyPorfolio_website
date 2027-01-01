import js from '@eslint/js';
import hooks from 'eslint-plugin-react-hooks';
import ts from 'typescript-eslint';

export default ts.config(
    { ignores: ['node_modules', 'vendor', 'public', 'bootstrap/ssr', 'test-results', 'storage'] },
    js.configs.recommended,
    ...ts.configs.recommended,
    { plugins: { 'react-hooks': hooks }, rules: { 'react-hooks/rules-of-hooks': 'error', 'react-hooks/exhaustive-deps': 'warn', '@typescript-eslint/no-explicit-any': 'off' } },
);
