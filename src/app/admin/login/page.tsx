"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2 } from "lucide-react";
import { api } from "@/components/admin/ui";

const schema = z.object({
  email: z.string().email("Enter a valid email"),
  password: z.string().min(6, "Password is required"),
});
type Form = z.infer<typeof schema>;

export default function AdminLoginPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<Form>({ resolver: zodResolver(schema) });

  const onSubmit = async (data: Form) => {
    setError(null);
    try {
      await api("/api/admin/auth/login", { json: data });
      router.push("/admin/dashboard");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Login failed");
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#FFF9F3] px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <p className="font-heading text-3xl tracking-[0.2em] text-[#78364D]">ROSÉVA</p>
          <p className="mt-1 text-xs uppercase tracking-[0.3em] text-ink-soft">Admin Panel</p>
        </div>
        <form onSubmit={handleSubmit(onSubmit)} className="rounded-2xl border border-black/5 bg-white p-6 shadow-sm">
          <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-ink-soft">Email</label>
          <input {...register("email")} type="email" className="mb-1 h-11 w-full rounded-lg border border-black/10 px-3 text-sm outline-none focus:border-[#78364D]" placeholder="admin@roseva.in" />
          {errors.email && <p className="mb-2 text-xs text-red-600">{errors.email.message}</p>}
          <label className="mb-1.5 mt-4 block text-xs font-medium uppercase tracking-wider text-ink-soft">Password</label>
          <input {...register("password")} type="password" className="h-11 w-full rounded-lg border border-black/10 px-3 text-sm outline-none focus:border-[#78364D]" placeholder="••••••••" />
          {errors.password && <p className="mb-2 text-xs text-red-600">{errors.password.message}</p>}
          {error && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>}
          <button type="submit" disabled={isSubmitting}
            className="mt-5 flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#78364D] text-sm font-semibold text-white transition hover:bg-[#5f2a3e] disabled:opacity-60">
            {isSubmitting && <Loader2 size={15} className="animate-spin" />} Sign In
          </button>
        </form>
        <p className="mt-4 text-center text-[11px] text-ink-soft">Authorized personnel only.</p>
      </div>
    </div>
  );
}
