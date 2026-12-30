import { Suspense } from "react";
import LoginForm from "./LoginForm";
import ScrollingLoader from "@/components/ScrollingLoader";

export const metadata = { title: "Sign In — StickerKat" };

export default function LoginPage() {
  return (
    <div className="min-h-screen bg-brand-black flex items-center justify-center px-4 py-16">
      <Suspense
        fallback={<ScrollingLoader />}
      >
        <LoginForm />
      </Suspense>
    </div>
  );
}
