import 'vue-router'

declare module 'vue-router' {
  interface RouteMeta {
    /** i18n key used for the page title & menu label */
    title?: string
    /** whether the route requires authentication */
    requiresAuth?: boolean
    /** roles allowed to access this route */
    roles?: string[]
    /** permission codes required to access this route */
    permissions?: string[]
    /** whether the page component should be kept alive */
    keepAlive?: boolean
    /** hide from navigation menus */
    hidden?: boolean
    /** icon name for the menu entry */
    icon?: string
    /** highlight a different menu item */
    activeMenu?: string
    /** render this route's children as horizontal tabs in the content area */
    tabGroup?: boolean
    /** sidebar group label (i18n key); routes sharing a group render under one label */
    group?: string
  }
}
