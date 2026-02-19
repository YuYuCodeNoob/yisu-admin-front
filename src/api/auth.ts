import { http } from "./http";

export type LoginResp = {
  message: string;
  data: {
    user_id: string;
    username: string;
    role: "merchant" | "auditor" | "consumer";
    display_name: string;
  };
  token: string;
  ok: boolean;
};

export async function login(username: string, password: string) {
  console.log('📤 发送登录请求到:', http.defaults.baseURL + '/user/login');
  const resp = await http.post<LoginResp>("/user/login", { username, password });
  console.log('📥 收到登录响应:', resp);
  return resp.data;
}

export type RegisterResp = {
  message: string;
  ok: boolean;
  data: {
    user_id: string;
    username: string;
    role: "consumer" | "merchant" | "auditor";
    created_at: string;
  };
};

export async function register(username: string, password: string, role: number) {
  const resp = await http.post<RegisterResp>("/user/register", {
    username,
    password,
    role, // 2=merchant, 3=auditor
  });
  return resp.data;
}