import { Dumbbell, HeartPulse, History, House, LayoutDashboard, Megaphone, UserRound, Users, Wallet } from "lucide-react";

/** Menus de cada perfil. `short` é o rótulo usado na barra inferior do celular. */
export const STUDENT_NAV = [
  { to: "/inicio", label: "Início", short: "Início", icon: House, end: true },
  { to: "/treinos", label: "Treinos", short: "Treinos", icon: Dumbbell },
  { to: "/plano", label: "Plano", short: "Plano", icon: Wallet },
  { to: "/avaliacoes", label: "Avaliação física", short: "Avaliação", icon: HeartPulse },
  { to: "/historico", label: "Histórico", short: "Histórico", icon: History },
  { to: "/perfil", label: "Meu perfil", short: "Perfil", icon: UserRound, hideInBottomNav: true },
];

export const TRAINER_NAV = [
  { to: "/professor", label: "Painel", short: "Painel", icon: LayoutDashboard, end: true },
  { to: "/professor/alunos", label: "Alunos", short: "Alunos", icon: Users },
  { to: "/professor/exercicios", label: "Exercícios", short: "Exercícios", icon: Dumbbell },
  { to: "/professor/recados", label: "Recados", short: "Recados", icon: Megaphone },
  { to: "/perfil", label: "Meu perfil", short: "Perfil", icon: UserRound },
];

export const navFor = (user) => (user?.perfil === "professor" ? TRAINER_NAV : STUDENT_NAV);
