import { normalizeIcaoCodes } from "@/lib/suppliers";
import type { Supplier } from "@/lib/types";

export const LISTING_REQUESTS_FORM_NAME = "listing-requests";
export const LISTING_REQUESTS_FORM_PATH = "/__forms.html";

export type ListingRequestType = "claim" | "removal";

export type ListingRequestPayload = {
  requestType: string;
  supplierName: string;
  supplierIcao: string;
  businessEmail: string;
  message: string;
};

export function listingRequestTypeLabel(requestType: ListingRequestType): string {
  return requestType === "claim"
    ? "Claim & Verify Business"
    : "Request Removal / Opt-Out";
}

export function buildListingRequestsPayload(
  supplier: Supplier,
  requestType: ListingRequestType,
  businessEmail: string,
  message: string,
): ListingRequestPayload {
  return {
    requestType: listingRequestTypeLabel(requestType),
    supplierName: supplier.name ?? "",
    supplierIcao: normalizeIcaoCodes(supplier.icao_codes).join(", "),
    businessEmail: businessEmail.trim(),
    message: message.trim(),
  };
}

/**
 * Posts the request to the Netlify form hosted in public/__forms.html
 * ("listing-requests"). Returns true only when Netlify accepted the
 * submission (HTTP 200), which then triggers the form e-mail notification.
 */
export async function submitListingRequestToNetlify(
  payload: ListingRequestPayload,
): Promise<boolean> {
  const params = new URLSearchParams();
  params.set("form-name", LISTING_REQUESTS_FORM_NAME);
  params.set("requestType", payload.requestType);
  params.set("supplierName", payload.supplierName);
  params.set("supplierIcao", payload.supplierIcao);
  params.set("businessEmail", payload.businessEmail);
  params.set("message", payload.message);

  try {
    const response = await fetch(LISTING_REQUESTS_FORM_PATH, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: params.toString(),
    });

    return response.ok;
  } catch {
    return false;
  }
}