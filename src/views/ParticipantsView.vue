<script setup>
import { ref, computed, onMounted, watch } from 'vue'

import {
  Plus,
  Search,
  Users,
  Pencil,
  Trash2,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  UserRound,
  X
} from 'lucide-vue-next'

import { useParticipants } from '../composables/useParticipants'
import { useAlert } from '../composables/useAlert'

import ParticipantModal from '../components/participants/ParticipantModal.vue'
import DeleteParticipantModal from '../components/participants/DeleteParticipantModal.vue'

const {
  participants,
  loading,
  saving,
  error,
  batch,
  totalData,
  totalPages,
  fetchBatch,
  fetchParticipants,
  saveParticipant,
  deleteParticipant
} = useParticipants()

const { showSuccess, showError } = useAlert()

const search = ref('')
const currentPage = ref(1)

const modalOpen = ref(false)
const editingParticipant = ref(null)

const deleteModalOpen = ref(false)
const deletingParticipant = ref(null)

const startNumber = computed(() =>
  totalData.value === 0
    ? 0
    : (currentPage.value - 1) * 10 + 1
)

const endNumber = computed(() =>
  Math.min(currentPage.value * 10, totalData.value)
)

// Memuat periode aktif dan peserta saat halaman pertama dibuka
const initializePage = async () => {
  const success = await fetchBatch()

  if (success && batch.value) {
    await fetchParticipants(currentPage.value, search.value)
  }
}

// Memantau perubahan periode aktif dari navbar
watch(
  () => batch.value?.id,
  async (newBatchId, oldBatchId) => {
    // Abaikan perubahan awal ketika halaman baru dimuat
    if (!newBatchId || !oldBatchId || newBatchId === oldBatchId) {
      return
    }

    currentPage.value = 1
    search.value = ''

    await fetchParticipants(1, '')
  }
)

// Pencarian peserta
const handleSearch = async () => {
  currentPage.value = 1
  await fetchParticipants(1, search.value)
}

// Navigasi halaman
const changePage = async (page) => {
  if (page < 1 || page > totalPages.value) return

  currentPage.value = page
  await fetchParticipants(page, search.value)
}

// Membuka modal tambah
const openAddModal = () => {
  error.value = ''
  editingParticipant.value = null
  modalOpen.value = true
}

// Membuka modal edit
const openEditModal = (participant) => {
  error.value = ''
  editingParticipant.value = participant
  modalOpen.value = true
}

// Menyimpan data peserta
const handleSave = async (formData) => {
  const isEdit = !!editingParticipant.value

  const result = await saveParticipant(
    formData,
    editingParticipant.value
  )

  if (!result) {
    await showError(
      error.value || 'Gagal menyimpan data peserta.',
      isEdit ? 'Gagal Memperbarui Data!' : 'Gagal Menambahkan Data!'
    )
    return
  }

  modalOpen.value = false

  await showSuccess(
    isEdit
      ? 'Data peserta berhasil diperbarui.'
      : 'Peserta baru berhasil ditambahkan.',
    isEdit ? 'Data Berhasil Diperbarui!' : 'Peserta Berhasil Ditambahkan!'
  )

  await fetchParticipants(currentPage.value, search.value)

  // Memastikan halaman tetap valid setelah penyimpanan
  if (
    participants.value.length === 0 &&
    currentPage.value > totalPages.value
  ) {
    currentPage.value = Math.max(1, totalPages.value)

    await fetchParticipants(currentPage.value, search.value)
  }
}

// Membuka modal hapus
const openDeleteModal = (participant) => {
  error.value = ''
  deletingParticipant.value = participant
  deleteModalOpen.value = true
}

// Menghapus data peserta
const handleDelete = async () => {
  if (!deletingParticipant.value) return

  const result = await deleteParticipant(
    deletingParticipant.value.id
  )

  if (!result) {
    await showError(
      error.value || 'Gagal menghapus peserta.',
      'Gagal Menghapus Data!'
    )
    return
  }

  deleteModalOpen.value = false

  if (
    participants.value.length === 1 &&
    currentPage.value > 1
  ) {
    currentPage.value--
  }

  await fetchParticipants(currentPage.value, search.value)

  await showSuccess(
    'Data peserta berhasil dihapus.',
    'Peserta Berhasil Dihapus!'
  )
}

// Format tanggal
const formatDate = (date) => {
  if (!date) return '-'

  return new Date(date).toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  })
}

onMounted(initializePage)
</script>


<template>
  <div class="page-container">

    <!-- HEADER -->
    <section class="page-heading participants-heading">
      <div>
        <div class="section-label">DATA MASTER</div>

        <h1>Data Peserta</h1>

        <p>
          Kelola data peserta yang mengikuti program
          diklat outsourcing.
        </p>
      </div>

      <button
        class="btn-primary"
        @click="openAddModal"
        :disabled="!batch"
      >
        <Plus :size="17" />
        Tambah Peserta
      </button>
    </section>

    
    <!-- SUMMARY -->
    <section class="summary-card card">
      <div class="summary-icon">
        <Users :size="22" />
      </div>

      <div class="summary-info">
        <span>Total Peserta</span>
        <strong>{{ loading ? '...' : totalData }}</strong>
      </div>
    </section>


    <!-- TABLE CARD -->
    <section class="card table-card">

      <div class="table-toolbar">
        <div>
          <h3>Daftar Peserta</h3>
          <p>Data seluruh peserta pada periode diklat aktif.</p>
        </div>

        <button
          class="refresh-button"
          @click="fetchParticipants(currentPage, search)"
          :disabled="loading"
          title="Refresh data"
        >
          <RefreshCw :size="16" />
        </button>
      </div>

      <!-- SEARCH -->
      <div class="table-controls">
        <div class="search-box">
          <Search :size="17" />

          <input
            v-model="search"
            type="text"
            placeholder="Cari kode atau nama peserta..."
            @input="handleSearch"
          />

          <button
            v-if="search"
            @click="search = ''; handleSearch()"
            title="Hapus pencarian"
          >
            <X :size="15" />
          </button>
        </div>

        <span class="result-count">
          {{ totalData }} peserta ditemukan
        </span>
      </div>

      <!-- TABLE -->
      <div class="table-responsive">

        <table class="participants-table">

          <thead>
            <tr>
              <th width="65">No.</th>
              <th width="150">Kode Peserta</th>
              <th>Nama Peserta</th>
              <th width="150">Tanggal Ditambahkan</th>
              <th width="120" class="text-center">Aksi</th>
            </tr>
          </thead>

          <tbody>

            <tr v-if="loading">
              <td colspan="5" class="table-message">
                <RefreshCw :size="19" class="loading-icon" />
                Memuat data peserta...
              </td>
            </tr>

            <tr
              v-else-if="participants.length === 0"
            >
              <td colspan="5">
                <div class="empty-state">
                  <div class="empty-icon">
                    <UserRound :size="25" />
                  </div>

                  <strong>
                    {{ search ? 'Peserta tidak ditemukan' : 'Belum ada peserta' }}
                  </strong>

                  <p>
                    {{ search
                      ? 'Coba gunakan kata kunci pencarian lain.'
                      : 'Silakan tambahkan data peserta terlebih dahulu.'
                    }}
                  </p>
                </div>
              </td>
            </tr>

            <tr
              v-for="(participant, index) in participants"
              :key="participant.id"
            >
              <td class="row-number">
                {{ startNumber + index }}
              </td>

              <td>
                <span class="participant-code">
                  {{ participant.code }}
                </span>
              </td>

              <td>
                <div class="participant-name">
                  <div class="person-avatar">
                    {{ participant.name.charAt(0).toUpperCase() }}
                  </div>

                  <strong>{{ participant.name }}</strong>
                </div>
              </td>

              <td class="date-cell">
                {{ formatDate(participant.created_at) }}
              </td>

              <td>
                <div class="action-buttons">
                  <button
                    class="action-edit"
                    title="Edit peserta"
                    @click="openEditModal(participant)"
                  >
                    <Pencil :size="15" />
                  </button>

                  <button
                    class="action-delete"
                    title="Hapus peserta"
                    @click="openDeleteModal(participant)"
                  >
                    <Trash2 :size="15" />
                  </button>
                </div>
              </td>
            </tr>

          </tbody>
        </table>

      </div>

      <!-- PAGINATION -->
      <div class="table-pagination">

        <div class="pagination-info">
          Menampilkan
          <strong>{{ startNumber }}–{{ endNumber }}</strong>
          dari
          <strong>{{ totalData }}</strong>
          peserta
        </div>

        <div class="pagination-actions">

          <button
            class="page-button"
            :disabled="currentPage <= 1 || loading"
            @click="changePage(currentPage - 1)"
          >
            <ChevronLeft :size="16" />
          </button>

          <button
            class="page-number active"
          >
            {{ currentPage }}
          </button>

          <span class="page-separator">
            dari {{ totalPages }}
          </span>

          <button
            class="page-button"
            :disabled="currentPage >= totalPages || loading"
            @click="changePage(currentPage + 1)"
          >
            <ChevronRight :size="16" />
          </button>

        </div>
      </div>

    </section>

    <!-- MODALS -->
    <ParticipantModal
      :open="modalOpen"
      :participant="editingParticipant"
      :saving="saving"
      @close="modalOpen = false"
      @submit="handleSave"
    />

    <DeleteParticipantModal
      :open="deleteModalOpen"
      :participant="deletingParticipant"
      :loading="saving"
      @close="deleteModalOpen = false"
      @confirm="handleDelete"
    />

  </div>
</template>

<style scoped>
.section-label {
  font-size: 9px;
  color: var(--primary);
  font-weight: 700;
  letter-spacing: 1.3px;
  margin-bottom: 9px;
}

.participants-heading {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 15px;
}

.summary-card {
  display: flex;
  align-items: center;
  padding: 20px;
  gap: 15px;
  margin-bottom: 20px;
}

.summary-icon {
  width: 46px;
  height: 46px;
  display: grid;
  place-items: center;
  background: var(--primary-light);
  color: var(--primary);
  border-radius: 10px;
}

/* .summary-info span,
.summary-period span {
  display: block;
  color: #929bad;
  font-size: 10px;
  margin-bottom: 6px;
} */

.summary-info strong {
  font-size: 23px;
}

@media (max-width: 650px) {

}

.table-card {
  overflow: hidden;
}

.table-toolbar {
  padding: 21px 22px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-bottom: 1px solid var(--border);
}

.table-toolbar h3 {
  font-size: 13px;
  margin: 0;
}

.table-toolbar p {
  color: #929bad;
  font-size: 10px;
  margin: 6px 0 0;
}

.refresh-button {
  width: 36px;
  height: 36px;
  display: grid;
  place-items: center;
  background: white;
  border: 1px solid #e4e8f0;
  border-radius: 7px;
  color: #768196;
}

.refresh-button:hover {
  background: #f5f7fc;
  color: var(--primary);
}

.table-controls {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 15px;
  padding: 18px 22px;
}

.search-box {
  width: 340px;
  max-width: 100%;
  height: 39px;
  display: flex;
  align-items: center;
  gap: 9px;
  border: 1px solid #e4e8f0;
  border-radius: 7px;
  padding: 0 11px;
  color: #9ba3b2;
}

.search-box:focus-within {
  border-color: var(--primary);
}

.search-box input {
  flex: 1;
  width: 100%;
  min-width: 0;
  border: none;
  outline: none;
  font-size: 11px;
  color: #253047;
}

.search-box button {
  display: grid;
  place-items: center;
  border: 0;
  background: transparent;
  color: #929bad;
}

.result-count {
  color: #929bad;
  font-size: 10px;
}

.table-responsive {
  width: 100%;
  overflow-x: auto;
}

.participants-table {
  width: 100%;
  border-collapse: collapse;
  white-space: nowrap;
}

.participants-table th {
  padding: 14px 18px;
  background: #f9fafc;
  color: #8791a4;
  font-size: 10px;
  font-weight: 600;
  text-align: left;
  border-top: 1px solid var(--border);
  border-bottom: 1px solid var(--border);
}

.participants-table td {
  padding: 13px 18px;
  border-bottom: 1px solid #f0f2f6;
  font-size: 11px;
}

.participants-table tbody tr:hover {
  background: #fafbfe;
}

.row-number {
  color: #929bad;
}

.participant-code {
  display: inline-block;
  padding: 6px 9px;
  border-radius: 5px;
  background: #edf2ff;
  color: var(--primary);
  font-size: 10px;
  font-weight: 700;
}

.participant-name {
  display: flex;
  align-items: center;
  gap: 10px;
}

.participant-name strong {
  font-size: 11px;
  font-weight: 600;
}

.person-avatar {
  width: 31px;
  height: 31px;
  display: grid;
  place-items: center;
  border-radius: 8px;
  background: #f0f2f8;
  color: #69758a;
  font-size: 11px;
  font-weight: 700;
}

.date-cell {
  color: #8993a6;
}

.text-center {
  text-align: center !important;
}

.action-buttons {
  display: flex;
  justify-content: center;
  gap: 7px;
}

.action-buttons button {
  width: 30px;
  height: 30px;
  display: grid;
  place-items: center;
  border-radius: 6px;
}

.action-edit {
  border: 0;
  background: #edf2ff;
  color: var(--primary);
}

.action-delete {
  border: 0;
  background: #fff0f0;
  color: #e05260;
}

.action-edit:hover {
  background: #dce6ff;
}

.action-delete:hover {
  background: #ffe0e0;
}

.table-message {
  height: 130px;
  text-align: center;
  color: #929bad;
}

.loading-icon {
  vertical-align: middle;
  margin-right: 8px;
  animation: spin 1s linear infinite;
}

.empty-state {
  padding: 45px 15px;
  text-align: center;
}

.empty-icon {
  width: 48px;
  height: 48px;
  display: grid;
  place-items: center;
  margin: 0 auto 13px;
  background: #f2f4f9;
  border-radius: 50%;
  color: #929bad;
}

.empty-state strong {
  font-size: 12px;
}

.empty-state p {
  font-size: 10px;
  color: #929bad;
}

.table-pagination {
  padding: 17px 22px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.pagination-info {
  font-size: 10px;
  color: #929bad;
}

.pagination-info strong {
  color: #354158;
}

.pagination-actions {
  display: flex;
  align-items: center;
  gap: 7px;
}

.page-button,
.page-number {
  width: 30px;
  height: 30px;
  display: grid;
  place-items: center;
  border-radius: 6px;
  border: 1px solid #e6e9f0;
  background: white;
  color: #68758a;
  font-size: 11px;
}

.page-number.active {
  color: white;
  background: var(--primary);
  border-color: var(--primary);
}

.page-button:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.page-separator {
  font-size: 10px;
  color: #929bad;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

@media (max-width: 650px) {
  .participants-heading {
    align-items: flex-start;
    flex-direction: column;
  }

  .summary-card {
    padding: 15px;
  }

  .table-controls {
    align-items: flex-start;
    flex-direction: column;
  }

  .search-box {
    width: 100%;
  }

  .table-pagination {
    align-items: flex-start;
    flex-direction: column;
  }

  .summary-period {
    max-width: 50%;
  }
}
</style>
