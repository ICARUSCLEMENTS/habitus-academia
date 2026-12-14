import { CharCounter, Field, Input, PasswordInput, TextArea } from "@/components/ui";

const CONTROLS = { input: Input, password: PasswordInput, textarea: TextArea };

/**
 * Campo de formulário ligado ao useForm: rótulo, obrigatório, dica, erro e contador.
 * @param control "input" | "password" | "textarea"
 * @param transform função aplicada ao valor digitado (ex.: máscara de telefone)
 */
export function FormField({ form, name, label, required, hint, control = "input", transform, maxLength, counter, className, ...inputProps }) {
  const { error, ...bind } = form.field(name, transform);
  const Control = CONTROLS[control];
  return (
    <Field
      label={label}
      required={required}
      hint={hint}
      error={error}
      name={name}
      className={className}
      counter={counter && maxLength ? <CharCounter value={bind.value} max={maxLength} /> : null}
    >
      <Control {...bind} maxLength={maxLength} {...inputProps} />
    </Field>
  );
}

