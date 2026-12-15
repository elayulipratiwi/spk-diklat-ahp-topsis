
<script setup>
import { reactive, computed, watch, onBeforeUnmount } from "vue";
import { X, Save } from "lucide-vue-next";

const props = defineProps({
  open: {
    type: Boolean,
    default: false,
  },
  criteria: {
    type: Array,
    default: () => [],
  },
  scale: {
    type: Object,
    default: null,
  },
  saving: {
    type: Boolean,
    default: false,
  },
  scales: {
    type: Array,
    default: () => [],
  },
});

const emit = defineEmits(["close", "save"]);

const scoreOptions = [
  { score: 5, label: "Sangat Baik" },
  { score: 4, label: "Baik" },
  { score: 3, label: "Cukup" },
  { score: 2, label: "Kurang" },
  { score: 1, label: "Sangat Kurang" },
];

const form = reactive({
  criterion_id: "",
  scales: scoreOptions.map((option) => ({
    score: option.score,
    description: "",
  })),
});

const isEdit = computed(() => Boolean(props.scale));

const selectedCriterion = computed(() =>
  props.criteria.find(
    (item) => item.id === form.criterion_id,
  ) || null,
);

const isValid = computed(() => {
  if (!form.criterion_id) return false;

  if (form.scales.length !== 5) return false;

  const scores = form.scales.map((item) => Number(item.score));

  const allScoresValid =
    new Set(scores).size === 5 &&
    [1, 2, 3, 4, 5].every((score) =>
      scores.includes(score),
    );

  const allDescriptionsFilled = form.scales.every(
    (item) => String(item.description || "").trim().length > 0,
  );

  return allScoresValid && allDescriptionsFilled;
});

// Memuat deskripsi skala berdasarkan kriteria.
function loadCriterionScales(criterionId) {
  form.scales = scoreOptions.map((option) => {
    const existing = props.scales.find(
      (item) =>
        item.criterion_id === criterionId &&
        Number(item.score) === option.score,
    );

    return {
      score: option.score,
      description: existing?.description || "",
    };
  });
}

// Mengatur ulang form ketika modal dibuka.
function resetForm() {
  const criterionId =
    props.scale?.criterion_id ||
    props.criteria[0]?.id ||
    "";

  form.criterion_id = criterionId;

  loadCriterionScales(criterionId);
}

// Mengunci scroll halaman belakang saat modal dibuka.
watch(
  () => props.open,
  (isOpen) => {
    document.body.style.overflow = isOpen ? "hidden" : "";

    if (isOpen) {
      resetForm();
    }
  },
  { immediate: true },
);

// Memuat skala saat kriteria diganti.
watch(
  () => form.criterion_id,
  (criterionId, oldCriterionId) => {
    if (
      !props.open ||
      !criterionId ||
      criterionId === oldCriterionId
    ) {
      return;
    }

    loadCriterionScales(criterionId);
  },
);

// Memastikan scroll halaman dipulihkan ketika komponen dilepas.
onBeforeUnmount(() => {
  document.body.style.overflow = "";
});

function closeModal() {
  if (props.saving) return;

  emit("close");
}

function submitForm() {
  if (props.saving || !isValid.value) return;

  emit("save", {
    criterion_id: form.criterion_id,
    scales: form.scales.map((item) => ({
      score: Number(item.score),
      description: item.description.trim(),
    })),
  });
}
</script>

<template>
  <Teleport to="body">
    <div
      v-if="open"
      class="modal-overlay"
      @click.self="closeModal"
    >
      <div
        class="scale-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="scale-modal-title"
      >
        <!-- HEADER -->
        <div class="modal-header">
          <div>
            <h2 id="scale-modal-title">
              {{ isEdit ? "Edit Skala Penilaian" : "Atur Skala Penilaian" }}
            </h2>

            <p>
              Atur lima skor penilaian beserta deskripsinya sekaligus.
            </p>
          </div>

          <button
            type="button"
            class="close-button"
            :disabled="saving"
            aria-label="Tutup modal"
            @click="closeModal"
          >
            <X :size="20" />
          </button>
        </div>

        <!-- FORM -->
        <form
          class="modal-form"
          @submit.prevent="submitForm"
        >
          <!-- AREA YANG BISA DI-SCROLL -->
          <div class="modal-body">
            <div class="form-group">
              <label for="criterion">
                Kriteria Penilaian
              </label>

              <select
                id="criterion"
                v-model="form.criterion_id"
                required
                :disabled="saving || isEdit"
              >
                <option value="" disabled>
                  Pilih kriteria
                </option>

                <option
                  v-for="criterion in criteria"
                  :key="criterion.id"
                  :value="criterion.id"
                >
                  {{ criterion.code }} - {{ criterion.name }}
                </option>
              </select>

              <small v-if="isEdit">
                Kriteria tidak dapat diubah saat mengedit.
                Kelima deskripsi akan diperbarui sekaligus.
              </small>

              <small v-else>
                Semua kriteria tersedia ditampilkan pada pilihan ini.
                Kriteria yang sudah memiliki lima skala juga dapat dipilih
                untuk memperbarui deskripsinya.
              </small>
            </div>

            <div
              v-if="selectedCriterion"
              class="selected-criterion"
            >
              <strong>
                {{ selectedCriterion.code }} -
                {{ selectedCriterion.name }}
              </strong>

              <span>
                {{ selectedCriterion.attribute }}
              </span>
            </div>

            <div class="scale-heading">
              <h3>Deskripsi Skor Penilaian</h3>
              <p>
                Isi deskripsi untuk setiap skor dari 5 sampai 1.
              </p>
            </div>

            <div
              v-for="option in scoreOptions"
              :key="option.score"
              class="score-form-item"
            >
              <div class="score-label">
                <span class="score-number">
                  {{ option.score }}
                </span>

                <div>
                  <strong>{{ option.label }}</strong>
                  <small>Skor {{ option.score }}</small>
                </div>
              </div>

              <textarea
                v-model="form.scales.find(
                  item => item.score === option.score
                ).description"
                :placeholder="`Masukkan deskripsi untuk skor ${option.score}...`"
                rows="2"
                required
                :disabled="saving"
              ></textarea>
            </div>

            <div class="form-note">
              <strong>Perhatian:</strong>
              Pastikan seluruh lima deskripsi sudah diisi.
              Sekali klik simpan akan menyimpan skor 1 sampai 5
              untuk kriteria ini.
            </div>
          </div>

          <!-- FOOTER -->
          <div class="modal-footer">
            <button
              type="button"
              class="btn-cancel"
              :disabled="saving"
              @click="closeModal"
            >
              Batal
            </button>

            <button
              type="submit"
              class="btn-save"
              :disabled="saving || !isValid"
            >
              <Save :size="17" />

              {{
                saving
                  ? "Menyimpan..."
                  : "Simpan 5 Skala"
              }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.modal-overlay {
  position: fixed;
  inset: 0;
  z-index: 1000;

  display: flex;
  align-items: center;
  justify-content: center;

  padding: 16px;
  overflow-y: auto;

  background: rgba(15, 23, 42, 0.55);
}

.scale-modal {
  width: 100%;
  max-width: 600px;

  height: auto;
  max-height: calc(100dvh - 32px);
  min-height: 0;

  display: flex;
  flex-direction: column;

  overflow: hidden;

  background: var(--card, #fff);
  border: 1px solid var(--border, #e5e7eb);
  border-radius: 14px;

  box-shadow: 0 20px 50px rgba(0, 0, 0, 0.18);
}

.modal-header {
  flex-shrink: 0;

  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;

  padding: 20px 24px;

  border-bottom: 1px solid var(--border, #e5e7eb);
}

.modal-header h2 {
  margin: 0;
  color: var(--foreground, #111827);
  font-size: 18px;
  font-weight: 700;
}

.modal-header p {
  margin: 6px 0 0;
  color: var(--muted-foreground, #6b7280);
  font-size: 13px;
  line-height: 1.5;
}

.close-button {
  display: flex;
  align-items: center;
  justify-content: center;

  width: 34px;
  height: 34px;
  flex-shrink: 0;

  color: var(--muted-foreground, #6b7280);
  background: transparent;
  border: none;
  border-radius: 8px;

  cursor: pointer;
}

.close-button:hover {
  background: var(--muted, #f3f4f6);
}

/* FORM MENJADI CONTAINER FLEX */
.modal-form {
  display: flex;
  flex-direction: column;

  flex: 1;
  min-height: 0;
  overflow: hidden;
}

/* HANYA BAGIAN INI YANG DI-SCROLL */
.modal-body {
  display: flex;
  flex-direction: column;
  gap: 16px;

  flex: 1;
  min-height: 0;

  padding: 20px 24px;

  overflow-x: hidden;
  overflow-y: auto;

  overscroll-behavior: contain;
  scrollbar-width: thin;
  scrollbar-color: #cbd5e1 transparent;
}

.modal-body::-webkit-scrollbar {
  width: 7px;
}

.modal-body::-webkit-scrollbar-track {
  background: transparent;
}

.modal-body::-webkit-scrollbar-thumb {
  background: #cbd5e1;
  border-radius: 10px;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.form-group label {
  color: var(--foreground, #111827);
  font-size: 13px;
  font-weight: 600;
}

.form-group select {
  width: 100%;
  box-sizing: border-box;

  padding: 11px 12px;

  color: var(--foreground, #111827);
  background: var(--background, #fff);

  border: 1px solid var(--border, #d1d5db);
  border-radius: 8px;

  outline: none;
  font: inherit;
  font-size: 13px;
}

.form-group select:focus {
  border-color: var(--primary, #2563eb);
}

.form-group small {
  color: var(--muted-foreground, #6b7280);
  font-size: 11px;
  line-height: 1.5;
}

.selected-criterion {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;

  padding: 12px;

  border-radius: 8px;
  background: #f0f5ff;
  color: #3156d8;

  font-size: 12px;
}

.selected-criterion span {
  text-transform: capitalize;
  font-size: 11px;
}

.scale-heading h3 {
  margin: 0;
  font-size: 14px;
  color: var(--foreground, #111827);
}

.scale-heading p {
  margin: 5px 0 0;
  color: var(--muted-foreground, #6b7280);
  font-size: 11px;
}

.score-form-item {
  display: flex;
  flex-direction: column;
  gap: 9px;

  padding: 13px;

  border: 1px solid var(--border, #e5e7eb);
  border-radius: 9px;
}

.score-label {
  display: flex;
  align-items: center;
  gap: 10px;
}

.score-number {
  display: flex;
  align-items: center;
  justify-content: center;

  width: 32px;
  height: 32px;
  flex-shrink: 0;

  border-radius: 8px;
  background: #edf2ff;
  color: #3156d8;

  font-weight: 700;
  font-size: 13px;
}

.score-label strong,
.score-label small {
  display: block;
}

.score-label strong {
  color: var(--foreground, #1e293b);
  font-size: 12px;
}

.score-label small {
  margin-top: 3px;
  color: var(--muted-foreground, #8490a2);
  font-size: 10px;
}

.score-form-item textarea {
  width: 100%;
  box-sizing: border-box;
  min-height: 58px;

  padding: 10px 11px;
  resize: vertical;

  color: var(--foreground, #111827);
  background: var(--background, #fff);

  border: 1px solid var(--border, #d1d5db);
  border-radius: 7px;

  outline: none;
  font: inherit;
  font-size: 12px;
  line-height: 1.5;
}

.score-form-item textarea:focus {
  border-color: var(--primary, #2563eb);
  box-shadow: 0 0 0 3px var(--primary-light, rgba(37, 99, 235, 0.1));
}

.form-note {
  flex-shrink: 0;

  padding: 12px;

  border-radius: 8px;
  background: #f0f5ff;
  color: #53678f;

  font-size: 11px;
  line-height: 1.6;
}

/* FOOTER TETAP TERLIHAT */
.modal-footer {
  flex-shrink: 0;

  display: flex;
  justify-content: flex-end;
  gap: 10px;

  padding: 16px 24px;

  border-top: 1px solid var(--border, #e5e7eb);
  background: var(--card, #fff);
}

.btn-cancel,
.btn-save {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;

  padding: 10px 16px;

  border-radius: 8px;

  font-size: 13px;
  font-weight: 600;

  cursor: pointer;
}

.btn-cancel {
  color: var(--foreground, #374151);
  background: var(--background, #fff);
  border: 1px solid var(--border, #d1d5db);
}

.btn-save {
  color: #fff;
  background: var(--primary, #2563eb);
  border: 1px solid var(--primary, #2563eb);
}

.btn-save:disabled,
.btn-cancel:disabled,
.close-button:disabled {
  cursor: not-allowed;
  opacity: 0.55;
}

@media (max-width: 540px) {
  .modal-overlay {
    align-items: center;
    padding: 8px;
  }

  .scale-modal {
    max-height: calc(100dvh - 16px);
    border-radius: 11px;
  }

  .modal-header {
    padding: 16px;
  }

  .modal-body {
    padding: 16px;
    gap: 14px;
  }

  .modal-footer {
    padding: 13px 16px;
    flex-direction: column-reverse;
  }

  .btn-cancel,
  .btn-save {
    width: 100%;
  }
}
</style>
