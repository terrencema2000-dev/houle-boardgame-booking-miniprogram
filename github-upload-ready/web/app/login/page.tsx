import { redirect } from "next/navigation";
import { getSessionContext } from "@/lib/auth";
import { AuthForm } from "@/components/auth-form";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const session = await getSessionContext();

  if (session) {
    redirect("/dashboard");
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md items-center px-4 py-10">
      <section className="w-full rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <p className="text-sm font-medium text-amber-700">后乐文艺部任务板</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">登录</h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">输入后台创建的邮箱和密码。登录后会根据用户档案区分部长和志愿者。</p>
        <div className="mt-6">
          <AuthForm />
        </div>
      </section>
    </main>
  );
}
