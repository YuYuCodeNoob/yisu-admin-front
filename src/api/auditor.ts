import { http } from "./http";

export type AuditorHotel = {
  id: string;
  name: string;
  address: string;
  star: number;
  min_price: number;
  audit_status: 0 | 1 | 2;
  status: 0 | 1;
  created_at: string;
  merchant_name: string;
};

export type AuditorHotelListResp = {
  ok: boolean;
  data: {
    hotels: AuditorHotel[];
    total: number;
    page: number;
    pageSize: number;
  };
};

export type AuditReq = {
  approved: boolean;
  reason?: string;
};

export type AuditResp = {
  ok: boolean;
  message?: string;
  error?: string;
};

export type ActionResp = {
  ok: boolean;
  message?: string;
  error?: string;
};

/**
 * 获取所有酒店列表（审核员用）
 */
export async function fetchAuditorHotels(params: {
  page?: number;
  pageSize?: number;
  audit_status?: number | "all";
  status?: number | "all";
  search?: string;
}) {
  const { data } = await http.get<AuditorHotelListResp>("/admin/hotels", {
    params,
  });
  return data;
}

/**
 * 审核酒店（通过/拒绝）
 */
export async function auditHotel(hotelId: string, payload: AuditReq) {
  const { data } = await http.post<AuditResp>(
    `/admin/hotels/${hotelId}/audit`,
    payload
  );
  return data;
}

/**
 * 上架酒店
 */
export async function onlineHotel(hotelId: string) {
  const { data } = await http.post<ActionResp>(
    `/admin/hotels/${hotelId}/online`
  );
  return data;
}

/**
 * 下架酒店
 */
export async function offlineHotel(hotelId: string) {
  const { data } = await http.post<ActionResp>(
    `/admin/hotels/${hotelId}/offline`
  );
  return data;
}

// 酒店详情类型
export type HotelDetailInfo = {
  id: string;
  name: string;
  address: string;
  star: number;
  min_price: number;
  latitude?: string;
  longitude?: string;
  adcode?: string;
  hotel_info?: {
    name_en?: string;
    phone?: string;
    open_date?: string;
    desc?: string;
  };
  images?: {
    bannerUrls?: string[];
    detailUrls?: string[];
    roomTypeUrls?: Record<string, string[]>;
  };
  audit_status: 0 | 1 | 2;
  status: 0 | 1;
  created_at: string;
  merchant_name?: string;
  roomTypes?: {
    id: string;
    name: string;
    bed_type: number;
    capacity: number;
    breakfast_included: number;
    refundable: number;
    price: number;
    stock: number;
    status: number;
    room_space: number | null;
    images: { id: string; url: string; sort_order: number }[];
  }[];
};

export type HotelDetailResp = {
  ok: boolean;
  hotel?: HotelDetailInfo;
  message?: string;
};

/**
 * 获取酒店详情（公开接口）
 */
export async function fetchHotelDetail(hotelId: string) {
  const { data } = await http.get<HotelDetailResp>("/hotels/getHotelInfo", {
    params: { hotelId },
  });
  return data;
}
