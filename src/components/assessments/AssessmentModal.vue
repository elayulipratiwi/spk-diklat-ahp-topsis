<script setup>
import { ref, computed, watch } from "vue";
import { X, ClipboardList, UserRound } from "lucide-vue-next";

const props = defineProps({
  open: {
    type: Boolean,
    default: false,
  },
  participant: {
    type: Object,
    default: null,
  },
  criteria: {
    type: Array,
    default: () => [],
  },
  assessments: {
    type: Array,
    default: () => [],
  },
  saving: {
    type: Boolean,
    default: false,
  },
});

const emit = defineEmits(["close", "submit"]);

const form = ref([]);

const totalCriteria = computed(() => props.criteria.length);

// Memastikan setiap kriteria memiliki lima skala (1 sampai 5).
const scalesComplete = computed(() => {
  if (!form.value.length) return false;

  return form.value.every((item) => {
    const availableScores = item.scales.map((scale) =>
      Number(scale.score),
    );

    return [1, 2, 3, 4, 5].every((score) =>
      availableScores.includes(score),
    );
  });
});

// Memastikan semua kriteria sudah diberi nilai.
const isValid = computed(() => {
  if (!totalCriteria.value) return false;
  if (form.value.length !== totalCriteria.value) return false;
  if (!scalesComplete.value) return false;

  const criterionIds = form.value.map((item) => item.criterion_id);

  if (new Set(criterionIds).size !== totalCriteria.value) {
    return false;
  }

  return form.value.every(
    (item) =>
      item.criterion_id &&
      item.score !== "" &&
      Number.isInteger(Number(item.score)) &&
      Number(item.score) >= 1 &&
      Number(item.score) <= 5,
  );
});

// Menyiapkan form berdasarkan kriteria dan penilaian sebelumnya.
function resetForm() {
  if (!props.open) return;

  form.value = props.criteria.map((criterion) => {
    const existing = props.assessments.find(
      (item) => item.criterion_id === criterion.id,
    );

    return {
      criterion_id: criterion.id,
      code: criterion.code,
      name: criterion.name,
      attribute: criterion.attribute,
      scales: [...(criterion.scales || [])].sort(
        (a, b) => Number(b.score) - Number(a.score),
      ),
      score: existing ? Number(existing.score) : "",
    };
  });
}

watch(
  () => [
    props.open,
    props.participant,
    props.criteria,
    props.assessments,
  ],
  resetForm,
  {
    immediate: true,
    deep: true,
  },
);

// Mengambil deskripsi berdasarkan skor yang dipilih.
function getScaleDescription(item) {
  const selected = item.scales.find(
    (scale) => Number(scale.score) === Number(item.score),
  );

  return selected?.description || "Pilih skor untuk melihat deskripsi.";
}

// Mengirim seluruh penilaian ke komponen induk.
function submitForm() {
  if (!isValid.value || props.saving) return;

  emit(
    "submit",
    form.value.map((item) => ({
      criterion_id: item.criterion_id,
      score: Number(item.score),
    })),
  );
}
</script>

<template>
  <Teleport to="body">
    <Transition name="modal">
      <div
        v-if="open"
        class="modal-overlay"
        @click.self="!saving && emit('close')"
      >
        <div class="assessment-modal">
          <!-- HEADER -->
          <div class="modal-header">
            <div class="header-icon">
              <ClipboardList :size="21" />
            </div>

            <div class="header-info">
              <h2>Form Penilaian Peserta</h2>
              <p>
                Isi skor berdasarkan {{ totalCriteria }} kriteria penilaian.
              </p>
            </div>

            <button
              class="close-button"
              :disabled="saving"
              @click="emit('close')"
            >
              <X :size="19" />
            </button>
          </div>

          <!-- PARTICIPANT INFO -->
          <div class="participant-info">
            <div class="participant-avatar">
              <UserRound :size="20" />
            </div>

            <div>
              <span>Peserta yang dinilai</span>
              <strong>{{ participant?.name || "-" }}</strong>
              <small>{{ participant?.code || "-" }}</small>
            </div>
          </div>

          <!-- FORM -->
          <div class="modal-body">
            <div class="form-heading">
              <div>
                <h3>Indikator Penilaian</h3>
                <p>Pilih skor 1 sampai 5 untuk setiap kriteria.</p>
              </div>

              <span class="criteria-count">
                {{ form.length }}/{{ totalCriteria }} Kriteria
              </span>
            </div>

            <div
              v-for="item in form"
              :key="item.criterion_id"
              class="criterion-item"
            >
              <div class="criterion-heading">
                <span class="criterion-code">
                  {{ item.code }}
                </span>

                <strong>{{ item.name }}</strong>

                <span class="criterion-attribute">
                  {{ item.attribute === "benefit" ? "Benefit" : "Cost" }}
                </span>
              </div>

              <div class="score-control">
                <label :for="`score-${item.criterion_id}`">
                  Skor Penilaian
                </label>

                <select
                  :id="`score-${item.criterion_id}`"
                  v-model.number="item.score"
                  :disabled="saving"
                >
                  <option value="" disabled>
                    Pilih skor
                  </option>

                  <option
                    v-for="scale in item.scales"
                    :key="scale.id"
                    :value="Number(scale.score)"
                  >
                    {{ scale.score }}
                  </option>
                </select>
              </div>

              <div
                class="scale-description"
                :class="{ selected: item.score !== '' }"
              >
                {{ getScaleDescription(item) }}
              </div>
            </div>

            <div
              v-if="form.length !== totalCriteria"
              class="form-warning"
            >
              Data penilaian belum memuat seluruh kriteria. Muat ulang data
              kriteria sebelum melanjutkan.
            </div>

            <div
              v-else-if="!scalesComplete"
              class="form-warning"
            >
              Ada kriteria yang belum memiliki skala lengkap dari skor 1
              sampai 5. Lengkapi skala penilaian terlebih dahulu.
            </div>
          </div>

          <!-- FOOTER -->
          <div class="modal-footer">
            <span class="required-info">
              * Semua kriteria wajib dinilai.
            </span>

            <div class="footer-actions">
              <button
                class="btn-cancel"
                :disabled="saving"
                @click="emit('close')"
              >
                Batal
              </button>

              <button
                class="btn-submit"
                :disabled="!isValid || saving"
                @click="submitForm"
              >
                {{ saving ? "Menyimpan..." : "Simpan Penilaian" }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.modal-overlay {
  position: fixed;
  inset: 0;
  z-index: 1000;
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 20px;
  background: rgba(20, 29, 48, 0.55);
  backdrop-filter: blur(3px);
}

.assessment-modal {
  width: 100%;
  max-width: 650px;
  max-height: 90vh;
  display: flex;
  flex-direction: column;
  background: white;
  border-radius: 13px;
  overflow: hidden;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.18);
}

.modal-header {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 20px 23px;
  border-bottom: 1px solid var(--border);
}

.header-icon {
  width: 42px;
  height: 42px;
  display: grid;
  place-items: center;
  background: var(--primary-light);
  color: var(--primary);
  border-radius: 9px;
}

.header-info {
  flex: 1;
}

.header-info h2 {
  margin: 0;
  font-size: 15px;
  color: #253047;
}

.header-info p {
  margin: 5px 0 0;
  color: #929bad;
  font-size: 10px;
}

.close-button {
  width: 32px;
  height: 32px;
  display: grid;
  place-items: center;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: #8993a6;
  cursor: pointer;
}

.close-button:hover {
  background: #f2f4f8;
}

.close-button:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.participant-info {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 15px 23px;
  background: #f8faff;
  border-bottom: 1px solid var(--border);
}

.participant-avatar {
  width: 39px;
  height: 39px;
  display: grid;
  place-items: center;
  border-radius: 9px;
  background: #edf2ff;
  color: var(--primary);
}

.participant-info span,
.participant-info small {
  display: block;
  font-size: 9px;
  color: #929bad;
}

.participant-info strong {
  display: block;
  margin: 3px 0;
  font-size: 12px;
  color: #253047;
}

.modal-body {
  padding: 20px 23px;
  overflow-y: auto;
}

.form-heading {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.form-heading h3 {
  font-size: 12px;
  margin: 0;
}

.form-heading p {
  font-size: 10px;
  color: #929bad;
  margin: 5px 0 0;
}

.criteria-count {
  font-size: 9px;
  color: var(--primary);
  background: var(--primary-light);
  padding: 6px 9px;
  border-radius: 5px;
  font-weight: 700;
}

.criterion-item {
  padding: 14px;
  border: 1px solid #e9edf4;
  border-radius: 9px;
  margin-bottom: 11px;
}

.criterion-heading {
  display: flex;
  align-items: center;
  gap: 9px;
  margin-bottom: 12px;
}

.criterion-code {
  padding: 5px 7px;
  border-radius: 5px;
  background: #edf2ff;
  color: var(--primary);
  font-size: 9px;
  font-weight: 700;
}

.criterion-heading strong {
  flex: 1;
  font-size: 11px;
  color: #354158;
}

.criterion-attribute {
  font-size: 9px;
  color: #929bad;
  text-transform: capitalize;
}

.score-control {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 15px;
}

.score-control label {
  font-size: 10px;
  color: #68758a;
}

.score-control select {
  width: 130px;
  height: 34px;
  padding: 0 9px;
  border: 1px solid #e2e7ef;
  border-radius: 6px;
  outline: none;
  background: white;
  font-size: 11px;
  color: #354158;
}

.score-control select:focus {
  border-color: var(--primary);
}

.scale-description {
  margin-top: 10px;
  padding: 9px 11px;
  background: #f8f9fb;
  border-radius: 6px;
  color: #929bad;
  font-size: 10px;
  line-height: 1.6;
}

.scale-description.selected {
  background: #f0f5ff;
  color: #53678f;
}

.form-warning {
  padding: 12px;
  margin-top: 10px;
  background: #fff7ed;
  color: #c46b20;
  border-radius: 7px;
  font-size: 10px;
  line-height: 1.6;
}

.modal-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  padding: 17px 23px;
  border-top: 1px solid var(--border);
}

.required-info {
  color: #929bad;
  font-size: 9px;
}

.footer-actions {
  display: flex;
  gap: 8px;
}

.btn-cancel,
.btn-submit {
  height: 36px;
  padding: 0 15px;
  border-radius: 6px;
  font-size: 10px;
  font-weight: 600;
  cursor: pointer;
}

.btn-cancel {
  border: 1px solid #e2e7ef;
  background: white;
  color: #68758a;
}

.btn-submit {
  border: 0;
  background: var(--primary);
  color: white;
}

.btn-submit:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.modal-enter-active,
.modal-leave-active {
  transition: opacity 0.2s ease;
}

.modal-enter-from,
.modal-leave-to {
  opacity: 0;
}

@media (max-width: 550px) {
  .modal-overlay {
    padding: 10px;
  }

  .assessment-modal {
    max-height: 95vh;
  }

  .modal-header,
  .modal-body,
  .modal-footer {
    padding-left: 15px;
    padding-right: 15px;
  }

  .modal-footer {
    align-items: flex-start;
    flex-direction: column;
  }

  .footer-actions {
    width: 100%;
  }

  .footer-actions button {
    flex: 1;
  }
}
</style>
