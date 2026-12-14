import { useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ChevronRight, Search, SearchX, Users, X } from "lucide-react";
import { Page } from "@/layouts/Page";
import { Avatar, Button, Chips, EmptyState, ErrorState, IconButton, Input, SkeletonList, StatusBadge } from "@/components/ui";
import { useAuth } from "@/contexts/AuthContext";
import { useDevice } from "@/hooks/useDevice";
import { useQuery } from "@/hooks/useQuery";
import { studentService } from "@/services";
import { matchesSearch } from "@/domain/format";
import { lastWorkoutText } from "@/domain/students";
import layout from "@/styles/layout.module.css";
import styles from "./Students.module.css";

const FILTERS = [
  { id: "todos", label: "Todos", test: () => true },
  { id: "ativo", label: "Ativos", test: (a) => a.status === "ativo" },
  { id: "vencendo", label: "Vencendo", test: (a) => a.status === "vencendo" },
  { id: "vencido", label: "Vencidos", test: (a) => a.status === "vencido" },
  { id: "cancelado", label: "Cancelados", test: (a) => a.status === "cancelado" },
  { id: "inativos", label: "Sem treinar", test: (a) => a.inativo },
  { id: "meus", label: "Meus alunos", test: (a, me) => a.professorResponsavel?.id === me },
];

export default function Students() {
  const { user } = useAuth();
  const { isMobile } = useDevice();
  const [params, setParams] = useSearchParams();
  const students = useQuery("alunos", studentService.list);
  const filter = FILTERS.some((f) => f.id === params.get("filtro")) ? params.get("filtro") : "todos";
  const q = params.get("q") ?? "";

  const update = (key, value) => {
    const next = new URLSearchParams(params);
    if (value && value !== "todos") next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };

  const all = useMemo(() => students.data ?? [], [students.data]);
  const counts = useMemo(() => Object.fromEntries(FILTERS.map((f) => [f.id, all.filter((a) => f.test(a, user.id)).length])), [all, user.id]);
  const test = FILTERS.find((f) => f.id === filter).test;
  const list = all.filter((a) => test(a, user.id) && matchesSearch(`${a.nome} ${a.nomeUsuario} ${a.email}`, q));

  return (
    <Page title="Alunos" subtitle="Acompanhe planos, frequência e treinos de cada aluno." docTitle="Alunos" width="wide">
      <div className={layout.stack}>
        <div className={styles.tools}>
          <div className={styles.search}>
            <label htmlFor="busca-aluno" className="sr-only">
              Buscar aluno
            </label>
            <Input id="busca-aluno" icon={Search} type="search" placeholder="Buscar por nome, usuário ou e-mail" value={q} onChange={(e) => update("q", e.target.value)} autoComplete="off" />
            {q && (
              <IconButton size="sm" ghost label="Limpar busca" className={styles.clear} onClick={() => update("q", "")}>
                <X />
              </IconButton>
            )}
          </div>
          <Chips label="Filtrar alunos" items={FILTERS.map((f) => ({ id: f.id, label: f.label, count: students.data ? counts[f.id] : undefined }))} value={filter} onChange={(v) => update("filtro", v)} />
        </div>

        <p className={layout.tiny} aria-live="polite">
          {students.data ? `${list.length} ${list.length === 1 ? "aluno encontrado" : "alunos encontrados"}` : ""}
        </p>

        {students.isLoading && <SkeletonList count={5} height={72} />}
        {students.isError && <ErrorState error={students.error} onRetry={students.refetch} />}
        {students.data && list.length === 0 && (
          <EmptyState
            icon={all.length ? SearchX : Users}
            title={all.length ? "Nenhum aluno encontrado" : "Nenhum aluno cadastrado"}
            action={
              (q || filter !== "todos") && (
                <Button variant="secondary" onClick={() => setParams({}, { replace: true })}>
                  Limpar filtros
                </Button>
              )
            }
          >
            {all.length ? "Tente outro termo ou remova o filtro." : "Os alunos aparecem aqui assim que criam a conta."}
          </EmptyState>
        )}

        {list.length > 0 &&
          (isMobile ? (
            <ul className={styles.cards}>
              {list.map((a, i) => (
                <li key={a.id} style={{ "--i": i }}>
                  <Link to={`/professor/alunos/${a.id}`} className={styles.card}>
                    <Avatar name={a.nome} size={44} status={a.inativo ? "bad" : undefined} />
                    <span className={styles.cardText}>
                      <strong>{a.nome}</strong>
                      <span>
                        {a.plano?.nome ?? "Sem plano"} · {lastWorkoutText(a.diasSemTreinar)}
                      </span>
                    </span>
                    <StatusBadge status={a.status} />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <caption className="sr-only">Lista de alunos</caption>
                <thead>
                  <tr>
                    <th scope="col">Aluno</th>
                    <th scope="col">Plano</th>
                    <th scope="col">Situação</th>
                    <th scope="col">Último treino</th>
                    <th scope="col" className={styles.optional}>Na semana</th>
                    <th scope="col" className={styles.optional}>Professor</th>
                    <th scope="col">
                      <span className="sr-only">Abrir</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {list.map((a) => (
                    <tr key={a.id}>
                      <th scope="row">
                        <Link to={`/professor/alunos/${a.id}`} className={styles.nameCell}>
                          <Avatar name={a.nome} size={36} />
                          <span>
                            <strong>{a.nome}</strong>
                            <span>@{a.nomeUsuario}</span>
                          </span>
                        </Link>
                      </th>
                      <td>{a.plano?.nome ?? "—"}</td>
                      <td>
                        <StatusBadge status={a.status} />
                      </td>
                      <td className={a.inativo ? styles.warn : undefined}>{lastWorkoutText(a.diasSemTreinar)}</td>
                      <td className={styles.optional}>{a.treinosSemana}</td>
                      <td className={styles.optional}>{a.professorResponsavel?.id === user.id ? "Você" : (a.professorResponsavel?.nome ?? "—")}</td>
                      <td>
                        <ChevronRight className={styles.chev} aria-hidden="true" />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
      </div>
    </Page>
  );
}
