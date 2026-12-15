<script setup>
import { ref, computed, onMounted } from 'vue'
import { useScales } from '../composables/useScales'
import { useAlert } from '../composables/useAlert'
import ScaleModal from '../components/scales/ScaleModal.vue'
import Swal from 'sweetalert2'

const {
  scales,
  criteria,
  loading,
  saving,
  error,
  totalScales,
  groupedScales,
  fetchScales,
  saveScale,
  deleteScale
} = useScales()

const { showSuccess, showError } = useAlert()

// State modal
const modalOpen = ref(false)
const selectedScale = ref(null)

// Daftar kelompok kriteria
const criterionGroups = computed(() => {
  return groupedScales.value
})

// Data kriteria untuk dropdown modal
const criteriaOptions = computed(() => {
  return criteria.value
})

// Membuka modal tambah
function openAddModal() {
  selectedScale.value = null
  modalOpen.value = true
}

// Membuka modal edit
function openEditModal(item) {
  selectedScale.value = { ...item }
  modalOpen.value = true
}

// Menutup modal
function closeModal() {
  if (saving.value) return

  modalOpen.value = false
  selectedScale.value = null
}

// Menyimpan data
async function handleSaveScale(formData) {
  const isEdit = Boolean(selectedScale.value);

  const result = await saveScale(formData);

  if (result.success) {
    closeModal();

    showSuccess(
      isEdit
        ? "Lima skala penilaian berhasil diperbarui."
        : "Lima skala penilaian berhasil disimpan sekaligus."
    );
  } else {
    showError(result.message || "Gagal menyimpan skala penilaian.");
  }
}

// Menghapus data
async function handleDeleteScale(item) {
  const confirmation = await Swal.fire({
    title: 'Hapus indikator?',
    text: `Indikator skor ${item.score} pada ${item.criteria?.code || ''} akan dihapus secara permanen.`,
    icon: 'warning',
    showCancelButton: true,
    confirmButtonText: 'Ya, hapus',
    cancelButtonText: 'Batal',
    confirmButtonColor: '#dc2626',
    cancelButtonColor: '#64748b',
    reverseButtons: true
  })

  if (!confirmation.isConfirmed) return

  const result = await deleteScale(item.id)

  if (result.success) {
    showSuccess('Skala penilaian berhasil dihapus.')
  } else {
    showError(result.message || 'Gagal menghapus skala penilaian.')
  }
}

// Pencarian dan filter
const search = ref('')
const filterCriterion = ref('all')

// Data yang sudah difilter
const filteredGroups = computed(() => {
  const keyword = search.value.toLowerCase().trim()

  return criterionGroups.value
    .filter(group => {
      return filterCriterion.value === 'all' ||
        group.code === filterCriterion.value
    })
    .map(group => ({
      ...group,
      scales: group.scales.filter(item => {
        return (
          item.description.toLowerCase().includes(keyword) ||
          String(item.score).includes(keyword) ||
          group.code.toLowerCase().includes(keyword) ||
          group.name.toLowerCase().includes(keyword)
        )
      })
    }))
    .filter(group => group.scales.length > 0)
})

// Statistik
const totalCriteria = computed(() => {
  return criteria.value.length
})

const averageScales = computed(() => {
  return totalCriteria.value
    ? (totalScales.value / totalCriteria.value).toFixed(1)
    : 0
})

// Mengambil data saat halaman dibuka
onMounted(() => {
  fetchScales()
})
</script>


<template>
  <div class="page-container scales-page">
    <!-- Header -->
    <div class="page-heading">
      <div>
        <h1>Skala Penilaian</h1>
        <p>
          Pengelolaan indikator dan bobot skor penilaian peserta diklat.
        </p>
      </div>
      <button class="btn-add" @click="openAddModal">
        + Atur Skala Penilaian
      </button>
    </div>

    <!-- Statistik -->
    <div class="stats-grid">
      <div class="stat-card">
        <div class="stat-icon blue">☷</div>
        <div>
          <p>Total Indikator</p>
          <h2>{{ totalScales }}</h2>
        </div>
      </div>

      <div class="stat-card">
        <div class="stat-icon green">▤</div>
        <div>
          <p>Total Kriteria</p>
          <h2>{{ totalCriteria }}</h2>
        </div>
      </div>

      <div class="stat-card">
        <div class="stat-icon orange">★</div>
        <div>
          <p>Skala per Kriteria</p>
          <h2>{{ averageScales }}</h2>
        </div>
      </div>
    </div>

    <!-- Daftar skala -->
    <div class="content-card">
      <div class="card-heading">
        <div>
          <h3>Daftar Skala Penilaian</h3>
          <p>
            Indikator penilaian berdasarkan masing-masing kriteria.
          </p>
        </div>

        <button
          class="btn-refresh"
          :disabled="loading"
          @click="fetchScales"
        >
          ↻ {{ loading ? 'Memuat...' : 'Refresh' }}
        </button>
      </div>

      <!-- Pencarian dan filter -->
      <div class="toolbar">
        <div class="search-box">
          <span>⌕</span>
          <input
            v-model="search"
            type="text"
            placeholder="Cari kriteria, skor, atau indikator..."
          />
        </div>

        <select
          v-model="filterCriterion"
          class="filter-select"
        >
          <option value="all">Semua Kriteria</option>
          <option
            v-for="group in criterionGroups"
            :key="group.code"
            :value="group.code"
          >
            {{ group.code }} - {{ group.name }}
          </option>
        </select>
      </div>

      <!-- Loading -->
      <div v-if="loading && scales.length === 0" class="state-message">
        Memuat data skala penilaian...
      </div>

      <!-- Error -->
      <div v-else-if="error" class="state-message error-message">
        <strong>Gagal mengambil data.</strong>
        <p>{{ error }}</p>
        <button class="btn-retry" @click="fetchScales">
          Coba Lagi
        </button>
      </div>

      <!-- Kelompok kriteria -->
      <div v-else-if="filteredGroups.length > 0" class="groups-container">
        <div
          v-for="group in filteredGroups"
          :key="group.code"
          class="criterion-group"
        >
          <div class="group-heading">
            <div class="group-title">
              <span class="code-badge">{{ group.code }}</span>

              <div>
                <h3>{{ group.name }}</h3>
                <p>
                  Jenis atribut:
                  <span
                    class="attribute-badge"
                    :class="group.attribute"
                  >
                    {{ group.attribute }}
                  </span>
                </p>
              </div>
            </div>

            <span class="scale-count">
              {{ group.scales.length }} indikator
            </span>
          </div>

          <div class="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Skor</th>
                  <th>Indikator Penilaian</th>
                  <th>Aksi</th>
                </tr>
              </thead>

              <tbody>
                <tr
                  v-for="item in group.scales"
                  :key="item.id"
                >
                  <td>
                    <span class="score-badge">
                      {{ item.score }}
                    </span>
                  </td>

                  <td class="description-cell">
                    {{ item.description }}
                  </td>

                  <td class="action-cell">
                    <button
                        class="btn-edit"
                        @click="openEditModal(item)"
                  >
                        Edit
                    </button>

                    <button
                        class="btn-delete"
                        @click="handleDeleteScale(item)"
                    >
                        Hapus
                    </button>
                    </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- Kosong -->
      <div v-else-if="!loading" class="state-message">
        Tidak ada indikator penilaian yang ditemukan.
      </div>

      <div class="table-footer">
        Menampilkan {{ filteredGroups.reduce((sum, group) => sum + group.scales.length, 0) }}
        dari {{ totalScales }} indikator penilaian
      </div>
    </div>
  </div>
  <ScaleModal
    :open="modalOpen"
    :criteria="criteriaOptions"
    :scales="scales"
    :scale="selectedScale"
    :saving="saving"
    @close="closeModal"
    @save="handleSaveScale"
  />
</template>

<style scoped>
.scales-page {
  width: 100%;
  box-sizing: border-box;
  color: #1e293b;
}

.page-heading {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  margin-bottom: 24px;
}

.page-heading h1 {
  margin: 0;
  font-size: 23px;
  font-weight: 700;
}

.page-heading p {
  margin: 7px 0 0;
  color: #8490a2;
  font-size: 13px;
}

.btn-add {
  padding: 10px 16px;
  border: none;
  border-radius: 8px;
  background: #3156d8;
  color: white;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}

.btn-add:hover {
  background: #2546bd;
}

.action-cell {
  display: flex;
  gap: 7px;
  white-space: nowrap;
}

.btn-edit,
.btn-delete {
  padding: 7px 10px;
  border: 1px solid transparent;
  border-radius: 6px;
  font-size: 11px;
  cursor: pointer;
}

.btn-edit {
  border-color: #dce5ff;
  background: #f0f4ff;
  color: #3156d8;
}

.btn-delete {
  border-color: #fee2e2;
  background: #fff1f2;
  color: #dc2626;
}

.btn-edit:hover {
  background: #e3eaff;
}

.btn-delete:hover {
  background: #ffe4e6;
}

@media (max-width: 600px) {
  .page-heading {
    align-items: flex-start;
    flex-direction: column;
  }

  .btn-add {
    width: 100%;
  }
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
  margin-bottom: 22px;
}

.stat-card {
  display: flex;
  align-items: center;
  gap: 15px;
  padding: 20px;
  border: 1px solid #edf0f5;
  border-radius: 11px;
  background: white;
}

.stat-icon {
  display: flex;
  width: 43px;
  height: 43px;
  align-items: center;
  justify-content: center;
  border-radius: 10px;
  font-size: 21px;
}

.stat-icon.blue {
  background: #edf2ff;
  color: #3156d8;
}

.stat-icon.green {
  background: #e9f8ef;
  color: #159451;
}

.stat-icon.orange {
  background: #fff3e6;
  color: #e58a25;
}

.stat-card p {
  margin: 0 0 7px;
  color: #8490a2;
  font-size: 12px;
}

.stat-card h2 {
  margin: 0;
  font-size: 23px;
}

.content-card {
  padding: 22px;
  border: 1px solid #edf0f5;
  border-radius: 11px;
  background: white;
}

.card-heading {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
}

.card-heading h3 {
  margin: 0;
  font-size: 16px;
}

.card-heading p {
  margin: 6px 0 0;
  color: #8490a2;
  font-size: 12px;
}

.btn-refresh {
  padding: 9px 13px;
  border: 1px solid #e2e7ef;
  border-radius: 8px;
  background: white;
  color: #475569;
  font-size: 12px;
  cursor: pointer;
}

.btn-refresh:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.toolbar {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  margin: 20px 0;
}

.search-box {
  display: flex;
  flex: 1;
  max-width: 420px;
  align-items: center;
  gap: 9px;
  padding: 0 12px;
  border: 1px solid #e2e7ef;
  border-radius: 8px;
}

.search-box span {
  color: #8490a2;
  font-size: 20px;
}

.search-box input {
  width: 100%;
  padding: 10px 0;
  border: none;
  outline: none;
  font-size: 12px;
}

.filter-select {
  min-width: 190px;
  padding: 10px 12px;
  border: 1px solid #e2e7ef;
  border-radius: 8px;
  background: white;
  color: #475569;
  font-size: 12px;
}

.groups-container {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.criterion-group {
  overflow: hidden;
  border: 1px solid #edf0f5;
  border-radius: 10px;
}

.group-heading {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  padding: 15px 17px;
  background: #f8fafc;
  border-bottom: 1px solid #edf0f5;
}

.group-title {
  display: flex;
  align-items: center;
  gap: 12px;
}

.group-title h3 {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
}

.group-title p {
  display: flex;
  align-items: center;
  gap: 6px;
  margin: 6px 0 0;
  color: #8490a2;
  font-size: 11px;
}

.code-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 38px;
  padding: 7px 9px;
  border-radius: 7px;
  background: #edf2ff;
  color: #3156d8;
  font-size: 12px;
  font-weight: 700;
}

.attribute-badge {
  padding: 4px 8px;
  border-radius: 20px;
  font-size: 10px;
  font-weight: 600;
  text-transform: capitalize;
}

.attribute-badge.benefit {
  background: #e9f8ef;
  color: #15834a;
}

.attribute-badge.cost {
  background: #fff3e6;
  color: #c77719;
}

.scale-count {
  color: #8490a2;
  font-size: 11px;
}

.table-wrapper {
  width: 100%;
  overflow-x: auto;
}

table {
  width: 100%;
  border-collapse: collapse;
  text-align: left;
}

th {
  padding: 12px 17px;
  background: white;
  color: #64748b;
  font-size: 11px;
  font-weight: 600;
}

td {
  padding: 13px 17px;
  border-top: 1px solid #edf0f5;
  color: #475569;
  font-size: 12px;
}

.score-badge {
  display: inline-flex;
  width: 29px;
  height: 29px;
  align-items: center;
  justify-content: center;
  border-radius: 7px;
  background: #edf2ff;
  color: #3156d8;
  font-weight: 700;
}

.description-cell {
  line-height: 1.6;
}

.state-message {
  padding: 35px 15px;
  color: #94a3b8;
  text-align: center;
  font-size: 13px;
}

.error-message {
  color: #dc2626;
}

.error-message p {
  margin: 8px 0;
}

.btn-retry {
  margin-top: 8px;
  padding: 8px 14px;
  border: none;
  border-radius: 7px;
  background: #3156d8;
  color: white;
  cursor: pointer;
}

.table-footer {
  padding-top: 16px;
  color: #8490a2;
  font-size: 11px;
}

@media (max-width: 768px) {
  .stats-grid {
    grid-template-columns: 1fr;
  }

  .toolbar {
    flex-direction: column;
  }

  .search-box {
    max-width: none;
    min-height: 40px;
  }

  .filter-select {
    width: 100%;
  }

  .content-card {
    padding: 15px;
  }

  .group-heading {
    align-items: flex-start;
  }

  .card-heading {
    align-items: flex-start;
  }
}
</style>
