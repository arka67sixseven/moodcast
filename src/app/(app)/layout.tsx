import { AppNav } from "@/components/layout/AppNav";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-full flex-col">
      <AppNav />
      <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-12 sm:px-10 lg:px-16">{children}</main>
      <footer className="mx-auto w-full max-w-6xl px-6 pb-12 pt-8 sm:px-10 lg:px-16">
        <p className="text-center text-xs text-slate-500">
          MoodCast — your feelings, as weather. Data stays on your device identity.
        </p>
      </footer>
    </div>
  );
}