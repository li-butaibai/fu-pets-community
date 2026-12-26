import { reactive, ref } from 'vue'
import type { Ref } from 'vue'

export function useTable<T, P extends PageParams = PageParams>(
  fetcher: (params: P) => Promise<PageResult<T>>,
  initialQuery: P,
) {
  const loading = ref(false)
  const list = ref([]) as Ref<T[]>
  const total = ref(0)
  const query = reactive<P>({ ...initialQuery })

  async function search(): Promise<void> {
    loading.value = true
    try {
      const result = await fetcher({ ...query } as P)
      list.value = result.list
      total.value = result.total
    } finally {
      loading.value = false
    }
  }

  function reset(): void {
    Object.assign(query, initialQuery)
    void search()
  }

  function refresh(): void {
    void search()
  }

  function onPageChange(page: number, pageSize: number): void {
    query.page = page
    query.pageSize = pageSize
    void search()
  }

  return { loading, list, total, query, search, reset, refresh, onPageChange }
}
