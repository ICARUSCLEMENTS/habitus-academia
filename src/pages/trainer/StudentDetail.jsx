import { useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { ClipboardList, Dumbbell, FileText, UserRound, UserCheck } from "lucide-react";
import { Page } from "@/layouts/Page";
import { Avatar, Badge, Button, Card, ConfirmDialog, ErrorState, SkeletonList, StatusBadge, TabPanel, Tabs, useToast } from "@/components/ui";
import { useAuth } from "@/contexts/AuthContext";
import { useMutation } from "@/hooks/useMutation";
import { useQuery } from "@/hooks/useQuery";
import { studentService } from "@/services";
import { lastWorkoutText } from "@/domain/students";
import { firstName } from "@/domain/format";
import { DataTab } from "./student/DataTab";
import { WorkoutsTab } from "./student/WorkoutsTab";
import { EvaluationTab } from "./student/EvaluationTab";
import { ContractTab } from "./student/ContractTab";
import styles from "./student/Student.module.css";

const TABS = [
  { id: "dados", label: "Dados", icon: UserRound },
  { id: "treinos", label: "Treinos", icon: Dumbbell },
  { id: "avaliacao", label: "Avaliação", icon: ClipboardList },
  { id: "contrato", label: "Contrato", icon: FileText },
];

export default function StudentDetail() {
  const { alunoId } = useParams();
  const { user } = useAuth();
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const tab = TABS.some((t) => t.id === params.get("aba")) ? params.get("aba") : "dados";
  const student = useQuery(`aluno:${alunoId}`, () => studentService.get(alunoId));
  const [confirmFollow, setConfirmFollow] = useState(false);
  const s = student.data;
  const resumo = s?.resumo;
  const isMine = resumo?.professorResponsavel?.id === user.id;

  const follow = useMutation(() => studentService.follow(alunoId), {
    invalidates: [`aluno:${alunoId}`, "alunos", "painel"],
    onSuccess: () => {
      setConfirmFollow(false);
      toast.success("Acompanhamento assumido", { description: `${firstName(s.nome)} agora é acompanhado(a) por você.` });
    },
    onError: (err) => toast.error("Não foi possível assumir", { description: err.message }),
  });

  return (
    <Page title={s ? s.nome : "Aluno"} back="/professor/alunos" docTitle={s?.nome ?? "Aluno"} width="wide">
      {student.isLoading && <SkeletonList count={3} height={140} />}
      {student.isError && <ErrorState error={student.error} onRetry={student.refetch} title={student.error?.status === 404 ? "Aluno não encontrado" : undefined} />}
      {s && (
        <div className={styles.wrap}>
          <Card glow className={styles.head}>
            <Avatar name={s.nome} size={64} status={resumo.inativo ? "bad" : "ok"} />
            <div className={styles.headText}>
              <div className={styles.headLine}>
                <h2 className={styles.name}>{s.nome}</h2>
                <StatusBadge status={resumo.status} />
              </div>
              <p className={styles.headMeta}>
                @{s.nomeUsuario} · {resumo.plano?.nome ?? "Sem plano"} · {lastWorkoutText(resumo.diasSemTreinar)}
              </p>
              <p className={styles.headMeta}>
                Professor responsável:{" "}
                {isMine ? <Badge tone="soft">Você</Badge> : <strong>{resumo.professorResponsavel?.nome ?? "nenhum"}</strong>}
              </p>
            </div>
            {!isMine && (
              <Button variant="secondary" onClick={() => setConfirmFollow(true)} className={styles.follow}>
                <UserCheck aria-hidden="true" /> Assumir acompanhamento
              </Button>
            )}
          </Card>

          <Tabs
            tabs={TABS}
            value={tab}
            idPrefix="ficha"
            label="Seções da ficha do aluno"
            onChange={(id) => {
              const next = new URLSearchParams(params);
              next.set("aba", id);
              setParams(next, { replace: true });
            }}
          />
          <TabPanel id={tab} idPrefix="ficha">
            {tab === "dados" && <DataTab student={s} />}
            {tab === "treinos" && <WorkoutsTab alunoId={alunoId} />}
            {tab === "avaliacao" && <EvaluationTab alunoId={alunoId} />}
            {tab === "contrato" && <ContractTab alunoId={alunoId} />}
          </TabPanel>
        </div>
      )}
      <ConfirmDialog
        open={confirmFollow}
        onClose={() => setConfirmFollow(false)}
        onConfirm={() => follow.mutate()}
        loading={follow.isPending}
        title="Assumir o acompanhamento?"
        description={s ? `Você passará a ser o professor responsável por ${s.nome}${resumo?.professorResponsavel ? ` no lugar de ${resumo.professorResponsavel.nome}` : ""}.` : ""}
        confirmLabel="Assumir"
      />
    </Page>
  );
}
