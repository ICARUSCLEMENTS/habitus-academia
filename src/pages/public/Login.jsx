import { useState } from "react";
import { useLocation, useNavigate, Link } from "react-router-dom";
import { AtSign, GraduationCap, LogIn, UserRound } from "lucide-react";
import { AuthLayout } from "@/layouts/AuthLayout";
import { FormField } from "@/components/forms/FormField";
import { Button, Notice, Spinner, useToast } from "@/components/ui";
import { homePath, useAuth } from "@/contexts/AuthContext";
import { useForm } from "@/hooks/useForm";
import { rules } from "@/domain/validators";
import { firstName } from "@/domain/format";
import { config } from "@/config/env";
import styles from "./Public.module.css";

const DEMO = [
  { icon: UserRound, label: "Aluna", login: "maria@habitus.com" },
  { icon: GraduationCap, label: "Professor", login: "prof@habitus.com" },
];

const schema = {
  identificador: [rules.required("Informe seu e-mail ou nome de usuário.")],
  senha: [rules.required("Informe sua senha.")],
};

export default function Login() {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [demoPending, setDemoPending] = useState(null);

  const enter = async ({ identificador, senha }) => {
    const user = await login(identificador.trim(), senha);
    toast.success(`Olá, ${firstName(user.nome)}!`, { description: "Bom treino hoje." });
    const from = location.state?.from;
    navigate(from && from !== "/" ? from : homePath(user), { replace: true });
  };

  const form = useForm({ initialValues: { identificador: "", senha: "" }, schema, onSubmit: enter });

  /** Entra direto com uma conta de demonstração (os campos mostram o que foi usado). */
  const enterDemo = async (loginValue) => {
    if (demoPending || form.isSubmitting) return;
    const values = { identificador: loginValue, senha: "123456" };
    form.setValues(values);
    form.setErrors({});
    form.setFormError(null);
    setDemoPending(loginValue);
    try {
      await enter(values);
    } catch (err) {
      form.applyApiError(err);
      setDemoPending(null);
    }
  };

  return (
    <AuthLayout title="Entrar" subtitle="Acesse sua conta da Habitus Academia." docTitle="Entrar">
      <form className={styles.form} onSubmit={form.handleSubmit} noValidate>
        {form.formError && <Notice tone="danger">{form.formError}</Notice>}
        <FormField
          form={form}
          name="identificador"
          label="E-mail ou usuário"
          required
          icon={AtSign}
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="voce@email.com"
        />
        <FormField form={form} name="senha" label="Senha" required control="password" autoComplete="current-password" placeholder="Sua senha" />
        <Button type="submit" size="lg" block loading={form.isSubmitting} disabled={!!demoPending}>
          <LogIn aria-hidden="true" /> Entrar
        </Button>
      </form>

      <p className={styles.switch}>
        Ainda não tem conta? <Link to="/cadastro">Criar conta</Link>
      </p>

      {config.useMock && (
        <div className={styles.demo}>
          <p className={styles.demoTitle}>Contas de demonstração</p>
          <div className={styles.demoList}>
            {DEMO.map(({ icon: Icon, label, login: value }) => (
              <button key={value} type="button" className={styles.demoBtn} onClick={() => enterDemo(value)} aria-busy={demoPending === value || undefined} disabled={!!demoPending}>
                {demoPending === value ? <Spinner size={18} label="Entrando" /> : <Icon aria-hidden="true" />}
                <span>
                  <strong>Entrar como {label.toLowerCase()}</strong>
                  <span>{value}</span>
                </span>
              </button>
            ))}
          </div>
          <p className={styles.demoNote}>Senha das contas: 123456. Dados salvos apenas neste navegador (modo de demonstração).</p>
        </div>
      )}
    </AuthLayout>
  );
}
