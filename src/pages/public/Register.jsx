import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight, AtSign, Check, Phone, UserRound } from "lucide-react";
import { AuthLayout } from "@/layouts/AuthLayout";
import { FormField } from "@/components/forms/FormField";
import { Badge, Button, Field, Notice, RadioCards, Row, Skeleton, StrengthMeter, useToast } from "@/components/ui";
import { useAuth } from "@/contexts/AuthContext";
import { useForm } from "@/hooks/useForm";
import { useQuery } from "@/hooks/useQuery";
import { planService } from "@/services";
import { addMonths, fmtDate, toYmd } from "@/domain/dates";
import { brl, firstName, formatPhone, normalize } from "@/domain/format";
import { monthsLabel, planOriginalTotal, planTotal } from "@/domain/plans";
import { passwordStrength, rules, STRENGTH_LABEL } from "@/domain/validators";
import styles from "./Public.module.css";

const STEPS = [
  { title: "Seus dados", fields: ["nome", "nomeUsuario", "email", "telefone", "dataNascimento", "sexo"] },
  { title: "Acesso", fields: ["senha", "confirmarSenha"] },
  { title: "Plano", fields: ["planoId"] },
];

const SEX_OPTIONS = [
  { value: "feminino", label: "Feminino" },
  { value: "masculino", label: "Masculino" },
  { value: "outro", label: "Outro" },
];

const schema = {
  nome: [rules.required("Informe seu nome completo."), rules.fullName(), rules.maxLength(80)],
  nomeUsuario: [rules.required("Escolha um nome de usuário."), rules.username()],
  email: [rules.required("Informe seu e-mail."), rules.email(), rules.maxLength(100)],
  telefone: [rules.required("Informe seu telefone."), rules.phone()],
  dataNascimento: [rules.birthDate()],
  sexo: [rules.oneOf(["feminino", "masculino", "outro"], "Selecione uma opção.")],
  senha: [rules.required("Crie uma senha."), rules.minLength(6, "Use ao menos 6 caracteres."), rules.maxLength(64)],
  confirmarSenha: [rules.required("Repita a senha."), rules.matches("senha", "As senhas não conferem.")],
  planoId: [rules.required("Escolha um plano para continuar.")],
};

/** Sugestão de usuário a partir do nome: "Maria Nogueira" -> "maria.nogueira". */
function suggestUsername(nome) {
  const parts = normalize(nome).replace(/[^a-z\s]/g, "").split(/\s+/).filter(Boolean);
  if (parts.length < 2) return "";
  return `${parts[0]}.${parts[parts.length - 1]}`.slice(0, 30);
}

const stepOfField = (field) => Math.max(0, STEPS.findIndex((s) => s.fields.includes(field)));

export default function Register() {
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState("forward");
  const headingRef = useRef(null);
  const firstRender = useRef(true);
  const plans = useQuery("planos", planService.list);
  const today = toYmd();
  const maxBirth = useMemo(() => addMonths(today, -12 * 12), [today]);

  const form = useForm({
    initialValues: { nome: "", nomeUsuario: "", email: "", telefone: "", dataNascimento: "", sexo: "", senha: "", confirmarSenha: "", planoId: "pl-trimestral" },
    schema,
    onSubmit: async (v) => {
      try {
        const user = await register({
          nome: v.nome.trim(),
          nomeUsuario: v.nomeUsuario.trim(),
          email: v.email.trim(),
          telefone: v.telefone,
          dataNascimento: v.dataNascimento,
          sexo: v.sexo,
          senha: v.senha,
          planoId: v.planoId,
        });
        toast.success(`Conta criada! Bem-vindo(a), ${firstName(user.nome)}.`, { description: "Seu plano já está ativo." });
        navigate("/inicio", { replace: true });
      } catch (err) {
        // Erros de campos de etapas anteriores levam o usuário de volta à etapa certa.
        const fields = Object.keys(err?.fieldErrors ?? {});
        if (fields.length) {
          const target = Math.min(...fields.map(stepOfField));
          if (target !== step) {
            setDir("back");
            setStep(target);
          }
        }
        throw err;
      }
    },
  });

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    headingRef.current?.focus();
  }, [step]);

  const go = (next) => {
    setDir(next > step ? "forward" : "back");
    setStep(next);
  };

  const onSubmit = (e) => {
    e.preventDefault();
    if (step < STEPS.length - 1) {
      const errs = form.validateAll(STEPS[step].fields);
      if (Object.keys(errs).length) {
        form.focusFirstError(errs);
        return;
      }
      go(step + 1);
      return;
    }
    form.handleSubmit();
  };

  const suggestion = suggestUsername(form.values.nome);
  const score = passwordStrength(form.values.senha);
  const plan = plans.data?.find((p) => p.id === form.values.planoId);

  return (
    <AuthLayout title="Criar conta" subtitle="Leva menos de dois minutos." docTitle="Criar conta">
      <ol className={styles.steps} aria-label="Etapas do cadastro">
        {STEPS.map((s, i) => (
          <li key={s.title} className={styles.step} data-state={i < step ? "done" : i === step ? "current" : "todo"} aria-current={i === step ? "step" : undefined}>
            <span>
              {i + 1}. {s.title}
              {i < step && <span className="sr-only"> (concluída)</span>}
            </span>
          </li>
        ))}
      </ol>

      <form onSubmit={onSubmit} noValidate>
        <div key={step} className={styles.stepPanel} data-dir={dir}>
          <h2 ref={headingRef} tabIndex={-1} className="sr-only">
            Etapa {step + 1} de {STEPS.length}: {STEPS[step].title}
          </h2>
          {form.formError && <Notice tone="danger" className={styles.formNotice}>{form.formError}</Notice>}

          {step === 0 && (
            <div className={styles.form}>
              <FormField form={form} name="nome" label="Nome completo" required icon={UserRound} autoComplete="name" placeholder="Ex.: Maria Nogueira" maxLength={80} />
              <div>
                <FormField
                  form={form}
                  name="nomeUsuario"
                  label="Nome de usuário"
                  required
                  icon={AtSign}
                  autoComplete="username"
                  autoCapitalize="none"
                  spellCheck={false}
                  placeholder="maria.nogueira"
                  hint="Você poderá entrar com ele ou com o e-mail."
                  transform={(v) => v.toLowerCase().replace(/\s/g, "")}
                  maxLength={30}
                />
                {suggestion && !form.values.nomeUsuario && (
                  <Button variant="ghost" size="sm" onClick={() => form.setValue("nomeUsuario", suggestion)} style={{ marginTop: "0.35rem" }}>
                    Usar “{suggestion}”
                  </Button>
                )}
              </div>
              <FormField form={form} name="email" label="E-mail" required type="email" inputMode="email" autoComplete="email" autoCapitalize="none" placeholder="voce@email.com" />
              <div className={styles.row2}>
                <FormField form={form} name="telefone" label="Telefone" required icon={Phone} type="tel" inputMode="tel" autoComplete="tel-national" placeholder="(84) 99999-9999" transform={formatPhone} />
                <FormField form={form} name="dataNascimento" label="Data de nascimento" required type="date" max={maxBirth} autoComplete="bday" />
              </div>
              <Field label="Sexo" required error={form.errors.sexo} name="sexo">
                <RadioCards name="sexo" label="Sexo" segmented value={form.values.sexo} onChange={(v) => form.setValue("sexo", v)} options={SEX_OPTIONS} />
              </Field>
            </div>
          )}

          {step === 1 && (
            <div className={styles.form}>
              <FormField form={form} name="senha" label="Senha" required control="password" autoComplete="new-password" placeholder="Mínimo de 6 caracteres" maxLength={64} />
              {form.values.senha && <StrengthMeter score={score} label={STRENGTH_LABEL[score]} />}
              <FormField form={form} name="confirmarSenha" label="Confirmar senha" required control="password" autoComplete="new-password" placeholder="Repita a senha" />
              <Notice tone="info">Dica: misture letras maiúsculas, minúsculas, números e símbolos.</Notice>
            </div>
          )}

          {step === 2 && (
            <div className={styles.form}>
              {plans.isLoading && <Skeleton height={220} radius="var(--r-xl)" />}
              {plans.isError && <Notice tone="danger">Não foi possível carregar os planos. {plans.error?.message}</Notice>}
              {plans.data && (
                <Field label="Escolha seu plano" required error={form.errors.planoId} name="planoId">
                  <RadioCards
                    name="planoId"
                    label="Planos"
                    value={form.values.planoId}
                    onChange={(v) => form.setValue("planoId", v)}
                    options={plans.data.map((p) => ({
                      value: p.id,
                      label: p.nome,
                      description: `${brl(p.valor)}/mês · ${monthsLabel(p.duracaoMeses)}`,
                      aside: p.desconto ? <Badge tone="primary">-{p.desconto}%</Badge> : null,
                    }))}
                  />
                </Field>
              )}
              {plan && (
                <div className={styles.summary} aria-live="polite">
                  <Row label="Início" value={fmtDate(today)} />
                  <Row label="Vencimento" value={fmtDate(addMonths(today, plan.duracaoMeses))} />
                  <Row label="Mensalidade" value={brl(plan.valor)} />
                  <div className={styles.summaryTotal}>
                    <span>Total do período</span>
                    <span>
                      {plan.desconto > 0 && <span className={styles.strike}>{brl(planOriginalTotal(plan))}</span>}
                      <strong>{brl(planTotal(plan))}</strong>
                    </span>
                  </div>
                </div>
              )}
              <p className={styles.demoNote}>Pagamento feito na recepção da academia. Nenhum dado de cartão é solicitado pelo app.</p>
            </div>
          )}
        </div>

        <div className={styles.nav}>
          {step > 0 && (
            <Button variant="secondary" size="lg" onClick={() => go(step - 1)} disabled={form.isSubmitting}>
              <ArrowLeft aria-hidden="true" /> Voltar
            </Button>
          )}
          <Button type="submit" size="lg" loading={form.isSubmitting} disabled={step === 2 && !plans.data}>
            {step < STEPS.length - 1 ? (
              <>
                Continuar <ArrowRight aria-hidden="true" />
              </>
            ) : (
              <>
                <Check aria-hidden="true" /> Criar conta
              </>
            )}
          </Button>
        </div>
      </form>

      <p className={styles.switch}>
        Já tem conta? <Link to="/login">Entrar</Link>
      </p>
    </AuthLayout>
  );
}
