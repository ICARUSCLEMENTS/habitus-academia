import { Card, ErrorState, Row, SectionTitle, SkeletonList, StatusBadge } from "@/components/ui";
import { useQuery } from "@/hooks/useQuery";
import { planService } from "@/services";
import { fmtDate } from "@/domain/dates";
import { brl } from "@/domain/format";
import { monthsLabel, planTotal } from "@/domain/plans";
import { dueText, studentStatus } from "@/domain/students";
import { daysUntil } from "@/domain/dates";
import layout from "@/styles/layout.module.css";
import styles from "./Student.module.css";

/** Número de contrato legível derivado da matrícula (ex.: HB-2026-0412). */
function contractNumber(m) {
  const year = m.dataInicio.slice(0, 4);
  let hash = 0;
  for (const ch of m.id) hash = (hash * 31 + ch.charCodeAt(0)) % 10000;
  return `HB-${year}-${String(hash).padStart(4, "0")}`;
}

const STATUS_TEXT = { ativo: "Ativo", cancelado: "Cancelado", encerrado: "Encerrado" };

export function ContractTab({ alunoId }) {
  const data = useQuery(`aluno:${alunoId}:matricula`, () => planService.enrollment(alunoId));
  if (data.isLoading) return <SkeletonList count={2} height={160} />;
  if (data.isError) return <ErrorState error={data.error} onRetry={data.refetch} />;
  const m = data.data.atual;
  if (!m) return <ErrorState title="Sem matrícula" error={{ message: "Este aluno não possui contrato." }} />;
  const plan = m.plano;
  return (
    <div className={layout.split}>
      <Card glow>
        <div className={layout.between}>
          <div>
            <p className={layout.tiny}>Contrato</p>
            <p className={styles.contractNo}>{contractNumber(m)}</p>
          </div>
          <StatusBadge status={studentStatus(m)} />
        </div>
        <div className={layout.stackSm} style={{ marginTop: "1rem" }}>
          <Row label="Plano" value={plan?.nome} />
          <Row label="Mensalidade" value={brl(plan?.valor)} />
          <Row label="Duração" value={monthsLabel(plan?.duracaoMeses ?? 1)} />
          {plan?.desconto > 0 && <Row label="Desconto" value={`${plan.desconto}%`} />}
          <Row label="Total do período" value={brl(plan ? planTotal(plan) : 0)} />
          <Row label="Início" value={fmtDate(m.dataInicio)} />
          <Row label="Vencimento" value={`${fmtDate(m.dataVencimento)} · ${dueText(daysUntil(m.dataVencimento))}`} />
          <Row label="Último pagamento" value={fmtDate(m.dataPagamento)} />
        </div>
      </Card>
      <aside className={layout.aside}>
        <Card>
          <SectionTitle as="h3">Histórico de matrículas</SectionTitle>
          <ul className={styles.list}>
            {data.data.historico.map((h) => (
              <li key={h.id} className={styles.listItem}>
                <div>
                  <strong>{h.plano?.nome}</strong>
                  <span>
                    {fmtDate(h.dataInicio)} – {fmtDate(h.dataVencimento)}
                  </span>
                </div>
                <span>{STATUS_TEXT[h.status] ?? h.status}</span>
              </li>
            ))}
          </ul>
        </Card>
      </aside>
    </div>
  );
}
