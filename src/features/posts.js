import { useCallback } from "react";
import { useToast } from "@/components/ui";
import { setQueryData, useQuery } from "@/hooks/useQuery";
import { postService } from "@/services";

/** Recados com curtida otimista: a interface responde na hora e desfaz se a API falhar. */
export function usePosts() {
  const toast = useToast();
  const query = useQuery("posts", postService.list);

  const toggleLike = useCallback(
    async (post) => {
      const flip = (p) =>
        p.id === post.id ? { ...p, curtidoPorMim: !p.curtidoPorMim, curtidas: p.curtidas + (p.curtidoPorMim ? -1 : 1) } : p;
      setQueryData("posts", (list = []) => list.map(flip));
      try {
        const updated = await postService.toggleLike(post.id);
        setQueryData("posts", (list = []) => list.map((p) => (p.id === post.id ? updated : p)));
      } catch (err) {
        setQueryData("posts", (list = []) => list.map((p) => (p.id === post.id ? post : p)));
        toast.error("Não foi possível curtir", { description: err.message });
      }
    },
    [toast],
  );

  return { ...query, toggleLike };
}
