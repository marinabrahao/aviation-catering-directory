import type { Metadata } from "next";
import { SupplierDirectory } from "@/components/supplier-directory";

export const metadata: Metadata = {
  title: { absolute: "Bem Cabin Solutions" },
};

export default function HomePage() {
  return <SupplierDirectory />;
}
