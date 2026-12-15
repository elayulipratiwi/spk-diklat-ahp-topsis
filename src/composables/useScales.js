import { ref, computed } from "vue";
import { supabase } from "../lib/supabase";

export function useScales() {
  const scales = ref([]);
  const criteria = ref([]);
  const loading = ref(false);
  const saving = ref(false);
  const error = ref(null);

  // Total seluruh indikator skala.
  const totalScales = computed(() => scales.value.length);

  // Mengelompokkan skala berdasarkan kriteria.
  const groupedScales = computed(() => {
    const groups = {};

    scales.value.forEach((item) => {
      const criterion = item.criteria;

      if (!criterion) return;

      if (!groups[criterion.id]) {
        groups[criterion.id] = {
          id: criterion.id,
          code: criterion.code,
          name: criterion.name,
          attribute: criterion.attribute,
          sort_order: criterion.sort_order,
          scales: [],
        };
      }

      groups[criterion.id].scales.push(item);
    });

    return Object.values(groups)
      .map((group) => ({
        ...group,
        scales: [...group.scales].sort(
          (a, b) => Number(b.score) - Number(a.score),
        ),
      }))
      .sort((a, b) => Number(a.sort_order || 0) - Number(b.sort_order || 0));
  });

  // Mengambil data kriteria dan seluruh skala.
  async function fetchScales() {
    loading.value = true;
    error.value = null;

    try {
      const [criteriaResult, scalesResult] = await Promise.all([
        supabase
          .from("criteria")
          .select("id, code, name, attribute, sort_order")
          .order("sort_order", { ascending: true }),

        supabase
          .from("criterion_scales")
          .select(
            `
            id,
            criterion_id,
            score,
            description,
            created_at,
            criteria (
              id,
              code,
              name,
              attribute,
              sort_order
            )
          `,
          )
          .order("score", { ascending: false }),
      ]);

      if (criteriaResult.error) throw criteriaResult.error;
      if (scalesResult.error) throw scalesResult.error;

      criteria.value = criteriaResult.data || [];
      scales.value = scalesResult.data || [];

      return true;
    } catch (err) {
      error.value = err.message || "Gagal mengambil data skala penilaian.";

      console.error("Gagal mengambil data skala:", err);

      return false;
    } finally {
      loading.value = false;
    }
  }

  // Menyimpan lima skor untuk satu kriteria.
  async function saveScale(formData) {
    if (saving.value) {
      return {
        success: false,
        message: "Penyimpanan sedang berlangsung.",
      };
    }

    saving.value = true;
    error.value = null;

    try {
      if (!formData?.criterion_id) {
        throw new Error("Kriteria belum dipilih.");
      }

      // Validasi kriteria dari data database.
      const selectedCriterion = criteria.value.find(
        (item) => item.id === formData.criterion_id,
      );

      if (!selectedCriterion) {
        throw new Error(
          "Kriteria tidak ditemukan. Silakan muat ulang halaman.",
        );
      }

      if (!Array.isArray(formData.scales) || formData.scales.length !== 5) {
        throw new Error("Data harus berisi tepat lima skala penilaian.");
      }

      const normalizedScales = formData.scales.map((item) => ({
        score: Number(item.score),
        description: String(item.description || "").trim(),
      }));

      const scores = normalizedScales.map((item) => item.score);

      // Memastikan skor 1 sampai 5 tersedia tepat satu kali.
      const validScores =
        new Set(scores).size === 5 &&
        [1, 2, 3, 4, 5].every((score) => scores.includes(score));

      if (!validScores) {
        throw new Error(
          "Skala harus mencakup skor 1, 2, 3, 4, dan 5 tanpa duplikat.",
        );
      }

      // Memastikan seluruh deskripsi terisi.
      const hasEmptyDescription = normalizedScales.some(
        (item) => !item.description,
      );

      if (hasEmptyDescription) {
        throw new Error("Deskripsi untuk seluruh skor wajib diisi.");
      }

      // Payload untuk lima skor sekaligus.
      const payload = normalizedScales.map((item) => ({
        criterion_id: formData.criterion_id,
        score: item.score,
        description: item.description,
      }));

      // Upsert berdasarkan kombinasi kriteria dan skor.
      const { error: saveError } = await supabase
        .from("criterion_scales")
        .upsert(payload, {
          onConflict: "criterion_id,score",
        });

      if (saveError) throw saveError;

      // Muat ulang data tanpa mengubah status saving.
      const refreshed = await fetchScales();

      if (!refreshed) {
        throw new Error(
          error.value || "Data tersimpan, tetapi gagal memuat ulang skala.",
        );
      }

      return {
        success: true,
      };
    } catch (err) {
      error.value = err.message || "Gagal menyimpan skala penilaian.";

      console.error("Gagal menyimpan skala:", err);

      return {
        success: false,
        message:
          err.code === "23505"
            ? "Terdapat skor duplikat pada kriteria tersebut."
            : error.value,
      };
    } finally {
      saving.value = false;
    }
  }

  // Menghapus satu indikator skala.
  async function deleteScale(id) {
    error.value = null;

    try {
      const { error: deleteError } = await supabase
        .from("criterion_scales")
        .delete()
        .eq("id", id);

      if (deleteError) throw deleteError;

      const refreshed = await fetchScales();

      if (!refreshed) {
        throw new Error(error.value || "Gagal memuat ulang data skala.");
      }

      return {
        success: true,
      };
    } catch (err) {
      error.value = err.message || "Gagal menghapus skala penilaian.";

      console.error("Gagal menghapus skala:", err);

      return {
        success: false,
        message: error.value,
      };
    }
  }

  return {
    scales,
    criteria,
    loading,
    saving,
    error,
    totalScales,
    groupedScales,
    fetchScales,
    saveScale,
    deleteScale,
  };
}
