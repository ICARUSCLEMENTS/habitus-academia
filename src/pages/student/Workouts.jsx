import { Dumbbell } from "lucide-react";
import { Page } from "@/layouts/Page";
import { WorkoutCard } from "@/components/domain/WorkoutCard";
import { EmptyState, ErrorState, SectionTitle, SkeletonList } from "@/components/ui";
import { useWorkoutSession } from "@/features/workoutSession";
import { useQuery } from "@/hooks/useQuery";
import { workoutService } from "@/services";
import { WORKOUT_TYPES } from "@/domain/workouts";
import layout from "@/styles/layout.module.css";

export default function Workouts() {
  const workouts = useQuery("me:treinos", () => workoutService.listForStudent());
  const [session] = useWorkoutSession();
  const todayId = workouts.data?.agenda[new Date().getDay()];

  return (
    <Page title="Meus treinos" subtitle="Treinos montados pelo seu professor, organizados por tipo." docTitle="Treinos">
      {workouts.isLoading && <SkeletonList count={4} height={128} />}
      {workouts.isError && <ErrorState error={workouts.error} onRetry={workouts.refetch} />}
      {workouts.data && workouts.data.treinos.length === 0 && (
        <EmptyState icon={Dumbbell} title="Nenhum treino ainda">
          Seu professor ainda não montou seus treinos.
        </EmptyState>
      )}
      {workouts.data && (
        <div className={layout.stack}>
          {WORKOUT_TYPES.map((type) => {
            const list = workouts.data.treinos.filter((t) => t.tipo === type.id);
            if (!list.length) return null;
            return (
              <section key={type.id} aria-labelledby={`tipo-${type.id}`}>
                <SectionTitle id={`tipo-${type.id}`} aside={<span className={layout.tiny}>{type.description}</span>}>
                  {type.label}
                </SectionTitle>
                <div className={layout.cards}>
                  {list.map((t, i) => (
                    <WorkoutCard key={t.id} treino={t} to={`/treinos/${t.id}`} isToday={t.id === todayId} active={session?.treinoId === t.id} style={{ "--i": i }} />
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </Page>
  );
}
