
<script setup>
import { ref, computed, onMounted } from "vue";
import {
  Plus,
  Search,
  Pencil,
  CalendarDays,
  Users,
  RefreshCw,
} from "lucide-vue-next";
import Swal from "sweetalert2";

import { useTrainingBatches } from "../composables/useTrainingBatches";
import TrainingBatchModal from "../components/training-batches/TrainingBatchModal.vue";

const {
  batches,
  loading,
  saving,
  error,
  fetchBatches,
  createBatch,
  updateBatch,
} = useTrainingBatches();

const search = ref("");
const modalOpen = ref(false);
const selectedBatch = ref(null);

const filteredBatches = computed(() => {
  const keyword = search.value.trim().toLowerCase();

  if (!keyword) return batches.value;

  return batches.value.filter((item) =>
    [item.name, item.description || ""].some((value) =>
      value.toLowerCase().includes(keyword),
    ),
  );
});

const formatDate = (value) => {
  if (!value) return "-";

  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(new Date(value));
};

const openCreateModal = () => {
  selectedBatch.value = null;
  modalOpen.value = true;
};

const openEditModal = (batch) => {
  selectedBatch.value = batch;
  modalOpen.value = true;
};

const closeModal = () => {
  if (saving.value) return;

  modalOpen.value = false;
  selectedBatch.value = null;
};

const handleSubmit = async (form) => {
  const isEdit = Boolean(selectedBatch.value);

  const success = isEdit
    ? await updateBatch(selectedBatch.value.id, form)
    : await createBatch(form);

  if (!success) {
    await Swal.fire({
      icon: "error",
      title: "Gagal",
      text: error.value || "Data periode gagal disimpan.",
      confirmButtonText: "Tutup",
    });
    return;
  }

  modalOpen.value = false;
  selectedBatch.value = null;

  await Swal.fire({
    icon: "success",
    title: isEdit ? "Periode Diperbarui" : "Periode Ditambahkan",
    text: isEdit
      ? "Informasi periode berhasil diperbarui."
      : "Periode pelatihan baru berhasil ditambahkan.",
    timer: 1800,
    showConfirmButton: false,
  });
};

const initializePage = async () => {
  const success = await fetchBatches();

  if (!success) {
    await Swal.fire({
      icon: "error",
      title: "Gagal Memuat Data",
      text: error.value || "Data periode tidak dapat dimuat.",
      confirmButtonText: "Tutup",
    });
  }
};

onMounted(initializePage);
</script>

<template>
  <div class="page-container">
    <div class="page-heading">
      <div>
        <h1>Manajemen Periode</h1>
        <p>Kelola periode pelatihan diklat dan data peserta pada setiap periode.</p>
      </div>

      <button class="btn-primary" type="button" @click="openCreateModal">
        <Plus :size="17" />
        <span>Tambah Periode</span>
      </button>
    </div>

    <section class="summary-card">
      <div class="summary-icon">
        <CalendarDays :size="22" />
      </div>

      <div class="summary-info">
        <span>Total Periode Pelatihan</span>
        <strong>{{ loading ? "..." : batches.length }}</strong>
      </div>
    </section>

    <section class="content-card">
      <div class="table-toolbar">
        <div>
          <h2>Daftar Periode</h2>
          <p>Seluruh periode pelatihan yang tersimpan di sistem.</p>
        </div>

        <div class="toolbar-actions">
          <div class="search-box">
            <Search :size="16" />
            <input
              v-model="search"
              type="text"
              placeholder="Cari periode..."
            />
          </div>

          <button
            class="btn-refresh"
            type="button"
            title="Muat ulang"
            :disabled="loading"
            @click="fetchBatches"
          >
            <RefreshCw :size="16" :class="{ spinning: loading }" />
          </button>
        </div>
      </div>

      <div v-if="loading" class="state-message">
        Memuat data periode...
      </div>

      <div v-else-if="error && batches.length === 0" class="state-message error">
        {{ error }}
        <button type="button" @click="fetchBatches">Coba Lagi</button>
      </div>

      <div v-else-if="filteredBatches.length === 0" class="empty-state">
        <div class="empty-icon">
          <CalendarDays :size="25" />
        </div>
        <strong>
          {{ search ? "Periode tidak ditemukan" : "Belum ada periode pelatihan" }}
        </strong>
        <p>
          {{
            search
              ? "Coba gunakan kata kunci pencarian yang berbeda."
              : "Tambahkan periode pelatihan baru untuk mulai mengelola peserta."
          }}
        </p>
        <button
          v-if="!search"
          type="button"
          class="btn-primary"
          @click="openCreateModal"
        >
          <Plus :size="16" />
          Tambah Periode
        </button>
      </div>

      <div v-else class="table-wrapper">
        <table>
          <thead>
            <tr>
              <th style="width: 55px">No.</th>
              <th>Nama Periode</th>
              <th>Deskripsi</th>
              <th>Tanggal Dibuat</th>
              <th style="width: 100px">Aksi</th>
            </tr>
          </thead>

          <tbody>
            <tr v-for="(item, index) in filteredBatches" :key="item.id">
              <td>{{ index + 1 }}</td>

              <td>
                <div class="period-name">
                  <div class="period-icon">
                    <CalendarDays :size="16" />
                  </div>
                  <strong>{{ item.name }}</strong>
                </div>
              </td>

              <td class="description-cell">
                {{ item.description || "-" }}
              </td>

              <td>{{ formatDate(item.created_at) }}</td>

              <td>
                <button
                  type="button"
                  class="btn-edit"
                  title="Edit periode"
                  @click="openEditModal(item)"
                >
                  <Pencil :size="15" />
                  Edit
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div v-if="!loading && filteredBatches.length > 0" class="table-footer">
        Menampilkan {{ filteredBatches.length }} dari {{ batches.length }} periode
      </div>
    </section>

    <TrainingBatchModal
      :open="modalOpen"
      :batch="selectedBatch"
      :saving="saving"
      @close="closeModal"
      @submit="handleSubmit"
    />
  </div>
</template>

<style scoped>
.page-container {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.page-heading {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 15px;
}

.page-heading h1 {
  margin: 0;
  color: #253047;
  font-size: 21px;
  font-weight: 750;
}

.page-heading p {
  margin: 7px 0 0;
  color: #929bad;
  font-size: 12px;
}

.btn-primary {
  min-height: 38px;
  padding: 0 14px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  border: 0;
  border-radius: 7px;
  background: var(--primary);
  color: white;
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
}

.summary-card,
.content-card {
  background: white;
  border: 1px solid var(--border);
  border-radius: 11px;
}

.summary-card {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 19px 21px;
}

.summary-icon {
  width: 43px;
  height: 43px;
  display: grid;
  place-items: center;
  border-radius: 10px;
  background: var(--primary-light);
  color: var(--primary);
}

.summary-info span {
  display: block;
  margin-bottom: 5px;
  color: #929bad;
  font-size: 11px;
}

.summary-info strong {
  color: #253047;
  font-size: 21px;
}

.content-card {
  overflow: hidden;
}

.table-toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 15px;
  padding: 19px 21px;
  border-bottom: 1px solid var(--border);
}

.table-toolbar h2 {
  margin: 0;
  color: #253047;
  font-size: 14px;
}

.table-toolbar p {
  margin: 5px 0 0;
  color: #929bad;
  font-size: 10px;
}

.toolbar-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.search-box {
  height: 35px;
  width: 210px;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0 10px;
  border: 1px solid #e3e7ef;
  border-radius: 7px;
  color: #929bad;
}

.search-box input {
  width: 100%;
  border: 0;
  outline: 0;
  color: #253047;
  font-size: 11px;
  background: transparent;
}

.btn-refresh {
  width: 35px;
  height: 35px;
  display: grid;
  place-items: center;
  border: 1px solid #e3e7ef;
  border-radius: 7px;
  background: white;
  color: #68738a;
  cursor: pointer;
}

.btn-refresh:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.spinning {
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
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
  background: #f8f9fc;
}

th {
  padding: 13px 15px;
  color: #929bad;
  text-align: left;
  font-size: 10px;
  font-weight: 700;
}

td {
  padding: 14px 15px;
  border-top: 1px solid #f0f2f6;
  color: #68738a;
  font-size: 11px;
}

.period-name {
  display: flex;
  align-items: center;
  gap: 9px;
  color: #253047;
}

.period-name strong {
  font-size: 11px;
  font-weight: 600;
}

.period-icon {
  width: 29px;
  height: 29px;
  display: grid;
  place-items: center;
  border-radius: 7px;
  background: var(--primary-light);
  color: var(--primary);
}

.description-cell {
  max-width: 260px;
  overflow: hidden;
  text-overflow: ellipsis;
}

.btn-edit {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 7px 10px;
  border: 1px solid #e3e7ef;
  border-radius: 6px;
  background: white;
  color: var(--primary);
  font-size: 10px;
  cursor: pointer;
}

.table-footer {
  padding: 13px 20px;
  border-top: 1px solid var(--border);
  color: #929bad;
  font-size: 10px;
}

.state-message,
.empty-state {
  padding: 42px 20px;
  text-align: center;
  color: #929bad;
  font-size: 12px;
}

.state-message.error {
  color: #d34b4b;
}

.state-message button {
  display: block;
  margin: 12px auto 0;
  border: 0;
  background: transparent;
  color: var(--primary);
  font-size: 11px;
  cursor: pointer;
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.empty-icon {
  width: 52px;
  height: 52px;
  display: grid;
  place-items: center;
  margin-bottom: 13px;
  border-radius: 13px;
  background: #f3f5fa;
  color: #8994a8;
}

.empty-state strong {
  color: #465168;
  font-size: 13px;
}

.empty-state p {
  max-width: 350px;
  margin: 7px 0 17px;
  line-height: 1.6;
  font-size: 11px;
}

@media (max-width: 650px) {
  .page-heading,
  .table-toolbar {
    align-items: flex-start;
    flex-direction: column;
  }

  .page-heading {
    gap: 13px;
  }

  .toolbar-actions,
  .search-box {
    width: 100%;
  }

  .btn-refresh {
    flex-shrink: 0;
  }

  .page-heading h1 {
    font-size: 18px;
  }
}
</style>
