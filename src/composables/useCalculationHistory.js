import { ref } from "vue";
import { supabase } from "../lib/supabase";

export function useCalculationHistory() {
  const histories = ref([]);
  const historyDetails = ref([]);
  const loading = ref(false);
  const saving = ref(false);
  const error = ref("");

  async function fetchHistory() {
    loading.value = true;
    error.value = "";

    try {
      const { data, error: fetchError } = await supabase
        .from("calculation_history")
        .select("*")
        .order("calculated_at", { ascending: false });

      if (fetchError) throw fetchError;

      histories.value = data || [];
      return true;
    } catch (err) {
      error.value = err.message || "Gagal mengambil riwayat perhitungan.";
      console.error("Gagal mengambil riwayat:", err);
      return false;
    } finally {
      loading.value = false;
    }
  }

  async function saveCalculationHistory({
    batch,
    criteria,
    rankings,
    decisionMatrix,
    ahpMatrix,
    priorityWeights,
    lambdaMax,
    consistencyIndex,
    randomIndex,
    consistencyRatio,
    topsisSnapshot,
  }) {
    saving.value = true;
    error.value = "";

    let historyId = null;

    try {
      if (!batch?.id || !batch?.name) {
        throw new Error("Informasi periode pelatihan tidak tersedia.");
      }

      if (!rankings?.length) {
        throw new Error("Belum ada hasil ranking yang dapat disimpan.");
      }

      const n = criteria?.length;

      if (
        n !== 8 ||
        !Array.isArray(priorityWeights) ||
        priorityWeights.length !== n
      ) {
        throw new Error("Data kriteria atau bobot AHP belum lengkap.");
      }

      if (
        !Array.isArray(ahpMatrix) ||
        ahpMatrix.length !== n ||
        ahpMatrix.some(
          (row) =>
            !Array.isArray(row) ||
            row.length !== n ||
            row.some(
              (value) => !Number.isFinite(Number(value)) || Number(value) <= 0,
            ),
        )
      ) {
        throw new Error(
          "Matriks perbandingan AHP belum lengkap atau tidak valid.",
        );
      }

      if (
        priorityWeights.some(
          (weight) => !Number.isFinite(Number(weight)) || Number(weight) <= 0,
        )
      ) {
        throw new Error("Terdapat bobot AHP yang tidak valid.");
      }

      if (
        !Number.isFinite(Number(consistencyRatio)) ||
        Number(consistencyRatio) < 0 ||
        Number(consistencyRatio) > 0.1
      ) {
        throw new Error(
          "Perbandingan AHP belum konsisten. Perbaiki nilai CR sebelum menyimpan hasil.",
        );
      }

      if (
        !topsisSnapshot ||
        !Array.isArray(topsisSnapshot.normalization_denominators) ||
        topsisSnapshot.normalization_denominators.length !== n ||
        !Array.isArray(topsisSnapshot.normalized_matrix) ||
        !Array.isArray(topsisSnapshot.weighted_normalized_matrix) ||
        !Array.isArray(topsisSnapshot.ideal_positive) ||
        !Array.isArray(topsisSnapshot.ideal_negative) ||
        topsisSnapshot.ideal_positive.length !== n ||
        topsisSnapshot.ideal_negative.length !== n
      ) {
        throw new Error("Snapshot tahapan TOPSIS belum lengkap.");
      }

      const isValidNumberArray = (values) =>
        values.every((value) => Number.isFinite(Number(value)));

      if (
        !isValidNumberArray(topsisSnapshot.normalization_denominators) ||
        !isValidNumberArray(topsisSnapshot.ideal_positive) ||
        !isValidNumberArray(topsisSnapshot.ideal_negative)
      ) {
        throw new Error("Terdapat nilai numerik TOPSIS yang tidak valid.");
      }

      const normalizeParticipantMatrix = (matrix) => {
        if (!Array.isArray(matrix)) {
          throw new Error("Matriks TOPSIS tidak valid.");
        }

        return matrix.map((participant) => {
          if (
            !participant.participantId ||
            !Array.isArray(participant.scores) ||
            participant.scores.length !== n ||
            !isValidNumberArray(participant.scores)
          ) {
            throw new Error(
              "Terdapat data peserta pada matriks TOPSIS yang tidak valid.",
            );
          }

          return {
            participantId: participant.participantId,
            code: participant.code,
            name: participant.name,
            scores: participant.scores.map(Number),
          };
        });
      };

      const normalizedMatrixSnapshot = normalizeParticipantMatrix(
        topsisSnapshot.normalized_matrix,
      );

      const weightedMatrixSnapshot = normalizeParticipantMatrix(
        topsisSnapshot.weighted_normalized_matrix,
      );

      const rankingIds = new Set(
        rankings.map((participant) => participant.participantId),
      );

      if (
        rankingIds.size !== rankings.length ||
        normalizedMatrixSnapshot.length !== rankings.length ||
        weightedMatrixSnapshot.length !== rankings.length ||
        normalizedMatrixSnapshot.some(
          (participant) => !rankingIds.has(participant.participantId),
        ) ||
        weightedMatrixSnapshot.some(
          (participant) => !rankingIds.has(participant.participantId),
        )
      ) {
        throw new Error(
          "Data peserta pada snapshot TOPSIS tidak sesuai dengan hasil ranking.",
        );
      }

      const criteriaSnapshot = criteria.map((criterion, index) => ({
        id: criterion.id,
        code: criterion.code,
        name: criterion.name,
        attribute: criterion.attribute,
        sort_order: criterion.sort_order,
        weight: Number(priorityWeights[index]),
      }));

      const ahpMatrixSnapshot = {
        criteria: criteria.map((criterion) => ({
          id: criterion.id,
          code: criterion.code,
          name: criterion.name,
        })),
        values: ahpMatrix.map((row) => row.map(Number)),
      };

      const topsisSnapshotData = {
        criteria: criteria.map((criterion) => ({
          id: criterion.id,
          code: criterion.code,
          name: criterion.name,
          attribute: criterion.attribute,
        })),

        normalization_denominators:
          topsisSnapshot.normalization_denominators.map(Number),

        normalized_matrix: normalizedMatrixSnapshot,

        weighted_normalized_matrix: weightedMatrixSnapshot,

        ideal_positive: topsisSnapshot.ideal_positive.map(Number),

        ideal_negative: topsisSnapshot.ideal_negative.map(Number),
      };

      const details = rankings.map((participant) => {
        const originalParticipant = decisionMatrix.find(
          (item) => item.participantId === participant.participantId,
        );

        if (
          !originalParticipant ||
          !Array.isArray(originalParticipant.scores) ||
          originalParticipant.scores.length !== n
        ) {
          throw new Error(
            `Data penilaian peserta ${participant.code} tidak ditemukan atau tidak lengkap.`,
          );
        }

        return {
          participant_id: participant.participantId,
          participant_code: participant.code,
          participant_name: participant.name,
          rank: participant.rank,
          positive_distance: Number(participant.positiveDistance),
          negative_distance: Number(participant.negativeDistance),
          preference_value: Number(participant.preference),

          decision_scores: criteria.map((criterion, index) => ({
            code: criterion.code,
            name: criterion.name,
            score: Number(originalParticipant.scores[index]),
          })),
        };
      });

      const { data: historyData, error: historyError } = await supabase
        .from("calculation_history")
        .insert({
          batch_id: batch.id,
          batch_name: batch.name,
          method: "AHP-TOPSIS",
          total_participants: rankings.length,
          criteria_snapshot: criteriaSnapshot,
          ahp_matrix_snapshot: ahpMatrixSnapshot,
          topsis_snapshot: topsisSnapshotData,
          lambda_max: Number(lambdaMax),
          consistency_index: Number(consistencyIndex),
          random_index: Number(randomIndex),
          consistency_ratio: Number(consistencyRatio),
        })
        .select()
        .single();

      if (historyError) throw historyError;

      historyId = historyData.id;

      const detailRecords = details.map((detail) => ({
        ...detail,
        history_id: historyId,
      }));

      const { error: detailsError } = await supabase
        .from("calculation_history_details")
        .insert(detailRecords);

      if (detailsError) throw detailsError;

      await fetchHistory();

      return {
        success: true,
        data: historyData,
      };
    } catch (err) {
      error.value = err.message || "Gagal menyimpan hasil perhitungan.";
      console.error("Gagal menyimpan riwayat:", err);

      if (historyId) {
        const { error: rollbackError } = await supabase
          .from("calculation_history")
          .delete()
          .eq("id", historyId);

        if (rollbackError) {
          console.error(
            "Gagal membatalkan penyimpanan riwayat:",
            rollbackError,
          );
        }
      }

      return {
        success: false,
        message: error.value,
      };
    } finally {
      saving.value = false;
    }
  }

  async function fetchHistoryDetails(historyId) {
    loading.value = true;
    error.value = "";
    historyDetails.value = [];

    try {
      if (!historyId) {
        throw new Error("ID riwayat perhitungan tidak tersedia.");
      }

      const { data, error: detailsError } = await supabase
        .from("calculation_history_details")
        .select("*")
        .eq("history_id", historyId)
        .order("rank", { ascending: true });

      if (detailsError) throw detailsError;

      historyDetails.value = data || [];
      return true;
    } catch (err) {
      error.value = err.message || "Gagal mengambil detail riwayat.";
      console.error("Gagal mengambil detail riwayat:", err);
      return false;
    } finally {
      loading.value = false;
    }
  }

  // Menghapus riwayat beserta seluruh detailnya
  async function deleteHistory(historyId) {
    saving.value = true;
    error.value = "";

    try {
      if (!historyId) {
        throw new Error("ID riwayat perhitungan tidak tersedia.");
      }

      // Hapus detail peserta terlebih dahulu
      const { error: detailError } = await supabase
        .from("calculation_history_details")
        .delete()
        .eq("history_id", historyId);

      if (detailError) throw detailError;

      // Hapus data utama riwayat
      const { error: historyError } = await supabase
        .from("calculation_history")
        .delete()
        .eq("id", historyId);

      if (historyError) throw historyError;

      // Perbarui daftar riwayat
      histories.value = histories.value.filter((item) => item.id !== historyId);

      // Bersihkan detail jika riwayat yang sedang dibuka dihapus
      historyDetails.value = [];

      return {
        success: true,
        message: "Riwayat perhitungan berhasil dihapus.",
      };
    } catch (err) {
      error.value = err.message || "Gagal menghapus riwayat perhitungan.";
      console.error("Gagal menghapus riwayat:", err);

      return {
        success: false,
        message: error.value,
      };
    } finally {
      saving.value = false;
    }
  }

  return {
    histories,
    historyDetails,
    loading,
    saving,
    error,
    fetchHistory,
    saveCalculationHistory,
    fetchHistoryDetails,
    deleteHistory,
  };
}
