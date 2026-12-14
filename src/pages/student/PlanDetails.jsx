import { useState } from "react";
import { Ban, RefreshCw } from "lucide-react";
import { Page } from "@/layouts/Page";
import { Card, ConfirmDialog, ErrorState, Row, SectionTitle, SkeletonList, StatusBadge, Button, useToast } from "@/components/ui";
import { useMutation } from "@/hooks/useMutation";
import { useQuery } from "@/hooks/useQuery";
import { planService } from "@/services";
import { fmtDate } from "@/domain/dates";
import { brl } from "@/domain/format";
import { monthsLabel, planOriginalTotal, planTotal, renewalEnd } from "@/domain/plans";
import { studentStatus } from "@/domain/students";
import layout from "@/styles/layout.module.css";
import { PlanStatusCard } from "./Plan";
import styles from "./Plan.module.css";

const ENROLLMENT_STATUS = { ativo: "ativo", cancelado: "cancelado", encerrado: "encerrado" };

export default function PlanDetails() {
  const toast = useToast();
  const enrollment = useQuery("me:matricula", () => planService.enrollment());
  const [confirm, setConfirm] = useState(null);
  const m = enrollment.data?.atual;

  const renew = useMutation(() => planService.renew(), {
    invalidates: ["me:"],
    onSuccess: (r) => {
      setConfirm(null);
      toast.success("Plano renovado!", { description: `Novo vencimento: ${fmtDate(r.dataVencimento)}.` });
    },
    onError: (err) => toast.error("Não foi possível renovar", { description: err.message }),
  });
  const cancel = useMutation(() => planService.cancel(), {
    invalidates: ["me:"],
    onSuccess: (r) => {
      setConfirm(null);
      toast.info("Plano cancelado", { description: `Seu acesso continua até ${fmtDate(r.dataVencimento)}.` });
    },
    onError: (err) => toast.error("Não foi possível cancelar", { description: err.message }),
  });

  const plan = m?.plano;
  const footer = m && (
    <div className={layout.footerActions}>
      {m.status === "ativo" && (
        <Button variant="dangerGhost" size="lg" onClick={() => setConfirm("cancel")}>
          <Ban aria-hidden="true" /> Cancelar plano
        </Button>
      )}
      <Button size="lg" onClick={() => setConfirm("renew")}>
        <RefreshCw aria-hidden="true" /> Renovar plano
      </Button>
    </div>
  );

  return (
    <Page title="Detalhes do plano" back="/plano" footer={footer} docTitle="Detalhes do plano">
      {enrollment.isLoading && <SkeletonList count={3} height={140} />}
      {enrollment.isError && <ErrorState error={enrollment.error} onRetry={enrollment.refetch} />}
      {m && plan && (
        <div className={layout.split}>
          <div className={layout.stack}>
            <PlanStatusCard matricula={m} />
            <Card>
              <SectionTitle as="h2">Financeiro</SectionTitle>
              <div className={layout.stackSm}>
                <Row label="Mensalidade" value={brl(plan.valor)} />
                <Row label="Duração" value={monthsLabel(plan.duracaoMeses)} />
                {plan.desconto > 0 && <Row label="Desconto do plano" value={`${plan.desconto}% (de ${brl(planOriginalTotal(plan))})`} />}
                <Row label="Total do período" value={brl(planTotal(plan))} />
                <Row label="Último pagamento" value={fmtDate(m.dataPagamento)} />
                <Row label="Vencimento" value={fmtDate(m.dataVencimento)} />
              </div>
            </Card>
          </div>
          <aside className={layout.aside}>
            <Card>
              <SectionTitle as="h2">Histórico de matrículas</SectionTitle>
              <ul className={styles.history}>
                {enrollment.data.historico.map((h) => (
                  <li key={h.id}>
                    <div>
                      <strong>{h.plano?.nome}</strong>
                      <span>
                        {fmtDate(h.dataInicio)} – {fmtDate(h.dataVencimento)}
                      </span>
                    </div>
                    <StatusBadge status={h.id === m.id ? studentStatus(h) : ENROLLMENT_STATUS[h.status]} label={h.id === m.id ? undefined : h.status === "encerrado" ? "Encerrado" : undefined} />
                  </li>
                ))}
              </ul>
            </Card>
          </aside>
        </div>
      )}

      {m && plan && (
        <>
          <ConfirmDialog
            open={confirm === "renew"}
            onClose={() => setConfirm(null)}
            onConfirm={() => renew.mutate()}
            loading={renew.isPending}
            title={`Renovar ${plan.nome}?`}
            description={`Mais ${monthsLabel(plan.duracaoMeses)} por ${brl(planTotal(plan))}. Novo vencimento: ${fmtDate(renewalEnd(m, plan))}. O pagamento é feito na recepção.`}
            confirmLabel="Renovar"
          />
          <ConfirmDialog
            open={confirm === "cancel"}
            onClose={() => setConfirm(null)}
            onConfirm={() => cancel.mutate()}
            loading={cancel.isPending}
            title="Cancelar seu plano?"
            description={`Você continua com acesso até ${fmtDate(m.dataVencimento)}. Depois disso, o registro de treinos fica bloqueado até uma nova renovação.`}
            confirmLabel="Cancelar plano"
            cancelLabel="Manter plano"
            danger
          />
        </>
      )}
    </Page>
  );
}
