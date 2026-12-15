
<script setup>
import { AlertTriangle, Trash2, X } from 'lucide-vue-next'

defineProps({
  open: Boolean,
  participant: {
    type: Object,
    default: null
  },
  loading: Boolean
})

const emit = defineEmits(['close', 'confirm'])
</script>

<template>
  <div
    v-if="open"
    class="delete-overlay"
    @click.self="emit('close')"
  >
    <div class="delete-modal">

      <button
        class="close-button"
        @click="emit('close')"
      >
        <X :size="18" />
      </button>

      <div class="warning-icon">
        <AlertTriangle :size="25" />
      </div>

      <h3>Hapus Peserta?</h3>

      <p>
        Apakah kamu yakin ingin menghapus peserta
        <strong>{{ participant?.name }}</strong>
        dengan kode
        <strong>{{ participant?.code }}</strong>?
      </p>

      <div class="warning-message">
        Tindakan ini tidak dapat dibatalkan.
      </div>

      <div class="delete-actions">
        <button
          class="cancel-button"
          @click="emit('close')"
        >
          Batal
        </button>

        <button
          class="delete-button"
          :disabled="loading"
          @click="emit('confirm')"
        >
          <Trash2 :size="14" />
          {{ loading ? 'Menghapus...' : 'Ya, Hapus' }}
        </button>
      </div>

    </div>
  </div>
</template>

<style scoped>
.delete-overlay {
  position: fixed;
  inset: 0;
  z-index: 210;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(15, 23, 42, 0.48);
  padding: 20px;
}

.delete-modal {
  position: relative;
  width: 100%;
  max-width: 390px;
  padding: 28px;
  text-align: center;
  background: white;
  border-radius: 13px;
}

.close-button {
  position: absolute;
  right: 17px;
  top: 17px;
  background: transparent;
  border: 0;
  color: #8992a4;
}

.warning-icon {
  width: 55px;
  height: 55px;
  display: grid;
  place-items: center;
  margin: 0 auto 17px;
  color: #dc9140;
  background: #fff4e6;
  border-radius: 50%;
}

.delete-modal h3 {
  font-size: 16px;
  margin: 0 0 12px;
}

.delete-modal p {
  font-size: 11px;
  line-height: 1.8;
  color: #7e899d;
}

.delete-modal p strong {
  color: #29344b;
}

.warning-message {
  background: #fff8ec;
  color: #b77d31;
  font-size: 10px;
  padding: 10px;
  border-radius: 6px;
  margin: 17px 0;
}

.delete-error {
  padding: 10px;
  margin-bottom: 12px;
  border-radius: 6px;
  background: #fff0f0;
  color: #c13e4b;
  font-size: 11px;
}

.delete-actions {
  display: flex;
  gap: 10px;
}

.delete-actions button {
  flex: 1;
  height: 39px;
  border-radius: 7px;
  font-size: 11px;
  font-weight: 600;
}

.cancel-button {
  background: white;
  border: 1px solid #e2e6ee;
  color: #69758a;
}

.delete-button {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  background: #e05260;
  color: white;
  border: 0;
}

.delete-button:disabled {
  opacity: 0.6;
}
</style>
