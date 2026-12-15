
<script setup>
import { ref, computed, onMounted, watch } from 'vue'

import {
  ClipboardList,
  Search,
  Pencil,
  Trash2,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Clock3,
  RefreshCw
} from 'lucide-vue-next'

import { useParticipants } from '../composables/useParticipants'
import { useScales } from '../composables/useScales'
import { useAssessments } from '../composables/useAssessments'
import { useAlert } from '../composables/useAlert'

import AssessmentModal from '../components/assessments/AssessmentModal.vue'
import Swal from 'sweetalert2'

const {
  participants,
  loading: participantsLoading,
  error: participantsError,
  batch,
  totalData,
  totalPages,
  fetchBatch,
  fetchParticipants
} = useParticipants()

const {
  groupedScales,
  loading: scalesLoading,
  fetchScales
} = useScales()

const {
  assessments,
  criteria,
  loading: assessmentsLoading,
  saving,
  fetchCriteria,
  fetchParticipantAssessments,
  fetchAssessmentsForParticipants,
  saveParticipantAssessments,
  deleteParticipantAssessments
} = useAssessments()

const { showSuccess, showError } = useAlert()

const currentPage = ref(1)
const search = ref('')
const assessmentStatus = ref({})
const selectedParticipant = ref(null)
const modalOpen = ref(false)

// Jumlah kriteria mengikuti data database.
const totalCriteria = computed(() => criteria.value.length)

// Status loading halaman.
const isLoading = computed(() =>
  participantsLoading.value ||
  scalesLoading.value ||
  assessmentsLoading.value
)

// Mengambil status penilaian peserta pada halaman aktif.
async function refreshAssessmentStatus() {
  const participantIds = participants.value.map(item => item.id)

  if (!participantIds.length) {
    assessmentStatus.value = {}
    return
  }

  const result = await fetchAssessmentsForParticipants(participantIds)

  if (result === null) {
    showError('Gagal mengambil status penilaian peserta.')
    return
  }

  const status = {}

  participantIds.forEach(id => {
    status[id] = 0
  })

  // Hanya menghitung penilaian untuk kriteria yang masih terdaftar.
  const activeCriterionIds = new Set(
    criteria.value.map(item => item.id)
  )

  result.forEach(item => {
    if (
      status[item.participant_id] !== undefined &&
      activeCriterionIds.has(item.criterion_id)
    ) {
      status[item.participant_id] += 1
    }
  })

  assessmentStatus.value = status
}

// Mengambil data peserta dan status penilaiannya.
async function loadParticipants() {
  await fetchParticipants(currentPage.value, search.value)
  await refreshAssessmentStatus()
}

// Inisialisasi halaman.
async function initializePage() {
  const batchReady = await fetchBatch()

  if (!batchReady || !batch.value) {
    assessmentStatus.value = {}
    return
  }

  // Mengambil seluruh skala penilaian.
  await fetchScales()

  // Mengambil seluruh kriteria dari database.
  const criteriaReady = await fetchCriteria()

  if (!criteriaReady) {
    showError('Gagal mengambil data kriteria.')
    return
  }

  await loadParticipants()
}

// Memantau perubahan periode dari Navbar.
watch(
  () => batch.value?.id,
  async (newBatchId, oldBatchId) => {
    // Abaikan saat pertama kali halaman dimuat.
    if (!newBatchId || !oldBatchId || newBatchId === oldBatchId) {
      return
    }

    // Reset kondisi halaman.
    currentPage.value = 1
    search.value = ''
    assessmentStatus.value = {}

    // Tutup modal jika masih terbuka.
    modalOpen.value = false
    selectedParticipant.value = null

    // Muat ulang peserta dan status penilaian.
    await loadParticipants()
  }
)

// Pencarian peserta.
async function handleSearch() {
  currentPage.value = 1
  await loadParticipants()
}

// Pagination.
async function changePage(page) {
  if (page < 1 || page > totalPages.value) return

  currentPage.value = page
  await loadParticipants()
}

// Membuka modal penilaian.
async function openAssessmentModal(participant) {
  if (!totalCriteria.value) {
    showError('Belum ada kriteria penilaian yang terdaftar.')
    return
  }

  // Memastikan seluruh kriteria sudah mempunyai skala.
  if (groupedScales.value.length !== totalCriteria.value) {
    showError(
      'Masih ada kriteria yang belum memiliki skala penilaian. Lengkapi skala terlebih dahulu.'
    )
    return
  }

  const success = await fetchParticipantAssessments(participant.id)

  if (!success) {
    showError('Gagal mengambil data penilaian peserta.')
    return
  }

  selectedParticipant.value = participant
  modalOpen.value = true
}

// Menyimpan penilaian.
async function handleSubmitAssessment(scoreEntries) {
  if (!selectedParticipant.value) return

  const result = await saveParticipantAssessments(
    selectedParticipant.value.id,
    scoreEntries
  )

  if (!result.success) {
    showError(result.message || 'Gagal menyimpan penilaian.')
    return
  }

  modalOpen.value = false
  selectedParticipant.value = null

  showSuccess('Penilaian peserta berhasil disimpan.')

  await refreshAssessmentStatus()
}

// Menghapus seluruh penilaian peserta.
async function handleDeleteAssessment(participant) {
  const result = await Swal.fire({
    title: 'Hapus Penilaian?',
    text: `Seluruh penilaian milik ${participant.name} akan dihapus.`,
    icon: 'warning',
    showCancelButton: true,
    confirmButtonText: 'Ya, Hapus',
    cancelButtonText: 'Batal',
    confirmButtonColor: '#dc2626',
    cancelButtonColor: '#64748b',
    reverseButtons: true
  })

  if (!result.isConfirmed) return

  const response = await deleteParticipantAssessments(participant.id)

  if (!response.success) {
    showError(response.message || 'Gagal menghapus penilaian.')
    return
  }

  showSuccess('Penilaian peserta berhasil dihapus.')

  await refreshAssessmentStatus()
}

// Format tanggal.
function formatDate(date) {
  if (!date) return '-'

  return new Date(date).toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  })
}

// Status penilaian.
function getAssessmentCount(participantId) {
  return assessmentStatus.value[participantId] || 0
}

// Memeriksa apakah seluruh kriteria sudah dinilai.
function isComplete(participantId) {
  return (
    totalCriteria.value > 0 &&
    getAssessmentCount(participantId) === totalCriteria.value
  )
}

// Menghitung persentase progres penilaian.
function getAssessmentPercentage(participantId) {
  if (totalCriteria.value === 0) return 0

  return Math.min(
    100,
    Math.round(
      (getAssessmentCount(participantId) / totalCriteria.value) * 100
    )
  )
}

onMounted(initializePage)
</script>

<template>
  <div class="assessment-page">
    <div class="page-header">
      <div>
        <h1>Penilaian Peserta</h1>
        <p>
          Kelola penilaian peserta berdasarkan
          {{ totalCriteria }} kriteria yang terdaftar.
        </p>
      </div>
    </div>

    <div class="info-card" v-if="batch">
      <div class="info-icon">
        <ClipboardList :size="22" />
      </div>

      <div class="info-content">
        <span>Batch Aktif</span>
        <strong>{{ batch.name }}</strong>
      </div>

      <div class="info-total">
        <span>Total Peserta</span>
        <strong>{{ totalData }}</strong>
      </div>
    </div>

    <div class="content-card">
      <div class="table-toolbar">
        <div class="toolbar-title">
          <h2>Daftar Penilaian</h2>
          <span>{{ totalData }} peserta</span>
        </div>

        <div class="search-box">
          <Search :size="18" />
          <input
            v-model="search"
            type="text"
            placeholder="Cari kode atau nama peserta..."
            @input="handleSearch"
          />
        </div>
      </div>

      <div v-if="isLoading" class="loading-state">
        <RefreshCw class="spin" :size="24" />
        <span>Memuat data penilaian...</span>
      </div>

      <div v-else-if="participantsError" class="empty-state">
        {{ participantsError }}
      </div>

      <div v-else-if="!participants.length" class="empty-state">
        <ClipboardList :size="36" />
        <strong>Belum ada data peserta</strong>
        <span>
          {{
            search
              ? 'Peserta yang dicari tidak ditemukan.'
              : 'Tambahkan peserta terlebih dahulu.'
          }}
        </span>
      </div>

      <div v-else class="table-wrapper">
        <table>
          <thead>
            <tr>
              <th class="number-column">No</th>
              <th>Kode Peserta</th>
              <th>Nama Peserta</th>
              <th>Progres Penilaian</th>
              <th>Status</th>
              <th>Tanggal Terdaftar</th>
              <th class="action-column">Aksi</th>
            </tr>
          </thead>

          <tbody>
            <tr
              v-for="(participant, index) in participants"
              :key="participant.id"
            >
              <td class="number-column">
                {{ (currentPage - 1) * 10 + index + 1 }}
              </td>

              <td>
                <span class="participant-code">
                  {{ participant.code }}
                </span>
              </td>

              <td class="participant-name">
                {{ participant.name }}
              </td>

              <td>
                <div class="progress-wrapper">
                  <div class="progress-info">
                    <span>
                      {{ getAssessmentCount(participant.id) }}
                      dari {{ totalCriteria }} kriteria
                    </span>

                    <strong>
                      {{ getAssessmentPercentage(participant.id) }}%
                    </strong>
                  </div>

                  <div class="progress-track">
                    <div
                      class="progress-fill"
                      :class="{ complete: isComplete(participant.id) }"
                      :style="{
                        width: `${getAssessmentPercentage(participant.id)}%`
                      }"
                    ></div>
                  </div>
                </div>
              </td>

              <td>
                <span
                  v-if="isComplete(participant.id)"
                  class="status-badge complete"
                >
                  <CheckCircle2 :size="14" />
                  Lengkap
                </span>

                <span
                  v-else-if="getAssessmentCount(participant.id) > 0"
                  class="status-badge partial"
                >
                  <Clock3 :size="14" />
                  Belum Lengkap
                </span>

                <span
                  v-else
                  class="status-badge pending"
                >
                  <Clock3 :size="14" />
                  Belum Dinilai
                </span>
              </td>

              <td class="date-column">
                {{ formatDate(participant.created_at) }}
              </td>

              <td>
                <div class="action-buttons">
                  <button
                    class="btn-action edit"
                    type="button"
                    :title="
                      getAssessmentCount(participant.id) > 0
                        ? 'Edit Penilaian'
                        : 'Isi Penilaian'
                    "
                    @click="openAssessmentModal(participant)"
                  >
                    <Pencil :size="16" />
                    <span>
                      {{
                        getAssessmentCount(participant.id) > 0
                          ? 'Edit'
                          : 'Nilai'
                      }}
                    </span>
                  </button>

                  <button
                    v-if="getAssessmentCount(participant.id) > 0"
                    class="btn-action delete"
                    type="button"
                    title="Hapus Penilaian"
                    @click="handleDeleteAssessment(participant)"
                  >
                    <Trash2 :size="16" />
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div v-if="participants.length" class="pagination">
        <span class="pagination-info">
          Menampilkan
          {{ (currentPage - 1) * 10 + 1 }}–{{
            Math.min(currentPage * 10, totalData)
          }}
          dari {{ totalData }} peserta
        </span>

        <div class="pagination-controls">
          <button
            type="button"
            :disabled="currentPage === 1"
            @click="changePage(currentPage - 1)"
          >
            <ChevronLeft :size="18" />
          </button>

          <span class="page-number">
            {{ currentPage }} / {{ totalPages }}
          </span>

          <button
            type="button"
            :disabled="currentPage === totalPages"
            @click="changePage(currentPage + 1)"
          >
            <ChevronRight :size="18" />
          </button>
        </div>
      </div>
    </div>

    <AssessmentModal
      :open="modalOpen"
      :participant="selectedParticipant"
      :criteria="groupedScales"
      :assessments="assessments"
      :saving="saving"
      @close="modalOpen = false"
      @submit="handleSubmitAssessment"
    />
  </div>
</template>

<style scoped>
.assessment-page {
  display: flex;
  flex-direction: column;
  gap: 24px;
  padding: 24px;
  box-sizing: border-box;
  min-width: 0;
}

.page-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.page-header h1 {
  margin: 0;
  color: var(--text-primary);
  font-size: 24px;
  font-weight: 700;
}

.page-header p {
  margin: 7px 0 0;
  color: var(--text-secondary);
  font-size: 14px;
}

.info-card {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 20px;
  background: var(--surface, #fff);
  border: 1px solid var(--border);
  border-radius: 12px;
}

.info-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 46px;
  height: 46px;
  color: var(--primary);
  background: var(--primary-light);
  border-radius: 10px;
}

.info-content,
.info-total {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.info-content span,
.info-total span {
  color: var(--text-secondary);
  font-size: 12px;
}

.info-content strong,
.info-total strong {
  color: var(--text-primary);
  font-size: 15px;
}

.info-total {
  margin-left: auto;
  text-align: right;
}

.content-card {
  overflow: hidden;
  background: var(--surface, #fff);
  border: 1px solid var(--border);
  border-radius: 12px;
}

.table-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 20px;
  border-bottom: 1px solid var(--border);
}

.toolbar-title {
  display: flex;
  align-items: center;
  gap: 10px;
}

.toolbar-title h2 {
  margin: 0;
  color: var(--text-primary);
  font-size: 16px;
  font-weight: 600;
}

.toolbar-title span {
  padding: 4px 9px;
  color: var(--text-secondary);
  background: var(--background, #f1f5f9);
  border-radius: 20px;
  font-size: 12px;
}

.search-box {
  display: flex;
  align-items: center;
  gap: 9px;
  width: 290px;
  padding: 10px 12px;
  color: var(--text-secondary);
  background: var(--background, #f8fafc);
  border: 1px solid var(--border);
  border-radius: 8px;
}

.search-box input {
  width: 100%;
  padding: 0;
  color: var(--text-primary);
  background: transparent;
  border: none;
  outline: none;
  font-size: 13px;
}

.search-box input::placeholder {
  color: var(--text-secondary);
}

.table-wrapper {
  width: 100%;
  overflow-x: auto;
}

table {
  width: 100%;
  border-collapse: collapse;
  white-space: nowrap;
}

thead {
  background: var(--background, #f8fafc);
}

th {
  padding: 14px 16px;
  color: var(--text-secondary);
  font-size: 12px;
  font-weight: 600;
  text-align: left;
}

td {
  padding: 15px 16px;
  color: var(--text-primary);
  border-top: 1px solid var(--border);
  font-size: 13px;
}

.number-column {
  width: 55px;
  text-align: center;
}

.action-column {
  width: 150px;
}

.participant-code {
  padding: 5px 8px;
  color: var(--primary);
  background: var(--primary-light);
  border-radius: 5px;
  font-size: 12px;
  font-weight: 600;
}

.participant-name {
  font-weight: 500;
}

.date-column {
  color: var(--text-secondary);
}

.progress-wrapper {
  width: 150px;
}

.progress-info {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 7px;
  color: var(--text-secondary);
  font-size: 11px;
}

.progress-info strong {
  color: var(--text-primary);
}

.progress-track {
  width: 100%;
  height: 6px;
  overflow: hidden;
  background: var(--background, #e2e8f0);
  border-radius: 10px;
}

.progress-fill {
  height: 100%;
  background: #f59e0b;
  border-radius: 10px;
  transition: width 0.2s ease;
}

.progress-fill.complete {
  background: #16a34a;
}

.status-badge {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 6px 9px;
  border-radius: 20px;
  font-size: 11px;
  font-weight: 600;
}

.status-badge.complete {
  color: #15803d;
  background: #dcfce7;
}

.status-badge.partial {
  color: #b45309;
  background: #fef3c7;
}

.status-badge.pending {
  color: #64748b;
  background: #f1f5f9;
}

.action-buttons {
  display: flex;
  align-items: center;
  gap: 7px;
}

.btn-action {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-height: 32px;
  padding: 7px 9px;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  font-size: 12px;
  font-weight: 500;
  transition: 0.2s;
}

.btn-action.edit {
  color: var(--primary);
  background: var(--primary-light);
}

.btn-action.edit:hover {
  filter: brightness(0.96);
}

.btn-action.delete {
  color: #dc2626;
  background: #fee2e2;
}

.btn-action.delete:hover {
  background: #fecaca;
}

.loading-state,
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  min-height: 220px;
  color: var(--text-secondary);
  font-size: 13px;
}

.empty-state strong {
  color: var(--text-primary);
}

.spin {
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

.pagination {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 16px 20px;
  border-top: 1px solid var(--border);
}

.pagination-info {
  color: var(--text-secondary);
  font-size: 12px;
}

.pagination-controls {
  display: flex;
  align-items: center;
  gap: 12px;
}

.pagination-controls button {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  color: var(--text-primary);
  background: var(--surface, #fff);
  border: 1px solid var(--border);
  border-radius: 6px;
  cursor: pointer;
}

.pagination-controls button:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.page-number {
  color: var(--text-secondary);
  font-size: 12px;
}

@media (max-width: 768px) {
  .assessment-page {
    padding: 16px;
  }

  .table-toolbar {
    align-items: stretch;
    flex-direction: column;
  }

  .search-box {
    width: 100%;
    box-sizing: border-box;
  }

  .info-card {
    padding: 15px;
  }

  .pagination {
    align-items: flex-start;
    flex-direction: column;
  }

  .pagination-controls {
    align-self: flex-end;
  }
}

@media (max-width: 480px) {
  .page-header h1 {
    font-size: 20px;
  }

  .page-header p {
    line-height: 1.5;
  }

  .info-total {
    font-size: 12px;
  }
}
</style>
