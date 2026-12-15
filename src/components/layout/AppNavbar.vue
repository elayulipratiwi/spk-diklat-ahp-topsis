
<script setup>
import { computed, onMounted } from "vue";
import { useRoute } from "vue-router";

import {
  Menu,
  Bell,
  ChevronDown,
  CalendarDays,
} from "lucide-vue-next";

import { useActiveBatch } from "../../composables/useActiveBatch";

defineProps({
  sidebarOpen: Boolean,
});

defineEmits(["toggle-sidebar"]);

const route = useRoute();

const {
  batches,
  activeBatch,
  loadingBatches,
  fetchActiveBatches,
  selectActiveBatch,
} = useActiveBatch();

const pageTitles = {
  "/": "Dashboard",
  "/participants": "Data Peserta",
  "/criteria": "Data Kriteria",
  "/scales": "Skala Penilaian",
  "/assessments": "Penilaian Peserta",
  "/ahp/comparison": "Perbandingan AHP",
  "/ahp/result": "Hasil Perhitungan AHP",
  "/topsis": "Perhitungan TOPSIS",
  "/ranking": "Perangkingan",
  "/history": "Riwayat Perhitungan",
  "/training-batches": "Manajemen Periode",
};

const pageTitle = computed(
  () => pageTitles[route.path] || "SPK Diklat",
);

// Mengambil daftar periode saat navbar pertama kali dibuka.
onMounted(async () => {
  await fetchActiveBatches();
});

// Mengganti periode aktif.
const handleBatchChange = (event) => {
  const batchId = event.target.value;

  if (!batchId) return;

  selectActiveBatch(batchId);
};
</script>

<template>
  <header class="app-navbar">
    <div class="navbar-left">
      <button
        class="menu-toggle"
        type="button"
        @click="$emit('toggle-sidebar')"
      >
        <Menu :size="21" />
      </button>

      <div class="breadcrumb">
        <span>SPK Diklat</span>
        <span class="breadcrumb-divider">/</span>
        <strong>{{ pageTitle }}</strong>
      </div>
    </div>

    <div class="navbar-right">
      <!-- Pemilih periode aktif -->
      <div class="batch-selector">
        <CalendarDays :size="15" />

        <select
          :value="activeBatch?.id || ''"
          :disabled="loadingBatches || batches.length === 0"
          @change="handleBatchChange"
          aria-label="Pilih periode pelatihan"
        >
          <option value="" disabled>
            {{
              loadingBatches
                ? "Memuat periode..."
                : "Periode belum tersedia"
            }}
          </option>

          <option
            v-for="item in batches"
            :key="item.id"
            :value="item.id"
          >
            {{ item.name }}
          </option>
        </select>

        <ChevronDown :size="14" class="batch-chevron" />
      </div>

      <button
        class="notification-button"
        type="button"
        title="Notifikasi"
      >
        <Bell :size="18" />
        <span></span>
      </button>

      <div class="navbar-profile">
        <div class="profile-avatar">SP</div>

        <div class="profile-text">
          <strong>Administrator</strong>
          <span>Pengelola Sistem</span>
        </div>
      </div>
    </div>
  </header>
</template>

<style scoped>
.app-navbar {
  position: fixed;
  top: 0;
  right: 0;
  left: var(--sidebar-width);
  height: 78px;
  background: white;
  border-bottom: 1px solid var(--border);
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 30px;
  gap: 15px;
  z-index: 90;
}

.navbar-left,
.navbar-right {
  display: flex;
  align-items: center;
  gap: 18px;
}

.menu-toggle {
  display: none;
  border: 0;
  background: transparent;
  color: #64748b;
}

.breadcrumb {
  display: flex;
  align-items: center;
  gap: 11px;
  font-size: 12px;
  color: #9aa2b1;
}

.breadcrumb strong {
  color: #253047;
  font-weight: 600;
}

.breadcrumb-divider {
  color: #cbd1dc;
}

.batch-selector {
  position: relative;
  display: flex;
  align-items: center;
  gap: 8px;
  background: #f7f8fc;
  border: 1px solid var(--border);
  border-radius: 7px;
  padding: 0 10px;
  height: 37px;
  color: #64748b;
  font-size: 11px;
}

.batch-selector select {
  appearance: none;
  -webkit-appearance: none;
  min-width: 115px;
  max-width: 190px;
  height: 100%;
  padding: 0 20px 0 0;
  border: 0;
  outline: none;
  background: transparent;
  color: #475569;
  font-family: inherit;
  font-size: 11px;
  cursor: pointer;
}

.batch-selector select:disabled {
  cursor: not-allowed;
  opacity: 0.6;
}

.batch-chevron {
  position: absolute;
  right: 9px;
  pointer-events: none;
}

.notification-button {
  position: relative;
  border: 0;
  background: transparent;
  color: #788399;
  display: grid;
  place-items: center;
  cursor: pointer;
}

.notification-button span {
  position: absolute;
  top: 0;
  right: 0;
  width: 7px;
  height: 7px;
  background: #e05260;
  border-radius: 50%;
  border: 1px solid white;
}

.navbar-profile {
  display: flex;
  align-items: center;
  gap: 10px;
  border-left: 1px solid var(--border);
  padding-left: 18px;
}

.profile-avatar {
  width: 35px;
  height: 35px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  background: #e9efff;
  color: var(--primary);
  font-size: 12px;
  font-weight: 700;
}

.profile-text strong {
  display: block;
  font-size: 11px;
}

.profile-text span {
  display: block;
  color: var(--text-secondary);
  font-size: 10px;
  margin-top: 4px;
}

@media (max-width: 768px) {
  .app-navbar {
    left: 0;
    height: 65px;
    padding: 0 15px;
  }

  .menu-toggle {
    display: grid;
    place-items: center;
  }

  .navbar-left,
  .navbar-right {
    gap: 10px;
  }

  .batch-selector {
    max-width: 145px;
    height: 34px;
  }

  .batch-selector select {
    min-width: 0;
    max-width: 100px;
    font-size: 10px;
  }

  .profile-text {
    display: none;
  }

  .navbar-profile {
    padding-left: 10px;
  }

  .breadcrumb {
    font-size: 11px;
    gap: 7px;
  }
}
</style>
