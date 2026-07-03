export type DocumentType = "sales_confirmation" | "vat_invoice";

export interface IdoSellOrder {
  orderId: string;
  orderSerialNumber: number;
  orderDetails?: {
    payments?: {
      orderCurrency?: {
        orderProductsCost?: number;
      };
      orderBaseCurrency?: {
        orderProductsCost?: number;
      };
    };
  };
}

export interface SearchOrdersResponse {
  Results: IdoSellOrder[];
  resultsNumberAll?: number;
  resultsNumberPage?: number;
  resultsPage?: number;
  resultsLimit?: number;
  errors?: { faultCode?: number; faultString?: string };
}

export interface IdoSellDocument {
  id?: number;
  documentId?: string;
  documentType: DocumentType;
  orderSerialNumber: number;
  errors?: { faultCode?: number; faultString?: string };
}

export interface DocumentsResponse {
  documents: IdoSellDocument[];
  errors?: { faultCode?: number; faultString?: string };
}
