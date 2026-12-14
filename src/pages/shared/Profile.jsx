import { useMemo, useState } from "react";
import { DatabaseBackup, KeyRound, LogOut, Phone, Save, UserRound } from "lucide-react";
import { Page } from "@/layouts/Page";
import { useShell } from "@/layouts/ShellContext";
import { FormField } from "@/components/forms/FormField";
import { Avatar, Badge, Button, Card, ConfirmDialog, Field, Notice, RadioCards, Row, SectionTitle, Select, StrengthMeter, useToast } from "@/components/ui";
import { useAuth } from "@/contexts/AuthContext";
import { useDevice } from "@/hooks/useDevice";
import { useForm } from "@/hooks/useForm";
import { authService } from "@/services";
import { addMonths, ageFrom, fmtDate, toYmd } from "@/domain/dates";
import { formatPhone } from "@/domain/format";
import { passwordStrength, rules, STRENGTH_LABEL } from "@/domain/validators";
import { config } from "@/config/env";
import { resetDatabase } from "@/api/mock/database";
import layout from "@/styles/layout.module.css";
import styles from "./Profile.module.css";

const SEX_OPTIONS = [
  { value: "feminino", label: "Feminino" },
  { value: "masculino", label: "Masculino" },
  { value: "outro", label: "Outro" },
];
const SHIFTS = ["Manhã", "Tarde", "Noite"].map((t) => ({ value: t, label: t }));

function ProfileForm({ user, onSaved }) {
  const isStudent = user.perfil === "aluno";
  const initialValues = useMemo(
    () => ({
      nome: user.nome ?? "",
      nomeUsuario: user.nomeUsuario ?? "",
      email: user.email ?? "",
      telefone: user.telefone ?? "",
      sexo: user.sexo ?? "",
      dataNascimento: user.dataNascimento ?? "",
      turno: user.turno ?? "Manhã",
    }),
    [user],
  );
  const schema = useMemo(
    () => ({
      nome: [rules.required("Informe seu nome."), rules.fullName(), rules.maxLength(80)],
      nomeUsuario: [rules.required("Informe um nome de usuário."), rules.username()],
      email: [rules.required("Informe o e-mail."), rules.email()],
      telefone: [rules.required("Informe o telefone."), rules.phone()],
      sexo: [rules.oneOf(["feminino", "masculino", "outro"], "Selecione uma opção.")],
      ...(isStudent ? { dataNascimento: [rules.birthDate()] } : {}),
    }),
    [isStudent],
  );
  const form = useForm({
    initialValues,
    schema,
    onSubmit: async (v) => {
      const updated = await authService.updateProfile({
        nome: v.nome.trim(),
        nomeUsuario: v.nomeUsuario.trim(),
        email: v.email.trim(),
        telefone: v.telefone,
        sexo: v.sexo,
        ...(isStudent ? { dataNascimento: v.dataNascimento } : { turno: v.turno }),
      });
      onSaved(updated);
      form.reset({ ...v, nome: updated.nome, nomeUsuario: updated.nomeUsuario, email: updated.email });
    },
  });
  const dirty = Object.keys(initialValues).some((k) => String(form.values[k] ?? "") !== String(initialValues[k] ?? ""));

  return (
    <form onSubmit={form.handleSubmit} noValidate className={layout.stackSm}>
      {form.formError && <Notice tone="danger">{form.formError}</Notice>}
      <FormField form={form} name="nome" label="Nome completo" required icon={UserRound} autoComplete="name" maxLength={80} />
      <div className={layout.grid2}>
        <FormField form={form} name="nomeUsuario" label="Nome de usuário" required autoCapitalize="none" spellCheck={false} transform={(v) => v.toLowerCase().replace(/\s/g, "")} maxLength={30} />
        <FormField form={form} name="email" label="E-mail" required type="email" autoComplete="email" autoCapitalize="none" />
      </div>
      <div className={layout.grid2}>
        <FormField form={form} name="telefone" label="Telefone" required icon={Phone} type="tel" inputMode="tel" transform={formatPhone} />
        {isStudent ? (
          <FormField form={form} name="dataNascimento" label="Data de nascimento" required type="date" max={addMonths(toYmd(), -144)} />
        ) : (
          <Field label="Turno" name="turno">
            <Select value={form.values.turno} onChange={(v) => form.setValue("turno", v)} options={SHIFTS} aria-label="Turno" />
          </Field>
        )}
      </div>
      <Field label="Sexo" required error={form.errors.sexo} name="sexo">
        <RadioCards name="sexo" label="Sexo" segmented value={form.values.sexo} onChange={(v) => form.setValue("sexo", v)} options={SEX_OPTIONS} />
      </Field>
      <div className={layout.inline}>
        <Button type="submit" loading={form.isSubmitting} disabled={!dirty}>
          <Save aria-hidden="true" /> Salvar alterações
        </Button>
        {dirty && (
          <Button variant="ghost" onClick={() => form.reset(initialValues)} disabled={form.isSubmitting}>
            Descartar
          </Button>
        )}
      </div>
    </form>
  );
}

function PasswordForm() {
  const toast = useToast();
  const form = useForm({
    initialValues: { senhaAtual: "", novaSenha: "", confirmar: "" },
    schema: {
      senhaAtual: [rules.required("Informe a senha atual.")],
      novaSenha: [rules.required("Informe a nova senha."), rules.minLength(6, "Use ao menos 6 caracteres.")],
      confirmar: [rules.required("Repita a nova senha."), rules.matches("novaSenha", "As senhas não conferem.")],
    },
    onSubmit: async (v) => {
      await authService.changePassword(v.senhaAtual, v.novaSenha);
      toast.success("Senha alterada", { description: "Use a nova senha no próximo acesso." });
      form.reset({ senhaAtual: "", novaSenha: "", confirmar: "" });
    },
  });
  const score = passwordStrength(form.values.novaSenha);
  return (
    <form onSubmit={form.handleSubmit} noValidate className={layout.stackSm}>
      {form.formError && <Notice tone="danger">{form.formError}</Notice>}
      <FormField form={form} name="senhaAtual" label="Senha atual" required control="password" autoComplete="current-password" />
      <FormField form={form} name="novaSenha" label="Nova senha" required control="password" autoComplete="new-password" maxLength={64} />
      {form.values.novaSenha && <StrengthMeter score={score} label={STRENGTH_LABEL[score]} />}
      <FormField form={form} name="confirmar" label="Confirmar nova senha" required control="password" autoComplete="new-password" />
      <div>
        <Button type="submit" variant="secondary" loading={form.isSubmitting}>
          <KeyRound aria-hidden="true" /> Alterar senha
        </Button>
      </div>
    </form>
  );
}

export default function Profile() {
  const { user, setUser } = useAuth();
  const { requestLogout } = useShell();
  const { isMobile } = useDevice();
  const toast = useToast();
  const [resetOpen, setResetOpen] = useState(false);
  const [resetting, setResetting] = useState(false);
  const isStudent = user.perfil === "aluno";

  const resetDemo = () => {
    setResetting(true);
    resetDatabase();
    authService.clearToken();
    window.localStorage.removeItem(config.storageKeys.workoutSession);
    window.location.assign("/login");
  };

  return (
    <Page title="Meu perfil" subtitle="Seus dados de acesso e contato." docTitle="Meu perfil" width="narrow">
      <div className={layout.stack}>
        <Card glow className={styles.head}>
          <Avatar name={user.nome} size={72} />
          <div className={styles.headText}>
            <h2 className={styles.name}>{user.nome}</h2>
            <p className={layout.muted}>@{user.nomeUsuario}</p>
            <div className={layout.inline}>
              <Badge tone="soft">{isStudent ? "Aluno" : "Professor"}</Badge>
              {!isStudent && user.turno && <Badge tone="neutral">Turno {user.turno}</Badge>}
              {isStudent && user.dataNascimento && <Badge tone="neutral">{ageFrom(user.dataNascimento)} anos</Badge>}
            </div>
          </div>
        </Card>

        {isStudent && (
          <Card>
            <SectionTitle as="h2" aside={<Button variant="ghost" size="sm" to="/plano">Ver plano</Button>}>
              Matrícula
            </SectionTitle>
            <Row label="Aluno desde" value={fmtDate(user.dataMatricula)} />
          </Card>
        )}

        <Card>
          <SectionTitle as="h2">Dados pessoais</SectionTitle>
          <ProfileForm
            user={user}
            onSaved={(u) => {
              setUser(u);
              toast.success("Perfil atualizado");
            }}
          />
        </Card>

        <Card>
          <SectionTitle as="h2">Segurança</SectionTitle>
          <PasswordForm />
        </Card>

        {config.useMock && (
          <Card>
            <SectionTitle as="h2">Modo de demonstração</SectionTitle>
            <p className={`${layout.small} ${layout.muted}`}>
              Os dados ficam salvos apenas neste navegador. Restaurar apaga todas as alterações e volta aos dados iniciais.
            </p>
            <div style={{ marginTop: "0.75rem" }}>
              <Button variant="dangerGhost" onClick={() => setResetOpen(true)}>
                <DatabaseBackup aria-hidden="true" /> Restaurar dados de demonstração
              </Button>
            </div>
          </Card>
        )}

        {isMobile && (
          <Button variant="dangerGhost" size="lg" block onClick={requestLogout}>
            <LogOut aria-hidden="true" /> Sair da conta
          </Button>
        )}
      </div>

      <ConfirmDialog
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        onConfirm={resetDemo}
        loading={resetting}
        title="Restaurar dados de demonstração?"
        description="Cadastros, treinos personalizados, avaliações e históricos criados aqui serão apagados. Você precisará entrar novamente."
        confirmLabel="Restaurar"
        danger
      />
    </Page>
  );
}
