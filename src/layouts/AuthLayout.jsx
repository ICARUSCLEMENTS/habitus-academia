import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { gymBackground } from "@/assets/media";
import { Brand } from "@/components/brand/Brand";
import { IconButton } from "@/components/ui";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import styles from "./AuthLayout.module.css";

/**
 * Telas de entrada e cadastro. No celular o formulário fica sobre a foto (como no protótipo);
 * no desktop a tela é dividida: foto com a mensagem da marca à esquerda e formulário à direita.
 */
export function AuthLayout({ title, subtitle, docTitle, children }) {
  const navigate = useNavigate();
  const location = useLocation();
  useDocumentTitle(docTitle ?? title);
  return (
    <div className={styles.screen}>
      <div className={styles.visual} aria-hidden="true">
        <img src={gymBackground} alt="" className={styles.bg} />
        <div className={styles.shade} />
        <div className={styles.visualText}>
          <p className={styles.kicker}>Habitus Academia</p>
          <p className={styles.slogan}>
            Faça do treino
            <br />o seu hábito
          </p>
        </div>
      </div>
      <div className={styles.panel}>
        <div className={styles.top}>
          <IconButton label="Voltar" className={styles.backBtn} onClick={() => (location.key !== "default" ? navigate(-1) : navigate("/"))}>
            <ArrowLeft />
          </IconButton>
          <Link to="/" aria-label="Habitus Academia — página inicial">
            <Brand size="sm" />
          </Link>
        </div>
        <main className={styles.body}>
          <h1 className={styles.title}>{title}</h1>
          <p className={styles.subtitle}>{subtitle}</p>
          <div className={styles.card}>{children}</div>
        </main>
      </div>
    </div>
  );
}
