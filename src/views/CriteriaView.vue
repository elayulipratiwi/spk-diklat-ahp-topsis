
<script setup>
import { ref, computed, onMounted } from 'vue'
import Swal from 'sweetalert2'
import { useCriteria } from '../composables/useCriteria'
import { useAlert } from '../composables/useAlert'
import CriteriaModal from '../components/criteria/CriteriaModal.vue'

const {
  criteria,
  loading,
  saving,
  deletingId,
  totalCriteria,
  totalBenefit,
  totalCost,
  fetchCriteria,
  saveCriteria,
  deleteCriteria
} = useCriteria()

const { showSuccess, showError } = useAlert()

const search = ref('')
const filterAttribute = ref('all')
const showModal = ref(false)
const selectedCriteria = ref(null)

const filteredCriteria = computed(() => {
  return criteria.value.filter(item => {
    const keyword = search.value.toLowerCase()

    const matchesSearch =
      item.code.toLowerCase().includes(keyword) ||
      item.name.toLowerCase().includes(keyword) ||
      (item.description || '').toLowerCase().includes(keyword)

    const matchesAttribute =
      filterAttribute.value === 'all' ||
      item.attribute === filterAttribute.value

    return matchesSearch && matchesAttribute
  })
})

function openAddModal() {
  selectedCriteria.value = null
  showModal.value = true
}

function openEditModal(item) {
  selectedCriteria.value = { ...item }
  showModal.value = true
}

function closeModal() {
  if (saving.value) return

  showModal.value = false
  selectedCriteria.value = null
}

async function handleSave(formData) {
  const result = await saveCriteria(formData)

  if (!result.success) {
    showError(result.message)
    return
  }

  showModal.value = false
  selectedCriteria.value = null

  showSuccess(
    formData.id
      ? 'Data kriteria berhasil diperbarui.'
      : 'Data kriteria berhasil ditambahkan.'
  )
}


async function handleDelete(item) {
  if (deletingId.value) return;

  const confirmation = await Swal.fire({
    title: "Hapus Kriteria?",
    html: `
      <div style="text-align: left;">
        <p>Apakah kamu yakin ingin menghapus:</p>
        <strong>${item.code} - ${item.name}</strong>
        <p style="margin-top: 12px; color: #dc2626;">
          Seluruh data terkait kriteria ini juga akan dihapus, meliputi:
        </p>
        <ul style="text-align: left; padding-left: 20px;">
          <li>Skala penilaian kriteria</li>
          <li>Penilaian seluruh peserta</li>
          <li>Perbandingan AHP yang melibatkan kriteria ini</li>
        </ul>
        <p style="margin-top: 12px;">
          Riwayat perhitungan lama tetap dipertahankan.
        </p>
        <strong style="color: #dc2626;">
          Tindakan ini tidak dapat dibatalkan.
        </strong>
      </div>
    `,
    icon: "warning",
    showCancelButton: true,
    confirmButtonText: "Ya, Hapus",
    cancelButtonText: "Batal",
    confirmButtonColor: "#dc2626",
    cancelButtonColor: "#64748b",
    reverseButtons: true,
  });

  if (!confirmation.isConfirmed) return;

  const result = await deleteCriteria(item.id);

  if (!result.success) {
    showError(result.message || "Gagal menghapus kriteria.");
    return;
  }

  showSuccess(
    result.refreshSuccess
      ? "Kriteria dan seluruh data terkait berhasil dihapus."
      : "Kriteria berhasil dihapus. Silakan muat ulang halaman untuk memperbarui daftar."
  );
}


onMounted(() => {
  fetchCriteria()
})
</script>

<template>
  <div class="page-container criteria-page">
    <!-- Judul halaman -->
    <div class="page-heading">
      <div>
        <h1>Data Kriteria</h1>
        <p>Pengelolaan sistem pendukung keputusan peserta diklat.</p>
      </div>

      <button class="btn-primary" @click="openAddModal">
        <span>＋</span>
        Tambah Kriteria
      </button>
    </div>

    <!-- Statistik -->
    <div class="stats-grid">
      <div class="stat-card">
        <div class="stat-icon blue">☷</div>
        <div>
          <p>Total Kriteria</p>
          <h2>{{ totalCriteria }}</h2>
        </div>
      </div>

      <div class="stat-card">
        <div class="stat-icon green">↗</div>
        <div>
          <p>Kriteria Benefit</p>
          <h2>{{ totalBenefit }}</h2>
        </div>
      </div>

      <div class="stat-card">
        <div class="stat-icon orange">↘</div>
        <div>
          <p>Kriteria Cost</p>
          <h2>{{ totalCost }}</h2>
        </div>
      </div>
    </div>

    <!-- Tabel kriteria -->
    <div class="content-card">
      <div class="card-heading">
        <div>
          <h3>Daftar Kriteria</h3>
          <p>Daftar kriteria penilaian peserta diklat.</p>
        </div>
      </div>

      <!-- Pencarian dan filter -->
      <div class="toolbar">
        <div class="search-box">
          <span>⌕</span>
          <input
            v-model="search"
            type="text"
            placeholder="Cari kode, nama, atau deskripsi..."
          />
        </div>

        <select v-model="filterAttribute" class="filter-select">
          <option value="all">Semua Atribut</option>
          <option value="benefit">Benefit</option>
          <option value="cost">Cost</option>
        </select>
      </div>

      <!-- Loading -->
      <div v-if="loading && criteria.length === 0" class="state-message">
        Memuat data kriteria...
      </div>

      <!-- Tabel -->
      <div v-else class="table-wrapper">
        <table>
          <thead>
            <tr>
              <th>No.</th>
              <th>Kode</th>
              <th>Nama Kriteria</th>
              <th>Atribut</th>
              <th>Deskripsi</th>
              <th>Urutan</th>
              <th>Aksi</th>
            </tr>
          </thead>

          <tbody>
            <tr v-for="(item, index) in filteredCriteria" :key="item.id">
              <td>{{ index + 1 }}</td>
              <td>
                <span class="code-badge">{{ item.code }}</span>
              </td>
              <td class="name-cell">{{ item.name }}</td>
              <td>
                <span
                  class="attribute-badge"
                  :class="item.attribute"
                >
                  {{ item.attribute }}
                </span>
              </td>
              <td class="description-cell">
                {{ item.description || '-' }}
              </td>
              <td>{{ item.sort_order }}</td>
              <td>
                <div class="action-buttons">
                  <button
                    class="btn-edit"
                    title="Edit"
                    @click="openEditModal(item)"
                  >
                    Edit
                  </button>

                  <button
                    class="btn-delete"
                    title="Hapus"
                    :disabled="!!deletingId"
                    @click="handleDelete(item)"
                  >
                    {{ deletingId === item.id ? 'Menghapus...' : 'Hapus' }}
                  </button>
                </div>
              </td>
            </tr>

            <tr v-if="filteredCriteria.length === 0">
              <td colspan="7" class="empty-message">
                {{ criteria.length === 0
                  ? 'Belum ada data kriteria.'
                  : 'Data kriteria tidak ditemukan.' }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="table-footer">
        Menampilkan {{ filteredCriteria.length }} dari
        {{ totalCriteria }} kriteria
      </div>
    </div>

    <!-- Modal tambah dan edit -->
    <CriteriaModal
      :open="showModal"
      :criteria="selectedCriteria"
      :saving="saving"
      @close="closeModal"
      @submit="handleSave"
    />
  </div>
</template>

<style scoped>
.criteria-page {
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

.btn-primary {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 11px 16px;
  border: none;
  border-radius: 8px;
  background: #3156d8;
  color: white;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}

.btn-primary:hover {
  background: #2546bd;
}

.btn-primary span {
  font-size: 18px;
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

.card-heading h3 {
  margin: 0;
  font-size: 16px;
}

.card-heading p {
  margin: 6px 0 0;
  color: #8490a2;
  font-size: 12px;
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
  min-width: 155px;
  padding: 10px 12px;
  border: 1px solid #e2e7ef;
  border-radius: 8px;
  background: white;
  color: #475569;
  font-size: 12px;
}

.table-wrapper {
  width: 100%;
  overflow-x: auto;
}

table {
  width: 100%;
  border-collapse: collapse;
  text-align: left;
  white-space: nowrap;
}

th {
  padding: 13px 12px;
  background: #f8fafc;
  color: #64748b;
  font-size: 11px;
  font-weight: 600;
}

td {
  padding: 14px 12px;
  border-bottom: 1px solid #edf0f5;
  color: #475569;
  font-size: 12px;
}

.name-cell {
  color: #1e293b;
  font-weight: 600;
}

.description-cell {
  max-width: 260px;
  white-space: normal;
  line-height: 1.5;
}

.code-badge {
  padding: 5px 9px;
  border-radius: 6px;
  background: #edf2ff;
  color: #3156d8;
  font-weight: 600;
}

.attribute-badge {
  display: inline-block;
  padding: 5px 9px;
  border-radius: 20px;
  font-size: 11px;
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

.action-buttons {
  display: flex;
  gap: 7px;
}

.action-buttons button {
  padding: 6px 10px;
  border-radius: 6px;
  font-size: 11px;
  cursor: pointer;
}

.btn-edit {
  border: 1px solid #dbe5ff;
  background: #eff4ff;
  color: #3156d8;
}

.btn-delete {
  border: 1px solid #fee2e2;
  background: #fff1f1;
  color: #dc2626;
}

.btn-delete:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.state-message,
.empty-message {
  padding: 35px 15px;
  color: #94a3b8;
  text-align: center;
  font-size: 13px;
}

.table-footer {
  padding-top: 15px;
  color: #8490a2;
  font-size: 11px;
}

@media (max-width: 768px) {
  .page-heading {
    align-items: flex-start;
    flex-direction: column;
  }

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
}
</style>
