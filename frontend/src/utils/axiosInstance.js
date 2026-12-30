import axios from "axios";

const axiosInstance = axios.create({
  baseURL: "/api/v1",
  timeout: 10000,
  headers: { Accept: "application/json" }
});

axiosInstance.interceptors.response.use(
  response => response.data,
  error => {
    error.message = error.response?.data?.message || "Unable to connect. Please try again.";
    return Promise.reject(error);
  }
);

export default axiosInstance;
