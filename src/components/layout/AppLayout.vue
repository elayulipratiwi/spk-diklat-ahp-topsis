
<script setup>
import { ref } from 'vue'

import AppSidebar from './AppSidebar.vue'
import AppNavbar from './AppNavbar.vue'

const sidebarOpen = ref(false)
</script>

<template>
  <div class="app-layout">
    <AppSidebar v-model="sidebarOpen" />

    <div class="main-wrapper">
      <AppNavbar
        :sidebar-open="sidebarOpen"
        @toggle-sidebar="sidebarOpen = !sidebarOpen"
      />

      <main class="main-content">
        <RouterView />
      </main>

      <footer class="app-footer">
        <span>
          © {{ new Date().getFullYear() }}
          SPK Pemilihan Peserta Diklat Outsourcing
        </span>

        <span>PT Pataka Sriwijaya</span>
      </footer>
    </div>
  </div>
</template>

<style scoped>
.app-layout {
  min-height: 100vh;
}

.main-wrapper {
  min-height: 100vh;
  margin-left: var(--sidebar-width);
  display: flex;
  flex-direction: column;
}

.main-content {
  flex: 1;
  min-width: 0;
  padding-top: 78px;
}

.app-footer {
  min-height: 55px;
  padding: 15px 30px;
  display: flex;
  justify-content: space-between;
  gap: 15px;
  border-top: 1px solid var(--border);
  color: #929bad;
  font-size: 10px;
  background: white;
}

@media (max-width: 768px) {
  .main-wrapper {
    margin-left: 0;
  }

  .main-content {
    padding-top: 65px;
  }

  .app-footer {
    padding: 15px;
    flex-wrap: wrap;
  }
}
</style>
