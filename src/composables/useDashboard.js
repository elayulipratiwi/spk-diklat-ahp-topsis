import { ref, computed } from "vue";
import { supabase } from "../lib/supabase";
import { useActiveBatch } from "./useActiveBatch";

export function useDashboard() {
  const { activeBatch, fetchActiveBatches } = useActiveBatch();
  const batch = activeBatch;

  const loading = ref(true);
  const error = ref("");

  const totalParticipants = ref(0);
  const totalCriteria = ref(0);
  const totalAssessments = ref(0);
  const totalRuns = ref(0);

  const latestRun = ref(null);
  const rankings = ref([]);

  const scoreDistribution = ref(
    [1, 2, 3, 4, 5].map((score) => ({
      score,
      total: 0,
    })),
  );

  const distributionTotal = computed(() =>
    scoreDistribution.value.reduce((sum, item) => sum + item.total, 0),
  );

  function resetDashboard() {
    totalParticipants.value = 0;
    totalAssessments.value = 0;
    totalRuns.value = 0;

    latestRun.value = null;
    rankings.value = [];

    scoreDistribution.value = [1, 2, 3, 4, 5].map((score) => ({
      score,
      total: 0,
    }));
  }

  async function fetchDashboard() {
    loading.value = true;
    error.value = "";

    try {
      // 1. Ambil periode aktif
      const batchLoaded = await fetchActiveBatches();

      if (!batchLoaded) {
        throw new Error("Gagal mengambil daftar periode diklat.");
      }

      const selectedBatch = batch.value;

      // 2. Ambil total kriteria (berlaku global)
      const { count: criteriaCount, error: criteriaError } = await supabase
        .from("criteria")
        .select("*", {
          count: "exact",
          head: true,
        });

      if (criteriaError) throw criteriaError;

      totalCriteria.value = criteriaCount ?? 0;

      // Jika belum ada periode aktif
      if (!selectedBatch) {
        resetDashboard();
        return true;
      }

      // 3. Ambil peserta berdasarkan periode aktif
      const {
        data: participantData,
        count: participantCount,
        error: participantError,
      } = await supabase
        .from("participants")
        .select("id", {
          count: "exact",
        })
        .eq("batch_id", selectedBatch.id);

      if (participantError) throw participantError;

      const participantIds = (participantData ?? []).map(
        (participant) => participant.id,
      );

      totalParticipants.value = participantCount ?? 0;

      // 4. Ambil penilaian peserta pada periode aktif
      if (participantIds.length > 0) {
        const {
          data: assessmentData,
          count: assessmentCount,
          error: assessmentError,
        } = await supabase
          .from("assessments")
          .select("score", {
            count: "exact",
          })
          .in("participant_id", participantIds);

        if (assessmentError) throw assessmentError;

        totalAssessments.value = assessmentCount ?? 0;

        scoreDistribution.value = [1, 2, 3, 4, 5].map((score) => ({
          score,
          total: (assessmentData ?? []).filter(
            (item) => Number(item.score) === score,
          ).length,
        }));
      } else {
        totalAssessments.value = 0;

        scoreDistribution.value = [1, 2, 3, 4, 5].map((score) => ({
          score,
          total: 0,
        }));
      }

      // 5. Ambil jumlah seluruh riwayat perhitungan
      const { count: historyCount, error: historyCountError } = await supabase
        .from("calculation_history")
        .select("*", {
          count: "exact",
          head: true,
        })
        .eq("batch_id", selectedBatch.id);

      if (historyCountError) throw historyCountError;

      totalRuns.value = historyCount ?? 0;

      // 6. Ambil riwayat perhitungan terbaru
      const { data: historyData, error: historyError } = await supabase
        .from("calculation_history")
        .select(
          `
          id,
          batch_id,
          batch_name,
          method,
          total_participants,
          consistency_ratio,
          calculated_at
        `,
        )
        .eq("batch_id", selectedBatch.id)
        .order("calculated_at", {
          ascending: false,
        })
        .limit(1)
        .maybeSingle();

      if (historyError) throw historyError;

      // Reset data sebelumnya sebelum mengisi data terbaru
      latestRun.value = null;
      rankings.value = [];

      if (!historyData) {
        return true;
      }

      // Pertahankan nama properti agar kompatibel
      // dengan komponen Dashboard sebelumnya.
      latestRun.value = {
        ...historyData,
        run_name: historyData.method,
        created_at: historyData.calculated_at,
        status: "completed",
      };

      // 7. Ambil lima ranking terbaik dari riwayat terbaru
      const { data: rankingData, error: rankingError } = await supabase
        .from("calculation_history_details")
        .select(
          `
          id,
          history_id,
          participant_id,
          participant_code,
          participant_name,
          rank,
          positive_distance,
          negative_distance,
          preference_value
        `,
        )
        .eq("history_id", historyData.id)
        .order("rank", {
          ascending: true,
        })
        .limit(5);

      if (rankingError) throw rankingError;

      // Pertahankan struktur participant yang sebelumnya
      // digunakan oleh komponen RankingPreview.
      rankings.value = (rankingData ?? []).map((item) => ({
        id: item.id,
        rank: item.rank,
        preference_value: item.preference_value,
        positive_distance: item.positive_distance,
        negative_distance: item.negative_distance,

        participant: {
          id: item.participant_id,
          code: item.participant_code,
          name: item.participant_name,
        },
      }));

      return true;
    } catch (err) {
      error.value = err.message || "Gagal mengambil data dashboard.";

      console.error("Dashboard error:", err);

      return false;
    } finally {
      loading.value = false;
    }
  }

  return {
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
    fetchDashboard,
  };
}
