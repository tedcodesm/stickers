import { Suspense } from "react";
import RegisterForm from "./RegisterForm";
import ScrollingLoader from "@/components/ScrollingLoader";

export const metadata = { title: "Create Account — StickerKat" };

export default function RegisterPage() {
  return (
    <div className="min-h-screen bg-brand-black flex items-center justify-center px-4 py-16">
      <Suspense
        fallback={<ScrollingLoader />}
      >
        <RegisterForm />
      </Suspense>
    </div>
  );
}
