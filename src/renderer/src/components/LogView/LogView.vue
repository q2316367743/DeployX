<template>
  <div
    ref="containerRef"
    class="log-view"
    :class="themeClass"
    :style="{ height }"
    @scroll="onScroll"
  >
    <div class="log-sizer" :style="{ height: totalHeight + 'px' }">
      <div class="log-content" :style="{ transform: `translateY(${offsetY}px)` }">
        <div
          v-for="log in visibleLogs"
          :key="log.line_num"
          class="log-line"
          :class="{ 'log-stderr': log.stream === 'stderr' }"
          :data-line="log.line_num"
          @click="onLineClick"
        >
          <span class="log-line-num">{{ log.line_num }}</span>
          <pre class="log-line-content"><code v-html="renderLine(log.content)"></code></pre>
        </div>
      </div>
    </div>
    <div v-if="focusedLine" class="log-cursor" :style="cursorStyle">{{ focusedLine.line_num }}</div>
  </div>
</template>

<script lang="ts" setup>
import type { DeployLog } from '@common/entity'
import { isDark } from '@/global/Constants'

const themeClass = computed(() => (isDark.value ? 'log-theme-dark' : 'log-theme-light'))

// ANSI 转义序列颜色映射
const ANSI_COLORS_DARK: Record<number, string> = {
  30: '#484f58',
  31: '#f85149',
  32: '#3fb950',
  33: '#d29922',
  34: '#58a6ff',
  35: '#bc8cff',
  36: '#39d2c0',
  37: '#e6edf3',
  90: '#6e7681',
  91: '#ffa198',
  92: '#56d364',
  93: '#e3b341',
  94: '#79c0ff',
  95: '#d2a8ff',
  96: '#58d3db',
  97: '#f0f6fc'
}

const ANSI_COLORS_LIGHT: Record<number, string> = {
  30: '#1f2328',
  31: '#cf222e',
  32: '#116329',
  33: '#9a6700',
  34: '#0969da',
  35: '#8250df',
  36: '#0550ae',
  37: '#6e7781',
  90: '#8b949e',
  91: '#a40e26',
  92: '#1a7f37',
  93: '#9a6700',
  94: '#0969da',
  95: '#8250df',
  96: '#0550ae',
  97: '#6e7781'
}

const renderLine = (content: string): string => {
  const colors = isDark.value ? ANSI_COLORS_DARK : ANSI_COLORS_LIGHT
  const escaped = content.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

  // eslint-disable-next-line no-control-regex
  return escaped.replace(/\x1b\[([\d;]*)m/g, (_match, codes) => {
    if (!codes) return ''
    const colorCodes = codes.split(';').map(Number)
    const fgCode = colorCodes.find((c) => (c >= 30 && c <= 37) || (c >= 90 && c <= 97))
    if (fgCode !== undefined && colors[fgCode]) {
      return `<span style="color:${colors[fgCode]}">`
    }
    if (colorCodes.includes(0)) {
      return '</span>'
    }
    return ''
  })
}

const props = defineProps({
  logs: {
    type: Object as PropType<Array<DeployLog>>,
    default: () => new Array<DeployLog>()
  },
  height: {
    type: String,
    default: '100%'
  }
})

const ROW_HEIGHT = 20
const BUFFER = 5

const containerRef = ref<HTMLElement | null>(null)
const scrollTop = ref(0)
const containerHeight = ref(0)
const focusedLine = ref<DeployLog | null>(null)
const cursorStyle = ref<{ top: string; left: string; width: string; height: string }>({
  top: '0px',
  left: '0px',
  width: '0px',
  height: '0px'
})

const totalHeight = computed(() => (props.logs?.length || 0) * ROW_HEIGHT)

const startIndex = computed(() => {
  const index = Math.floor(scrollTop.value / ROW_HEIGHT) - BUFFER
  return Math.max(0, index)
})

const endIndex = computed(() => {
  const index = Math.ceil((scrollTop.value + containerHeight.value) / ROW_HEIGHT) + BUFFER
  return Math.min(props.logs?.length || 0, index)
})

const offsetY = computed(() => startIndex.value * ROW_HEIGHT)

const visibleLogs = computed(() => {
  if (!props.logs) return []
  return props.logs.slice(startIndex.value, endIndex.value)
})

const onScroll = (e: Event) => {
  const target = e.target as HTMLElement
  scrollTop.value = target.scrollTop
}

const onLineClick = (e: MouseEvent) => {
  const lineEl = (e.target as HTMLElement).closest('.log-line') as HTMLElement
  if (!lineEl) return

  const lineNum = Number(lineEl.dataset.line)
  const log = props.logs?.find((l) => l.line_num === lineNum)
  if (!log) return

  focusedLine.value = log

  const containerRect = containerRef.value?.getBoundingClientRect()
  const lineRect = lineEl.getBoundingClientRect()

  if (containerRect && lineRect) {
    cursorStyle.value = {
      top: lineRect.top - containerRect.top + 'px',
      left: '0px',
      width: lineRect.width + 'px',
      height: lineRect.height + 'px'
    }
  }
}

const updateContainerHeight = () => {
  if (containerRef.value) {
    containerHeight.value = containerRef.value.clientHeight
  }
}

onMounted(() => {
  updateContainerHeight()
  window.addEventListener('resize', updateContainerHeight)
})

onUnmounted(() => {
  window.removeEventListener('resize', updateContainerHeight)
})
</script>

<style scoped lang="less">
.log-view {
  font-family: 'JetBrains Mono', 'SF Mono', 'Fira Code', 'Cascadia Code', 'Consolas', monospace;
  font-size: 13px;
  line-height: 20px;
  overflow: auto;
  position: relative;
  tab-size: 4;
  white-space: pre;
}

.log-theme-dark {
  --log-bg: #0d1117;
  --log-color: #e6edf3;
  --log-line-num-color: #6e7681;
  --log-line-num-border: #30363d;
  --log-hover-bg: rgba(56, 139, 253, 0.1);
  --log-stderr-color: #f85149;
  --log-cursor-bg: rgba(56, 139, 253, 0.15);
  --log-cursor-border: #58a6ff;
}

.log-theme-light {
  --log-bg: #ffffff;
  --log-color: #1f2328;
  --log-line-num-color: #8b949e;
  --log-line-num-border: #d0d7de;
  --log-hover-bg: rgba(9, 105, 218, 0.04);
  --log-stderr-color: #cf222e;
  --log-cursor-bg: rgba(9, 105, 218, 0.06);
  --log-cursor-border: #0969da;
}

.log-view {
  background: var(--log-bg);
  color: var(--log-color);
}

.log-sizer {
  position: relative;
  width: 100%;
}

.log-content {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
}

.log-line {
  display: flex;
  height: 20px;
  cursor: default;
  user-select: none;
}

.log-line:hover {
  background: var(--log-hover-bg);
}

.log-stderr {
  color: var(--log-stderr-color);
}

.log-line-num {
  flex-shrink: 0;
  width: 50px;
  padding: 0 8px;
  text-align: right;
  color: var(--log-line-num-color);
  border-right: 1px solid var(--log-line-num-border);
  user-select: none;
}

.log-line-content {
  flex: 1;
  margin: 0;
  padding: 0 8px;
  overflow: visible;
  font-family: inherit;
  font-size: inherit;
  white-space: pre;
  min-height: 20px;
  code {
    font-family: inherit;
    font-size: inherit;
  }
}

.log-cursor {
  position: absolute;
  left: 0;
  right: 0;
  pointer-events: none;
  background: var(--log-cursor-bg);
  border-left: 2px solid var(--log-cursor-border);
  z-index: 1;
}
</style>
