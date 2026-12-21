import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

// ---- 主题 token 作用域回归 --------------------------------------------------
// DSH 0.2.2 的主题 token（--dsw-alias-*）只定义在 body（stylesheet 的 body{…}
// 与 ThemePresenter 写进 body.style 的 inline 变量），:root 上取不到。
// 我们曾把 alias 重映射写在 :where(:root)，引用的变量在根上解析失败、按
// 「计算值无效」继承下去，导致卡片/输入框/badge 底色全部透明。

const src = readFileSync(fileURLToPath(new URL('../src/client/index.jsx', import.meta.url)), 'utf8')

test('alias shim is declared on body, not :root', () => {
  assert.ok(src.includes(':where(body){--dsw-alias-fill-elevated:'), 'shim must be on body')
  assert.ok(!src.includes(':where(:root){--dsw-alias-fill-elevated:'), 'shim must not be on :root')
})

test('control scheme auto-dark rule honours the forced-scheme root attribute', () => {
  assert.ok(src.includes(':root:not([data-dsmqa-ctl]) body[data-ds-dark-theme]{'), 'dark auto rule must not beat forced light')
  assert.ok(src.includes(':root[data-dsmqa-ctl="light"] .archv{color-scheme:light}'))
  assert.ok(src.includes(':root[data-dsmqa-ctl="dark"] .archv{color-scheme:dark}'))
})
