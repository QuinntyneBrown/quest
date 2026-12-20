import js from '@eslint/js';
import { defineConfig } from 'eslint/config';
import ts from 'typescript-eslint';
import angular from 'angular-eslint';

function boundaries(project, allowed) {
  const others = ['api', 'components', 'domain', 'quest', 'world', 'video'].filter(
    (name) => name !== project,
  );
  const forbidden = others.filter((name) => !allowed.includes(name));
  const patterns = [
    {
      regex: '^(?!@quest/)(?:.*/)?(' + others.join('|') + ')(/|$)',
      message: 'Use the public @quest entry point.',
    },
    {
      regex: '^@quest/(' + [project, ...forbidden].join('|') + ')(/|$)',
      message: 'Import only permitted public dependencies.',
    },
    {
      // ADR 0002: `api` is one entry point; `domain` and `components` have one per concern and
      // no root, so the first screen never imports a barrel that lazy code shares.
      // `bluetooth/support` is the one nested entry point: the first screen needs it without
      // the bike link beside it.
      regex:
        '^@quest/api/|^@quest/(domain|components)$|^@quest/(domain|components)/(?!bluetooth/support$)[^/]+/',
      message: 'Import @quest/api, @quest/domain/<concern> or @quest/components/<block>.',
    },
  ];
  if (project === 'components')
    patterns.push({
      regex: '^@quest/api$',
      allowTypeImports: true,
      message: 'Presentation may import API types only.',
    });
  return {
    files: ['projects/' + project + '/**/*.ts'],
    rules: { '@typescript-eslint/no-restricted-imports': ['error', { patterns }] },
  };
}
export default defineConfig(
  {
    files: ['**/*.ts'],
    extends: [js.configs.recommended, ts.configs.recommended, angular.configs.tsRecommended],
    processor: angular.processInlineTemplates,
  },
  {
    files: ['**/*.html'],
    ignores: ['**/index.html'],
    extends: [angular.configs.templateRecommended, angular.configs.templateAccessibility],
    rules: {
      // These draw their own content: the rider switch labels itself from its `name` input, and
      // the round button holds an icon and is named by its `aria-label`.
      '@angular-eslint/template/elements-content': [
        'error',
        { allowList: ['qs-rider-switch', 'qs-btn-round', 'qs-history-row'] },
      ],
    },
  },
  boundaries('api', []),
  boundaries('domain', ['api']),
  boundaries('components', ['api']),
  // `world` is the 3D scene: one lazy library, reached through `@quest/world`, with
  // `@quest/world/support` for the check that decides whether to load it at all (ADR 0005).
  boundaries('world', ['api', 'domain']),
  boundaries('video', ['api']),
  boundaries('quest', ['api', 'components', 'domain', 'world', 'video']),
);
