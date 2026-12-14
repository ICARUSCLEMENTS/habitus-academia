import { useCallback, useRef, useState } from "react";
import { validate } from "@/domain/validators";

/**
 * Formulário controlado com validação por esquema ({ campo: [regras] }).
 * - valida o campo ao sair dele (blur) e revalida enquanto o usuário corrige;
 * - no envio, valida tudo, foca o primeiro campo inválido e bloqueia envios duplicados;
 * - aplica erros por campo vindos da API (ApiError.fieldErrors).
 */
export function useForm({ initialValues, schema = {}, onSubmit }) {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [formError, setFormError] = useState(null);
  const [isSubmitting, setSubmitting] = useState(false);
  const [submitCount, setSubmitCount] = useState(0);
  const submittingRef = useRef(false);

  const validateField = useCallback(
    (name, nextValues) => {
      if (!schema[name]) return null;
      const err = validate({ [name]: schema[name] }, nextValues)[name] ?? null;
      setErrors((e) => {
        if ((e[name] ?? null) === err) return e;
        const copy = { ...e };
        if (err) copy[name] = err;
        else delete copy[name];
        return copy;
      });
      return err;
    },
    [schema],
  );

  const setValue = useCallback(
    (name, value) => {
      const next = { ...values, [name]: value };
      setValues((v) => ({ ...v, [name]: value }));
      if (touched[name] || errors[name]) validateField(name, next);
    },
    [values, touched, errors, validateField],
  );

  /** Props para campos de texto: value, onChange, onBlur, name, aria-invalid. */
  const field = (name, transform) => ({
    name,
    value: values[name] ?? "",
    onChange: (e) => setValue(name, transform ? transform(e.target.value) : e.target.value),
    onBlur: () => {
      setTouched((t) => ({ ...t, [name]: true }));
      validateField(name, values);
    },
    error: errors[name],
  });

  const validateAll = useCallback(
    (fields) => {
      const subset = fields ? Object.fromEntries(fields.map((f) => [f, schema[f] ?? []])) : schema;
      const errs = validate(subset, values);
      setErrors((e) => {
        const kept = fields ? Object.fromEntries(Object.entries(e).filter(([k]) => !fields.includes(k))) : {};
        return { ...kept, ...errs };
      });
      setTouched((t) => ({ ...t, ...Object.fromEntries(Object.keys(subset).map((k) => [k, true])) }));
      return errs;
    },
    [schema, values],
  );

  const focusFirstError = (errs) => {
    const first = Object.keys(errs)[0];
    if (!first) return;
    requestAnimationFrame(() => {
      const el = document.querySelector(`[name="${first}"]`) ?? document.getElementById(`field-${first}`);
      el?.focus?.();
    });
  };

  const applyApiError = useCallback((err) => {
    if (err?.fieldErrors && Object.keys(err.fieldErrors).length) {
      setErrors((e) => ({ ...e, ...err.fieldErrors }));
      focusFirstError(err.fieldErrors);
      setFormError(null);
    } else {
      setFormError(err?.message ?? "Não foi possível concluir. Tente novamente.");
    }
  }, []);

  const handleSubmit = async (e) => {
    e?.preventDefault?.();
    if (submittingRef.current) return;
    setSubmitCount((n) => n + 1);
    setFormError(null);
    const errs = validateAll();
    if (Object.keys(errs).length) {
      focusFirstError(errs);
      return;
    }
    submittingRef.current = true;
    setSubmitting(true);
    try {
      await onSubmit(values);
    } catch (err) {
      applyApiError(err);
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  const reset = useCallback((next = initialValues) => {
    setValues(next);
    setErrors({});
    setTouched({});
    setFormError(null);
  }, [initialValues]);

  return {
    values,
    errors,
    touched,
    formError,
    isSubmitting,
    submitCount,
    setValue,
    setValues,
    setErrors,
    setFormError,
    field,
    validateAll,
    focusFirstError,
    handleSubmit,
    reset,
    applyApiError,
  };
}
