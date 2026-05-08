interface UseIncrementStateOptions {
  total: number
  // 间隔
  interval: number
}

export const useIncrementState = (callback: () => void, options: UseIncrementStateOptions) => {
  const counter = ref(0)
  const timeout = ref<ReturnType<typeof setTimeout>>()
  watch(counter, (value, oldValue) => {
    if (value > 0) {
      if (value > oldValue) {
        // 正在递增
        if (value === options.total) {
          callback()
          counter.value = 0
          return
        }
      }
      if (timeout.value) {
        clearTimeout(timeout.value)
        timeout.value = undefined
      }
      timeout.value = setTimeout(() => {
        if (counter.value > 0) counter.value -= 1
        timeout.value = undefined
      }, options.interval)
    }
  })
  return () => {
    counter.value += 1
  }
}
