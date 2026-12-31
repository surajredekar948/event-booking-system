import axios from "axios";
import { useCallback, useEffect, useState } from "react";

const api = axios.create({ baseURL: "http://127.0.0.1:8000/api" });
api.interceptors.request.use((c) => {
  const token = localStorage.getItem("access");
  if (token) c.headers.Authorization = `Bearer ${token}`;
  return c;
});
api.interceptors.response.use((r) => r, (e) => {
  if (e.response?.status === 401 && localStorage.getItem("access")) {
    localStorage.clear();
    location.href = "/login";
  }
  return Promise.reject(e);
});
export default api;

export function errorText(e) {
  const d = e.response?.data;
  if (!d) return "Cannot reach the server. Is Django running?";
  return typeof d === "string" ? "Server error. Check the Django terminal." : Object.values(d).flat().join(" ");
}

export function useFetch(url) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const load = useCallback(() => {
    api.get(url).then((r) => { setData(r.data); setError(""); }).catch((e) => setError(errorText(e)));
  }, [url]);
  useEffect(load, [load]);
  return [data, error, load];
}
export const when = (d) => new Date(d).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
