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
  images?: {
    bannerUrls: string[];
    roomTypeImages: string[];
  } | null;
};

/** 详情接口返回的完整结构（images 字段比列表更丰富） */
export type MerchantHotelDetail = Omit<MerchantHotel, "images"> & {
  images?: {
    bannerUrls: string[];
    detailsUrls: string[];
    /** key 为房型 ID，value 为图片 URL 数组 */
    roomTypeImages: Record<string, string[]>;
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
export async function uploadHotelBanner(params: {
  hotelId: string;
  file: File;
  sortOrder?: number;
}) {
    return uploadHotelImage({ ...params, image_type: 0 });
}
export async function uploadHotelImage(params: {
  hotelId: string;
  file: File;
  sortOrder?: number;
  image_type?:number;
}){
  const fd = new FormData();
  fd.append("banner", params.file);
  if (typeof params.sortOrder === "number") fd.append("sortOrder", String(params.sortOrder));
  if (typeof params.image_type === "number") fd.append("image_type", String(params.image_type));
  const { data } = await http.post(`/merchant/hotels/${params.hotelId}/image`, fd, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return data as { ok: boolean; data?: any; error?: string };
}
export async function fetchMerchantHotelDetail(hotelId: string) {
  const { data } = await http.get(`/merchant/hotels/${hotelId}`);
  return data as { ok: boolean; data: MerchantHotelDetail };
}

export type UpdateHotelReq = Partial<CreateHotelReq>;

export type UpdateHotelResp = {
  ok: boolean;
  message?: string;
  error?: string;
  data?: MerchantHotelDetail;
};

export async function updateMerchantHotel(hotelId: string, payload: UpdateHotelReq) {
  const resp = await http.put<UpdateHotelResp>(`/merchant/hotels/${hotelId}`, payload);
  return resp.data;
}