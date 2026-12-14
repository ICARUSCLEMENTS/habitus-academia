import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { AppLayout } from "@/layouts/AppLayout";
import { FullScreenLoader } from "@/components/feedback/FullScreenLoader";
import { PageLoader } from "@/components/feedback/PageLoader";
import { PublicOnly, RequireAuth } from "./guards";

// Cada tela é carregada sob demanda (o primeiro acesso fica mais leve, principalmente no celular).
const Welcome = lazy(() => import("@/pages/public/Welcome"));
const Login = lazy(() => import("@/pages/public/Login"));
const Register = lazy(() => import("@/pages/public/Register"));

const Home = lazy(() => import("@/pages/student/Home"));
const Workouts = lazy(() => import("@/pages/student/Workouts"));
const WorkoutDetail = lazy(() => import("@/pages/student/WorkoutDetail"));
const Plan = lazy(() => import("@/pages/student/Plan"));
const PlanDetails = lazy(() => import("@/pages/student/PlanDetails"));
const Evaluations = lazy(() => import("@/pages/student/Evaluations"));
const EvaluationDetail = lazy(() => import("@/pages/student/EvaluationDetail"));
const History = lazy(() => import("@/pages/student/History"));

const Dashboard = lazy(() => import("@/pages/trainer/Dashboard"));
const Students = lazy(() => import("@/pages/trainer/Students"));
const StudentDetail = lazy(() => import("@/pages/trainer/StudentDetail"));
const WorkoutEditor = lazy(() => import("@/pages/trainer/WorkoutEditor"));
const Exercises = lazy(() => import("@/pages/trainer/Exercises"));
const Posts = lazy(() => import("@/pages/trainer/Posts"));

const Profile = lazy(() => import("@/pages/shared/Profile"));
const NotFound = lazy(() => import("@/pages/shared/NotFound"));

export function AppRoutes() {
  return (
    <Suspense fallback={<FullScreenLoader />}>
      <Routes>
        <Route element={<PublicOnly />}>
          <Route path="/" element={<Welcome />} />
          <Route path="/login" element={<Login />} />
          <Route path="/cadastro" element={<Register />} />
        </Route>

        <Route element={<RequireAuth />}>
          <Route element={<AppLayout fallback={<PageLoader />} />}>
            <Route element={<RequireAuth role="aluno" />}>
              <Route path="/inicio" element={<Home />} />
              <Route path="/treinos" element={<Workouts />} />
              <Route path="/treinos/:treinoId" element={<WorkoutDetail />} />
              <Route path="/plano" element={<Plan />} />
              <Route path="/plano/detalhes" element={<PlanDetails />} />
              <Route path="/avaliacoes" element={<Evaluations />} />
              <Route path="/avaliacoes/:avaliacaoId" element={<EvaluationDetail />} />
              <Route path="/historico" element={<History />} />
            </Route>

            <Route element={<RequireAuth role="professor" />}>
              <Route path="/professor" element={<Dashboard />} />
              <Route path="/professor/alunos" element={<Students />} />
              <Route path="/professor/alunos/:alunoId" element={<StudentDetail />} />
              <Route path="/professor/alunos/:alunoId/treinos/:treinoId" element={<WorkoutEditor />} />
              <Route path="/professor/exercicios" element={<Exercises />} />
              <Route path="/professor/recados" element={<Posts />} />
            </Route>

            <Route path="/perfil" element={<Profile />} />
            <Route path="/painel" element={<Navigate to="/professor" replace />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Route>
      </Routes>
    </Suspense>
  );
}
