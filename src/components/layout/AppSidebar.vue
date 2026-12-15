
<script setup>
import { computed } from 'vue'
import { useRoute, RouterLink } from 'vue-router'
import logoPataka from '../../assets/img/logoPataka.png'

import {
  LayoutDashboard,
  Users,
  SlidersHorizontal,
  ClipboardList,
  FileSpreadsheet,
  Scale,
  Calculator,
  ChartNoAxesCombined,
  Trophy,
  History,
  Settings,
  ChevronLeft,
  X,
  CalendarDays,
} from 'lucide-vue-next'

const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['update:modelValue'])

const route = useRoute()

const menuGroups = [
  {
    title: 'MENU UTAMA',
    items: [
      {
        label: 'Dashboard',
        path: '/',
        icon: LayoutDashboard
      }
    ]
  },
  {
    title: 'DATA MASTER',
    items: [
      {
        label: 'Manajemen Periode',
        path: '/training-batches',
        icon: CalendarDays
      },
      {
        label: 'Data Peserta',
        path: '/participants',
        icon: Users
      },
      {
        label: 'Data Kriteria',
        path: '/criteria',
        icon: SlidersHorizontal
      },
      {
        label: 'Skala Penilaian',
        path: '/scales',
        icon: Scale
      },
      {
        label: 'Penilaian Peserta',
        path: '/assessments',
        icon: ClipboardList
      }
    ]
  },
  {
    title: 'PERHITUNGAN SPK',
    items: [
      {
        label: 'Perbandingan AHP',
        path: '/ahp/comparison',
        icon: Scale
      },
      {
        label: 'Hasil Perhitungan AHP',
        path: '/ahp/result',
        icon: Calculator
      },
      {
        label: 'Perhitungan TOPSIS',
        path: '/topsis',
        icon: FileSpreadsheet
      }
    ]
  },
  {
    title: 'HASIL KEPUTUSAN',
    items: [
      {
        label: 'Perangkingan',
        path: '/ranking',
        icon: Trophy
      },
      {
        label: 'Riwayat Perhitungan',
        path: '/history',
        icon: History
      }
    ]
  }
]

const isActive = (path) => {
  if (path === '/') {
    return route.path === '/'
  }

  return route.path === path
}

const closeSidebar = () => {
  emit('update:modelValue', false)
}
</script>

<template>
  <div>
    <div
      v-if="modelValue"
      class="sidebar-overlay"
      @click="closeSidebar"
    ></div>

    <aside
      class="app-sidebar"
      :class="{ 'sidebar-open': modelValue }"
    >
            
      <div class="sidebar-brand">
        <div class="brand-icon">
          <img
            :src="logoPataka"
            alt="Logo PT Pataka Sriwijaya"
            class="brand-logo"
          >
        </div>

        <div class="brand-text">
          <h2>SPK DIKLAT</h2>
          <span>PT Pataka Sriwijaya</span>
        </div>

        <button
          class="mobile-close"
          @click="closeSidebar"
        >
          <X :size="19" />
        </button>
      </div>


      <div class="sidebar-content">
        <div
          v-for="group in menuGroups"
          :key="group.title"
          class="menu-group"
        >
          <p class="menu-heading">
            {{ group.title }}
          </p>

          <RouterLink
            v-for="item in group.items"
            :key="item.path"
            :to="item.path"
            class="menu-item"
            :class="{ active: isActive(item.path) }"
            @click="closeSidebar"
          >
            <component
              :is="item.icon"
              :size="18"
              :stroke-width="1.8"
            />

            <span>{{ item.label }}</span>

            <span
              v-if="isActive(item.path)"
              class="active-indicator"
            ></span>
          </RouterLink>
        </div>
      </div>

      <div class="sidebar-footer">
        <div class="footer-icon">
          <Settings :size="17" />
        </div>

        <div>
          <strong>SPK Diklat</strong>
          <span>Version 1.0.0</span>
        </div>

        <ChevronLeft :size="16" class="footer-chevron" />
      </div>
    </aside>
  </div>
</template>

<style scoped>
.app-sidebar {
  position: fixed;
  top: 0;
  left: 0;
  bottom: 0;
  width: var(--sidebar-width);
  background: white;
  border-right: 1px solid var(--border);
  display: flex;
  flex-direction: column;
  z-index: 100;
  transition: transform 0.25s ease;
}

.sidebar-brand {
  height: 78px;
  display: flex;
  align-items: center;
  padding: 0 21px;
  gap: 12px;
  border-bottom: 1px solid var(--border);
}

.brand-icon {
  width: 39px;
  height: 39px;
  display: grid;
  place-items: center;
  background: white;
  border: 1px solid var(--border);
  border-radius: 10px;
  flex-shrink: 0;
  overflow: hidden;
}

.brand-logo {
  width: 100%;
  height: 100%;
  object-fit: contain;
  padding: 4px;
  box-sizing: border-box;
}

.brand-text h2 {
  font-size: 14px;
  margin: 0 0 5px;
  font-weight: 800;
  letter-spacing: 0.3px;
}

.brand-text span {
  color: var(--text-secondary);
  font-size: 10px;
}

.sidebar-content {
  flex: 1;
  overflow-y: auto;
  padding: 23px 13px;
}

.menu-group {
  margin-bottom: 27px;
}

.menu-heading {
  margin: 0 0 11px 10px;
  font-size: 9px;
  letter-spacing: 1px;
  font-weight: 700;
  color: #a0a7b6;
}

.menu-item {
  min-height: 42px;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 0 12px;
  margin-bottom: 4px;
  border-radius: 8px;
  font-size: 12px;
  color: #737d92;
  transition: 0.2s;
  position: relative;
}

.menu-item:hover {
  background: #f6f8ff;
  color: var(--primary);
}

.menu-item.active {
  background: var(--primary-light);
  color: var(--primary);
  font-weight: 600;
}

.active-indicator {
  position: absolute;
  right: 0;
  width: 3px;
  height: 23px;
  border-radius: 5px 0 0 5px;
  background: var(--primary);
}

.sidebar-footer {
  min-height: 76px;
  border-top: 1px solid var(--border);
  display: flex;
  align-items: center;
  gap: 11px;
  padding: 15px 20px;
}

.footer-icon {
  width: 34px;
  height: 34px;
  display: grid;
  place-items: center;
  background: #f3f5fa;
  border-radius: 8px;
  color: #68738a;
}

.sidebar-footer strong {
  display: block;
  font-size: 11px;
}

.sidebar-footer span {
  display: block;
  font-size: 10px;
  color: var(--text-secondary);
  margin-top: 4px;
}

.footer-chevron {
  margin-left: auto;
  color: #9ba3b2;
}

.mobile-close {
  display: none;
}

.sidebar-overlay {
  display: none;
}

@media (max-width: 768px) {
  .app-sidebar {
    transform: translateX(-100%);
  }

  .app-sidebar.sidebar-open {
    transform: translateX(0);
  }

  .sidebar-overlay {
    display: block;
    position: fixed;
    inset: 0;
    background: rgba(15, 23, 42, 0.45);
    z-index: 99;
  }

  .mobile-close {
    display: grid;
    place-items: center;
    margin-left: auto;
    border: 0;
    background: transparent;
    color: #64748b;
  }
}
</style>
