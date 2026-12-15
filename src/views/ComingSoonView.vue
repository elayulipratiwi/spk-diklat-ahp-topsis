
<script setup>
import { useRoute } from 'vue-router'
import { Construction } from 'lucide-vue-next'

const route = useRoute()
</script>

<template>
  <div class="page-container">
    <div class="page-heading">
      <h1>{{ route.meta.title }}</h1>
      <p>Pengelolaan sistem pendukung keputusan peserta diklat.</p>
    </div>

    <div class="coming-card">
      <Construction :size="35" />
      <h3>Halaman sedang dikembangkan</h3>
      <p>
        Fitur ini akan kita implementasikan pada tahap berikutnya.
      </p>
    </div>
  </div>
</template>

<style scoped>
.coming-card {
  min-height: 300px;
  background: white;
  border: 1px solid var(--border);
  border-radius: 12px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: #8b95a8;
  text-align: center;
  padding: 25px;
}

.coming-card h3 {
  color: #253047;
  font-size: 15px;
  margin: 17px 0 5px;
}

.coming-card p {
  font-size: 11px;
}
</style>
