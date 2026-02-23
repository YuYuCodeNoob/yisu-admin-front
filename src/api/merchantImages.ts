import { http } from "./http";

export type HotelImageItem = {
  id: number | string;
  url: string;
  sort_order: number;
  room_type_id?: number | string | null;
};

export type HotelImagesResp = {
  ok: boolean;
  data?: {
    hotel_id: string;
    banner_images: HotelImageItem[];
    room_type_images: HotelImageItem[];
    detail_images: HotelImageItem[];
    all_images?: any[];
  };
  error?: string;
};

export async function fetchHotelImages(hotelId: string) {
  const resp = await http.get<HotelImagesResp>(`/merchant/hotels/${hotelId}/images`);
  return resp.data;
}

export async function deleteHotelImage(params: {
  hotelId: string;
  imageId: string | number;
  imageUrl?: string; // 你后端用 req.body.image_url
}) {
  const { hotelId, imageId, imageUrl } = params;

  // axios delete 传 body 需要 data 字段
  const resp = await http.delete<{ ok: boolean; message?: string; error?: string }>(
    `/merchant/hotels/${hotelId}/images/${imageId}`,
    { data: { image_url: imageUrl } }
  );
  return resp.data;
}

// ✅ 可选：如果你后面补接口，用于更新 sort_order
// export async function updateHotelImageSort(params: { hotelId: string; imageId: string | number; sortOrder: number }) {
//   const resp = await http.patch(`/merchant/hotels/${params.hotelId}/images/${params.imageId}`, { sort_order: params.sortOrder });
//   return resp.data;
// }

// 批量更新 Banner 排序
export async function updateBannerSorts(params: {
  hotelId: string;
  orders: { imageId: string | number; sortOrder: number }[];
}) {
  const { hotelId, orders } = params;
  const resp = await http.patch<{ ok: boolean; message?: string; error?: string }>(
    `/merchant/hotels/${hotelId}/images/sort`,
    { orders }
  );
  return resp.data;
}