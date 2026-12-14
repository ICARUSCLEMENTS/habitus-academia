import { useParams } from "react-router-dom";
import { Page } from "@/layouts/Page";
import { EvaluationView } from "@/components/domain/EvaluationView";
import { EmptyState, ErrorState, SkeletonList } from "@/components/ui";
import { useQuery } from "@/hooks/useQuery";
import { evaluationService } from "@/services";
import { fmtDate } from "@/domain/dates";

export default function EvaluationDetail() {
  const { avaliacaoId } = useParams();
  const list = useQuery("me:avaliacoes", () => evaluationService.list());
  const index = list.data?.findIndex((e) => e.id === avaliacaoId) ?? -1;
  const current = index >= 0 ? list.data[index] : null;
  const previous = index >= 0 ? list.data[index + 1] : null;

  return (
    <Page title={current ? `Avaliação ${fmtDate(current.data)}` : "Avaliação"} back="/avaliacoes" width="wide" docTitle="Avaliação">
      {list.isLoading && <SkeletonList count={3} height={140} />}
      {list.isError && <ErrorState error={list.error} onRetry={list.refetch} />}
      {list.data && !current && <EmptyState title="Avaliação não encontrada">Ela pode ter sido removida pelo professor.</EmptyState>}
      {current && <EvaluationView current={current} previous={previous} />}
    </Page>
  );
}
