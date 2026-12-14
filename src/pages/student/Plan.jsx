import { useState } from "react";
import { ArrowRight, ArrowRightLeft, CalendarClock, Check } from "lucide-react";
import { Page } from "@/layouts/Page";
import { Badge, Button, Card, Dialog, EmptyState, ErrorState, Notice, ProgressBar, RadioCards, Row, SectionTitle, Skeleton, StatusBadge, useToast } from "@/components/ui";
import { useMutation } from "@/hooks/useMutation";
import { useQuery } from "@/hooks/useQuery";
import { planService } from "@/services";
import { addMonths, daysUntil, fmtDate, toYmd } from "@/domain/dates";
import { brl } from "@/domain/format";
import { monthsLabel, planOriginalTotal, planProgress, planTotal } from "@/domain/plans";
import { canTrain, dueText, studentStatus } from "@/domain/students";
import layout from "@/styles/layout.module.css";
import styles from "./Plan.module.css";

export function PlanStatusCard({ matricula }) {
  const status = studentStatus(matricula);
  const left = daysUntil(matricula.dataVencimento);
  return (
    <Card glow className={styles.status}>
      <div className={layout.between}>
        <p className={styles.eyebrow}>Plano atual</p>
        <StatusBadge status={status} />
      </div>
      <h2 className={styles.planName}>{matricula.plano?.nome ?? "Plano"}</h2>
      <p className={styles.price}>
        <strong>{brl(matricula.plano?.valor)}</strong>
        <span>/mês · {monthsLabel(matricula.plano?.duracaoMeses ?? 1)}</span>
      </p>
      <div className={styles.progress}>
        <ProgressBar value={planProgress(matricula)} label="Período do plano já utilizado" />
        <div className={styles.progressLabels}>
          <span>Início {fmtDate(matricula.dataInicio)}</span>
          <span>
            <CalendarClock aria-hidden="true" /> {dueText(left)} · {fmtDate(matricula.dataVencimento)}
          </span>
        </div>
      </div>
    </Card>
  );
}

function ChangePlanDialog({ open, onClose, plans, current }) {
  const toast = useToast();
  const [choice, setChoice] = useState(null);
  const options = plans.filter((p) => !(p.id === current.planoId && current.status === "ativo"));
  const selected = plans.find((p) => p.id === (choice ?? options[0]?.id));
  const today = toYmd();
  const change = useMutation((id) => planService.changePlan(id), {
    invalidates: ["me:"],
    onSuccess: (m) => {
      toast.success("Plano alterado", { description: `${m.plano.nome} ativo até ${fmtDate(m.dataVencimento)}.` });
      onClose();
    },
    onError: (err) => toast.error("Não foi possível alterar o plano", { description: err.message }),
  });
  return (
    <Dialog
      open={open}
      onClose={change.isPending ? () => {} : onClose}
      title="Alterar plano"
      description="O novo plano começa a contar hoje."
      footer={
        <div className={layout.footerActions}>
          <Button variant="secondary" onClick={onClose} disabled={change.isPending}>
            Voltar
          </Button>
          <Button onClick={() => change.mutate(selected.id)} loading={change.isPending} disabled={!selected}>
            <Check aria-hidden="true" /> Confirmar troca
          </Button>
        </div>
      }
    >
      <div className={layout.stackSm}>
        <RadioCards
          name="novo-plano"
          label="Planos disponíveis"
          value={selected?.id}
          onChange={setChoice}
          options={options.map((p) => ({
            value: p.id,
            label: p.nome,
            description: `${brl(p.valor)}/mês · ${monthsLabel(p.duracaoMeses)}`,
            aside: p.desconto ? <Badge tone="primary">-{p.desconto}%</Badge> : null,
          }))}
        />
        {selected && (
          <div className={styles.summaryBox} aria-live="polite">
            <Row label="Início" value={fmtDate(today)} />
            <Row label="Novo vencimento" value={fmtDate(addMonths(today, selected.duracaoMeses))} />
            <Row
              label="Total do período"
              value={
                <>
                  {selected.desconto > 0 && <s className={layout.tiny}>{brl(planOriginalTotal(selected))}</s>} {brl(planTotal(selected))}
                </>
              }
            />
          </div>
        )}
        {current.status === "ativo" && daysUntil(current.dataVencimento) > 0 && (
          <Notice tone="warning">O período restante do plano atual ({fmtDate(current.dataVencimento)}) será encerrado na troca.</Notice>
        )}
      </div>
    </Dialog>
  );
}

export default function Plan() {
  const enrollment = useQuery("me:matricula", () => planService.enrollment());
  const plans = useQuery("planos", planService.list);
  const [changing, setChanging] = useState(false);
  const m = enrollment.data?.atual;
  const status = m ? studentStatus(m) : null;

  return (
    <Page title="Meu plano" subtitle="Situação da sua matrícula na Habitus Academia." docTitle="Meu plano">
      {enrollment.isLoading && <Skeleton height={240} radius="var(--r-2xl)" />}
      {enrollment.isError && <ErrorState error={enrollment.error} onRetry={enrollment.refetch} />}
      {enrollment.data && !m && <EmptyState title="Sem matrícula">Procure a recepção para escolher um plano.</EmptyState>}
      {m && (
        <div className={layout.split}>
          <div className={layout.stack}>
            <PlanStatusCard matricula={m} />
            {status === "vencendo" && <Notice tone="warning">Seu plano está perto de vencer. Renove para manter o acesso sem interrupção.</Notice>}
            {status === "vencido" && <Notice tone="danger">Plano vencido: o registro de treinos está bloqueado até a renovação.</Notice>}
            {status === "cancelado" && (
              <Notice tone="warning">
                Plano cancelado. {canTrain(m) ? `Você ainda pode treinar até ${fmtDate(m.dataVencimento)}.` : "O acesso já terminou."} Para voltar, renove o plano.
              </Notice>
            )}
            <div className={layout.actionsRow}>
              <Button size="lg" to="/plano/detalhes">
                {status === "ativo" ? "Detalhes e renovação" : "Renovar plano"} <ArrowRight aria-hidden="true" />
              </Button>
              <Button size="lg" variant="secondary" onClick={() => setChanging(true)} disabled={!plans.data}>
                <ArrowRightLeft aria-hidden="true" /> Alterar plano
              </Button>
            </div>
          </div>
          <aside className={layout.aside}>
            <Card>
              <SectionTitle as="h2">Benefícios incluídos</SectionTitle>
              <ul className={styles.benefits}>
                {(m.plano?.beneficios ?? []).map((b) => (
                  <li key={b}>
                    <Check aria-hidden="true" /> {b}
                  </li>
                ))}
              </ul>
            </Card>
          </aside>
        </div>
      )}
      {m && plans.data && <ChangePlanDialog open={changing} onClose={() => setChanging(false)} plans={plans.data} current={m} />}
    </Page>
  );
}
