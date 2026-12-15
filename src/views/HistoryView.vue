
<script setup>
import { ref, computed, onMounted } from "vue";
import {
  History,
  Users,
  CalendarDays,
  Eye,
  X,
  Trophy,
  RefreshCw,
  FileText,
  Trash2,
  Download,
} from "lucide-vue-next";

import { useCalculationHistory } from "../composables/useCalculationHistory";
import Swal from "sweetalert2";
import html2pdf from "html2pdf.js";

const {
  histories,
  historyDetails,
  loading,
  saving,
  error,
  fetchHistory,
  fetchHistoryDetails,
  deleteHistory,
} = useCalculationHistory();

const selectedHistory = ref(null);
const showDetail = ref(false);
const detailLoading = ref(false);
const downloadingPdf = ref(false);

// Statistik riwayat
const totalHistories = computed(() => histories.value.length);

const totalBatches = computed(() => {
  return new Set(histories.value.map((item) => item.batch_id)).size;
});

const totalParticipants = computed(() => {
  return histories.value.reduce(
    (total, item) => total + Number(item.total_participants || 0),
    0,
  );
});

// Format tanggal
function formatDate(date) {
  if (!date) return "-";

  return new Date(date).toLocaleString("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

// Format angka
function formatNumber(value) {
  const number = Number(value);

  return Number.isFinite(number) ? number.toFixed(4) : "-";
}

// Membuka detail riwayat
async function openDetail(history) {
  selectedHistory.value = history;
  showDetail.value = true;
  detailLoading.value = true;

  try {
    const success = await fetchHistoryDetails(history.id);

    if (!success) {
      showDetail.value = false;
      selectedHistory.value = null;
    }
  } finally {
    detailLoading.value = false;
  }
}

// Menutup detail
function closeDetail() {
  showDetail.value = false;
  selectedHistory.value = null;
  historyDetails.value = [];
}

// Menghapus riwayat dengan konfirmasi
async function handleDeleteHistory(history) {
  if (saving.value) return;

  const result = await Swal.fire({
    title: "Hapus Riwayat Perhitungan?",
    html: `
      <p>Riwayat periode <strong>${history.batch_name}</strong>
      akan dihapus secara permanen.</p>
      <p>Seluruh detail perhitungan juga akan ikut dihapus.</p>
      <p><strong>Tindakan ini tidak dapat dibatalkan.</strong></p>
    `,
    icon: "warning",
    showCancelButton: true,
    confirmButtonText: "Ya, Hapus",
    cancelButtonText: "Batal",
    reverseButtons: true,
    confirmButtonColor: "#dc2626",
    cancelButtonColor: "#64748b",
  });

  if (!result.isConfirmed) return;

  const response = await deleteHistory(history.id);

  if (response.success) {
    if (selectedHistory.value?.id === history.id) {
      closeDetail();
    }

    await Swal.fire({
      icon: "success",
      title: "Berhasil!",
      text: response.message,
      timer: 1800,
      showConfirmButton: false,
    });
  } else {
    await Swal.fire({
      icon: "error",
      title: "Gagal Menghapus!",
      text: response.message,
      confirmButtonText: "Tutup",
    });
  }
}

// Download PDF otomatis dari detail riwayat
async function downloadHistoryPDF() {
  if (downloadingPdf.value || detailLoading.value || !selectedHistory.value) {
    return;
  }

  const originalModal = document.querySelector(".detail-modal");

  if (!originalModal) {
    await Swal.fire({
      icon: "error",
      title: "Gagal Membuat PDF",
      text: "Detail riwayat tidak ditemukan.",
    });
    return;
  }

  downloadingPdf.value = true;

  let cloneContainer = null;

  try {
    // Salin hanya popup detail, bukan seluruh halaman aplikasi
    const clone = originalModal.cloneNode(true);

    // Hilangkan tombol-tombol dari dokumen PDF
    clone.querySelector(".modal-header-actions")?.remove();
    clone.querySelector(".modal-footer")?.remove();
    clone.querySelectorAll(".close-button, .print-button").forEach((el) => {
      el.remove();
    });

    // Atur ukuran dan orientasi konten
    clone.style.width = "1100px";
    clone.style.maxWidth = "none";
    clone.style.maxHeight = "none";
    clone.style.height = "auto";
    clone.style.overflow = "visible";
    clone.style.position = "relative";
    clone.style.top = "auto";
    clone.style.left = "auto";
    clone.style.margin = "0";
    clone.style.padding = "24px";
    clone.style.borderRadius = "0";
    clone.style.boxShadow = "none";
    clone.style.background = "#ffffff";
    clone.style.transform = "none";

    // Pastikan tabel tidak terpotong
    clone.querySelectorAll(".table-wrapper").forEach((el) => {
      el.style.overflow = "visible";
      el.style.width = "100%";
    });

    clone.querySelectorAll(
      ".detail-table, .ahp-matrix-table, .topsis-matrix-table",
    ).forEach((el) => {
      el.style.width = "100%";
      el.style.minWidth = "0";
      el.style.whiteSpace = "normal";
      el.style.tableLayout = "auto";
    });

    // Pertahankan warna teks saat konversi PDF
    clone.querySelectorAll("th, td, p, span, strong, h2, h3, h4").forEach((el) => {
      el.style.webkitPrintColorAdjust = "exact";
      el.style.printColorAdjust = "exact";
    });

    // Tambahkan CSS khusus untuk hasil PDF
    const pdfStyle = document.createElement("style");

    pdfStyle.textContent = `
  * {
    box-sizing: border-box;
  }

  .detail-modal {
    font-family: Arial, sans-serif;
    font-size: 9px !important;
    color: #1e293b;
  }

  .modal-header h2 {
    font-size: 15px !important;
  }

  .modal-header p {
    font-size: 8px !important;
  }

  .detail-section {
    margin-top: 16px;
  }

  .detail-section h3 {
    font-size: 11px !important;
  }

  .detail-section h4 {
    font-size: 9px !important;
  }

  .detail-section p,
  .section-description {
    font-size: 8px !important;
  }

  .detail-info span,
  .consistency-item span {
    font-size: 8px !important;
  }

  .detail-info strong,
  .consistency-item strong {
    font-size: 9px !important;
  }

  .detail-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 7px !important;
    white-space: normal;
  }

  .detail-table th,
  .detail-table td {
    padding: 4px 3px !important;
    border: 1px solid #e2e8f0;
    font-size: 7px !important;
    overflow-wrap: anywhere;
  }

  .ahp-matrix-table,
  .topsis-matrix-table {
    min-width: 0 !important;
    width: 100% !important;
    font-size: 6px !important;
  }

  .ahp-matrix-table th,
  .ahp-matrix-table td,
  .topsis-matrix-table th,
  .topsis-matrix-table td {
    padding: 3px 2px !important;
    font-size: 6px !important;
  }

  .topsis-stage {
    margin-top: 14px;
  }

  .rank-badge {
    min-width: 20px;
    height: 20px;
    font-size: 7px;
  }

  .weight-cell,
  .preference-cell {
    font-size: 7px !important;
  }

  tr {
    break-inside: avoid;
  }

  h2, h3, h4 {
    break-after: avoid;
  }

  .detail-info,
  .consistency-item,
  .matrix-container {
    break-inside: avoid;
  }
`;

    clone.prepend(pdfStyle);

    // Tempat sementara untuk proses konversi
    cloneContainer = document.createElement("div");

    cloneContainer.style.position = "fixed";
    cloneContainer.style.left = "-20000px";
    cloneContainer.style.top = "0";
    cloneContainer.style.width = "1150px";
    cloneContainer.style.background = "#ffffff";
    cloneContainer.style.zIndex = "-1";

    cloneContainer.appendChild(clone);
    document.body.appendChild(cloneContainer);

    // Buat nama file otomatis
    const batchName = selectedHistory.value.batch_name || "Diklat";

    const safeBatchName = batchName
      .replace(/[\\/:*?"<>|]/g, "_")
      .replace(/\s+/g, "_");

    const calculationDate = selectedHistory.value.calculated_at
      ? new Date(selectedHistory.value.calculated_at)
          .toISOString()
          .slice(0, 10)
      : new Date().toISOString().slice(0, 10);

    const filename =
      `Riwayat_Perhitungan_${safeBatchName}_${calculationDate}.pdf`;

    // Konversi dan unduh PDF
    await html2pdf()
      .set({
        margin: [8, 8, 8, 8],
        filename,
        image: {
          type: "jpeg",
          quality: 0.98,
        },
        html2canvas: {
          scale: 1.5,
          useCORS: true,
          backgroundColor: "#ffffff",
          scrollX: 0,
          scrollY: 0,
          windowWidth: 1150,
        },
        jsPDF: {
          unit: "mm",
          format: "a4",
          orientation: "landscape",
          compress: true,
        },
        pagebreak: {
          mode: ["css", "legacy"],
          avoid: ["tr", "h3", "h4"],
        },
      })
      .from(clone)
      .save();

    await Swal.fire({
      icon: "success",
      title: "PDF Berhasil Diunduh",
      text: filename,
      timer: 1800,
      showConfirmButton: false,
    });
  } catch (err) {
    console.error("Gagal mengunduh PDF:", err);

    await Swal.fire({
      icon: "error",
      title: "Gagal Membuat PDF",
      text: err?.message || "Terjadi kesalahan saat membuat dokumen PDF.",
      confirmButtonText: "Tutup",
    });
  } finally {
    // Bersihkan elemen sementara
    if (cloneContainer?.parentNode) {
      cloneContainer.parentNode.removeChild(cloneContainer);
    }

    downloadingPdf.value = false;
  }
}

// Memuat riwayat
onMounted(() => {
  fetchHistory();
});
</script>


<template>
  <div class="history-page">

    <!-- Header -->
    <div class="page-header">
      <div>
        <h1>Riwayat Perhitungan</h1>
        <p>Riwayat mencakup seluruh periode diklat dan semua versi perhitungan yang telah disimpan.</p>
      </div>

      <button
        class="refresh-button"
        @click="fetchHistory"
        :disabled="loading"
      >
        <RefreshCw :size="16" />
        {{ loading ? "Memuat..." : "Muat Ulang" }}
      </button>
    </div>

    <!-- Statistik -->
    <div class="summary-grid">

      <div class="summary-card">
        <div class="summary-icon blue">
          <History :size="21" />
        </div>

        <div>
          <span>Total Riwayat</span>
          <strong>{{ totalHistories }}</strong>
          <small>Seluruh perhitungan tersimpan</small>
        </div>
      </div>

      <div class="summary-card">
        <div class="summary-icon purple">
          <CalendarDays :size="21" />
        </div>

        <div>
          <span>Total Periode</span>
          <strong>{{ totalBatches }}</strong>
          <small>Periode pelatihan yang dihitung</small>
        </div>
      </div>

      <div class="summary-card">
        <div class="summary-icon green">
          <Users :size="21" />
        </div>

        <div>
          <span>Total Peserta Dihitung</span>
          <strong>{{ totalParticipants }}</strong>
          <small>Akumulasi seluruh riwayat</small>
        </div>
      </div>

    </div>

    <!-- Daftar Riwayat -->
    <div class="content-card">

      <div class="card-header">
        <div>
          <h2>Daftar Riwayat Perhitungan</h2>
          <p>
            Pilih salah satu riwayat untuk melihat detail hasil perhitungan.
          </p>
        </div>

        <span class="total-badge">
          {{ totalHistories }} Riwayat
        </span>
      </div>

      <!-- Loading -->
      <div v-if="loading" class="state-message">
        <RefreshCw :size="20" class="loading-icon" />
        <span>Memuat riwayat perhitungan...</span>
      </div>

      <!-- Error -->
      <div v-else-if="error" class="state-message error-message">
        {{ error }}
      </div>

      <!-- Data kosong -->
      <div
        v-else-if="histories.length === 0"
        class="empty-state"
      >
        <div class="empty-icon">
          <FileText :size="32" />
        </div>

        <h3>Belum Ada Riwayat Perhitungan</h3>

        <p>
          Hasil perhitungan yang disimpan melalui halaman TOPSIS
          akan muncul di sini.
        </p>
      </div>

      <!-- Tabel -->
      <div v-else class="table-wrapper">

        <table class="history-table">
          <thead>
            <tr>
              <th>No.</th>
              <th>Tanggal Perhitungan</th>
              <th>Periode Pelatihan</th>
              <th>Metode</th>
              <th>Jumlah Peserta</th>
              <th>Nilai CR</th>
              <th>Aksi</th>
            </tr>
          </thead>

          <tbody>
            <tr
              v-for="(history, index) in histories"
              :key="history.id"
            >
              <td>{{ index + 1 }}</td>

              <td class="date-cell">
                {{ formatDate(history.calculated_at) }}
              </td>

              <td class="batch-cell">
                {{ history.batch_name }}
              </td>

              <td>
                <span class="method-badge">
                  {{ history.method }}
                </span>
              </td>

              <td>
                {{ history.total_participants }} Peserta
              </td>

              <td>
                <span class="cr-value">
                  {{ formatNumber(history.consistency_ratio) }}
                </span>
              </td>

              <td>
                <div class="action-buttons">
                    <button
                    class="detail-button"
                    @click="openDetail(history)"
                    >
                    <Eye :size="15" />
                    Detail
                    </button>

                    <button
                    class="delete-button"
                    @click="handleDeleteHistory(history)"
                    :disabled="saving"
                    >
                    <Trash2 :size="15" />
                    Hapus
                    </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>

      </div>
    </div>

    <!-- Modal Detail -->
    <div
      v-if="showDetail"
      class="modal-overlay"
      @click.self="closeDetail"
    >
      <div class="detail-modal">

        <div class="modal-header">
            <div>
                <h2>Detail Riwayat Perhitungan</h2>
                <p>
                Informasi lengkap hasil perhitungan AHP-TOPSIS.
                </p>
            </div>

            <div class="modal-header-actions">
                <button
                    class="print-button"
                    @click="downloadHistoryPDF"
                    :disabled="detailLoading || downloadingPdf || !selectedHistory"
                    >
                    <Download :size="16" />
                    {{ downloadingPdf ? "Membuat PDF..." : "Download PDF" }}
                </button>

                <button
                class="close-button"
                @click="closeDetail"
                >
                <X :size="20" />
                </button>
            </div>
        </div>

        <div v-if="detailLoading" class="state-message">
          Memuat detail perhitungan...
        </div>

        <template v-else-if="selectedHistory">

          <!-- Informasi Umum -->
          <div class="detail-section">
            <h3>Informasi Perhitungan</h3>

            <div class="detail-info-grid">

              <div class="detail-info">
                <span>Periode Pelatihan</span>
                <strong>{{ selectedHistory.batch_name }}</strong>
              </div>

              <div class="detail-info">
                <span>Metode</span>
                <strong>{{ selectedHistory.method }}</strong>
              </div>

              <div class="detail-info">
                <span>Tanggal Perhitungan</span>
                <strong>
                  {{ formatDate(selectedHistory.calculated_at) }}
                </strong>
              </div>

              <div class="detail-info">
                <span>Total Peserta</span>
                <strong>
                  {{ selectedHistory.total_participants }} Peserta
                </strong>
              </div>

            </div>
          </div>

          <!-- Konsistensi AHP -->
          <div class="detail-section">
            <h3>Hasil Konsistensi AHP</h3>

            <div class="consistency-grid">

              <div class="consistency-item">
                <span>Lambda Max</span>
                <strong>
                  {{ formatNumber(selectedHistory.lambda_max) }}
                </strong>
              </div>

              <div class="consistency-item">
                <span>Consistency Index (CI)</span>
                <strong>
                  {{ formatNumber(selectedHistory.consistency_index) }}
                </strong>
              </div>

              <div class="consistency-item">
                <span>Random Index (RI)</span>
                <strong>
                  {{ formatNumber(selectedHistory.random_index) }}
                </strong>
              </div>

              <div class="consistency-item">
                <span>Consistency Ratio (CR)</span>
                <strong>
                  {{ formatNumber(selectedHistory.consistency_ratio) }}
                </strong>
              </div>

            </div>
          </div>

          <!-- Bobot Kriteria -->
          <div class="detail-section">
            <h3>Bobot Prioritas Kriteria AHP</h3>

            <div class="table-wrapper">
              <table class="detail-table">
                <thead>
                  <tr>
                    <th>No.</th>
                    <th>Kode</th>
                    <th>Nama Kriteria</th>
                    <th>Atribut</th>
                    <th>Bobot</th>
                  </tr>
                </thead>

                <tbody>
                  <tr
                    v-for="(criterion, index) in selectedHistory.criteria_snapshot || []"
                    :key="criterion.code"
                  >
                    <td>{{ index + 1 }}</td>
                    <td>{{ criterion.code }}</td>
                    <td>{{ criterion.name }}</td>
                    <td>{{ criterion.attribute }}</td>
                    <td class="weight-cell">
                      {{ formatNumber(criterion.weight) }}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>


        
            <!-- Snapshot Matriks Perbandingan AHP -->
            <div class="detail-section">
            <div class="detail-section-header">
                <div>
                <h3>Matriks Perbandingan AHP</h3>
                <p>
                    Nilai perbandingan antar-kriteria yang digunakan
                    pada saat perhitungan disimpan.
                </p>
                </div>
            </div>

            <div
                v-if="
                selectedHistory.ahp_matrix_snapshot &&
                selectedHistory.ahp_matrix_snapshot.criteria?.length &&
                selectedHistory.ahp_matrix_snapshot.values?.length
                "
                class="matrix-container"
            >
                <div class="table-wrapper">
                <table class="detail-table ahp-matrix-table">
                    <thead>
                    <tr>
                        <th class="matrix-corner">Kriteria</th>
                        <th
                        v-for="criterion in selectedHistory.ahp_matrix_snapshot.criteria"
                        :key="criterion.id"
                        >
                        {{ criterion.code }}
                        </th>
                    </tr>
                    </thead>

                    <tbody>
                    <tr
                        v-for="(row, rowIndex) in selectedHistory.ahp_matrix_snapshot.values"
                        :key="selectedHistory.ahp_matrix_snapshot.criteria[rowIndex]?.id"
                    >
                        <th class="matrix-row-header">
                        {{ selectedHistory.ahp_matrix_snapshot.criteria[rowIndex]?.code }}
                        </th>

                        <td
                        v-for="(value, columnIndex) in row"
                        :key="columnIndex"
                        :class="{
                            'diagonal-cell': rowIndex === columnIndex
                        }"
                        >
                        {{ formatNumber(value) }}
                        </td>
                    </tr>
                    </tbody>
                </table>
                </div>

                <div class="matrix-caption">
                <span>
                    <span class="diagonal-indicator"></span>
                    Nilai diagonal = 1
                </span>
                <span>Ordo matriks: 8 × 8</span>
                </div>
            </div>

            <div v-else class="empty-state">
                Snapshot matriks AHP tidak tersedia untuk riwayat perhitungan ini.
                Riwayat mungkin disimpan sebelum fitur snapshot matriks ditambahkan.
            </div>
            </div>


            <!-- Tahapan Perhitungan TOPSIS -->
            <div class="detail-section">
            <div class="detail-section-header">
                <div>
                <h3>Tahapan Perhitungan TOPSIS</h3>
                <p>
                    Snapshot tahapan perhitungan TOPSIS yang digunakan ketika
                    riwayat ini disimpan.
                </p>
                </div>
            </div>

            <template v-if="selectedHistory.topsis_snapshot">
                <!-- 1. Penyebut Normalisasi -->
                <div class="topsis-stage">
                <h4>1. Nilai Penyebut Normalisasi</h4>
                <p class="section-description">
                    Akar dari jumlah kuadrat nilai setiap kriteria.
                </p>

                <div class="table-wrapper">
                    <table class="detail-table">
                    <thead>
                        <tr>
                        <th>Kode</th>
                        <th>Nama Kriteria</th>
                        <th>Penyebut Normalisasi</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr
                        v-for="(criterion, index) in selectedHistory.topsis_snapshot.criteria || []"
                        :key="criterion.id"
                        >
                        <td>{{ criterion.code }}</td>
                        <td>{{ criterion.name }}</td>
                        <td class="weight-cell">
                            {{
                            formatNumber(
                                selectedHistory.topsis_snapshot.normalization_denominators?.[index]
                            )
                            }}
                        </td>
                        </tr>
                    </tbody>
                    </table>
                </div>
                </div>

                <!-- 2. Matriks Normalisasi -->
                <div class="topsis-stage">
                <h4>2. Matriks Normalisasi (R)</h4>
                <p class="section-description">
                    Hasil normalisasi matriks keputusan menggunakan nilai penyebut
                    setiap kriteria.
                </p>

                <div
                    v-if="selectedHistory.topsis_snapshot.normalized_matrix?.length"
                    class="table-wrapper"
                >
                    <table class="detail-table topsis-matrix-table">
                    <thead>
                        <tr>
                        <th>Kode Peserta</th>
                        <th>Nama Peserta</th>
                        <th
                            v-for="criterion in selectedHistory.topsis_snapshot.criteria || []"
                            :key="criterion.id"
                        >
                            {{ criterion.code }}
                        </th>
                        </tr>
                    </thead>

                    <tbody>
                        <tr
                        v-for="participant in selectedHistory.topsis_snapshot.normalized_matrix"
                        :key="participant.participantId"
                        >
                        <td>{{ participant.code }}</td>
                        <td>{{ participant.name }}</td>
                        <td
                            v-for="(score, index) in participant.scores"
                            :key="index"
                        >
                            {{ formatNumber(score) }}
                        </td>
                        </tr>
                    </tbody>
                    </table>
                </div>

                <div v-else class="empty-state">
                    Matriks normalisasi tidak tersedia.
                </div>
                </div>

                <!-- 3. Matriks Normalisasi Terbobot -->
                <div class="topsis-stage">
                <h4>3. Matriks Normalisasi Terbobot (Y)</h4>
                <p class="section-description">
                    Matriks normalisasi yang dikalikan dengan bobot prioritas
                    masing-masing kriteria.
                </p>

                <div
                    v-if="selectedHistory.topsis_snapshot.weighted_normalized_matrix?.length"
                    class="table-wrapper"
                >
                    <table class="detail-table topsis-matrix-table">
                    <thead>
                        <tr>
                        <th>Kode Peserta</th>
                        <th>Nama Peserta</th>
                        <th
                            v-for="criterion in selectedHistory.topsis_snapshot.criteria || []"
                            :key="criterion.id"
                        >
                            {{ criterion.code }}
                        </th>
                        </tr>
                    </thead>

                    <tbody>
                        <tr
                        v-for="participant in selectedHistory.topsis_snapshot.weighted_normalized_matrix"
                        :key="participant.participantId"
                        >
                        <td>{{ participant.code }}</td>
                        <td>{{ participant.name }}</td>
                        <td
                            v-for="(score, index) in participant.scores"
                            :key="index"
                        >
                            {{ formatNumber(score) }}
                        </td>
                        </tr>
                    </tbody>
                    </table>
                </div>

                <div v-else class="empty-state">
                    Matriks normalisasi terbobot tidak tersedia.
                </div>
                </div>

                <!-- 4. Solusi Ideal -->
                <div class="topsis-stage">
                <h4>4. Solusi Ideal Positif (A+) dan Negatif (A-)</h4>
                <p class="section-description">
                    Nilai maksimum atau minimum dari setiap kriteria berdasarkan
                    atribut benefit dan cost.
                </p>

                <div class="table-wrapper">
                    <table class="detail-table">
                    <thead>
                        <tr>
                        <th>Kode</th>
                        <th>Nama Kriteria</th>
                        <th>Atribut</th>
                        <th>Ideal Positif (A+)</th>
                        <th>Ideal Negatif (A-)</th>
                        </tr>
                    </thead>

                    <tbody>
                        <tr
                        v-for="(criterion, index) in selectedHistory.topsis_snapshot.criteria || []"
                        :key="criterion.id"
                        >
                        <td>{{ criterion.code }}</td>
                        <td>{{ criterion.name }}</td>
                        <td>{{ criterion.attribute }}</td>
                        <td class="weight-cell">
                            {{
                            formatNumber(
                                selectedHistory.topsis_snapshot.ideal_positive?.[index]
                            )
                            }}
                        </td>
                        <td class="preference-cell">
                            {{
                            formatNumber(
                                selectedHistory.topsis_snapshot.ideal_negative?.[index]
                            )
                            }}
                        </td>
                        </tr>
                    </tbody>
                    </table>
                </div>
                </div>

            </template>

            <div v-else class="empty-state">
                <div class="empty-icon">
                <FileText :size="28" />
                </div>
                <h3>Snapshot TOPSIS Tidak Tersedia</h3>
                <p>
                Riwayat ini dibuat sebelum fitur penyimpanan tahapan TOPSIS
                ditambahkan.
                </p>
            </div>
            </div>




          <!-- Ranking TOPSIS -->
          <div class="detail-section">
            <div class="ranking-title">
              <div>
                <h3>Hasil Perankingan TOPSIS</h3>
                <p>
                  Hasil akhir penilaian peserta berdasarkan nilai preferensi.
                </p>
              </div>

              <Trophy :size="23" />
            </div>

            <div class="table-wrapper">
              <table class="detail-table">
                <thead>
                  <tr>
                    <th>Peringkat</th>
                    <th>Kode Peserta</th>
                    <th>Nama Peserta</th>
                    <th>D+</th>
                    <th>D-</th>
                    <th>Nilai Preferensi</th>
                  </tr>
                </thead>

                <tbody>
                  <tr
                    v-for="participant in historyDetails"
                    :key="participant.id"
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

                    <td>{{ participant.participant_code }}</td>

                    <td>{{ participant.participant_name }}</td>

                    <td>
                      {{ formatNumber(participant.positive_distance) }}
                    </td>

                    <td>
                      {{ formatNumber(participant.negative_distance) }}
                    </td>

                    <td class="preference-cell">
                      {{ formatNumber(participant.preference_value) }}
                    </td>
                  </tr>

                  <tr v-if="historyDetails.length === 0">
                    <td colspan="6" class="empty-table">
                      Belum ada detail peserta.
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <!-- Nilai Keputusan Peserta -->
          <div class="detail-section">
            <h3>Snapshot Nilai Keputusan Peserta</h3>
            <p class="section-description">
              Nilai penilaian yang digunakan dalam perhitungan ini.
            </p>

            <div class="table-wrapper">
              <table class="detail-table">
                <thead>
                  <tr>
                    <th>Kode Peserta</th>
                    <th>Nama Peserta</th>

                    <th
                      v-for="criterion in selectedHistory.criteria_snapshot || []"
                      :key="criterion.code"
                    >
                      {{ criterion.code }}
                    </th>
                  </tr>
                </thead>

                <tbody>
                  <tr
                    v-for="participant in historyDetails"
                    :key="participant.id"
                  >
                    <td>{{ participant.participant_code }}</td>
                    <td>{{ participant.participant_name }}</td>

                    <td
                      v-for="criterion in selectedHistory.criteria_snapshot || []"
                      :key="criterion.code"
                    >
                      {{
                        participant.decision_scores?.find(
                          (score) => score.code === criterion.code
                        )?.score ?? "-"
                      }}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

        </template>

        <div class="modal-footer">
          <button class="close-footer-button" @click="closeDetail">
            Tutup
          </button>
        </div>

      </div>
    </div>

  </div>
</template>

<style scoped>
.history-page {
  padding: 24px;
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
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
  color: #4491fd;
  font-size: 14px;
}

.refresh-button,
.detail-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 10px 15px;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  background: white;
  color: #334155;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}

.refresh-button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.summary-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
}

.summary-card {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 20px;
  background: white;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
}

.summary-icon {
  width: 46px;
  height: 46px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 9px;
  flex-shrink: 0;
}

.summary-icon.blue {
  background: #eff6ff;
  color: #2563eb;
}

.summary-icon.purple {
  background: #f5f3ff;
  color: #7c3aed;
}

.summary-icon.green {
  background: #f0fdf4;
  color: #16a34a;
}

.summary-card span,
.summary-card small {
  display: block;
  color: #64748b;
  font-size: 12px;
}

.summary-card strong {
  display: block;
  margin: 5px 0;
  color: #1e293b;
  font-size: 25px;
}

.content-card {
  padding: 20px;
  background: white;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  margin-bottom: 20px;
}

.card-header h2,
.detail-section h3 {
  margin: 0 0 7px;
  color: #1e293b;
  font-size: 17px;
  font-weight: 600;
}

.total-badge,
.method-badge {
  display: inline-flex;
  padding: 6px 10px;
  border-radius: 6px;
  background: #eff6ff;
  color: #1d4ed8;
  font-size: 12px;
  font-weight: 600;
}

.table-wrapper {
  width: 100%;
  overflow-x: auto;
}

.history-table,
.detail-table {
  width: 100%;
  border-collapse: collapse;
  white-space: nowrap;
  font-size: 13px;
}

.history-table th,
.history-table td,
.detail-table th,
.detail-table td {
  padding: 13px 14px;
  border-bottom: 1px solid #e2e8f0;
  text-align: left;
}

.history-table th,
.detail-table th {
  background: #f8fafc;
  color: #475569;
  font-weight: 600;
}

.history-table td,
.detail-table td {
  color: #334155;
}

.history-table tbody tr:hover,
.detail-table tbody tr:hover {
  background: #f8fafc;
}

.date-cell {
  min-width: 155px;
}

.batch-cell {
  font-weight: 600;
}

.cr-value,
.weight-cell {
  color: #15803d !important;
  font-weight: 700;
}

.detail-button {
  padding: 8px 12px;
  color: #2563eb;
  border-color: #bfdbfe;
}

.detail-button:hover {
  background: #eff6ff;
}

.state-message,
.empty-state {
  padding: 35px 20px;
  text-align: center;
  color: #64748b;
}

.error-message {
  color: #dc2626;
}

.empty-icon {
  display: flex;
  justify-content: center;
  color: #94a3b8;
  margin-bottom: 12px;
}

.empty-state h3 {
  color: #334155;
  font-size: 16px;
}

.empty-state p {
  color: #64748b;
  font-size: 13px;
}

.loading-icon {
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

/* Modal */
.modal-overlay {
  position: fixed;
  inset: 0;
  z-index: 1000;
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 20px;
  background: rgba(15, 23, 42, 0.55);
}

.detail-modal {
  width: 100%;
  max-width: 1050px;
  max-height: 90vh;
  overflow-y: auto;
  padding: 24px;
  background: white;
  border-radius: 12px;
  box-shadow: 0 20px 50px rgba(0, 0, 0, 0.15);
}

.modal-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  padding-bottom: 20px;
  border-bottom: 1px solid #e2e8f0;
}

.modal-header h2 {
  margin: 0 0 7px;
  font-size: 19px;
  color: #1e293b;
}

.modal-header p {
  margin: 0;
  color: #64748b;
  font-size: 13px;
}

.close-button {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border: none;
  border-radius: 7px;
  background: #f1f5f9;
  color: #475569;
  cursor: pointer;
}

.detail-section {
  margin-top: 24px;
}


.detail-section-header {
  margin-bottom: 16px;
}

.detail-section-header h3 {
  margin: 0 0 6px;
  color: #1e293b;
  font-size: 16px;
  font-weight: 600;
}

.detail-section-header p {
  margin: 0;
  color: #64748b;
  font-size: 13px;
  line-height: 1.6;
}


/* Matriks Perbandingan AHP */
.matrix-container {
  padding: 16px;
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
}

.ahp-matrix-table {
  width: 100%;
  min-width: 680px;
  border-collapse: separate;
  border-spacing: 0;
  font-size: 12px;
  white-space: nowrap;
}

.ahp-matrix-table th,
.ahp-matrix-table td {
  min-width: 72px;
  padding: 12px 10px;
  border-right: 1px solid #e2e8f0;
  border-bottom: 1px solid #e2e8f0;
  text-align: center;
}

.ahp-matrix-table thead th {
  background: #f1f5f9;
  color: #334155;
  font-weight: 700;
  border-top: 1px solid #e2e8f0;
}

.ahp-matrix-table th:first-child,
.ahp-matrix-table td:first-child {
  border-left: 1px solid #e2e8f0;
}

.ahp-matrix-table .matrix-corner {
  min-width: 100px;
  text-align: left;
  padding-left: 14px;
  background: #eaf0f8;
}

.ahp-matrix-table .matrix-row-header {
  background: #f8fafc;
  color: #334155;
  font-weight: 700;
  text-align: left;
  padding-left: 14px;
}

.ahp-matrix-table td {
  color: #475569;
  font-variant-numeric: tabular-nums;
}

.ahp-matrix-table tbody tr:hover td {
  background: #f8fafc;
}

.ahp-matrix-table td.diagonal-cell {
  background: #eff6ff;
  color: #1d4ed8;
  font-weight: 700;
}

.ahp-matrix-table tbody tr:hover td.diagonal-cell {
  background: #dbeafe;
}

.matrix-caption {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  margin-top: 14px;
  padding-top: 12px;
  border-top: 1px solid #e2e8f0;
  color: #64748b;
  font-size: 11px;
}

.matrix-caption span {
  display: inline-flex;
  align-items: center;
  gap: 7px;
}

.diagonal-indicator {
  width: 10px;
  height: 10px;
  border-radius: 3px;
  background: #dbeafe;
  border: 1px solid #bfdbfe;
}

@media (max-width: 768px) {
  .matrix-container {
    padding: 10px;
  }

  .matrix-caption {
    align-items: flex-start;
    flex-direction: column;
  }
}


.detail-info-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.detail-info {
  padding: 14px;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
}

.detail-info span,
.consistency-item span {
  display: block;
  margin-bottom: 7px;
  color: #64748b;
  font-size: 12px;
}

.detail-info strong,
.consistency-item strong {
  color: #1e293b;
  font-size: 13px;
}

.consistency-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
}

.consistency-item {
  padding: 14px;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
}

.ranking-title {
  display: flex;
  justify-content: space-between;
  align-items: center;
  color: #d69e36;
}

.ranking-title p,
.section-description {
  margin: 0 0 14px;
  color: #64748b;
  font-size: 13px;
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

.empty-table {
  text-align: center !important;
  color: #94a3b8 !important;
}

.modal-footer {
  display: flex;
  justify-content: flex-end;
  margin-top: 25px;
  padding-top: 18px;
  border-top: 1px solid #e2e8f0;
}

.close-footer-button {
  padding: 10px 20px;
  border: none;
  border-radius: 8px;
  background: var(--primary);
  color: white;
  font-weight: 600;
  cursor: pointer;
}

@media (max-width: 768px) {
  .history-page {
    padding: 16px;
  }

  .page-header {
    align-items: flex-start;
    flex-direction: column;
  }

  .summary-grid {
    grid-template-columns: 1fr;
  }

  .consistency-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .detail-modal {
    padding: 16px;
  }

  .detail-info-grid {
    grid-template-columns: 1fr;
  }
}


/* Tahapan Perhitungan TOPSIS */
.topsis-stage {
  margin-top: 22px;
  padding: 18px;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  background: #ffffff;
}

.topsis-stage h4 {
  margin: 0 0 8px;
  color: #334155;
  font-size: 14px;
  font-weight: 700;
}

.topsis-stage .section-description {
  margin-bottom: 14px;
  line-height: 1.6;
}

.topsis-matrix-table {
  min-width: 750px;
}

.topsis-matrix-table th,
.topsis-matrix-table td {
  text-align: center;
  font-variant-numeric: tabular-nums;
}

.topsis-matrix-table th:first-child,
.topsis-matrix-table td:first-child,
.topsis-matrix-table th:nth-child(2),
.topsis-matrix-table td:nth-child(2) {
  text-align: left;
}

.topsis-stage .empty-state {
  padding: 20px;
  background: #f8fafc;
  border-radius: 8px;
  font-size: 13px;
}

@media (max-width: 768px) {
  .topsis-stage {
    padding: 12px;
  }
}

/* Tombol Aksi Riwayat */
.action-buttons {
  display: flex;
  align-items: center;
  gap: 8px;
}

.delete-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  padding: 8px 12px;
  border: 1px solid #fecaca;
  border-radius: 8px;
  background: white;
  color: #dc2626;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}

.delete-button:hover {
  background: #fef2f2;
}

.delete-button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

/* Tombol Print */
.modal-header-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.print-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 9px 14px;
  border: none;
  border-radius: 8px;
  background: var(--primary);
  color: white;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}

.print-button:hover {
  opacity: 0.9;
}

.print-button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

</style>
