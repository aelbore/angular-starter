type GlobalWithLitWarnings = typeof globalThis & { 
  litIssueWarnings?: Set<string>
}

const g = globalThis as GlobalWithLitWarnings
g.litIssueWarnings ??= new Set<string>()
g.litIssueWarnings.add(
  'Lit is in dev mode. Not recommended for production! See https://lit.dev/docs/msg/dev-mode for more information.'
)