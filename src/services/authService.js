import api from "./api";

// ✅ Login (POST /auth/login)
export const loginUser = async (email, password) => {
  const response = await api.post("/auth/login", { email, password });
  return response.data;
};
