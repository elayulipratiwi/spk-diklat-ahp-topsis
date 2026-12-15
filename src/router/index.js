import { createRouter, createWebHistory } from "vue-router";

import AppLayout from "../components/layout/AppLayout.vue";
import ComingSoonView from "../views/ComingSoonView.vue";
import DashboardView from "../views/DashboardView.vue";
import TrainingBatchesView from "../views/TrainingBatchesView.vue";
import ParticipantsView from "../views/ParticipantsView.vue";
import CriteriaView from "../views/CriteriaView.vue";
import ScalesView from "../views/ScalesView.vue";
import AssessmentsView from "../views/AssessmentsView.vue";
import AHPView from "../views/AHPView.vue";
import AHPResultView from "../views/AHPResultView.vue";
import TOPSISView from "../views/TOPSISView.vue";
import RankingView from "../views/RankingView.vue";
import HistoryView from "../views/HistoryView.vue";

const routes = [
  {
    path: "/",
    component: AppLayout,
    children: [
      {
        path: "",
        name: "dashboard",
        component: DashboardView,
        meta: { title: "Dashboard" },
      },
      {
        path: "training-batches",
        name: "training-batches",
        component: TrainingBatchesView,
        meta: { title: "Batch Pelatihan" },
      },
      {
        path: "participants",
        name: "participants",
        component: ParticipantsView,
        meta: { title: "Data Peserta" },
      },
      {
        path: "criteria",
        name: "criteria",
        component: CriteriaView,
        meta: { title: "Data Kriteria" },
      },
      {
        path: "scales",
        name: "scales",
        component: ScalesView,
        meta: { title: "Skala Penilaian" },
      },
      {
        path: "assessments",
        name: "assessments",
        component: AssessmentsView,
        meta: { title: "Penilaian Peserta" },
      },
      {
        path: "ahp/comparison",
        name: "ahp-comparison",
        component: AHPView,
        meta: { title: "Perbandingan AHP" },
      },
      {
        path: "ahp/result",
        name: "ahp-result",
        component: AHPResultView,
        meta: { title: "Hasil Perhitungan AHP" },
      },
      {
        path: "topsis",
        name: "topsis",
        component: TOPSISView,
        meta: { title: "Perhitungan TOPSIS" },
      },
      {
        path: "ranking",
        name: "ranking",
        component: RankingView,
        meta: { title: "Perangkingan" },
      },
      {
        path: "history",
        name: "history",
        component: HistoryView,
        meta: { title: "Riwayat Perhitungan" },
      },
    ],
  },
];

const router = createRouter({
  // history: createWebHistory(),
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
});

export default router;
