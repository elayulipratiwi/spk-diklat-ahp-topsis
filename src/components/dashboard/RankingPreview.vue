
<script setup>
import { RouterLink } from 'vue-router'
import { Trophy, ArrowRight } from 'lucide-vue-next'

defineProps({
  rankings: {
    type: Array,
    default: () => []
  }
})

const formatPreference = (value) =>
  Number(value).toFixed(6)
</script>

<template>
  <section class="card ranking-card">
    <div class="card-header">
      <div>
        <h3>Ranking Peserta Terbaik</h3>
        <p>Lima peserta dengan nilai preferensi tertinggi</p>
      </div>

      <RouterLink to="/ranking" class="view-all">
        Lihat semua
        <ArrowRight :size="13" />
      </RouterLink>
    </div>

    <div v-if="rankings.length">
      <div
        v-for="item in rankings"
        :key="item.id"
        class="ranking-item"
      >
        <div class="ranking-position">
          <Trophy
            v-if="item.rank === 1"
            :size="17"
            class="gold"
          />

          <span v-else>
            {{ String(item.rank).padStart(2, '0') }}
          </span>
        </div>

        <div class="ranking-person">
          <strong>{{ item.participant?.name }}</strong>
          <span>{{ item.participant?.code }}</span>
        </div>

        <div class="ranking-score">
          <strong>
            {{ formatPreference(item.preference_value) }}
          </strong>
          <span>Preferensi</span>
        </div>
      </div>
    </div>

    <div v-else class="empty-ranking">
      <div class="empty-icon">
        <Trophy :size="25" />
      </div>

      <strong>Belum ada hasil perangkingan</strong>

      <p>
        Jalankan perhitungan AHP dan TOPSIS untuk
        menampilkan peserta terbaik.
      </p>

      <RouterLink to="/ahp/comparison">
        Mulai perhitungan
        <ArrowRight :size="13" />
      </RouterLink>
    </div>
  </section>
</template>

<style scoped>
.ranking-card {
  overflow: hidden;
}

.view-all {
  display: flex;
  align-items: center;
  gap: 5px;
  color: var(--primary);
  font-size: 10px;
  font-weight: 600;
}

.ranking-item {
  display: flex;
  align-items: center;
  gap: 13px;
  padding: 15px 22px;
  border-bottom: 1px solid #f1f3f7;
}

.ranking-item:last-child {
  border-bottom: 0;
}

.ranking-position {
  width: 32px;
  height: 32px;
  display: grid;
  place-items: center;
  background: #f5f6fa;
  color: #798399;
  border-radius: 8px;
  font-size: 11px;
  font-weight: 700;
  flex-shrink: 0;
}

.gold {
  color: #e8aa36;
}

.ranking-person {
  flex: 1;
  min-width: 0;
}

.ranking-person strong {
  display: block;
  font-size: 11px;
  margin-bottom: 5px;
}

.ranking-person span {
  font-size: 10px;
  color: #9ba3b2;
}

.ranking-score {
  text-align: right;
}

.ranking-score strong {
  display: block;
  font-size: 12px;
  color: var(--primary);
}

.ranking-score span {
  display: block;
  font-size: 9px;
  color: #9ba3b2;
  margin-top: 4px;
}

.empty-ranking {
  padding: 38px 25px;
  text-align: center;
}

.empty-icon {
  width: 55px;
  height: 55px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  margin: 0 auto 15px;
  background: #f3f5fa;
  color: #9ba3b2;
}

.empty-ranking strong {
  font-size: 12px;
}

.empty-ranking p {
  color: #929bad;
  font-size: 11px;
  line-height: 1.7;
  max-width: 260px;
  margin: 10px auto 16px;
}

.empty-ranking a {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: var(--primary);
  font-size: 11px;
  font-weight: 600;
}
</style>
