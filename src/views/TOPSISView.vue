
<script setup>
import { onMounted, watch } from "vue";
import Swal from "sweetalert2";
import {
  RefreshCw,
  Calculator,
  Trophy,
} from "lucide-vue-next";

import { useTOPSIS } from "../composables/useTOPSIS";
import { useCalculationHistory } from "../composables/useCalculationHistory";
import { useAlert } from "../composables/useAlert";

const {
  batch,
  loading,
  error,
  criteria,
  totalCriteria,
  matrix,
  decisionMatrix,
  incompleteParticipants,
  normalizationDenominators,
  normalizedMatrix,
  weightedNormalizedMatrix,
  priorityWeights,
  idealPositive,
  idealNegative,
  positiveDistances,
  negativeDistances,
  preferenceValues,
  rankings,
  lambdaMax,
  consistencyIndex,
  randomIndex,
  consistencyRatio,
  fetchTOPSISData,
} = useTOPSIS();

const {
  saving,
  saveCalculationHistory,
} = useCalculationHistory();

const { showSuccess, showError } = useAlert();

function formatScore(value) {
  return Number(value).toFixed(0);
}

function formatNumber(value) {
  return Number(value).toFixed(4);
}

// Memuat ulang perhitungan ketika periode berubah
watch(
  () => batch.value?.id,
  async (newBatchId, oldBatchId) => {
    if (!newBatchId || !oldBatchId || newBatchId === oldBatchId) {
      return;
    }

    await fetchTOPSISData();
  }
);

// Menyimpan hasil perhitungan ke riwayat
async function handleSaveHistory() {
  if (saving.value || loading.value) return;

  if (!batch.value) {
    showError("Periode pelatihan tidak tersedia.");
    return;
  }

  if (criteria.value.length === 0) {
    showError("Belum ada kriteria aktif.");
    return;
  }

  if (incompleteParticipants.value.length > 0) {
    const confirmationIncomplete = await Swal.fire({
      title: "Penilaian Belum Lengkap",
      text: `Masih ada ${incompleteParticipants.value.length} peserta yang belum memiliki penilaian lengkap. Hanya peserta dengan penilaian lengkap yang akan dihitung. Apakah Anda ingin melanjutkan?`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Lanjutkan",
      cancelButtonText: "Batal",
      reverseButtons: true,
    });

    if (!confirmationIncomplete.isConfirmed) return;
  }

  if (!rankings.value.length) {
    showError("Belum ada hasil perankingan yang dapat disimpan.");
    return;
  }

  const selectedBatch = batch.value;

  const confirmation = await Swal.fire({
    title: "Simpan Hasil Perhitungan?",
    text: `Hasil perhitungan TOPSIS dengan ${criteria.value.length} kriteria untuk periode "${selectedBatch.name}" akan disimpan ke riwayat.`,
    icon: "question",
    showCancelButton: true,
    confirmButtonText: "Ya, Simpan",
    cancelButtonText: "Batal",
    reverseButtons: true,
    confirmButtonColor: "#2563eb",
    cancelButtonColor: "#64748b",
    focusCancel: true,
  });

  if (!confirmation.isConfirmed) return;

  if (batch.value?.id !== selectedBatch.id) {
    showError(
      "Periode aktif telah berubah. Silakan periksa kembali hasil perhitungan."
    );
    return;
  }

  const result = await saveCalculationHistory({
    batch: selectedBatch,
    criteria: criteria.value,
    rankings: rankings.value,
    decisionMatrix: decisionMatrix.value,

    ahpMatrix: matrix.value,
    priorityWeights: priorityWeights.value,

    lambdaMax: lambdaMax.value,
    consistencyIndex: consistencyIndex.value,
    randomIndex: randomIndex.value,
    consistencyRatio: consistencyRatio.value,

    topsisSnapshot: {
      normalization_denominators: normalizationDenominators.value,
      normalized_matrix: normalizedMatrix.value,
      weighted_normalized_matrix: weightedNormalizedMatrix.value,
      ideal_positive: idealPositive.value,
      ideal_negative: idealNegative.value,
    },
  });

  if (result.success) {
    showSuccess("Hasil perhitungan berhasil disimpan ke riwayat.");
  } else {
    showError(result.message || "Gagal menyimpan hasil perhitungan.");
  }
}

onMounted(async () => {
  await fetchTOPSISData();
});
</script>


<template>
  <div class="topsis-page">
    <div class="page-header">
      <div>
        <h1>Perhitungan TOPSIS</h1>
        <p>
          Perhitungan peringkat peserta menggunakan metode TOPSIS
          berdasarkan bobot kriteria dari AHP.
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

      <button
        class="save-history-button"
        @click="handleSaveHistory"
        :disabled="
          saving ||
          loading ||
          rankings.length === 0 ||
          !batch
        "
      >
        {{ saving ? "Menyimpan..." : "Simpan Hasil Perhitungan" }}
      </button>
    </div>

    <div class="batch-info" v-if="batch">
      <div class="batch-icon">
        <Calculator :size="20" />
      </div>

      <div>
        <span>Periode Pelatihan</span>
        <strong>{{ batch.name }}</strong>
      </div>
    </div>

    <div v-if="loading" class="state-message">
      Memuat data matriks keputusan...
    </div>

    <div v-else-if="error" class="state-message error-message">
      {{ error }}
    </div>

    <template v-else>
      <div class="summary-grid">
        <div class="summary-card">
          <span>Total Peserta</span>
          <strong>{{ decisionMatrix.length }}</strong>
          <small>Peserta dengan penilaian lengkap</small>
        </div>

        <div class="summary-card">
          <span>Total Kriteria</span>
          <strong>{{ totalCriteria }}</strong>
          <small>Kriteria aktif dalam perhitungan</small>
        </div>

        <div class="summary-card">
          <span>Belum Lengkap</span>
          <strong>{{ incompleteParticipants.length }}</strong>
          <small>
            Peserta yang belum memenuhi {{ totalCriteria }} penilaian
          </small>
        </div>
      </div>

      <div class="content-card">
        <div class="card-header">
          <div>
            <h2>Matriks Keputusan (X)</h2>
            <p>
              Nilai awal peserta berdasarkan masing-masing kriteria.
            </p>
          </div>
        </div>

        <div v-if="decisionMatrix.length" class="table-wrapper">
          <table class="decision-table">
            <thead>
              <tr>
                <th>No.</th>
                <th>Kode Peserta</th>
                <th>Nama Peserta</th>

                <th v-for="criterion in criteria" :key="criterion.id">
                  {{ criterion.code }}
                </th>
              </tr>
            </thead>

            <tbody>
              <tr
                v-for="(participant, index) in decisionMatrix"
                :key="participant.participantId"
              >
                <td>{{ index + 1 }}</td>
                <td>{{ participant.code }}</td>
                <td>{{ participant.name }}</td>

                <td
                  v-for="(score, scoreIndex) in participant.scores"
                  :key="criteria[scoreIndex].id"
                >
                  {{ formatScore(score) }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div v-else class="empty-state">
          Belum ada peserta dengan penilaian lengkap.
        </div>
      </div>

      <!-- Matriks Normalisasi -->
      <div class="content-card">
        <div class="card-header">
          <div>
            <h2>Matriks Normalisasi (R)</h2>
            <p>Hasil normalisasi nilai keputusan menggunakan metode vector normalization.</p>
          </div>
        </div>
        <div v-if="normalizedMatrix.length" class="table-wrapper">
          <table class="decision-table">
            <thead>
              <tr>
                <th>No.</th>
                <th>Kode Peserta</th>
                <th>Nama Peserta</th>
                <th v-for="criterion in criteria" :key="criterion.id">{{ criterion.code }}</th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="(participant, index) in normalizedMatrix"
                :key="participant.participantId"
              >
                <td>{{ index + 1 }}</td>
                <td>{{ participant.code }}</td>
                <td>{{ participant.name }}</td>
                <td
                  v-for="(score, scoreIndex) in participant.scores"
                  :key="criteria[scoreIndex].id"
                >
                  {{ formatNumber(score) }}
                </td>
              </tr>
            </tbody>
            <tfoot>
              <tr>
                <th colspan="3">Pembagi Normalisasi</th>
                <th
                  v-for="(denominator, index) in normalizationDenominators"
                  :key="criteria[index].id"
                >
                  {{ formatNumber(denominator) }}
                </th>
              </tr>
            </tfoot>
          </table>
        </div>
        <div v-else class="empty-state">Belum ada data yang dapat dinormalisasi.</div>
      </div>
      
      <!-- Matriks Normalisasi Terbobot -->
       <div class="content-card">
        <div class="card-header">
          <div>
            <h2>Matriks Normalisasi Terbobot (Y)</h2>
            <p>Hasil perkalian matriks normalisasi dengan bobot prioritasmasing-masing kriteria dari AHP.</p>
          </div>
        </div>
        <div v-if="weightedNormalizedMatrix.length" class="table-wrapper">
          <table class="decision-table">
            <thead>
              <tr>
                <th>No.</th>
                <th>Kode Peserta</th>
                <th>Nama Peserta</th>
                <th v-for="criterion in criteria" :key="criterion.id">{{ criterion.code }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(participant, index) in weightedNormalizedMatrix" :key="participant.participantId">
                <td>{{ index + 1 }}</td>
                <td>{{ participant.code }}</td>
                <td>{{ participant.name }}</td>
                <td v-for="(score, scoreIndex) in participant.scores" :key="criteria[scoreIndex]?.id || scoreIndex">{{ formatNumber(score) }}</td>
              </tr>
            </tbody>
            <tfoot>
              <tr>
                <th colspan="3">Bobot AHP</th>
                <th v-for="(weight, index) in priorityWeights" :key="criteria[index].id">{{ formatNumber(weight) }}</th>
              </tr>
            </tfoot>
          </table>
        </div>
        <div v-else class="empty-state">Belum ada data untuk matriks normalisasi terbobot.</div>
      </div>
      
      <!-- Solusi Ideal Positif dan Negatif A-->
      <div class="content-card">
        <div class="card-header">
          <div>
            <h2>Solusi Ideal Positif (A+) dan Negatif (A−)</h2>
            <p>Penentuan nilai terbaik dan terburuk berdasarkan atribut masing-masing kriteria dari matriks normalisasi terbobot.</p>
          </div>
        </div>
        <div v-if="weightedNormalizedMatrix.length" class="table-wrapper">
          <table class="decision-table">
            <thead>
              <tr>
                <th>Keterangan</th>
                <th v-for="criterion in criteria" :key="criterion.id">{{ criterion.code }}</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th>Jenis Kriteria</th>
                <td v-for="criterion in criteria" :key="criterion.id">{{ criterion.attribute }}</td>
              </tr>
              <tr>
                <th>Solusi Ideal Positif (A+)</th>
                <td v-for="(value, index) in idealPositive" :key="criteria[index].id" class="ideal-positive">{{ formatNumber(value) }}</td>
              </tr>
              <tr>
                <th>Solusi Ideal Negatif (A−)</th>
                <td v-for="(value, index) in idealNegative" :key="criteria[index].id" class="ideal-negative">{{ formatNumber(value) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <div v-else class="empty-state">Belum ada data untuk menentukan solusi ideal.</div>
      </div>
      
      <!-- Jarak Solusi Ideal Positif dan Negatif D -->
      <div class="content-card">
        <div class="card-header">
          <div>
            <h2>Jarak Solusi Ideal Positif (D+) dan Negatif (D−)</h2>
            <p>
              Hasil perhitungan jarak Euclidean setiap peserta terhadap
              solusi ideal positif dan solusi ideal negatif.
            </p>
          </div>
        </div>

        <div v-if="decisionMatrix.length" class="table-wrapper">
          <table class="decision-table">
            <thead>
              <tr>
                <th>No.</th>
                <th>Kode Peserta</th>
                <th>Nama Peserta</th>
                <th>Jarak Positif (D+)</th>
                <th>Jarak Negatif (D−)</th>
              </tr>
            </thead>

            <tbody>
              <tr
                v-for="(participant, index) in decisionMatrix"
                :key="participant.participantId"
              >
                <td>{{ index + 1 }}</td>
                <td>{{ participant.code }}</td>
                <td>{{ participant.name }}</td>

                <td class="distance-positive">
                  {{ formatNumber(positiveDistances[index]) }}
                </td>

                <td class="distance-negative">
                  {{ formatNumber(negativeDistances[index]) }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div v-else class="empty-state">
          Belum ada peserta dengan penilaian lengkap.
        </div>
      </div>


      <!-- Hasil Preferensi dan Perangkingan -->
      <div class="content-card">
        <div class="card-header">
          <div>
            <h2>Hasil Preferensi dan Perangkingan</h2>
            <p>
              Nilai preferensi dihitung berdasarkan jarak setiap peserta
              terhadap solusi ideal positif dan negatif.
            </p>
          </div>
        </div>

        <div v-if="rankings.length" class="ranking-highlight">
          <div class="ranking-icon">
            <Trophy :size="24" />
          </div>

          <div>
            <span>Peserta dengan Peringkat Teratas</span>
            <strong>{{ rankings[0].name }}</strong>
            <small>
              {{ rankings[0].code }} · Nilai preferensi:
              {{ formatNumber(rankings[0].preference) }}
            </small>
          </div>
        </div>

        <div v-if="rankings.length" class="table-wrapper">
          <table class="decision-table">
            <thead>
              <tr>
                <th>Peringkat</th>
                <th>Kode Peserta</th>
                <th>Nama Peserta</th>
                <th>D+</th>
                <th>D−</th>
                <th>Nilai Preferensi (V)</th>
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
              </tr>
            </tbody>
          </table>
        </div>

        <div v-else class="empty-state">
          Belum ada peserta yang dapat diberi peringkat.
        </div>
      </div>

      
      <div v-if="incompleteParticipants.length" class="content-card incomplete-card">
        <div class="card-header">
          <div>
            <h2>Peserta dengan Penilaian Belum Lengkap</h2>
            <p>Peserta berikut belum diikutsertakan dalam perhitungan TOPSIS.</p>
          </div>
        </div>
        <div class="table-wrapper">
          <table class="decision-table">
            <thead>
              <tr>
                <th>No.</th>
                <th>Kode Peserta</th>
                <th>Nama Peserta</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(participant, index) in incompleteParticipants" :key="participant.id">
                <td>{{ index + 1 }}</td>
                <td>{{ participant.code }}</td>
                <td>{{ participant.name }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    
    </template>
  </div>
</template>

<style scoped>
.topsis-page {
  padding: 24px;
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.page-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.page-header h1 {
  margin: 0 0 8px;
  font-size: 24px;
  font-weight: 700;
  color: #1e293b;
}

.page-header p,
.card-header p {
  margin: 0;
  color: #64748b;
  font-size: 14px;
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

.save-history-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 10px 16px;
  border: none;
  border-radius: 8px;
  background: var(--primary);
  color: white;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}

.save-history-button:hover:not(:disabled) {
  opacity: 0.9;
}

.save-history-button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.batch-info {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px;
  background: white;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
}

.batch-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 42px;
  height: 42px;
  border-radius: 8px;
  background: #eff6ff;
  color: #2563eb;
}

.batch-info span,
.summary-card span {
  display: block;
  color: #64748b;
  font-size: 13px;
  margin-bottom: 5px;
}

.batch-info strong {
  color: #1e293b;
  font-size: 15px;
}

.summary-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
}

.summary-card {
  padding: 18px;
  background: white;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
}

.summary-card strong {
  display: block;
  margin-bottom: 5px;
  color: #1e293b;
  font-size: 26px;
}

.summary-card small {
  color: #64748b;
  font-size: 12px;
}

.content-card {
  padding: 20px;
  background: white;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
}

.card-header {
  margin-bottom: 20px;
}

.card-header h2 {
  margin: 0 0 6px;
  color: #1e293b;
  font-size: 17px;
  font-weight: 600;
}

.table-wrapper {
  width: 100%;
  overflow-x: auto;
}

.decision-table {
  width: 100%;
  border-collapse: collapse;
  white-space: nowrap;
  font-size: 13px;
}

.decision-table th,
.decision-table td {
  padding: 13px 14px;
  border-bottom: 1px solid #e2e8f0;
  text-align: left;
}

.decision-table th {
  background: #f8fafc;
  color: #475569;
  font-weight: 600;
}

.decision-table td {
  color: #334155;
}

.decision-table tbody tr:hover {
  background: #f8fafc;
}

.decision-table tfoot th {
  padding: 14px;
  background: #eff6ff;
  color: #1e40af;
  font-weight: 700;
  border-top: 2px solid #bfdbfe;
  text-align: left;
}

.ideal-positive {
  color: #15803d !important;
  font-weight: 700;
}

.ideal-negative {
  color: #dc2626 !important;
  font-weight: 700;
}

.distance-positive {
  color: #dc2626 !important;
  font-weight: 700;
}

.distance-negative {
  color: #15803d !important;
  font-weight: 700;
}

.ranking-highlight {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 18px;
  margin-bottom: 20px;
  border: 1px solid #bfdbfe;
  border-radius: 10px;
  background: #eff6ff;
}

.ranking-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 48px;
  height: 48px;
  flex-shrink: 0;
  border-radius: 10px;
  background: #dbeafe;
  color: #1d4ed8;
}

.ranking-highlight span,
.ranking-highlight small {
  display: block;
  color: #64748b;
  font-size: 12px;
}

.ranking-highlight strong {
  display: block;
  margin: 5px 0;
  color: #1e3a8a;
  font-size: 17px;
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

.state-message,
.empty-state {
  padding: 32px;
  text-align: center;
  color: #64748b;
  background: white;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
}

.error-message {
  color: #dc2626;
}

.incomplete-card {
  border-color: #fde68a;
}

@media (max-width: 768px) {
  .topsis-page {
    padding: 16px;
  }

  .page-header {
    align-items: flex-start;
    flex-direction: column;
  }

  .summary-grid {
    grid-template-columns: 1fr;
  }

  .content-card {
    padding: 16px;
  }
}
</style>
