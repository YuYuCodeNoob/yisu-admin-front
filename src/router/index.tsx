import { createBrowserRouter } from "react-router-dom";
import LoginPage from "../pages/LoginPage";
import RegisterPage from "../pages/RegisterPage";
import MerchantHome from "../pages/MerchantHome";
import AuditorHome from "../pages/AuditorHome";
import MerchantHotelCreate from "../pages/MerchantHotelCreate";
import MerchantHotelDetails from "../pages/MerchantHotelDetails";
import MerchantHotelEdit from "../pages/MerchantHotelEdit";
import { RequireAuth } from "../auth/RequireAuth";

export const router = createBrowserRouter([
  { path: "/", element: <LoginPage /> },
  { path: "/login", element: <LoginPage /> },
  { path: "/register", element: <RegisterPage /> },

  {
    path: "/merchant",
    element: (
      <RequireAuth requiredRole="merchant">
        <MerchantHome />
      </RequireAuth>
    ),
  },
  {
    path: "/merchant/hotels/new",
    element: (
      <RequireAuth requiredRole="merchant">
        <MerchantHotelCreate />
      </RequireAuth>
    ),
  },
  {
    path: "/merchant/hotels/:hotelId",
    element: (
      <RequireAuth requiredRole="merchant">
        <MerchantHotelDetails />
      </RequireAuth>
    ),
  },
  {
    path: "/merchant/hotels/:hotelId/edit",
    element: (
      <RequireAuth requiredRole="merchant">
        <MerchantHotelEdit />
      </RequireAuth>
    ),
  },
  {
    path: "/auditor",
    element: (
      <RequireAuth requiredRole="auditor">
        <AuditorHome />
      </RequireAuth>
    ),
  },
], {
  basename: "/yisu-hotel-admin",  // 改为你的 base 路径，如 /app1
});
