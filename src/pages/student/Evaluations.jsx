import { ClipboardList } from "lucide-react";
import { Page } from "@/layouts/Page";
import { Delta } from "@/components/domain/Delta";
import { Badge, Card, EmptyState, ErrorState, SkeletonList } from "@/components/ui";
import { useQuery } from "@/hooks/useQuery";
import { evaluationService } from "@/services";
import { bmi, bmiLabel } from "@/domain/evaluations";
import { fmtDate } from "@/domain/dates";
import { decimal } from "@/domain/format";
import layout from "@/styles/layout.module.css";
import styles from "./Evaluations.module.css";

export default function Evaluations() {
  const list = useQuery("me:avaliacoes", () => evaluationService.list());
  return (
    <Page title="Avaliações" subtitle="Sua evolução física registrada pelos professores." docTitle="Avaliações">
      {list.isLoading && <SkeletonList count={3} height={130} />}
      {list.isError && <ErrorState error={list.error} onRetry={list.refetch} />}
      {list.data?.length === 0 && (
        <EmptyState icon={ClipboardList} title="Nenhuma avaliação ainda">
          Agende sua avaliação física com um professor na academia.
        </EmptyState>
      )}
      {list.data?.length > 0 && (
        <ol className={layout.cards} aria-label="Avaliações, da mais recente para a mais antiga">
          {list.data.map((e, i) => {
            const prev = list.data[i + 1];
            return (
              <li key={e.id} style={{ "--i": i }} className={styles.item}>
                <Card to={`/avaliacoes/${e.id}`} glow={i === 0} className={styles.card}>
                  <div className={layout.between}>
                    <span className={styles.date}>{fmtDate(e.data)}</span>
                    {i === 0 && <Badge tone="primary">Mais recente</Badge>}
                  </div>
                  <p className={layout.tiny}>Por {e.professorNome}</p>
                  <dl className={styles.stats}>
                    <div>
                      <dt>Peso</dt>
                      <dd>
                        {decimal(e.peso)} kg <Delta current={e.peso} previous={prev?.peso} unit=" kg" lowerIsBetter />
                      </dd>
                    </div>
                    <div>
                      <dt>Gordura</dt>
                      <dd>
                        {decimal(e.gordura)}% <Delta current={e.gordura} previous={prev?.gordura} unit="%" lowerIsBetter />
                      </dd>
                    </div>
                    <div>
                      <dt>IMC</dt>
                      <dd>
                        {decimal(bmi(e))} <span className={layout.tiny}>{bmiLabel(bmi(e))}</span>
                      </dd>
                    </div>
                  </dl>
                </Card>
              </li>
            );
          })}
        </ol>
      )}
    </Page>
  );
}
