import RootLayout from "@/app/layout";
import { Shell } from "../shell";

export { metadata, viewport } from "@/app/layout";

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <RootLayout>
      <Shell>{children}</Shell>
    </RootLayout>
  );
}
