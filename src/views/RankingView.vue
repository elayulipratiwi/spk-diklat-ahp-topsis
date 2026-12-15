<script setup>
import { onMounted, watch } from "vue";
import { RefreshCw, Trophy, Medal } from "lucide-vue-next";
import { useTOPSIS } from "../composables/useTOPSIS";

const {
  batch,
  loading,
  error,
  rankings,
  fetchTOPSISData,
} = useTOPSIS();

function formatNumber(value) {
  return Number(value).toFixed(4);
}

// Memuat ulang ranking ketika periode aktif berubah dari Navbar
watch(
  () => batch.value?.id,
  async (newBatchId, oldBatchId) => {
    // Abaikan perubahan awal saat halaman pertama kali dimuat
    if (!newBatchId || !oldBatchId || newBatchId === oldBatchId) {
      return;
    }

    await fetchTOPSISData();
  }
);

// Memuat data pertama kali saat halaman dibuka
onMounted(async () => {
  await fetchTOPSISData();
});
</script>


<template>
  <div class="ranking-page">
    <div class="page-header">
      <div>
        <h1>Perangkingan Peserta</h1>
        <p>
          Hasil akhir pemeringkatan peserta diklat berdasarkan
          perhitungan metode AHP-TOPSIS.
        </p>
      </div>

      <button
        class="refresh-button"
        @click="fetchTOPSISData"
        :disabled="loading"
      >
        <RefreshCw :size="16" />
        {{ loading ? "Memuat..." : "Muat Ulang" }}
      </button>
    </div>

    <div v-if="batch" class="batch-info">
      <span>Periode Pelatihan</span>
      <strong>{{ batch.name }}</strong>
    </div>

    <div v-if="loading" class="state-message">
      Memuat hasil perangkingan...
    </div>

    <div v-else-if="error" class="state-message error-message">
      {{ error }}
    </div>

    <template v-else>
      <!-- Tiga peringkat teratas -->
      <div v-if="rankings.length" class="top-ranking-grid">
        <div
          v-for="participant in rankings.slice(0, 3)"
          :key="participant.participantId"
          class="top-ranking-card"
          :class="`rank-${participant.rank}`"
        >
          <div class="rank-icon">
            <Trophy v-if="participant.rank === 1" :size="23" />
            <Medal v-else :size="23" />
          </div>

          <span>Peringkat {{ participant.rank }}</span>
          <h3>{{ participant.name }}</h3>
          <small>{{ participant.code }}</small>

          <div class="top-score">
            <span>Nilai Preferensi</span>
            <strong>{{ formatNumber(participant.preference) }}</strong>
          </div>
        </div>
      </div>

      <!-- Tabel ranking -->
      <div class="content-card">
        <div class="card-header">
          <div>
            <h2>Hasil Perangkingan Seluruh Peserta</h2>
            <p>
              Peserta diurutkan berdasarkan nilai preferensi dari
              tertinggi hingga terendah.
            </p>
          </div>

          <span class="total-badge">
            {{ rankings.length }} Peserta
          </span>
        </div>

        <div v-if="rankings.length" class="table-wrapper">
          <table class="ranking-table">
            <thead>
              <tr>
                <th>Peringkat</th>
                <th>Kode Peserta</th>
                <th>Nama Peserta</th>
                <th>Jarak D+</th>
                <th>Jarak D−</th>
                <th>Nilai Preferensi</th>
                <th>Status</th>
              </tr>
            </thead>

            <tbody>
              <tr
                v-for="participant in rankings"
                :key="participant.participantId"
              >
                <td>
                  <span
                    class="rank-badge"
                    :class="{
                      first: participant.rank === 1,
                      second: participant.rank === 2,
                      third: participant.rank === 3,
                    }"
                  >
                    {{ participant.rank }}
                  </span>
                </td>

                <td>{{ participant.code }}</td>
                <td>{{ participant.name }}</td>
                <td>{{ formatNumber(participant.positiveDistance) }}</td>
                <td>{{ formatNumber(participant.negativeDistance) }}</td>
                <td class="preference-cell">
                  {{ formatNumber(participant.preference) }}
                </td>

                <td>
                  <span
                    v-if="participant.rank === 1"
                    class="status-badge winner"
                  >
                    Peringkat Teratas
                  </span>

                  <span v-else class="status-badge">
                    Teranking
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div v-else class="empty-state">
          Belum ada peserta dengan penilaian lengkap untuk dirangking.
        </div>
      </div>
    </template>
  </div>
</template>

<style scoped>
.ranking-page {
  display: flex;
  flex-direction: column;
  gap: 24px;
  padding: 24px;
}

.page-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.page-header h1 {
  margin: 0 0 8px;
  color: #1e293b;
  font-size: 24px;
  font-weight: 700;
}

.page-header p,
.card-header p {
  margin: 0;
  color: #64748b;
  font-size: 14px;
  line-height: 1.6;
}

.refresh-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 10px 16px;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  background: white;
  color: #334155;
  font-size: 14px;
  cursor: pointer;
}

.refresh-button:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.batch-info {
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding: 16px;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  background: white;
}

.batch-info span {
  color: #64748b;
  font-size: 13px;
}

.batch-info strong {
  color: #1e293b;
  font-size: 15px;
}

.top-ranking-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
}

.top-ranking-card {
  padding: 20px;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  background: white;
}

.top-ranking-card.rank-1 {
  border-color: #fcd34d;
  background: #fffbeb;
}

.top-ranking-card.rank-2 {
  border-color: #cbd5e1;
}

.top-ranking-card.rank-3 {
  border-color: #fdba74;
}

.rank-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 42px;
  height: 42px;
  margin-bottom: 14px;
  border-radius: 9px;
  background: #f1f5f9;
  color: #475569;
}

.rank-1 .rank-icon {
  background: #fef3c7;
  color: #b45309;
}

.top-ranking-card > span,
.top-score span {
  color: #64748b;
  font-size: 12px;
}

.top-ranking-card h3 {
  margin: 7px 0 3px;
  color: #1e293b;
  font-size: 18px;
}

.top-ranking-card > small {
  color: #64748b;
}

.top-score {
  display: flex;
  flex-direction: column;
  gap: 5px;
  margin-top: 18px;
  padding-top: 14px;
  border-top: 1px solid #e2e8f0;
}

.top-score strong {
  color: #1e293b;
  font-size: 24px;
}

.content-card {
  padding: 20px;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  background: white;
}

.card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 20px;
}

.card-header h2 {
  margin: 0 0 6px;
  color: #1e293b;
  font-size: 17px;
  font-weight: 600;
}

.total-badge {
  padding: 6px 10px;
  border-radius: 6px;
  background: #eff6ff;
  color: #1d4ed8;
  font-size: 12px;
  font-weight: 600;
  white-space: nowrap;
}

.table-wrapper {
  width: 100%;
  overflow-x: auto;
}

.ranking-table {
  width: 100%;
  border-collapse: collapse;
  white-space: nowrap;
  font-size: 13px;
}

.ranking-table th,
.ranking-table td {
  padding: 13px 14px;
  border-bottom: 1px solid #e2e8f0;
  text-align: left;
}

.ranking-table th {
  background: #f8fafc;
  color: #475569;
  font-weight: 600;
}

.ranking-table td {
  color: #334155;
}

.ranking-table tbody tr:hover {
  background: #f8fafc;
}

.rank-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 30px;
  height: 30px;
  padding: 0 8px;
  border-radius: 7px;
  background: #f1f5f9;
  color: #475569;
  font-weight: 700;
}

.rank-badge.first {
  background: #fef3c7;
  color: #92400e;
}

.rank-badge.second {
  background: #e2e8f0;
  color: #334155;
}

.rank-badge.third {
  background: #ffedd5;
  color: #9a3412;
}

.preference-cell {
  color: #1d4ed8 !important;
  font-weight: 700;
}

.status-badge {
  display: inline-block;
  padding: 5px 9px;
  border-radius: 6px;
  background: #f1f5f9;
  color: #475569;
  font-size: 11px;
  font-weight: 600;
}

.status-badge.winner {
  background: #dcfce7;
  color: #166534;
}

.state-message,
.empty-state {
  padding: 32px;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  background: white;
  color: #64748b;
  text-align: center;
}

.error-message {
  color: #dc2626;
}

@media (max-width: 900px) {
  .top-ranking-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 768px) {
  .ranking-page {
    padding: 16px;
  }

  .page-header {
    align-items: flex-start;
    flex-direction: column;
  }

  .content-card {
    padding: 16px;
  }

  .card-header {
    align-items: flex-start;
    flex-direction: column;
  }
}
</style>
