<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    loading?: boolean
    total: number
    page: number
    pageSize: number
    pageSizes?: number[]
  }>(),
  { loading: false, pageSizes: () => [10, 20, 50, 100] },
)

const emit = defineEmits<{
  (e: 'update:page', value: number): void
  (e: 'update:pageSize', value: number): void
  (e: 'page-change', page: number, pageSize: number): void
}>()

function handleSizeChange(size: number): void {
  emit('update:pageSize', size)
  emit('page-change', props.page, size)
}

function handleCurrentChange(page: number): void {
  emit('update:page', page)
  emit('page-change', page, props.pageSize)
}
</script>

<template>
  <div class="base-table">
    <div v-if="$slots.search" class="base-table__search">
      <slot name="search" />
    </div>
    <div v-if="$slots.toolbar" class="base-table__toolbar">
      <slot name="toolbar" />
    </div>
    <div class="base-table__body">
      <slot />
    </div>
    <div class="base-table__pagination">
      <el-pagination
        :current-page="page"
        :page-size="pageSize"
        :page-sizes="pageSizes"
        :total="total"
        layout="total, sizes, prev, pager, next, jumper"
        @size-change="handleSizeChange"
        @current-change="handleCurrentChange"
      />
    </div>
  </div>
</template>

<style scoped lang="scss">
.base-table {
  display: flex;
  flex-direction: column;
  gap: 16px;

  &__pagination {
    display: flex;
    justify-content: flex-end;
  }
}
</style>
