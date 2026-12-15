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
  const scoreDistribution = ref([]);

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

  const fetchDashboard = async () => {
    loading.value = true;
    error.value = "";

    try {
      // Pastikan daftar periode dan periode aktif tersedia
      const batchLoaded = await fetchActiveBatches();

      if (!batchLoaded) {
        throw new Error("Gagal mengambil daftar periode diklat.");
      }

      const selectedBatch = batch.value;

      // Kriteria digunakan bersama oleh semua periode
      const { count: criteriaCount, error: criteriaError } = await supabase
        .from("criteria")
        .select("*", { count: "exact", head: true });

      if (criteriaError) throw criteriaError;

      totalCriteria.value = criteriaCount ?? 0;

      // Jika belum ada periode aktif, kosongkan data periode
      if (!selectedBatch) {
        resetDashboard();
        return;
      }

      // Ambil peserta hanya dari periode aktif
      const {
        data: participantData,
        count: participantCount,
        error: participantError,
      } = await supabase
        .from("participants")
        .select("id", { count: "exact" })
        .eq("batch_id", selectedBatch.id);

      if (participantError) throw participantError;

      const participantIds = (participantData ?? []).map(
        (participant) => participant.id,
      );

      totalParticipants.value = participantCount ?? 0;

      // Ambil jumlah penilaian dan distribusi skor periode aktif
      if (participantIds.length > 0) {
        const {
          data: assessmentData,
          count: assessmentCount,
          error: assessmentError,
        } = await supabase
          .from("assessments")
          .select("score", { count: "exact" })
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

      // Hitung seluruh perhitungan pada periode aktif
      const { count: runCount, error: runCountError } = await supabase
        .from("decision_runs")
        .select("*", { count: "exact", head: true })
        .eq("batch_id", selectedBatch.id);

      if (runCountError) throw runCountError;

      totalRuns.value = runCount ?? 0;

      // Ambil perhitungan terakhir dari periode aktif
      const { data: runData, error: latestError } = await supabase
        .from("decision_runs")
        .select("id, batch_id, run_name, created_at, consistency_ratio, status")
        .eq("batch_id", selectedBatch.id)
        .eq("status", "completed")
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (latestError) throw latestError;

      latestRun.value = runData;

      // Ambil maksimal 5 ranking dari perhitungan terakhir
      if (runData) {
        const { data: rankingData, error: rankingError } = await supabase
          .from("decision_results")
          .select(
            `
            id,
            rank,
            preference_value,
            participant:participants (
              id,
              code,
              name
            )
          `,
          )
          .eq("run_id", runData.id)
          .order("rank", { ascending: true })
          .limit(5);

        if (rankingError) throw rankingError;

        rankings.value = rankingData ?? [];
      } else {
        rankings.value = [];
      }
    } catch (err) {
      error.value = err.message || "Gagal mengambil data dashboard.";
      console.error("Dashboard error:", err);
    } finally {
      loading.value = false;
    }
  };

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
