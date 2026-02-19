import { http } from "./http";

export type MerchantHotel = {
  id: string;
  name: string;
  address: string;
  adcode: string | null;
  latitude: string | null;
  longitude: string | null;
  geohash: string;
  star: number;
  min_price: string;
  audit_status: 0 | 1 | 2; 
  status: 0 | 1;          
  created_at: string;
  updated_at: string;
  merchant_id: number;
  hotel_info?: {
    hotel_id: string;
    name_en: string | null;
    phone: string | null;
    open_date: string | null;
    desc: string | null;
    created_at: string;
    updated_at: string;
  } | null;
};

export type MerchantHotelListResp = {
  message: string;
  ok: boolean;
  data: {
    hotels: MerchantHotel[];
    total: number;
    page: number;
    pageSize: number;
  };
};

export async function fetchMerchantHotels(page: number, pageSize: number) {
  const resp = await http.get<MerchantHotelListResp>("/merchant/hotels", {
    params: { page, pageSize },
  });
  return resp.data;
}
export type ReviewHistoryData = {
  reason: string;
  created_at: string;
  auditor: { display_name: string; avatar_url: string | null };
};

export type ReviewHistoryResp = {
  ok: boolean;
  data?: ReviewHistoryData;
  error?: string;
};

export async function fetchHotelReviewHistory(hotelId: string) {
  const resp = await http.get<ReviewHistoryResp>(
    `/merchant/hotels/${hotelId}/review-history`
  );
  return resp.data; // ✅ 关键：必须 return
}

export type CreateHotelReq = {
  name: string;
  address: string;
  latitude?: number;
  longitude?: number;
  star?: number;
  minPrice?: number;
  adcode?: string;
  phone?: string;
  nameEn?: string;
  desc?: string;
  openDate?: string; // YYYY-MM-DD
};

export type CreateHotelResp = {
  ok: boolean;
  message?: string;
  error?: string;
  data?: {
    id: string;
    name: string;
    address: string;
    audit_status: number;
    status: number;
    merchant_id: number;
  };
};

export async function createMerchantHotel(payload: CreateHotelReq) {
  const resp = await http.post<CreateHotelResp>("/merchant/hotels", payload);
  return resp.data;
}

export async function deleteMerchantHotel(hotelId: string) {
  const resp = await http.delete(`/merchant/hotels/${hotelId}`);
  return resp.data as { ok: boolean; message?: string; error?: string };
}