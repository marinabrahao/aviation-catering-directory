import type { Metadata } from "next";
import { SupplierDirectory } from "@/components/supplier-directory";

export const metadata: Metadata = {
  title: "Catering Suppliers",
};

export default function CateringPage() {
  return <SupplierDirectory />;
}
