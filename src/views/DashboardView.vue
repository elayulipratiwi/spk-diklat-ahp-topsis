
<script setup>
import { onMounted, computed, watch } from 'vue'

import {
  Users,
  Target,
  ClipboardCheck,
  Calculator,
  Award,
  ArrowUpRight,
  CheckCircle2,
  Info
} from 'lucide-vue-next'

import StatCard from '../components/dashboard/StatCard.vue'
import ScoreDistribution from '../components/dashboard/ScoreDistribution.vue'
import RankingPreview from '../components/dashboard/RankingPreview.vue'

import { useDashboard } from '../composables/useDashboard'

const {
  batch,
  loading,
  error,
  totalParticipants,
  totalCriteria,
  totalAssessments,
  totalRuns,
  latestRun,
  rankings,
  scoreDistribution,
  distributionTotal,
  fetchDashboard
} = useDashboard()

const assessmentPercentage = computed(() => {
  const expected = totalParticipants.value * totalCriteria.value

  if (!expected) return 0

  return Math.round(
    (totalAssessments.value / expected) * 100
  )
})

const formatDate = (date) => {
  if (!date) return '-'

  return new Date(date).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  })
}

watch(
  () => batch.value?.id,
  async (newBatchId, oldBatchId) => {
    if (!newBatchId || !oldBatchId || newBatchId === oldBatchId) {
      return
    }

    await fetchDashboard()
  }
)

onMounted(async () => {
  await fetchDashboard()
})
</script>

<template>
  <div class="page-container">

    <!-- PAGE HEADER -->
    <section class="page-heading dashboard-heading">
      <div>
        <div class="welcome-label">
          SISTEM PENDUKUNG KEPUTUSAN
        </div>

        <h1>Dashboard</h1>

        <p>
          Selamat datang di sistem pemilihan peserta
          diklat outsourcing terbaik PT Pataka Sriwijaya.
        </p>
      </div>

      <button
        class="btn-primary refresh-button"
        @click="fetchDashboard"
        :disabled="loading"
      >
        <ArrowUpRight :size="15" />
        {{ loading ? 'Memuat...' : 'Refresh Data' }}
      </button>
    </section>

    <div v-if="batch" class="dashboard-batch-info">
      <span>Periode Diklat Aktif</span>
      <strong>{{ batch.name }}</strong>
    </div>

    <!-- ERROR -->
    <div v-if="error" class="dashboard-error">
      {{ error }}
    </div>

    <!-- KPI -->
    <section class="stats-grid">

      <StatCard
        title="Total Peserta"
        :value="loading ? '...' : totalParticipants"
        description="Peserta terdaftar dalam sistem"
        :icon="Users"
        color="blue"
      />

      <StatCard
        title="Total Kriteria"
        :value="loading ? '...' : totalCriteria"
        description="Kriteria penilaian aktif"
        :icon="Target"
        color="purple"
      />

      <StatCard
        title="Total Penilaian"
        :value="loading ? '...' : totalAssessments"
        description="Data penilaian yang tersimpan"
        :icon="ClipboardCheck"
        color="green"
      />

      <StatCard
        title="Perhitungan"
        :value="loading ? '...' : totalRuns"
        description="Riwayat keputusan tersimpan"
        :icon="Calculator"
        color="orange"
      />

    </section>

    <!-- COMPLETENESS -->
    <section class="card completeness-card">
      <div class="completeness-info">
        <div class="completeness-icon">
          <CheckCircle2 :size="19" />
        </div>

        <div>
          <strong>Kelengkapan Data Penilaian</strong>
          <p>
            {{ totalAssessments }} dari
            {{ totalParticipants * totalCriteria }}
            data penilaian telah diinput.
          </p>
        </div>
      </div>

      <div class="completeness-progress">
        <div class="progress-top">
          <span>Status pengisian</span>
          <strong>
            {{ loading ? '...' : `${assessmentPercentage}%` }}
          </strong>
        </div>

        <div class="progress-track">
          <div
            class="progress-fill"
            :style="{ width: `${assessmentPercentage}%` }"
          ></div>
        </div>
      </div>
    </section>

    <!-- CHART + RANKING -->
    <section class="dashboard-grid">

      <ScoreDistribution
        :data="scoreDistribution"
        :total="distributionTotal"
      />

      <RankingPreview
        :rankings="rankings"
      />

    </section>

    <!-- LATEST CALCULATION -->
    <section class="card latest-card">
      <div class="card-header">
        <div>
          <h3>Informasi Perhitungan Terakhir</h3>
          <p>Ringkasan hasil proses pengambilan keputusan</p>
        </div>

        <div class="latest-icon">
          <Award :size="20" />
        </div>
      </div>

      <div v-if="latestRun" class="latest-content">
        <div class="latest-detail">
          <span>Nama Perhitungan</span>
          <strong>
            {{ latestRun.run_name || 'Perhitungan SPK' }}
          </strong>
        </div>

        <div class="latest-detail">
          <span>Tanggal Perhitungan</span>
          <strong>{{ formatDate(latestRun.created_at) }}</strong>
        </div>

        <div class="latest-detail">
          <span>Consistency Ratio</span>
          <strong>
            {{ Number(latestRun.consistency_ratio).toFixed(6) }}
          </strong>
        </div>

        <div class="latest-detail">
          <span>Status</span>
          <strong class="status-success">
            Selesai
          </strong>
        </div>
      </div>

      <div v-else class="latest-empty">
        <Info :size="19" />

        <span>
          Belum terdapat proses perhitungan.
          Hasil AHP dan TOPSIS akan ditampilkan di sini
          setelah perhitungan pertama selesai.
        </span>
      </div>
    </section>

    <!-- ABOUT METHODS -->
    <section class="method-section">
      <div class="method-heading">
        <div>
          <h3>Metode Pengambilan Keputusan</h3>
          <p>
            Sistem mengintegrasikan dua metode untuk menghasilkan
            rekomendasi peserta diklat terbaik.
          </p>
        </div>
      </div>

      <div class="method-grid">

        <div class="method-card">
          <div class="method-number">01</div>

          <div class="method-symbol ahp-symbol">
            AHP
          </div>

          <h4>Analytical Hierarchy Process</h4>

          <p>
            Digunakan untuk menentukan bobot prioritas
            setiap kriteria melalui perbandingan berpasangan
            dan pengujian konsistensi.
          </p>

          <div class="method-tags">
            <span>Pairwise Comparison</span>
            <span>Priority Weight</span>
            <span>Consistency Ratio</span>
          </div>
        </div>

        <div class="method-card">
          <div class="method-number">02</div>

          <div class="method-symbol topsis-symbol">
            TOPSIS
          </div>

          <h4>Technique for Order Preference by Similarity to Ideal Solution</h4>

          <p>
            Digunakan untuk menentukan nilai preferensi
            dan perangkingan alternatif berdasarkan
            kedekatan terhadap solusi ideal.
          </p>

          <div class="method-tags">
            <span>Normalization</span>
            <span>Ideal Solution</span>
            <span>Ranking</span>
          </div>
        </div>

      </div>
    </section>

    <div class="dashboard-note">
      <Info :size="16" />

      <p>
        Hasil rekomendasi sistem merupakan bahan pertimbangan
        dalam menentukan peserta diklat terbaik. Seluruh proses
        perhitungan dapat ditelusuri melalui menu perhitungan AHP
        dan TOPSIS.
      </p>
    </div>

  </div>
</template>

<style scoped>
.dashboard-heading {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 20px;
}

.dashboard-batch-info {
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding: 14px 16px;
  margin-bottom: 20px;
  border: 1px solid var(--border);
  border-radius: 9px;
  background: white;
}

.dashboard-batch-info span {
  color: var(--text-secondary);
  font-size: 11px;
}

.dashboard-batch-info strong {
  color: var(--text-primary);
  font-size: 13px;
}

.welcome-label {
  font-size: 9px;
  font-weight: 700;
  letter-spacing: 1.4px;
  color: var(--primary);
  margin-bottom: 10px;
}

.refresh-button:disabled {
  opacity: 0.6;
  cursor: wait;
}

.dashboard-error {
  padding: 13px 16px;
  margin-bottom: 20px;
  background: #fff0f0;
  color: #bd3545;
  border-radius: 8px;
  font-size: 12px;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 16px;
  margin-bottom: 20px;
}

.completeness-card {
  padding: 20px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 25px;
  margin-bottom: 20px;
}

.completeness-info {
  display: flex;
  align-items: center;
  gap: 13px;
}

.completeness-icon {
  width: 39px;
  height: 39px;
  display: grid;
  place-items: center;
  background: #e9f8f0;
  color: #16a36a;
  border-radius: 10px;
}

.completeness-info strong {
  font-size: 12px;
}

.completeness-info p {
  margin: 6px 0 0;
  color: var(--text-secondary);
  font-size: 10px;
}

.completeness-progress {
  width: 34%;
  min-width: 180px;
}

.progress-top {
  display: flex;
  justify-content: space-between;
  margin-bottom: 9px;
  font-size: 10px;
  color: #8590a4;
}

.progress-top strong {
  color: var(--primary);
}

.progress-track {
  height: 7px;
  background: #edf0f5;
  border-radius: 10px;
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  background: var(--primary);
  border-radius: 10px;
  transition: width 0.4s;
}

.dashboard-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 18px;
  margin-bottom: 20px;
  align-items: start;
}

.latest-card {
  margin-bottom: 28px;
  overflow: hidden;
}

.latest-icon {
  width: 37px;
  height: 37px;
  border-radius: 9px;
  background: #fff5e7;
  color: #dc9b39;
  display: grid;
  place-items: center;
}

.latest-content {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  padding: 21px;
  gap: 15px;
}

.latest-detail span {
  display: block;
  font-size: 10px;
  color: #929bad;
  margin-bottom: 8px;
}

.latest-detail strong {
  font-size: 12px;
}

.status-success {
  color: var(--success);
}

.latest-empty {
  display: flex;
  gap: 11px;
  align-items: center;
  padding: 23px;
  color: #929bad;
  font-size: 11px;
  line-height: 1.7;
}

.method-section {
  margin-bottom: 20px;
}

.method-heading {
  margin-bottom: 16px;
}

.method-heading h3 {
  font-size: 15px;
  margin: 0;
}

.method-heading p {
  font-size: 11px;
  color: var(--text-secondary);
  line-height: 1.7;
  margin: 7px 0 0;
}

.method-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 17px;
}

.method-card {
  position: relative;
  background: white;
  border: 1px solid var(--border);
  border-radius: 12px;
  padding: 23px;
}

.method-number {
  position: absolute;
  right: 20px;
  top: 18px;
  color: #e0e4ec;
  font-size: 22px;
  font-weight: 800;
}

.method-symbol {
  display: inline-flex;
  padding: 10px 13px;
  border-radius: 8px;
  font-size: 13px;
  font-weight: 800;
  margin-bottom: 17px;
}

.ahp-symbol {
  color: #3157d5;
  background: #edf2ff;
}

.topsis-symbol {
  color: #159b75;
  background: #e8f8f2;
}

.method-card h4 {
  font-size: 13px;
  margin: 0 0 9px;
}

.method-card p {
  font-size: 11px;
  color: #8590a4;
  line-height: 1.8;
  margin: 0;
}

.method-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 17px;
}

.method-tags span {
  font-size: 9px;
  background: #f4f6fa;
  color: #768196;
  padding: 6px 8px;
  border-radius: 5px;
}

.dashboard-note {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  background: #edf2ff;
  color: #5169aa;
  padding: 15px;
  border-radius: 9px;
  margin-top: 20px;
}

.dashboard-note svg {
  flex-shrink: 0;
  margin-top: 1px;
}

.dashboard-note p {
  font-size: 10px;
  line-height: 1.8;
  margin: 0;
}

@media (max-width: 1100px) {
  .stats-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 900px) {
  .dashboard-grid {
    grid-template-columns: 1fr;
  }

  .latest-content {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 600px) {
  .dashboard-heading {
    align-items: flex-start;
    flex-direction: column;
  }

  .completeness-card {
    align-items: stretch;
    flex-direction: column;
  }

  .completeness-progress {
    width: 100%;
  }

  .method-grid {
    grid-template-columns: 1fr;
  }

  .latest-content {
    grid-template-columns: 1fr 1fr;
  }
}

@media (max-width: 380px) {
  .stats-grid {
    grid-template-columns: 1fr;
  }
}
</style>
