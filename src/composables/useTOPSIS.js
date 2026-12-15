import { ref, computed } from "vue";
import { supabase } from "../lib/supabase";
import { useAHP } from "./useAHP";
import { useActiveBatch } from "./useActiveBatch";

export function useTOPSIS() {
  const participants = ref([]);
  const assessments = ref([]);
  const criteria = ref([]);

  const loading = ref(false);
  const error = ref("");

  const { activeBatch, fetchActiveBatches } = useActiveBatch();
  const batch = activeBatch;

  const {
    matrix,
    priorityWeights,
    lambdaMax,
    consistencyIndex,
    randomIndex,
    consistencyRatio,
    fetchAHPData,
  } = useAHP();

  // Jumlah kriteria aktif secara dinamis
  const totalCriteria = computed(() => criteria.value.length);

  async function fetchTOPSISData() {
    loading.value = true;
    error.value = "";

    participants.value = [];
    assessments.value = [];
    criteria.value = [];

    try {
      const batchSuccess = await fetchActiveBatches();

      if (!batchSuccess) {
        throw new Error("Gagal mengambil daftar periode diklat.");
      }

      if (!batch.value) {
        throw new Error("Belum ada periode pelatihan.");
      }

      const ahpSuccess = await fetchAHPData();

      if (!ahpSuccess) {
        throw new Error("Gagal mengambil bobot kriteria dari AHP.");
      }

      // Ambil peserta berdasarkan periode aktif
      const { data: participantData, error: participantError } = await supabase
        .from("participants")
        .select("id, batch_id, code, name")
        .eq("batch_id", batch.value.id)
        .order("code", { ascending: true });

      if (participantError) throw participantError;

      participants.value = participantData || [];

      // Ambil seluruh kriteria aktif
      const { data: criteriaData, error: criteriaError } = await supabase
        .from("criteria")
        .select("id, code, name, attribute, sort_order")
        .order("sort_order", { ascending: true });

      if (criteriaError) throw criteriaError;

      criteria.value = criteriaData || [];

      if (criteria.value.length === 0) {
        throw new Error(
          "Belum ada kriteria. Tambahkan kriteria terlebih dahulu.",
        );
      }

      // Validasi atribut kriteria
      const invalidCriteria = criteria.value.find(
        (criterion) => !["benefit", "cost"].includes(criterion.attribute),
      );

      if (invalidCriteria) {
        throw new Error(
          `Atribut kriteria ${invalidCriteria.code} tidak valid.`,
        );
      }

      // Ambil penilaian peserta pada periode aktif
      if (participants.value.length > 0) {
        const participantIds = participants.value.map(
          (participant) => participant.id,
        );

        const { data: assessmentData, error: assessmentError } = await supabase
          .from("assessments")
          .select("id, participant_id, criterion_id, score")
          .in("participant_id", participantIds);

        if (assessmentError) throw assessmentError;

        assessments.value = assessmentData || [];
      }

      // Validasi bobot AHP berdasarkan jumlah kriteria aktif
      if (
        !Array.isArray(priorityWeights.value) ||
        priorityWeights.value.length !== criteria.value.length
      ) {
        throw new Error(
          "Jumlah bobot AHP tidak sesuai dengan jumlah kriteria aktif.",
        );
      }

      const validWeights = priorityWeights.value.every(
        (weight) => Number.isFinite(Number(weight)) && Number(weight) > 0,
      );

      if (!validWeights) {
        throw new Error("Terdapat bobot AHP yang tidak valid.");
      }

      const totalWeight = priorityWeights.value.reduce(
        (total, weight) => total + Number(weight),
        0,
      );

      if (Math.abs(totalWeight - 1) > 0.000001) {
        throw new Error(
          "Total bobot AHP tidak valid. Periksa kembali perhitungan AHP.",
        );
      }

      // Validasi konsistensi AHP
      if (
        !Number.isFinite(Number(consistencyRatio.value)) ||
        Number(consistencyRatio.value) < 0 ||
        Number(consistencyRatio.value) > 0.1
      ) {
        throw new Error(
          "Perbandingan AHP belum konsisten. Periksa nilai CR terlebih dahulu.",
        );
      }

      // Validasi matriks AHP secara dinamis
      if (
        !Array.isArray(matrix.value) ||
        matrix.value.length !== criteria.value.length ||
        matrix.value.some(
          (row) => !Array.isArray(row) || row.length !== criteria.value.length,
        )
      ) {
        throw new Error(
          "Ukuran matriks AHP tidak sesuai dengan jumlah kriteria aktif.",
        );
      }

      // Pastikan tersedia peserta
      if (participants.value.length === 0) {
        throw new Error("Belum ada peserta pada periode diklat yang dipilih.");
      }

      return true;
    } catch (err) {
      error.value = err.message || "Gagal mengambil data TOPSIS.";
      console.error("Gagal mengambil data TOPSIS:", err);
      return false;
    } finally {
      loading.value = false;
    }
  }

  // Matriks keputusan
  const decisionMatrix = computed(() => {
    return participants.value
      .map((participant) => {
        const participantAssessments = criteria.value.map((criterion) => {
          const assessment = assessments.value.find(
            (item) =>
              item.participant_id === participant.id &&
              item.criterion_id === criterion.id,
          );

          return assessment ? Number(assessment.score) : null;
        });

        return {
          participantId: participant.id,
          code: participant.code,
          name: participant.name,
          scores: participantAssessments,
        };
      })
      .filter((participant) =>
        participant.scores.every(
          (score) =>
            score !== null &&
            Number.isFinite(score) &&
            score >= 1 &&
            score <= 5,
        ),
      );
  });

  // Peserta yang belum melengkapi seluruh penilaian
  const incompleteParticipants = computed(() => {
    const completeIds = decisionMatrix.value.map(
      (participant) => participant.participantId,
    );

    return participants.value.filter(
      (participant) => !completeIds.includes(participant.id),
    );
  });

  // Penyebut normalisasi
  const normalizationDenominators = computed(() => {
    return criteria.value.map((_, columnIndex) => {
      const sumSquares = decisionMatrix.value.reduce(
        (total, participant) =>
          total + Math.pow(participant.scores[columnIndex], 2),
        0,
      );

      return Math.sqrt(sumSquares);
    });
  });

  // Matriks normalisasi
  const normalizedMatrix = computed(() => {
    return decisionMatrix.value.map((participant) => ({
      ...participant,
      scores: participant.scores.map((score, columnIndex) => {
        const denominator = normalizationDenominators.value[columnIndex];

        return denominator > 0 ? score / denominator : 0;
      }),
    }));
  });

  // Matriks normalisasi terbobot
  const weightedNormalizedMatrix = computed(() => {
    return normalizedMatrix.value.map((participant) => ({
      ...participant,
      scores: participant.scores.map((score, columnIndex) => {
        return score * Number(priorityWeights.value[columnIndex] || 0);
      }),
    }));
  });

  // Solusi ideal positif
  const idealPositive = computed(() => {
    return criteria.value.map((criterion, columnIndex) => {
      const values = weightedNormalizedMatrix.value.map(
        (participant) => participant.scores[columnIndex],
      );

      if (values.length === 0) return 0;

      return criterion.attribute === "benefit"
        ? Math.max(...values)
        : Math.min(...values);
    });
  });

  // Solusi ideal negatif
  const idealNegative = computed(() => {
    return criteria.value.map((criterion, columnIndex) => {
      const values = weightedNormalizedMatrix.value.map(
        (participant) => participant.scores[columnIndex],
      );

      if (values.length === 0) return 0;

      return criterion.attribute === "benefit"
        ? Math.min(...values)
        : Math.max(...values);
    });
  });

  // Jarak terhadap solusi ideal positif
  const positiveDistances = computed(() => {
    return weightedNormalizedMatrix.value.map((participant) => {
      const sumSquares = participant.scores.reduce(
        (total, score, columnIndex) =>
          total + Math.pow(score - idealPositive.value[columnIndex], 2),
        0,
      );

      return Math.sqrt(sumSquares);
    });
  });

  // Jarak terhadap solusi ideal negatif
  const negativeDistances = computed(() => {
    return weightedNormalizedMatrix.value.map((participant) => {
      const sumSquares = participant.scores.reduce(
        (total, score, columnIndex) =>
          total + Math.pow(score - idealNegative.value[columnIndex], 2),
        0,
      );

      return Math.sqrt(sumSquares);
    });
  });

  // Nilai preferensi
  const preferenceValues = computed(() => {
    return decisionMatrix.value.map((participant, index) => {
      const positive = positiveDistances.value[index];
      const negative = negativeDistances.value[index];

      const totalDistance = positive + negative;
      const preference = totalDistance > 0 ? negative / totalDistance : 0;

      return {
        participantId: participant.participantId,
        code: participant.code,
        name: participant.name,
        positiveDistance: positive,
        negativeDistance: negative,
        preference,
      };
    });
  });

  // Perangkingan akhir
  const rankings = computed(() => {
    return [...preferenceValues.value]
      .sort((a, b) => b.preference - a.preference)
      .map((participant, index) => ({
        ...participant,
        rank: index + 1,
      }));
  });

  return {
    batch,
    participants,
    assessments,
    criteria,
    totalCriteria,

    loading,
    error,

    matrix,
    priorityWeights,
    lambdaMax,
    consistencyIndex,
    randomIndex,
    consistencyRatio,

    decisionMatrix,
    incompleteParticipants,
    normalizationDenominators,
    normalizedMatrix,
    weightedNormalizedMatrix,
    idealPositive,
    idealNegative,
    positiveDistances,
    negativeDistances,
    preferenceValues,
    rankings,

    fetchTOPSISData,
  };
}
