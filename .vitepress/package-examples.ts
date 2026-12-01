import type { MarkdownRenderer } from 'vitepress'

// Keep the Markdown readable on GitHub. Translate commands before highlighting
// so VitePress copies and highlights the exact command shown to the reader.
const commands = [
  ['npm i -g', 'pnpm add -g', 'bun add -g'],
  ['npm install --save-dev', 'pnpm add -D', 'bun add -d'],
  ['npm install', 'pnpm install', 'bun install'],
  ['npm test', 'pnpm run test', 'bun run test'],
  ['npm publish', 'pnpm publish', 'bun publish'],
  ['npm diff', 'pnpm dlx npm diff', 'bunx npm diff'],
] as const

export function packageExamples(md: MarkdownRenderer) {
  const fence = md.renderer.rules.fence!
  md.renderer.rules.fence = (tokens, index, options, env, renderer) => {
    const token = tokens[index]
    const render = (content: string) => {
      const source = token.content
      token.content = content
      try {
        return fence(tokens, index, options, env, renderer)
      } finally {
        token.content = source
      }
    }

    const original = render(token.content)
    const npmCommand = /\bnpm [\w-]+(?: (?:--save-dev|-g))?\b/g
    if (token.content.search(npmCommand) === -1) return original

    const slots = ['npm', 'pnpm', 'bun'].map((manager, i) => {
      const content = token.content.replace(npmCommand, command => {
        const entry = commands.find(([npm]) => npm === command)
        if (!entry) throw new Error(`Missing package manager equivalents for ${command}`)
        return entry[i]
      })
      return `<template #${manager}>${i === 0 ? original : render(content)}</template>`
    })
    return `<PackageExample>${slots.join('')}</PackageExample>`
  }
}
