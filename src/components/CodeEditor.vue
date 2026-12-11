<script setup lang="ts">
import { indentWithTab } from '@codemirror/commands'
import { cpp } from '@codemirror/lang-cpp'
import { javascript } from '@codemirror/lang-javascript'
import { python } from '@codemirror/lang-python'
import { Compartment, EditorState } from '@codemirror/state'
import { oneDark } from '@codemirror/theme-one-dark'
import { EditorView, keymap } from '@codemirror/view'
import { basicSetup } from 'codemirror'
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { Language } from '../types/acm'

const props = defineProps<{
  modelValue: string
  language: Language
  darkTheme: boolean
}>()

const emit = defineEmits<{
  'update:modelValue': [value: string]
  run: []
}>()

const hostRef = ref<HTMLDivElement | null>(null)
let view: EditorView | null = null
const langCompartment = new Compartment()
const themeCompartment = new Compartment()

const baseTheme = EditorView.theme({
  '&': {
    height: '100%',
    fontSize: '13.5px',
    fontFamily: "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
  },
  '.cm-scroller': {
    overflow: 'auto',
    lineHeight: '1.6',
  },
  '.cm-content': {
    padding: '10px 0',
  },
  '.cm-gutters': {
    borderRight: '1px solid var(--border-subtle)',
    backgroundColor: 'var(--bg-subtle)',
    color: 'var(--text-muted)',
  },
})

function getLanguageExtension(lang: Language) {
  if (lang === 'python') return python()
  if (lang === 'cpp') return cpp()
  return javascript()
}

function getThemeExtension(isDark: boolean) {
  return isDark ? oneDark : []
}

onMounted(() => {
  if (!hostRef.value) return
  const state = EditorState.create({
    doc: props.modelValue,
    extensions: [
      basicSetup,
      baseTheme,
      langCompartment.of(getLanguageExtension(props.language)),
      themeCompartment.of(getThemeExtension(props.darkTheme)),
      keymap.of([
        indentWithTab,
        {
          key: 'Mod-Enter',
          run: () => {
            emit('run')
            return true
          },
        },
      ]),
      EditorView.updateListener.of((update) => {
        if (update.docChanged) {
          const text = update.state.doc.toString()
          if (text !== props.modelValue) {
            emit('update:modelValue', text)
          }
        }
      }),
    ],
  })

  view = new EditorView({
    state,
    parent: hostRef.value,
  })
})

watch(
  () => props.modelValue,
  (next) => {
    if (!view) return
    const current = view.state.doc.toString()
    if (next !== current) {
      view.dispatch({
        changes: { from: 0, to: current.length, insert: next },
      })
    }
  },
)

watch(
  () => props.language,
  (lang) => {
    view?.dispatch({
      effects: langCompartment.reconfigure(getLanguageExtension(lang)),
    })
  },
)

watch(
  () => props.darkTheme,
  (isDark) => {
    view?.dispatch({
      effects: themeCompartment.reconfigure(getThemeExtension(isDark)),
    })
  },
)

onBeforeUnmount(() => {
  view?.destroy()
  view = null
})
</script>

<template>
  <div ref="hostRef" class="cm-host" data-testid="code-editor" />
</template>
