import { Compass } from "lucide-react";
import { Page } from "@/layouts/Page";
import { Button, EmptyState } from "@/components/ui";
import { homePath, useAuth } from "@/contexts/AuthContext";

export default function NotFound() {
  const { user } = useAuth();
  return (
    <Page title="Página não encontrada" docTitle="Página não encontrada">
      <EmptyState icon={Compass} title="Esta página não existe" action={<Button to={homePath(user)}>Ir para o início</Button>}>
        O endereço pode ter mudado ou sido digitado errado.
      </EmptyState>
    </Page>
  );
}
