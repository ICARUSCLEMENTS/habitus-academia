import { useState } from "react";
import { Megaphone, Send } from "lucide-react";
import { Page } from "@/layouts/Page";
import { FormField } from "@/components/forms/FormField";
import { PostCard } from "@/components/domain/PostCard";
import { Button, Card, ConfirmDialog, EmptyState, ErrorState, Notice, SectionTitle, SkeletonList, useToast } from "@/components/ui";
import { usePosts } from "@/features/posts";
import { useForm } from "@/hooks/useForm";
import { useMutation } from "@/hooks/useMutation";
import { setQueryData } from "@/hooks/useQuery";
import { postService } from "@/services";
import { rules } from "@/domain/validators";
import { cn } from "@/utils/cn";
import layout from "@/styles/layout.module.css";
import styles from "./Posts.module.css";

export default function Posts() {
  const toast = useToast();
  const posts = usePosts();
  const [toDelete, setToDelete] = useState(null);

  const form = useForm({
    initialValues: { frase: "", texto: "" },
    schema: {
      frase: [rules.required("Escreva a frase do recado."), rules.minLength(5, "Use ao menos 5 caracteres."), rules.maxLength(160)],
      texto: [rules.maxLength(400)],
    },
    onSubmit: async (v) => {
      const created = await postService.create({ frase: v.frase.trim(), texto: v.texto.trim() });
      setQueryData("posts", (list = []) => [created, ...list]);
      form.reset({ frase: "", texto: "" });
      toast.success("Recado publicado", { description: "Os alunos já podem ver na tela inicial." });
    },
  });

  const remove = useMutation((p) => postService.remove(p.id), {
    onSuccess: (_, p) => {
      setQueryData("posts", (list = []) => list.filter((x) => x.id !== p.id));
      setToDelete(null);
      toast.info("Recado excluído");
    },
    onError: (err) => toast.error("Não foi possível excluir", { description: err.message }),
  });

  return (
    <Page title="Recados" subtitle="Mensagens motivacionais exibidas na tela inicial dos alunos." docTitle="Recados">
      <div className={layout.split}>
        <div className={layout.stack}>
          <SectionTitle>Publicados</SectionTitle>
          {posts.isLoading && <SkeletonList count={3} height={150} />}
          {posts.isError && <ErrorState error={posts.error} onRetry={posts.refetch} />}
          {posts.data?.length === 0 && <EmptyState icon={Megaphone} title="Nenhum recado ainda" />}
          {posts.data?.map((p, i) => (
            <PostCard key={p.id} post={p} onLike={posts.toggleLike} onDelete={setToDelete} style={{ "--i": Math.min(i, 8) }} />
          ))}
        </div>
        <aside className={cn(layout.aside, styles.formFirst)}>
          <Card>
            <SectionTitle as="h2">Novo recado</SectionTitle>
            <form onSubmit={form.handleSubmit} noValidate className={layout.stackSm}>
              {form.formError && <Notice tone="danger">{form.formError}</Notice>}
              <FormField form={form} name="frase" label="Frase" required control="textarea" rows={3} maxLength={160} counter placeholder="Ex.: Constância vence intensidade." />
              <FormField form={form} name="texto" label="Complemento" control="textarea" rows={3} maxLength={400} counter hint="Opcional." />
              <Button type="submit" loading={form.isSubmitting}>
                <Send aria-hidden="true" /> Publicar
              </Button>
            </form>
          </Card>
        </aside>
      </div>
      <ConfirmDialog
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        onConfirm={() => remove.mutate(toDelete)}
        loading={remove.isPending}
        title="Excluir este recado?"
        description="Ele deixará de aparecer para os alunos. Esta ação não pode ser desfeita."
        confirmLabel="Excluir"
        danger
      />
    </Page>
  );
}
