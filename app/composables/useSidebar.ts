export const useSidebar = () => {
  const isCollapsed = useState<boolean>(
    'nexus-sidebar-collapsed',
    () => false
  )

  const isMobileOpen = useState<boolean>(
    'nexus-sidebar-mobile-open',
    () => false
  )

  const isHoverExpanded = useState<boolean>(
    'nexus-sidebar-hover-expanded',
    () => false
  )

  function toggleSidebar() {
    isCollapsed.value = !isCollapsed.value
  }

  function toggleMobileSidebar() {
    isMobileOpen.value = !isMobileOpen.value
  }

  function closeMobileSidebar() {
    isMobileOpen.value = false
  }

  return {
    isCollapsed,
    isMobileOpen,
    isHoverExpanded,
    toggleSidebar,
    toggleMobileSidebar,
    closeMobileSidebar
  }
}
