

<script setup>
import { onMounted } from "vue";
import { RefreshCw, Info, Scale } from "lucide-vue-next";

import { useAHP } from "../composables/useAHP";
import { useAlert } from "../composables/useAlert";

const {
  criteria,
  comparisons,
  matrix,
  columnSums,
  normalizedMatrix,
  priorityWeights,
  weightedSums,
  lambdaValues,
  lambdaMax,
  consistencyIndex,
  randomIndex,
  consistencyRatio,
  requiredComparisons,
  savedComparisons,
  loading,
  saving,
  error,
  fetchAHPData,
  saveComparison,
} = useAHP();

const { showSuccess, showError } = useAlert();

// Skala perbandingan Saaty.
const saatyScales = [
  { value: 1 / 9, label: "1/9" },
  { value: 1 / 8, label: "1/8" },
  { value: 1 / 7, label: "1/7" },
  { value: 1 / 6, label: "1/6" },
  { value: 1 / 5, label: "1/5" },
  { value: 1 / 4, label: "1/4" },
  { value: 1 / 3, label: "1/3" },
  { value: 1 / 2, label: "1/2" },
  { value: 1, label: "1" },
  { value: 2, label: "2" },
  { value: 3, label: "3" },
  { value: 4, label: "4" },
  { value: 5, label: "5" },
  { value: 6, label: "6" },
  { value: 7, label: "7" },
  { value: 8, label: "8" },
  { value: 9, label: "9" },
];

// Format angka matriks.
function formatValue(value) {
  if (value === null || value === undefined) return "-";

  const number = Number(value);

  if (!Number.isFinite(number)) return "-";
  if (number === 1) return "1";

  const denominator = Math.round(1 / number);

  if (
    number < 1 &&
    Math.abs(number - 1 / denominator) < 0.000001
  ) {
    return `1/${denominator}`;
  }

  return number.toFixed(3);
}

// Format angka desimal.
function formatNumber(value, digits = 4) {
  if (value === null || value === undefined) return "-";

  const number = Number(value);

  return Number.isFinite(number) ? number.toFixed(digits) : "-";
}

// Format persentase.
function formatPercentage(value) {
  if (value === null || value === undefined) {
    return "Belum tersedia";
  }

  return `${(Number(value) * 100).toFixed(2)}%`;
}

// Mengubah nilai perbandingan.
async function handleComparisonChange(rowIndex, columnIndex, event) {
  const rowCriterion = criteria.value[rowIndex];
  const columnCriterion = criteria.value[columnIndex];

  if (!rowCriterion || !columnCriterion) return;

  const selectedValue = Number(event.target.value);

  const result = await saveComparison(
    rowCriterion.id,
    columnCriterion.id,
    selectedValue
  );

  if (!result.success) {
    showError(result.message || "Gagal menyimpan perbandingan.");
    await fetchAHPData();
    return;
  }

  showSuccess("Nilai perbandingan berhasil disimpan.");
}

// Mengambil data awal.
onMounted(async () => {
  const success = await fetchAHPData();

  if (!success) {
    showError(error.value || "Gagal memuat data perbandingan AHP.");
  }
});
</script>


<template>
  <div class="ahp-page">
    <div class="page-header">
      <div>
        <h1>Perbandingan AHP</h1>
        <p>
          Tentukan tingkat kepentingan setiap kriteria menggunakan metode
          Analytical Hierarchy Process (AHP).
        </p>
      </div>

      <button
        class="btn-refresh"
        type="button"
        :disabled="loading || saving"
        @click="fetchAHPData"
      >
        <RefreshCw :size="16" :class="{ spin: loading }" />
        Muat Ulang
      </button>
    </div>

    <div class="summary-card">
      <div class="summary-icon">
        <Scale :size="23" />
      </div>

      <div class="summary-content">
        <span>Jumlah Kriteria</span>
        <strong>{{ criteria.length }} Kriteria</strong>
      </div>

      <div class="summary-divider"></div>

      <div class="summary-content">
        <span>Perbandingan Tersimpan</span>
        <strong>{{ savedComparisons }} dari {{ requiredComparisons }}</strong>
      </div>

      <div class="summary-divider"></div>

      <div class="summary-content">
        <span>Ukuran Matriks</span>
        <strong>{{ criteria.length }} × {{ criteria.length }}</strong>
      </div>
    </div>

    <div class="ahp-global-info">
      <Info :size="18" />
      <div>
        <strong>Pengaturan AHP Global</strong>
        <p>
          Perbandingan dan bobot setiap kriteria berlaku untuk seluruh periode
          diklat. Periode baru akan menggunakan bobot AHP yang sama selama
          standar penilaian tidak berubah.
        </p>
      </div>
    </div>

    <div class="content-card">
      <div class="card-header">
        <div>
          <h2>Matriks Perbandingan Berpasangan</h2>
          <p>
            Pilih nilai kepentingan pada bagian atas matriks.
          </p>
        </div>
      </div>

      <div v-if="loading" class="loading-state">
        <RefreshCw :size="24" class="spin" />
        <span>Memuat matriks perbandingan...</span>
      </div>

      <div v-else-if="error" class="empty-state">
        <strong>Gagal memuat data AHP</strong>
        <span>{{ error }}</span>
        <button type="button" class="btn-retry" @click="fetchAHPData">
          Coba Lagi
        </button>
      </div>

      <div v-else-if="criteria.length === 0" class="empty-state">
        <strong>Belum ada data kriteria</strong>
        <span>Tambahkan kriteria terlebih dahulu untuk membentuk matriks AHP.</span>
      </div>

      <div v-else class="matrix-wrapper">
        <table class="matrix-table">
          <thead>
            <tr>
              <th class="corner-cell">Kriteria</th>

              <th
                v-for="criterion in criteria"
                :key="criterion.id"
                class="criterion-header"
              >
                <span>{{ criterion.code }}</span>
                <small>{{ criterion.name }}</small>
              </th>
            </tr>
          </thead>

          <tbody>
            <tr
              v-for="(criterion, rowIndex) in criteria"
              :key="criterion.id"
            >
              <th class="row-header">
                <strong>{{ criterion.code }}</strong>
                <small>{{ criterion.name }}</small>
              </th>

              <td
                v-for="(columnCriterion, columnIndex) in criteria"
                :key="columnCriterion.id"
                :class="{
                  diagonal: rowIndex === columnIndex,
                  editable: rowIndex < columnIndex,
                  reciprocal: rowIndex > columnIndex
                }"
              >
                <span
                  v-if="rowIndex === columnIndex"
                  class="diagonal-value"
                >
                  1
                </span>

                <select
                  v-else-if="rowIndex < columnIndex"
                  :value="matrix[rowIndex][columnIndex]"
                  :disabled="saving"
                  @change="handleComparisonChange(rowIndex, columnIndex, $event)"
                >
                  <option
                    v-for="scale in saatyScales"
                    :key="scale.label"
                    :value="scale.value"
                  >
                    {{ scale.label }}
                  </option>
                </select>

                <span v-else class="reciprocal-value">
                  {{ formatValue(matrix[rowIndex][columnIndex]) }}
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="matrix-footer">
        <span>
          <span class="legend-box diagonal-legend"></span>
          Nilai diagonal (1)
        </span>

        <span>
          <span class="legend-box editable-legend"></span>
          Dapat diedit
        </span>

        <span>
          <span class="legend-box reciprocal-legend"></span>
          Nilai kebalikan
        </span>
      </div>
    </div>

    <!-- Pengujian Konsistensi AHP -->
    <div class="content-card">
    <div class="card-header">
        <div>
        <h2>Pengujian Konsistensi AHP</h2>
        <p>
            Hasil perhitungan untuk mengukur konsistensi penilaian
            perbandingan berpasangan.
        </p>
        </div>
    </div>

    <div class="consistency-content">
        <div class="consistency-grid">
        <div class="consistency-item">
            <span>Lambda Maksimum (λ max)</span>
            <strong>{{ formatNumber(lambdaMax) }}</strong>
        </div>

        <div class="consistency-item">
            <span>Consistency Index (CI)</span>
            <strong>{{ formatNumber(consistencyIndex) }}</strong>
        </div>

        <div class="consistency-item">
            <span>Random Index (RI)</span>
            <strong>{{ formatNumber(randomIndex, 2) }}</strong>
        </div>

        <div class="consistency-item">
            <span>Consistency Ratio (CR)</span>
            <strong>{{ formatPercentage(consistencyRatio) }}</strong>
        </div>
        </div>

        <div
        class="consistency-status"
        :class="consistencyRatio === null
          ? ''
          : consistencyRatio <= 0.1
            ? 'consistent'
            : 'inconsistent'"
        >
        <strong>
          {{
            consistencyRatio === null
              ? 'Random Index Belum Tersedia'
              : consistencyRatio <= 0.1
                ? 'Penilaian Konsisten'
                : 'Penilaian Belum Konsisten'
          }}
        </strong>

        <p>
          {{
            consistencyRatio === null
              ? 'Jumlah kriteria melebihi tabel Random Index yang tersedia. Nilai CR belum dapat ditentukan.'
              : consistencyRatio <= 0.1
                ? 'Nilai CR ≤ 0,10. Penilaian perbandingan kriteria memenuhi batas konsistensi AHP.'
                : 'Nilai CR > 0,10. Penilaian perbandingan kriteria perlu diperiksa dan diperbaiki.'
          }}
        </p>
        </div>
    </div>
    </div>

    <!-- Hasil Normalisasi AHP -->
    <div class="content-card">
    <div class="card-header">
        <div>
        <h2>Matriks Normalisasi</h2>
        <p>
            Hasil normalisasi diperoleh dengan membagi setiap nilai
            matriks perbandingan dengan jumlah kolomnya.
        </p>
        </div>
    </div>

    <div class="matrix-wrapper">
        <table class="matrix-table">
        <thead>
            <tr>
            <th class="corner-cell">Kriteria</th>

            <th
                v-for="criterion in criteria"
                :key="criterion.id"
                class="criterion-header"
            >
                <span>{{ criterion.code }}</span>
            </th>

            <th class="criterion-header">
                <span>Bobot</span>
            </th>
            </tr>
        </thead>

        <tbody>
            <tr
            v-for="(criterion, rowIndex) in criteria"
            :key="criterion.id"
            >
            <th class="row-header">
                <strong>{{ criterion.code }}</strong>
                <small>{{ criterion.name }}</small>
            </th>

            <td
                v-for="(value, columnIndex) in normalizedMatrix[rowIndex]"
                :key="columnIndex"
            >
                {{ formatNumber(value) }}
            </td>

            <td class="diagonal">
                <strong>
                {{ formatNumber(priorityWeights[rowIndex]) }}
                </strong>
            </td>
            </tr>
        </tbody>

        <tfoot>
            <tr>
            <th class="row-header">
                Jumlah
            </th>

            <td
                v-for="(value, index) in columnSums"
                :key="index"
            >
                {{
                formatNumber(
                    normalizedMatrix.reduce(
                    (total, row) => total + row[index],
                    0
                    )
                )
                }}
            </td>

            <td class="diagonal">
                {{ formatNumber(priorityWeights.reduce((a, b) => a + b, 0)) }}
            </td>
            </tr>
        </tfoot>
        </table>
    </div>
    </div>


    <div class="info-card">
      <div class="info-icon">
        <Info :size="20" />
      </div>

      <div>
        <strong>Petunjuk Pengisian</strong>

        <p>
          Nilai 1 menunjukkan kedua kriteria sama penting. Nilai 2 sampai 9
          menunjukkan tingkat kepentingan kriteria pada baris terhadap
          kriteria pada kolom. Nilai pecahan menunjukkan kondisi sebaliknya.
        </p>

        <p>
          Nilai di bagian bawah matriks dihitung otomatis sebagai kebalikan
          dari nilai di bagian atas. Setiap perubahan langsung disimpan ke
          database.
        </p>
      </div>
    </div>
  </div>
</template>

<style scoped>
.ahp-page {
  display: flex;
  flex-direction: column;
  gap: 24px;
  padding: 24px;
  min-width: 0;
  box-sizing: border-box;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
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
  line-height: 1.5;
}

.btn-refresh {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 14px;
  color: var(--primary);
  background: var(--primary-light);
  border: none;
  border-radius: 8px;
  cursor: pointer;
  font-size: 13px;
  font-weight: 600;
}

.btn-refresh:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.summary-card {
  display: flex;
  align-items: center;
  gap: 18px;
  padding: 20px;
  background: var(--surface, #fff);
  border: 1px solid var(--border);
  border-radius: 12px;
}

.summary-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 46px;
  height: 46px;
  flex-shrink: 0;
  color: var(--primary);
  background: var(--primary-light);
  border-radius: 10px;
}

.summary-content {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.summary-content span {
  color: var(--text-secondary);
  font-size: 12px;
}

.summary-content strong {
  color: var(--text-primary);
  font-size: 15px;
}

.summary-divider {
  width: 1px;
  height: 36px;
  margin: 0 8px;
  background: var(--border);
}

.ahp-global-info {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 16px;
  color: var(--primary);
  background: var(--primary-light);
  border: 1px solid var(--border);
  border-radius: 10px;
}

.ahp-global-info > svg {
  flex-shrink: 0;
  margin-top: 2px;
}

.ahp-global-info strong {
  display: block;
  font-size: 13px;
}

.ahp-global-info p {
  margin: 6px 0 0;
  color: var(--text-secondary);
  font-size: 12px;
  line-height: 1.6;
}

.content-card {
  overflow: hidden;
  background: var(--surface, #fff);
  border: 1px solid var(--border);
  border-radius: 12px;
}

.card-header {
  padding: 20px;
  border-bottom: 1px solid var(--border);
}

.card-header h2 {
  margin: 0;
  color: var(--text-primary);
  font-size: 16px;
  font-weight: 600;
}

.card-header p {
  margin: 6px 0 0;
  color: var(--text-secondary);
  font-size: 13px;
}

.matrix-wrapper {
  width: 100%;
  overflow-x: auto;
  padding: 16px;
  box-sizing: border-box;
}

.matrix-table {
  width: 100%;
  min-width: 900px;
  border-collapse: separate;
  border-spacing: 4px;
  table-layout: fixed;
}

.matrix-table th,
.matrix-table td {
  padding: 10px 7px;
  text-align: center;
  border-radius: 7px;
}

.corner-cell {
  width: 155px;
  color: var(--text-secondary);
  background: var(--background, #f8fafc);
  font-size: 12px;
}

.criterion-header {
  color: var(--text-primary);
  background: var(--background, #f8fafc);
}

.criterion-header span,
.row-header strong {
  display: block;
  color: var(--primary);
  font-size: 13px;
  font-weight: 700;
}

.criterion-header small,
.row-header small {
  display: block;
  margin-top: 5px;
  color: var(--text-secondary);
  font-size: 10px;
  font-weight: 400;
  line-height: 1.4;
}

.row-header {
  text-align: left !important;
  background: var(--background, #f8fafc);
}

.matrix-table td {
  height: 43px;
  font-size: 13px;
}

.diagonal {
  color: var(--text-primary);
  background: #e2e8f0;
  font-weight: 700;
}

.editable {
  background: #eff6ff;
}

.editable select {
  width: 100%;
  min-width: 48px;
  padding: 8px 3px;
  color: #1d4ed8;
  background: #fff;
  border: 1px solid #bfdbfe;
  border-radius: 6px;
  outline: none;
  cursor: pointer;
  font-size: 12px;
  font-weight: 600;
  text-align: center;
}

.editable select:focus {
  border-color: var(--primary);
  box-shadow: 0 0 0 2px var(--primary-light);
}

.editable select:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.reciprocal {
  color: #475569;
  background: #f8fafc;
}

.reciprocal-value {
  font-weight: 500;
}

.matrix-footer {
  display: flex;
  flex-wrap: wrap;
  gap: 20px;
  padding: 15px 20px;
  border-top: 1px solid var(--border);
}

.matrix-footer > span {
  display: flex;
  align-items: center;
  gap: 7px;
  color: var(--text-secondary);
  font-size: 11px;
}

.legend-box {
  width: 11px;
  height: 11px;
  border-radius: 3px;
}

.diagonal-legend {
  background: #cbd5e1;
}

.editable-legend {
  background: #bfdbfe;
}

.reciprocal-legend {
  background: #e2e8f0;
}

.info-card {
  display: flex;
  align-items: flex-start;
  gap: 13px;
  padding: 18px;
  background: var(--surface, #fff);
  border: 1px solid var(--border);
  border-radius: 12px;
}

.info-icon {
  display: flex;
  flex-shrink: 0;
  color: var(--primary);
}

.info-card strong {
  color: var(--text-primary);
  font-size: 13px;
}

.info-card p {
  margin: 7px 0 0;
  color: var(--text-secondary);
  font-size: 12px;
  line-height: 1.7;
}

.loading-state,
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  min-height: 220px;
  color: var(--text-secondary);
  font-size: 13px;
}

.empty-state strong {
  color: var(--text-primary);
}

.btn-retry {
  padding: 8px 14px;
  color: white;
  background: var(--primary);
  border: none;
  border-radius: 7px;
  cursor: pointer;
}

.spin {
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

@media (max-width: 768px) {
  .ahp-page {
    padding: 16px;
  }

  .page-header {
    align-items: flex-start;
    flex-direction: column;
  }

  .summary-card {
    flex-wrap: wrap;
    gap: 14px;
  }

  .summary-divider {
    display: none;
  }

  .summary-content {
    min-width: 100px;
  }
}

@media (max-width: 480px) {
  .page-header h1 {
    font-size: 20px;
  }

  .summary-card {
    padding: 15px;
  }

  .matrix-wrapper {
    padding: 10px;
  }

  .matrix-footer {
    gap: 12px;
  }
}


/* Hasil pengujian konsistensi */
.consistency-content {
  padding: 20px;
}

.consistency-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14px;
}

.consistency-item {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 18px;
  background: var(--background, #f8fafc);
  border: 1px solid var(--border);
  border-radius: 10px;
}

.consistency-item span {
  color: var(--text-secondary);
  font-size: 12px;
}

.consistency-item strong {
  color: var(--text-primary);
  font-size: 20px;
  font-weight: 700;
}

.consistency-status {
  margin-top: 18px;
  padding: 16px;
  border-radius: 9px;
}

.consistency-status strong {
  display: block;
  font-size: 14px;
}

.consistency-status p {
  margin: 7px 0 0;
  font-size: 12px;
  line-height: 1.6;
}

.consistency-status.consistent {
  color: #166534;
  background: #f0fdf4;
  border: 1px solid #bbf7d0;
}

.consistency-status.inconsistent {
  color: #991b1b;
  background: #fef2f2;
  border: 1px solid #fecaca;
}

@media (max-width: 768px) {
  .consistency-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 480px) {
  .consistency-grid {
    grid-template-columns: 1fr;
  }
}

</style>
