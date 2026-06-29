import { redirect } from "next/navigation";
import { getSessionContext } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const session = await getSessionContext();

  if (session) {
    redirect("/dashboard");
  }

  redirect("/login");
}
