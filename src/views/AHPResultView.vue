
<script setup>
import { onMounted } from "vue";
import { RefreshCw, CheckCircle2, AlertTriangle, Calculator } from "lucide-vue-next";
import { useAHP } from "../composables/useAHP";

const {
  criteria,
  loading,
  error,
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
  fetchAHPData,
} = useAHP();

function formatNumber(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number.toFixed(4) : "-";
}

function formatPercentage(value) {
  const number = Number(value);
  return Number.isFinite(number) ? `${(number * 100).toFixed(2)}%` : "-";
}

onMounted(() => {
  fetchAHPData();
});
</script>

<template>
  <div class="ahp-result-page">
    <div class="page-header">
      <div>
        <h1>Hasil Perhitungan AHP</h1>
        <p>
          Hasil pengolahan matriks perbandingan, bobot prioritas,
          dan pengujian konsistensi kriteria.
        </p>
      </div>

      <button
        class="refresh-button"
        @click="fetchAHPData"
        :disabled="loading"
      >
        <RefreshCw :size="16" />
        {{ loading ? "Memuat..." : "Muat Ulang" }}
      </button>
    </div>

    <div v-if="loading" class="state-message">
      <RefreshCw :size="20" class="spin-icon" />
      Memuat hasil perhitungan AHP...
    </div>

    <div v-else-if="error" class="state-message error-message">
      {{ error }}
    </div>

    <template v-else-if="criteria.length">
      <!-- Ringkasan konsistensi -->
      <div class="summary-grid">
        <div class="summary-card">
          <span>Jumlah Kriteria</span>
          <strong>{{ criteria.length }}</strong>
          <small>Kriteria yang dibandingkan</small>
        </div>

        <div class="summary-card">
          <span>Lambda Maksimum</span>
          <strong>{{ formatNumber(lambdaMax) }}</strong>
          <small>Nilai λ maksimum</small>
        </div>

        <div class="summary-card">
          <span>Consistency Index (CI)</span>
          <strong>{{ formatNumber(consistencyIndex) }}</strong>
          <small>Indeks konsistensi</small>
        </div>

        <div class="summary-card">
          <span>Consistency Ratio (CR)</span>
          <strong>{{ formatPercentage(consistencyRatio) }}</strong>
          <small>Batas konsistensi 10%</small>
        </div>
      </div>

      <!-- Matriks perbandingan -->
      <div class="content-card">
        <div class="card-header">
          <div>
            <h2>1. Matriks Perbandingan Berpasangan</h2>
            <p>
              Matriks perbandingan kepentingan antar-delapan kriteria.
            </p>
          </div>
        </div>

        <div class="table-wrapper">
          <table class="ahp-table">
            <thead>
              <tr>
                <th>Kriteria</th>
                <th v-for="criterion in criteria" :key="criterion.id">
                  {{ criterion.code }}
                </th>
              </tr>
            </thead>

            <tbody>
              <tr v-for="(criterion, rowIndex) in criteria" :key="criterion.id">
                <th>{{ criterion.code }}</th>
                <td
                  v-for="(column, columnIndex) in criteria"
                  :key="column.id"
                >
                  {{ formatNumber(matrix[rowIndex]?.[columnIndex]) }}
                </td>
              </tr>

              <tr class="total-row">
                <th>Jumlah</th>
                <td v-for="(sum, index) in columnSums" :key="criteria[index].id">
                  {{ formatNumber(sum) }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Matriks normalisasi -->
      <div class="content-card">
        <div class="card-header">
          <div>
            <h2>2. Matriks Normalisasi AHP</h2>
            <p>
              Setiap elemen matriks dibagi dengan jumlah pada kolom
              kriterianya masing-masing.
            </p>
          </div>
        </div>

        <div class="table-wrapper">
          <table class="ahp-table">
            <thead>
              <tr>
                <th>Kriteria</th>
                <th v-for="criterion in criteria" :key="criterion.id">
                  {{ criterion.code }}
                </th>
                <th>Rata-rata</th>
              </tr>
            </thead>

            <tbody>
              <tr v-for="(criterion, rowIndex) in criteria" :key="criterion.id">
                <th>{{ criterion.code }}</th>

                <td
                  v-for="(column, columnIndex) in criteria"
                  :key="column.id"
                >
                  {{ formatNumber(normalizedMatrix[rowIndex]?.[columnIndex]) }}
                </td>

                <td class="weight-cell">
                  {{ formatNumber(priorityWeights[rowIndex]) }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Bobot prioritas -->
      <div class="content-card">
        <div class="card-header">
          <div>
            <h2>3. Bobot Prioritas Kriteria</h2>
            <p>
              Bobot diperoleh dari rata-rata setiap baris matriks normalisasi.
              Bobot ini akan digunakan dalam perhitungan TOPSIS.
            </p>
          </div>
        </div>

        <div class="table-wrapper">
          <table class="ahp-table">
            <thead>
              <tr>
                <th>No.</th>
                <th>Kode</th>
                <th>Nama Kriteria</th>
                <th>Atribut</th>
                <th>Bobot Prioritas</th>
                <th>Persentase</th>
              </tr>
            </thead>

            <tbody>
              <tr
                v-for="(criterion, index) in criteria"
                :key="criterion.id"
              >
                <td>{{ index + 1 }}</td>
                <td>{{ criterion.code }}</td>
                <td>{{ criterion.name }}</td>
                <td>
                  <span
                    class="attribute-badge"
                    :class="criterion.attribute"
                  >
                    {{ criterion.attribute }}
                  </span>
                </td>
                <td class="weight-cell">
                  {{ formatNumber(priorityWeights[index]) }}
                </td>
                <td>{{ formatPercentage(priorityWeights[index]) }}</td>
              </tr>
            </tbody>

            <tfoot>
              <tr>
                <th colspan="4">Total Bobot</th>
                <th>
                  {{ formatNumber(priorityWeights.reduce((total, weight) => total + weight, 0)) }}
                </th>
                <th>
                  {{ formatPercentage(priorityWeights.reduce((total, weight) => total + weight, 0)) }}
                </th>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      <!-- Uji konsistensi -->
      <div class="content-card">
        <div class="card-header">
          <div>
            <h2>4. Perhitungan Uji Konsistensi</h2>
            <p>
              Nilai hasil perkalian matriks perbandingan dengan bobot
              prioritas dan perhitungan lambda setiap kriteria.
            </p>
          </div>
        </div>

        <div class="table-wrapper">
          <table class="ahp-table">
            <thead>
              <tr>
                <th>Kode</th>
                <th>Nama Kriteria</th>
                <th>Bobot Prioritas</th>
                <th>Weighted Sum</th>
                <th>Lambda (λ)</th>
              </tr>
            </thead>

            <tbody>
              <tr
                v-for="(criterion, index) in criteria"
                :key="criterion.id"
              >
                <td>{{ criterion.code }}</td>
                <td>{{ criterion.name }}</td>
                <td>{{ formatNumber(priorityWeights[index]) }}</td>
                <td>{{ formatNumber(weightedSums[index]) }}</td>
                <td>{{ formatNumber(lambdaValues[index]) }}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="consistency-grid">
          <div class="consistency-item">
            <span>Lambda Maksimum (λmax)</span>
            <strong>{{ formatNumber(lambdaMax) }}</strong>
          </div>

          <div class="consistency-item">
            <span>Consistency Index (CI)</span>
            <strong>{{ formatNumber(consistencyIndex) }}</strong>
          </div>

          <div class="consistency-item">
            <span>Random Index (RI)</span>
            <strong>{{ formatNumber(randomIndex) }}</strong>
          </div>

          <div class="consistency-item">
            <span>Consistency Ratio (CR)</span>
            <strong>{{ formatPercentage(consistencyRatio) }}</strong>
          </div>
        </div>

        <div
          class="consistency-status"
          :class="consistencyRatio <= 0.1 ? 'consistent' : 'inconsistent'"
        >
          <CheckCircle2
            v-if="consistencyRatio <= 0.1"
            :size="22"
          />
          <AlertTriangle v-else :size="22" />

          <div>
            <strong>
              {{
                consistencyRatio <= 0.1
                  ? "Perbandingan Konsisten"
                  : "Perbandingan Belum Konsisten"
              }}
            </strong>

            <p v-if="consistencyRatio <= 0.1">
              Nilai CR tidak melebihi 0,10. Bobot prioritas dapat digunakan
              sebagai bobot kriteria pada perhitungan TOPSIS.
            </p>

            <p v-else>
              Nilai CR melebihi 0,10. Perbandingan berpasangan perlu
              ditinjau dan diperbaiki pada halaman Perbandingan AHP.
            </p>
          </div>
        </div>
      </div>
    </template>

    <div v-else class="state-message">
      Data kriteria belum tersedia. Periksa data kriteria dan perbandingan AHP.
    </div>
  </div>
</template>

<style scoped>
.ahp-result-page {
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
  cursor: not-allowed;
  opacity: 0.6;
}

.summary-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 16px;
}

.summary-card,
.content-card {
  padding: 20px;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  background: white;
}

.summary-card span,
.consistency-item span {
  display: block;
  margin-bottom: 8px;
  color: #64748b;
  font-size: 13px;
}

.summary-card strong {
  display: block;
  margin-bottom: 6px;
  color: #1e293b;
  font-size: 25px;
}

.summary-card small {
  color: #64748b;
  font-size: 12px;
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

.ahp-table {
  width: 100%;
  border-collapse: collapse;
  white-space: nowrap;
  font-size: 13px;
}

.ahp-table th,
.ahp-table td {
  padding: 12px 14px;
  border-bottom: 1px solid #e2e8f0;
  text-align: left;
}

.ahp-table thead th {
  background: #f8fafc;
  color: #475569;
  font-weight: 600;
}

.ahp-table tbody th {
  background: #f8fafc;
  color: #334155;
  font-weight: 600;
}

.ahp-table td {
  color: #334155;
}

.ahp-table tbody tr:hover {
  background: #f8fafc;
}

.ahp-table tfoot th {
  padding: 14px;
  border-top: 2px solid #bfdbfe;
  background: #eff6ff;
  color: #1e40af;
  font-weight: 700;
}

.total-row th,
.total-row td {
  background: #eff6ff;
  color: #1e40af;
  font-weight: 700;
}

.weight-cell {
  color: #1d4ed8 !important;
  font-weight: 700;
}

.attribute-badge {
  display: inline-block;
  padding: 4px 8px;
  border-radius: 6px;
  font-size: 11px;
  font-weight: 600;
  text-transform: capitalize;
}

.attribute-badge.benefit {
  background: #dcfce7;
  color: #166534;
}

.attribute-badge.cost {
  background: #fee2e2;
  color: #991b1b;
}

.consistency-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
  margin-top: 24px;
}

.consistency-item {
  padding: 16px;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  background: #f8fafc;
}

.consistency-item strong {
  color: #1e293b;
  font-size: 20px;
}

.consistency-status {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  margin-top: 20px;
  padding: 16px;
  border: 1px solid;
  border-radius: 8px;
}

.consistency-status strong {
  display: block;
  margin-bottom: 5px;
  font-size: 14px;
}

.consistency-status p {
  margin: 0;
  font-size: 13px;
  line-height: 1.6;
}

.consistency-status.consistent {
  border-color: #bbf7d0;
  background: #f0fdf4;
  color: #166534;
}

.consistency-status.inconsistent {
  border-color: #fecaca;
  background: #fef2f2;
  color: #991b1b;
}

.state-message {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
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

.spin-icon {
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

@media (max-width: 1000px) {
  .summary-grid,
  .consistency-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 768px) {
  .ahp-result-page {
    padding: 16px;
  }

  .page-header {
    align-items: flex-start;
    flex-direction: column;
  }

  .summary-grid,
  .consistency-grid {
    grid-template-columns: 1fr;
  }

  .content-card,
  .summary-card {
    padding: 16px;
  }
}
</style>
