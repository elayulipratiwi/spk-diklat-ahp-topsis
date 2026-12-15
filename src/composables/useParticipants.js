import { ref, computed } from "vue";
import { supabase } from "../lib/supabase";
import { useActiveBatch } from "./useActiveBatch";

const PAGE_SIZE = 10;

export function useParticipants() {
  const participants = ref([]);
  const loading = ref(false);
  const saving = ref(false);
  const error = ref("");
  const totalData = ref(0);

  // Menggunakan state periode yang sama dengan seluruh halaman.
  const { batches, activeBatch, fetchActiveBatches, selectActiveBatch } =
    useActiveBatch();

  // Alias agar tetap kompatibel dengan kode halaman yang sudah ada.
  const batch = activeBatch;

  const totalPages = computed(() =>
    Math.max(1, Math.ceil(totalData.value / PAGE_SIZE)),
  );

  // Mengambil seluruh periode diklat.
  const fetchBatches = async () => {
    error.value = "";

    const success = await fetchActiveBatches();

    if (!success) {
      error.value = "Gagal mengambil periode diklat.";
      return false;
    }

    if (!batch.value) {
      participants.value = [];
      totalData.value = 0;
      error.value = "Belum ada periode diklat di database.";
      return false;
    }

    return true;
  };

  // Mempertahankan kompatibilitas dengan pemanggilan lama.
  const fetchBatch = async () => {
    return await fetchBatches();
  };

  // Mengubah periode aktif untuk seluruh aplikasi.
  const selectBatch = (batchId) => {
    const success = selectActiveBatch(batchId);

    if (!success) {
      error.value = "Periode diklat tidak ditemukan.";
      return false;
    }

    participants.value = [];
    totalData.value = 0;
    error.value = "";

    return true;
  };

  // Mengambil peserta berdasarkan periode aktif.
  const fetchParticipants = async (page = 1, search = "") => {
    if (!batch.value) {
      participants.value = [];
      totalData.value = 0;
      return;
    }

    loading.value = true;
    error.value = "";

    try {
      const from = (page - 1) * PAGE_SIZE;
      const to = from + PAGE_SIZE - 1;

      let query = supabase
        .from("participants")
        .select("id, batch_id, code, name, created_at", {
          count: "exact",
        })
        .eq("batch_id", batch.value.id);

      const keyword = search.trim();

      if (keyword) {
        const safeKeyword = keyword.replace(/[,%()]/g, " ");

        query = query.or(
          `code.ilike.%${safeKeyword}%,name.ilike.%${safeKeyword}%`,
        );
      }

      const {
        data,
        count,
        error: queryError,
      } = await query.order("code", { ascending: true }).range(from, to);

      if (queryError) throw queryError;

      participants.value = data || [];
      totalData.value = count || 0;
    } catch (err) {
      error.value = err.message || "Gagal mengambil data peserta.";
    } finally {
      loading.value = false;
    }
  };

  // Menambahkan atau memperbarui peserta.
  const saveParticipant = async (formData, participant = null) => {
    if (!batch.value) {
      error.value = "Pilih periode diklat terlebih dahulu.";
      return false;
    }

    saving.value = true;
    error.value = "";

    try {
      const payload = {
        code: formData.code.trim(),
        name: formData.name.trim(),
      };

      if (!payload.code || !payload.name) {
        throw new Error("Kode dan nama peserta wajib diisi.");
      }

      let result;

      if (participant) {
        result = await supabase
          .from("participants")
          .update(payload)
          .eq("id", participant.id)
          .eq("batch_id", batch.value.id)
          .select("id")
          .maybeSingle();

        if (result.error) throw result.error;

        if (!result.data) {
          throw new Error("Peserta tidak ditemukan atau gagal diperbarui.");
        }
      } else {
        result = await supabase
          .from("participants")
          .insert({
            ...payload,
            batch_id: batch.value.id,
          })
          .select("id")
          .single();

        if (result.error) throw result.error;
      }

      return true;
    } catch (err) {
      if (err.code === "23505") {
        error.value = "Kode peserta sudah digunakan dalam periode ini.";
      } else {
        error.value = err.message || "Gagal menyimpan data peserta.";
      }

      return false;
    } finally {
      saving.value = false;
    }
  };

  // Menghapus peserta dari periode aktif.
  const deleteParticipant = async (id) => {
    if (!batch.value) {
      error.value = "Pilih periode diklat terlebih dahulu.";
      return false;
    }

    saving.value = true;
    error.value = "";

    try {
      const { data, error: deleteError } = await supabase
        .from("participants")
        .delete()
        .eq("id", id)
        .eq("batch_id", batch.value.id)
        .select("id")
        .maybeSingle();

      if (deleteError) throw deleteError;

      if (!data) {
        throw new Error("Peserta tidak ditemukan atau gagal dihapus.");
      }

      return true;
    } catch (err) {
      error.value = err.message || "Gagal menghapus data peserta.";
      return false;
    } finally {
      saving.value = false;
    }
  };

  return {
    participants,
    batches,
    loading,
    saving,
    error,
    batch,
    totalData,
    totalPages,
    fetchBatch,
    fetchBatches,
    selectBatch,
    fetchParticipants,
    saveParticipant,
    deleteParticipant,
  };
}
