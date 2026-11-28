import { useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";

export function RouteError({ reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <div className="max-w-md py-20">
      <h2 className="font-serif text-2xl">Não foi possível carregar</h2>
      <p className="mt-2 text-sm text-muted-foreground">Verifique a conexão e tente de novo.</p>
      <Button className="mt-6" onClick={() => { router.invalidate(); reset(); }}>Tentar de novo</Button>
    </div>
  );
}
