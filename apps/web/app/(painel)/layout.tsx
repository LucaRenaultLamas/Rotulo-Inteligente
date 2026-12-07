import { Suspense, type ReactNode } from "react";
import { Sidebar } from "@/components/painel/Sidebar";
import { OrganizationFooter } from "@/components/painel/Organization";
import styles from "./painel.module.css";

export default function PainelLayout({ children }: { children: ReactNode }) {
  return (
    <div className={styles.shell}>
      <Sidebar
        footer={
          <Suspense fallback={null}>
            <OrganizationFooter />
          </Suspense>
        }
      />
      <div className={styles.main}>{children}</div>
    </div>
  );
}
