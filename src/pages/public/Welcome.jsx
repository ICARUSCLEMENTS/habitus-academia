import { ArrowRight, CalendarCheck, Dumbbell, LineChart } from "lucide-react";
import { gymBackground } from "@/assets/media";
import { Brand } from "@/components/brand/Brand";
import { Button } from "@/components/ui";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import styles from "./Welcome.module.css";

const HIGHLIGHTS = [
  { icon: Dumbbell, title: "Sua ficha no bolso", text: "Treinos montados pelo seu professor, sem ficha de papel." },
  { icon: CalendarCheck, title: "Frequência em dia", text: "Registre cada treino e acompanhe sua sequência." },
  { icon: LineChart, title: "Evolução visível", text: "Avaliações físicas com comparação entre medições." },
];

export default function Welcome() {
  useDocumentTitle("Bem-vindo");
  return (
    <div className={styles.screen}>
      <img src={gymBackground} alt="" aria-hidden="true" className={styles.bg} />
      <div className={styles.shade} aria-hidden="true" />
      <header className={styles.top}>
        <Brand size="md" />
      </header>
      <main className={styles.main}>
        <div className={styles.copy}>
          <p className={styles.kicker}>Habitus Academia · App do aluno</p>
          <h1 className={styles.title}>
            Faça do treino
            <br />
            <span>o seu hábito</span>
          </h1>
          <p className={styles.lead}>Treinos, plano, avaliações e histórico da academia em um só lugar — no celular ou no computador.</p>
          <div className={styles.actions}>
            <Button size="xl" to="/login" block>
              Entrar <ArrowRight aria-hidden="true" />
            </Button>
            <Button size="xl" variant="glass" to="/cadastro" block>
              Criar conta
            </Button>
          </div>
          <p className={styles.trainer}>Professor? Use o mesmo botão “Entrar” com a sua conta da academia.</p>
        </div>
        <ul className={styles.highlights}>
          {HIGHLIGHTS.map(({ icon: Icon, title, text }, i) => (
            <li key={title} style={{ "--i": i }}>
              <span className={styles.hIcon} aria-hidden="true">
                <Icon />
              </span>
              <div>
                <strong>{title}</strong>
                <p>{text}</p>
              </div>
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
}
