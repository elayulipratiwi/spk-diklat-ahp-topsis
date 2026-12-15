import { ref } from "vue";
import { supabase } from "../lib/supabase";

export function useAssessments() {
  const assessments = ref([]);
  const criteria = ref([]);
  const loading = ref(false);
  const saving = ref(false);
  const error = ref("");

  // Mengambil seluruh kriteria aktif yang terdaftar di database.
  // Jumlah kriteria tidak lagi ditentukan secara manual.
  async function fetchCriteria() {
    error.value = "";

    try {
      const { data, error: fetchError } = await supabase
        .from("criteria")
        .select("id, code, name, attribute, sort_order")
        .order("sort_order", { ascending: true });

      if (fetchError) throw fetchError;

      criteria.value = data || [];

      return true;
    } catch (err) {
      error.value = err.message || "Gagal mengambil data kriteria.";
      console.error("Gagal mengambil kriteria:", err);

      return false;
    }
  }

  // Mengambil penilaian berdasarkan peserta.
  async function fetchParticipantAssessments(participantId) {
    loading.value = true;
    error.value = "";

    try {
      if (!participantId) {
        throw new Error("Peserta belum dipilih.");
      }

      const { data, error: fetchError } = await supabase
        .from("assessments")
        .select(
          `
          id,
          participant_id,
          criterion_id,
          score,
          created_at,
          updated_at,
          criteria (
            id,
            code,
            name,
            attribute,
            sort_order
          )
        `,
        )
        .eq("participant_id", participantId);

      if (fetchError) throw fetchError;

      assessments.value = (data || []).sort(
        (a, b) => (a.criteria?.sort_order || 0) - (b.criteria?.sort_order || 0),
      );

      return true;
    } catch (err) {
      error.value = err.message || "Gagal mengambil data penilaian.";
      console.error("Gagal mengambil penilaian:", err);

      return false;
    } finally {
      loading.value = false;
    }
  }

  // Mengambil penilaian beberapa peserta sekaligus.
  async function fetchAssessmentsForParticipants(participantIds) {
    error.value = "";

    if (!Array.isArray(participantIds) || !participantIds.length) {
      return [];
    }

    try {
      const { data, error: fetchError } = await supabase
        .from("assessments")
        .select("id, participant_id, criterion_id, score")
        .in("participant_id", participantIds);

      if (fetchError) throw fetchError;

      return data || [];
    } catch (err) {
      error.value = err.message || "Gagal mengambil status penilaian.";
      console.error("Gagal mengambil status penilaian:", err);

      return null;
    }
  }

  // Menyimpan atau memperbarui seluruh skor peserta.
  async function saveParticipantAssessments(participantId, scoreEntries) {
    saving.value = true;
    error.value = "";

    try {
      if (!participantId) {
        throw new Error("Peserta belum dipilih.");
      }

      if (!Array.isArray(scoreEntries)) {
        throw new Error("Format data penilaian tidak valid.");
      }

      // Ambil ulang kriteria dari database agar validasi selalu terbaru.
      const { data: currentCriteria, error: criteriaError } = await supabase
        .from("criteria")
        .select("id, code, name, attribute, sort_order")
        .order("sort_order", { ascending: true });

      if (criteriaError) throw criteriaError;

      criteria.value = currentCriteria || [];

      if (!criteria.value.length) {
        throw new Error("Belum ada kriteria yang terdaftar.");
      }

      const expectedIds = criteria.value.map((item) => item.id);
      const submittedIds = scoreEntries.map((item) => item.criterion_id);

      // Memastikan tidak ada kriteria yang kosong atau duplikat.
      if (
        submittedIds.some((id) => !id) ||
        new Set(submittedIds).size !== submittedIds.length
      ) {
        throw new Error("Terdapat kriteria kosong atau duplikat.");
      }

      // Memastikan semua kriteria database sudah dinilai.
      const missingCriteria = expectedIds.filter(
        (id) => !submittedIds.includes(id),
      );

      if (missingCriteria.length > 0) {
        const missingNames = criteria.value
          .filter((item) => missingCriteria.includes(item.id))
          .map((item) => `${item.code} - ${item.name}`);

        throw new Error(
          `Penilaian belum mencakup seluruh kriteria. Belum dinilai: ${missingNames.join(", ")}.`,
        );
      }

      // Memastikan tidak ada kriteria yang tidak terdaftar.
      const invalidCriteria = submittedIds.filter(
        (id) => !expectedIds.includes(id),
      );

      if (invalidCriteria.length > 0) {
        throw new Error(
          "Terdapat kriteria penilaian yang sudah tidak terdaftar.",
        );
      }

      // Memastikan semua skor berada pada rentang 1 sampai 5.
      const invalidScore = scoreEntries.some(
        (item) =>
          !Number.isInteger(Number(item.score)) ||
          Number(item.score) < 1 ||
          Number(item.score) > 5,
      );

      if (invalidScore) {
        throw new Error("Skor setiap kriteria harus bernilai 1 sampai 5.");
      }

      const payload = scoreEntries.map((item) => ({
        participant_id: participantId,
        criterion_id: item.criterion_id,
        score: Number(item.score),
        updated_at: new Date().toISOString(),
      }));

      const { error: saveError } = await supabase
        .from("assessments")
        .upsert(payload, {
          onConflict: "participant_id,criterion_id",
        });

      if (saveError) throw saveError;

      const refreshed = await fetchParticipantAssessments(participantId);

      if (!refreshed) {
        throw new Error(
          error.value || "Penilaian tersimpan, tetapi gagal memuat ulang data.",
        );
      }

      return { success: true };
    } catch (err) {
      error.value = err.message || "Gagal menyimpan penilaian.";
      console.error("Gagal menyimpan penilaian:", err);

      return {
        success: false,
        message: error.value,
      };
    } finally {
      saving.value = false;
    }
  }

  // Menghapus seluruh penilaian seorang peserta.
  async function deleteParticipantAssessments(participantId) {
    saving.value = true;
    error.value = "";

    try {
      if (!participantId) {
        throw new Error("Peserta belum dipilih.");
      }

      const { error: deleteError } = await supabase
        .from("assessments")
        .delete()
        .eq("participant_id", participantId);

      if (deleteError) throw deleteError;

      assessments.value = [];

      return { success: true };
    } catch (err) {
      error.value = err.message || "Gagal menghapus penilaian.";
      console.error("Gagal menghapus penilaian:", err);

      return {
        success: false,
        message: error.value,
      };
    } finally {
      saving.value = false;
    }
  }

  return {
    assessments,
    criteria,
    loading,
    saving,
    error,
    fetchCriteria,
    fetchParticipantAssessments,
    fetchAssessmentsForParticipants,
    saveParticipantAssessments,
    deleteParticipantAssessments,
  };
}
