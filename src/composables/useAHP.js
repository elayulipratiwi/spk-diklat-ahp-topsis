import { ref, computed } from "vue";
import { supabase } from "../lib/supabase";

export function useAHP() {
  const criteria = ref([]);
  const comparisons = ref([]);
  const loading = ref(false);
  const saving = ref(false);
  const error = ref("");

  // Jumlah pasangan perbandingan yang diperlukan: n(n-1)/2.
  const requiredComparisons = computed(() => {
    const n = criteria.value.length;
    return (n * (n - 1)) / 2;
  });

  // Menghitung jumlah pasangan unik yang sudah tersimpan.
  const savedComparisons = computed(() => {
    const pairs = new Set();

    comparisons.value.forEach((item) => {
      if (!item.criterion_a_id || !item.criterion_b_id) return;

      const pair = [item.criterion_a_id, item.criterion_b_id].sort();
      pairs.add(pair.join("|"));
    });

    return pairs.size;
  });

  // Mengambil data kriteria dan perbandingan AHP.
  async function fetchAHPData() {
    loading.value = true;
    error.value = "";

    try {
      const [criteriaResult, comparisonResult] = await Promise.all([
        supabase
          .from("criteria")
          .select("id, code, name, attribute, sort_order")
          .order("sort_order", { ascending: true }),

        supabase
          .from("ahp_comparisons")
          .select("id, criterion_a_id, criterion_b_id, value"),
      ]);

      if (criteriaResult.error) throw criteriaResult.error;
      if (comparisonResult.error) throw comparisonResult.error;

      criteria.value = criteriaResult.data || [];
      comparisons.value = comparisonResult.data || [];

      return true;
    } catch (err) {
      error.value = err.message || "Gagal mengambil data AHP.";
      console.error("Gagal mengambil data AHP:", err);
      return false;
    } finally {
      loading.value = false;
    }
  }

  // Mengambil nilai perbandingan dari database.
  function getComparisonValue(criterionAId, criterionBId) {
    const direct = comparisons.value.find(
      (item) =>
        item.criterion_a_id === criterionAId &&
        item.criterion_b_id === criterionBId,
    );

    if (direct) {
      const value = Number(direct.value);
      return Number.isFinite(value) && value > 0 ? value : 1;
    }

    const reverse = comparisons.value.find(
      (item) =>
        item.criterion_a_id === criterionBId &&
        item.criterion_b_id === criterionAId,
    );

    if (reverse) {
      const value = Number(reverse.value);
      return Number.isFinite(value) && value > 0 ? 1 / value : 1;
    }

    // Pasangan baru yang belum tersimpan dianggap sama penting.
    return 1;
  }

  // Matriks perbandingan berpasangan.
  const matrix = computed(() => {
    return criteria.value.map((criterionA, rowIndex) => {
      return criteria.value.map((criterionB, columnIndex) => {
        if (rowIndex === columnIndex) return 1;

        return getComparisonValue(criterionA.id, criterionB.id);
      });
    });
  });

  // Jumlah setiap kolom matriks.
  const columnSums = computed(() => {
    if (!matrix.value.length) return [];

    return matrix.value[0].map((_, columnIndex) => {
      return matrix.value.reduce((total, row) => {
        return total + Number(row[columnIndex] || 0);
      }, 0);
    });
  });

  // Matriks normalisasi.
  const normalizedMatrix = computed(() => {
    if (!matrix.value.length) return [];

    return matrix.value.map((row) =>
      row.map((value, columnIndex) => {
        const sum = columnSums.value[columnIndex];

        return sum > 0 ? value / sum : 0;
      }),
    );
  });

  // Bobot prioritas setiap kriteria.
  const priorityWeights = computed(() => {
    if (!normalizedMatrix.value.length) return [];

    return normalizedMatrix.value.map((row) => {
      const total = row.reduce((sum, value) => sum + value, 0);

      return row.length ? total / row.length : 0;
    });
  });

  // Weighted sum vector.
  const weightedSums = computed(() => {
    if (!matrix.value.length) return [];

    return matrix.value.map((row) => {
      return row.reduce((total, value, columnIndex) => {
        return total + value * (priorityWeights.value[columnIndex] || 0);
      }, 0);
    });
  });

  // Lambda setiap kriteria.
  const lambdaValues = computed(() => {
    return weightedSums.value.map((value, index) => {
      const weight = priorityWeights.value[index];

      return weight > 0 ? value / weight : 0;
    });
  });

  // Lambda maksimum.
  const lambdaMax = computed(() => {
    if (!lambdaValues.value.length) return 0;

    return (
      lambdaValues.value.reduce((sum, value) => sum + value, 0) /
      lambdaValues.value.length
    );
  });

  // Consistency Index.
  const consistencyIndex = computed(() => {
    const n = criteria.value.length;

    if (n <= 1) return 0;

    return (lambdaMax.value - n) / (n - 1);
  });

  // Random Index berdasarkan tabel Saaty.
  const randomIndex = computed(() => {
    const riTable = {
      1: 0,
      2: 0,
      3: 0.58,
      4: 0.9,
      5: 1.12,
      6: 1.24,
      7: 1.32,
      8: 1.41,
      9: 1.45,
      10: 1.49,
      11: 1.51,
      12: 1.48,
      13: 1.56,
      14: 1.57,
      15: 1.59,
    };

    return riTable[criteria.value.length] ?? null;
  });

  // Consistency Ratio.
  const consistencyRatio = computed(() => {
    if (randomIndex.value === null) return null;
    if (randomIndex.value === 0) return 0;

    return consistencyIndex.value / randomIndex.value;
  });

  // Menyimpan perubahan perbandingan.
  // Jika pasangan belum ada, data baru akan dibuat.
  async function saveComparison(criterionAId, criterionBId, newValue) {
    if (saving.value) {
      return {
        success: false,
        message: "Sedang menyimpan perubahan. Silakan tunggu.",
      };
    }

    saving.value = true;
    error.value = "";

    try {
      const value = Number(newValue);

      if (!Number.isFinite(value) || value <= 0 || value > 9) {
        throw new Error(
          "Nilai perbandingan harus lebih dari 0 dan maksimal 9.",
        );
      }

      const indexA = criteria.value.findIndex(
        (item) => item.id === criterionAId,
      );

      const indexB = criteria.value.findIndex(
        (item) => item.id === criterionBId,
      );

      if (indexA === -1 || indexB === -1 || indexA === indexB) {
        throw new Error("Pasangan kriteria tidak valid.");
      }

      // Simpan dengan urutan sesuai urutan kriteria di halaman.
      const firstId = indexA < indexB ? criterionAId : criterionBId;
      const secondId = indexA < indexB ? criterionBId : criterionAId;

      // Nilai yang diterima merupakan nilai dari kriteria baris
      // terhadap kriteria kolom.
      const canonicalValue = indexA < indexB ? value : 1 / value;

      const existing =
        comparisons.value.find(
          (item) =>
            item.criterion_a_id === firstId && item.criterion_b_id === secondId,
        ) ||
        comparisons.value.find(
          (item) =>
            item.criterion_a_id === secondId && item.criterion_b_id === firstId,
        );

      let result;

      if (existing) {
        // Sesuaikan nilai dengan orientasi pasangan yang tersimpan.
        const databaseValue =
          existing.criterion_a_id === firstId
            ? canonicalValue
            : 1 / canonicalValue;

        result = await supabase
          .from("ahp_comparisons")
          .update({
            value: databaseValue,
            updated_at: new Date().toISOString(),
          })
          .eq("id", existing.id)
          .select("id, criterion_a_id, criterion_b_id, value")
          .single();
      } else {
        // Pasangan baru: buat record pertama kali.
        result = await supabase
          .from("ahp_comparisons")
          .insert({
            criterion_a_id: firstId,
            criterion_b_id: secondId,
            value: canonicalValue,
          })
          .select("id, criterion_a_id, criterion_b_id, value")
          .single();
      }

      if (result.error) throw result.error;

      // Perbarui data lokal tanpa harus memuat ulang seluruh halaman.
      if (existing) {
        const index = comparisons.value.findIndex(
          (item) => item.id === existing.id,
        );

        if (index !== -1) {
          comparisons.value[index] = result.data;
        }
      } else {
        comparisons.value.push(result.data);
      }

      return { success: true };
    } catch (err) {
      error.value = err.message || "Gagal menyimpan perbandingan.";
      console.error("Gagal menyimpan perbandingan AHP:", err);

      return {
        success: false,
        message: error.value,
      };
    } finally {
      saving.value = false;
    }
  }

  return {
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
  };
}
