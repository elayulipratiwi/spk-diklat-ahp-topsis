
<script setup>
import { onMounted, watch } from "vue";
import {
  RefreshCw,
  Trophy,
  Medal,
  Crown,
  Sparkles,
} from "lucide-vue-next";

import { useTOPSIS } from "../composables/useTOPSIS";

const {
  batch,
  loading,
  error,
  rankings,
  fetchTOPSISData,
} = useTOPSIS();

// Format nilai menjadi 4 angka di belakang koma
function formatNumber(value) {
  const number = Number(value);

  return Number.isFinite(number) ? number.toFixed(4) : "0.0000";
}

// Memuat ulang ranking ketika periode aktif berubah dari Navbar
watch(
  () => batch.value?.id,
  async (newBatchId, oldBatchId) => {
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
    <!-- HEADER -->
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

    <!-- INFORMASI PERIODE -->
    <div v-if="batch" class="batch-info">
      <span>Periode Pelatihan</span>
      <strong>{{ batch.name }}</strong>
    </div>

    <!-- LOADING -->
    <div v-if="loading" class="state-message">
      Memuat hasil perangkingan...
    </div>

    <!-- ERROR -->
    <div v-else-if="error" class="state-message error-message">
      {{ error }}
    </div>

    <template v-else>
      <!-- =====================================
           TOP 5 PESERTA TERBAIK
      ====================================== -->
      <section v-if="rankings.length" class="winner-section">
        <!-- JUDUL SECTION -->
        <div class="winner-heading">
          <div class="winner-heading-icon">
            <Trophy :size="22" />
          </div>

          <div>
            <h2>Top 5 Peserta Terbaik</h2>
            <p>
              Lima peserta dengan nilai preferensi tertinggi
              berdasarkan perhitungan AHP-TOPSIS.
            </p>
          </div>
        </div>

        <!-- PODIUM PERINGKAT 1-3 -->
        <div class="podium-container">
          <div
            v-for="participant in rankings.slice(0, 3)"
            :key="participant.participantId"
            class="podium-item"
            :class="`podium-rank-${participant.rank}`"
          >
            <div class="podium-participant">
              <!-- MAHKOTA JUARA 1 -->
              <div
                v-if="participant.rank === 1"
                class="podium-crown"
              >
                <Sparkles
                  class="sparkle sparkle-left"
                  :size="17"
                />

                <Crown :size="34" />

                <Sparkles
                  class="sparkle sparkle-right"
                  :size="17"
                />
              </div>

              <!-- ICON MEDALI -->
              <div class="podium-medal">
                <Trophy
                  v-if="participant.rank === 1"
                  :size="26"
                />

                <Medal v-else :size="25" />
              </div>

              <span class="podium-rank-label">
                PERINGKAT {{ participant.rank }}
              </span>

              <h3>{{ participant.name }}</h3>

              <span class="podium-code">
                {{ participant.code }}
              </span>

              <!-- NILAI PREFERENSI -->
              <div class="podium-score">
                <span>Nilai Preferensi</span>

                <strong>
                  {{ formatNumber(participant.preference) }}
                </strong>
              </div>
            </div>

            <!-- DASAR PODIUM -->
            <div class="podium-base">
              <strong>{{ participant.rank }}</strong>

              <span>
                {{
                  participant.rank === 1
                    ? "CHAMPION"
                    : participant.rank === 2
                      ? "RUNNER UP"
                      : "THIRD PLACE"
                }}
              </span>
            </div>
          </div>
        </div>

        <!-- PERINGKAT 4 DAN 5 -->
        <div
          v-if="rankings.length > 3"
          class="other-winners"
        >
          <div class="other-winners-heading">
            <h3>Peserta Terbaik Berikutnya</h3>
            <span>Peringkat 4–5</span>
          </div>

          <div class="other-winners-grid">
            <div
              v-for="participant in rankings.slice(3, 5)"
              :key="participant.participantId"
              class="other-winner-card"
            >
              <!-- NOMOR PERINGKAT -->
              <div class="other-winner-rank">
                <Medal :size="21" />
                <strong>{{ participant.rank }}</strong>
              </div>

              <!-- IDENTITAS PESERTA -->
              <div class="other-winner-info">
                <strong>{{ participant.name }}</strong>
                <span>{{ participant.code }}</span>
              </div>

              <!-- NILAI PREFERENSI -->
              <div class="other-winner-score">
                <span>Nilai Preferensi</span>

                <strong>
                  {{ formatNumber(participant.preference) }}
                </strong>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- =====================================
           TABEL SELURUH PERINGKAT PESERTA
      ====================================== -->
      <div class="content-card">
        <div class="card-header">
          <div>
            <h2>Hasil Perangkingan Seluruh Peserta</h2>
            <p>
              Peserta diurutkan berdasarkan nilai preferensi
              dari tertinggi hingga terendah.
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

                <td>
                  {{ formatNumber(participant.positiveDistance) }}
                </td>

                <td>
                  {{ formatNumber(participant.negativeDistance) }}
                </td>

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
/* =====================================
   HALAMAN UTAMA
===================================== */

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

/* =====================================
   TOMBOL MUAT ULANG
===================================== */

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
  transition: background 0.2s ease;
}

.refresh-button:hover:not(:disabled) {
  background: #f8fafc;
}

.refresh-button:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

/* =====================================
   INFORMASI PERIODE
===================================== */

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

/* =====================================
   TOP 5 WINNER SECTION
===================================== */

.winner-section {
  padding: 24px;
  border: 1px solid #e2e8f0;
  border-radius: 14px;
  background: linear-gradient(145deg, #ffffff, #f8fafc);
  overflow: hidden;
}

.winner-heading {
  display: flex;
  align-items: center;
  gap: 13px;
  margin-bottom: 32px;
}

.winner-heading-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 46px;
  height: 46px;
  flex-shrink: 0;
  border-radius: 12px;
  background: #fef3c7;
  color: #b45309;
}

.winner-heading h2 {
  margin: 0 0 5px;
  color: #1e293b;
  font-size: 19px;
  font-weight: 700;
}

.winner-heading p {
  margin: 0;
  color: #64748b;
  font-size: 13px;
  line-height: 1.5;
}

/* =====================================
   PODIUM PESERTA
===================================== */

.podium-container {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  grid-template-areas: "second first third";
  align-items: end;
  gap: 18px;
  max-width: 850px;
  margin: 0 auto 32px;
  padding: 12px 0 0;
}

.podium-item {
  display: flex;
  flex-direction: column;
  min-width: 0;
  animation: podiumEnter 0.75s ease both;
}

.podium-rank-1 {
  grid-area: first;
  animation-delay: 0.35s;
}

.podium-rank-2 {
  grid-area: second;
  animation-delay: 0.15s;
}

.podium-rank-3 {
  grid-area: third;
  animation-delay: 0.55s;
}

/* ANIMASI MASUK */

@keyframes podiumEnter {
  from {
    opacity: 0;
    transform: translateY(35px);
  }

  to {
    opacity: 1;
    transform: translateY(0);
  }
}

/* KARTU PESERTA PODIUM */

.podium-participant {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 205px;
  padding: 22px 12px 18px;
  border: 1px solid #e2e8f0;
  border-bottom: none;
  border-radius: 14px 14px 0 0;
  background: white;
  text-align: center;
  transition:
    transform 0.25s ease,
    box-shadow 0.25s ease;
}

.podium-participant:hover {
  transform: translateY(-5px);
  box-shadow: 0 12px 24px rgba(15, 23, 42, 0.08);
}

/* JUARA 1 */

.podium-rank-1 .podium-participant {
  min-height: 235px;
  border-color: #f5d477;
  background: linear-gradient(180deg, #fffbeb, #ffffff);
}

/* JUARA 2 */

.podium-rank-2 .podium-participant {
  border-color: #cbd5e1;
  background: linear-gradient(180deg, #f8fafc, #ffffff);
}

/* JUARA 3 */

.podium-rank-3 .podium-participant {
  border-color: #fdba74;
  background: linear-gradient(180deg, #fff7ed, #ffffff);
}

/* =====================================
   MAHKOTA JUARA 1
===================================== */

.podium-crown {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  margin-bottom: 9px;
  color: #d69e2e;
  animation: crownFloat 2.5s ease-in-out infinite;
}

@keyframes crownFloat {
  0%,
  100% {
    transform: translateY(0);
  }

  50% {
    transform: translateY(-6px);
  }
}

.sparkle {
  color: #eab308;
  animation: sparkle 1.5s ease-in-out infinite;
}

.sparkle-right {
  animation-delay: 0.5s;
}

@keyframes sparkle {
  0%,
  100% {
    opacity: 0.35;
    transform: scale(0.8);
  }

  50% {
    opacity: 1;
    transform: scale(1.2);
  }
}

/* =====================================
   ICON MEDALI
===================================== */

.podium-medal {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 46px;
  height: 46px;
  margin-bottom: 12px;
  border-radius: 50%;
  background: #f1f5f9;
  color: #64748b;
}

.podium-rank-1 .podium-medal {
  background: #fef3c7;
  color: #b45309;
}

.podium-rank-2 .podium-medal {
  background: #e2e8f0;
  color: #475569;
}

.podium-rank-3 .podium-medal {
  background: #ffedd5;
  color: #c2410c;
}

/* =====================================
   INFORMASI PESERTA PODIUM
===================================== */

.podium-rank-label {
  color: #64748b;
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 1px;
}

.podium-participant h3 {
  margin: 7px 0 3px;
  color: #1e293b;
  font-size: 17px;
  font-weight: 700;
}

.podium-code {
  color: #64748b;
  font-size: 12px;
}

.podium-score {
  display: flex;
  flex-direction: column;
  gap: 5px;
  margin-top: 16px;
}

.podium-score span {
  color: #64748b;
  font-size: 11px;
}

.podium-score strong {
  color: #1e293b;
  font-size: 23px;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
}

.podium-rank-1 .podium-score strong {
  color: #a16207;
}

/* =====================================
   DASAR PODIUM
===================================== */

.podium-base {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 5px;
  border-radius: 0 0 10px 10px;
  color: #475569;
  background: #cbd5e1;
}

.podium-base strong {
  font-size: 34px;
  line-height: 1;
}

.podium-base span {
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 1px;
}

/* JUARA 1 */

.podium-rank-1 .podium-base {
  height: 110px;
  color: #854d0e;
  background: linear-gradient(145deg, #f5d477, #eab308);
}

/* JUARA 2 */

.podium-rank-2 .podium-base {
  height: 78px;
  color: #334155;
  background: linear-gradient(145deg, #e2e8f0, #94a3b8);
}

/* JUARA 3 */

.podium-rank-3 .podium-base {
  height: 58px;
  color: #7c2d12;
  background: linear-gradient(145deg, #fdba74, #ea580c);
}

/* =====================================
   PERINGKAT 4 DAN 5
===================================== */

.other-winners {
  padding-top: 23px;
  border-top: 1px solid #e2e8f0;
  animation: podiumEnter 0.7s ease 0.7s both;
}

.other-winners-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 14px;
}

.other-winners-heading h3 {
  margin: 0;
  color: #334155;
  font-size: 14px;
  font-weight: 700;
}

.other-winners-heading > span {
  color: #94a3b8;
  font-size: 11px;
}

.other-winners-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}

/* KARTU PESERTA 4 DAN 5 */

.other-winner-card {
  display: flex;
  align-items: center;
  gap: 13px;
  min-width: 0;
  padding: 17px;
  border: 1px solid #e2e8f0;
  border-radius: 11px;
  background: white;
  transition:
    transform 0.25s ease,
    border-color 0.25s ease,
    box-shadow 0.25s ease;
}

.other-winner-card:hover {
  transform: translateY(-3px);
  border-color: #93c5fd;
  box-shadow: 0 8px 18px rgba(15, 23, 42, 0.06);
}

/* NOMOR PERINGKAT */

.other-winner-rank {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-direction: column;
  gap: 3px;
  width: 43px;
  height: 48px;
  flex-shrink: 0;
  border-radius: 9px;
  background: #eff6ff;
  color: #2563eb;
}

.other-winner-rank strong {
  font-size: 12px;
}

/* NAMA PESERTA */

.other-winner-info {
  display: flex;
  flex-direction: column;
  gap: 5px;
  min-width: 0;
  flex: 1;
}

.other-winner-info strong {
  overflow: hidden;
  color: #1e293b;
  font-size: 14px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.other-winner-info span {
  color: #64748b;
  font-size: 11px;
}

/* NILAI PREFERENSI */

.other-winner-score {
  display: flex;
  flex-direction: column;
  gap: 5px;
  align-items: flex-end;
  flex-shrink: 0;
}

.other-winner-score span {
  color: #94a3b8;
  font-size: 10px;
}

.other-winner-score strong {
  color: #1d4ed8;
  font-size: 17px;
  font-variant-numeric: tabular-nums;
}

/* =====================================
   TABEL RANKING
===================================== */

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

/* BADGE PERINGKAT */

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

/* NILAI PREFERENSI */

.preference-cell {
  color: #1d4ed8 !important;
  font-weight: 700;
}

/* STATUS PESERTA */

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

/* =====================================
   LOADING, ERROR, DAN EMPTY STATE
===================================== */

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

/* =====================================
   RESPONSIVE TABLET
===================================== */

@media (max-width: 900px) {
  .other-winners-grid {
    grid-template-columns: 1fr;
  }
}

/* =====================================
   RESPONSIVE MOBILE
===================================== */

@media (max-width: 768px) {
  .ranking-page {
    padding: 16px;
  }

  .page-header {
    align-items: flex-start;
    flex-direction: column;
  }

  .winner-section {
    padding: 17px;
  }

  .podium-container {
    gap: 9px;
  }

  .podium-participant {
    min-height: 195px;
    padding: 16px 7px;
  }

  .podium-rank-1 .podium-participant {
    min-height: 220px;
  }

  .podium-participant h3 {
    font-size: 14px;
  }

  .podium-score strong {
    font-size: 19px;
  }

  .podium-base strong {
    font-size: 27px;
  }

  .podium-base span {
    font-size: 8px;
  }

  .other-winner-card {
    padding: 12px;
    gap: 9px;
  }

  .other-winner-score strong {
    font-size: 14px;
  }

  .content-card {
    padding: 16px;
  }

  .card-header {
    align-items: flex-start;
    flex-direction: column;
  }
}

/* =====================================
   RESPONSIVE MOBILE KECIL
===================================== */

@media (max-width: 520px) {
  .podium-container {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 6px;
  }

  .podium-participant {
    min-height: 180px;
    padding: 13px 5px;
  }

  .podium-rank-1 .podium-participant {
    min-height: 205px;
  }

  .podium-participant h3 {
    font-size: 12px;
  }

  .podium-code {
    font-size: 10px;
  }

  .podium-rank-label {
    font-size: 8px;
    letter-spacing: 0.5px;
  }

  .podium-score span {
    font-size: 9px;
  }

  .podium-score strong {
    font-size: 15px;
  }

  .podium-medal {
    width: 36px;
    height: 36px;
  }

  .podium-base {
    gap: 3px;
  }

  .podium-rank-1 .podium-base {
    height: 85px;
  }

  .podium-rank-2 .podium-base {
    height: 65px;
  }

  .podium-rank-3 .podium-base {
    height: 50px;
  }

  .podium-base strong {
    font-size: 23px;
  }

  .podium-base span {
    font-size: 7px;
    letter-spacing: 0;
  }

  .other-winners-grid {
    grid-template-columns: 1fr;
  }
}

/* =====================================
   AKSESIBILITAS ANIMASI
===================================== */

@media (prefers-reduced-motion: reduce) {
  .podium-item,
  .other-winners,
  .podium-crown,
  .sparkle {
    animation: none !important;
  }

  .podium-participant,
  .other-winner-card,
  .refresh-button {
    transition: none;
  }
}
</style>
