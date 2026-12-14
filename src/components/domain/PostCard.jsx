import { useState } from "react";
import { Heart, Quote, Trash2 } from "lucide-react";
import { Avatar, IconButton } from "@/components/ui";
import { fmtRelative } from "@/domain/dates";
import styles from "./PostCard.module.css";
import { cn } from "@/utils/cn";

/** Recado motivacional dos professores, com curtida (atualização otimista). */
export function PostCard({ post, onLike, onDelete, style }) {
  const [burst, setBurst] = useState(0);
  return (
    <article className={styles.post} style={style}>
      <header className={styles.head}>
        <Avatar name={post.autorNome} size={36} />
        <div>
          <strong>{post.autorNome}</strong>
          <span>
            {post.autorPapel} · {fmtRelative(post.data)}
          </span>
        </div>
        {post.meu && onDelete && (
          <IconButton size="sm" ghost label="Excluir recado" onClick={() => onDelete(post)} className={styles.del}>
            <Trash2 />
          </IconButton>
        )}
      </header>
      <blockquote className={styles.quote}>
        <Quote aria-hidden="true" />
        <p>{post.frase}</p>
      </blockquote>
      {post.texto && <p className={styles.text}>{post.texto}</p>}
      <button
        type="button"
        className={cn(styles.like, post.curtidoPorMim && styles.liked)}
        aria-pressed={!!post.curtidoPorMim}
        aria-label={`${post.curtidoPorMim ? "Descurtir" : "Curtir"} recado de ${post.autorNome}. ${post.curtidas} curtidas`}
        onClick={() => {
          if (!post.curtidoPorMim) setBurst((n) => n + 1);
          onLike(post);
        }}
      >
        <Heart key={burst} aria-hidden="true" className={burst ? styles.burst : undefined} />
        <span aria-hidden="true">{post.curtidas}</span>
      </button>
    </article>
  );
}
