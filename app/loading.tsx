import ScrollingLoader from "@/components/ScrollingLoader";

export default function Loading() {
  return (
    <div className="min-h-[calc(100svh-88px)] bg-brand-black flex items-center justify-center px-4">
      <ScrollingLoader />
    </div>
  );
}
