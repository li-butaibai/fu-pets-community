# BaseTable

通用「搜索区 + 工具栏 + 表格 + 分页」布局封装，配合 `useTable()` 组合式函数使用。

## 用法

```vue
<script setup lang="ts">
import { useTable } from '@/composables/useTable'
import { itemApi } from '@/api/item'

const { loading, list, total, query, search, onPageChange } = useTable(itemApi.list, {
  page: 1,
  pageSize: 10,
  keyword: '',
})
</script>

<template>
  <BaseTable
    :page="query.page"
    :page-size="query.pageSize"
    :total="total"
    @page-change="onPageChange"
  >
    <template #search>...</template>
    <template #toolbar>...</template>
    <el-table :data="list">...</el-table>
  </BaseTable>
</template>
```

## Props

| 名称        | 类型     | 默认                | 说明         |
| ----------- | -------- | ------------------- | ------------ |
| `loading`   | boolean  | `false`             | 是否加载中   |
| `total`     | number   | —                   | 总条数       |
| `page`      | number   | —                   | 当前页码     |
| `pageSize`  | number   | —                   | 每页条数     |
| `pageSizes` | number[] | `[10, 20, 50, 100]` | 可选每页条数 |

## 插槽

| 名称      | 说明     |
| --------- | -------- |
| `search`  | 搜索区   |
| `toolbar` | 工具栏   |
| default   | 表格主体 |

## 事件

| 名称          | 参数               | 说明               |
| ------------- | ------------------ | ------------------ |
| `page-change` | `(page, pageSize)` | 页码或每页条数变化 |
