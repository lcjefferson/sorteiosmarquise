import { redirect } from "next/navigation";

/** Mantém bookmark antigo `/admin` apontando para a raiz. */
export default function AdminRedirectPage() {
  redirect("/");
}