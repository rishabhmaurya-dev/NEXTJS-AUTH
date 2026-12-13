"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export default function ProfilePage() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const getProfile = async () => {
      let token = localStorage.getItem("accessToken");

      // 1. Pehle normal profile API call karein
      let res = await fetch("/api/auth/profile", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      // 2. ✅ YAHAN CALL HOGA: Agar accessToken expire ho gaya (401)
      if (res.status === 401) {
        const refreshRes = await fetch("/api/auth/refresh", {
          method: "POST",
          credentials: "include", // HttpOnly refreshToken cookie bhejne ke liye
        });

        if (refreshRes.ok) {
          const refreshData = await refreshRes.json();
          token = refreshData.data.accessToken;
          localStorage.setItem("accessToken", token); // Naya token save

          // 3. Naye token ke saath profile API dobara call karein
          res = await fetch("/api/auth/profile", {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          });
        } else {
          // Refresh token bhi expire ho gaya -> Login page bhejein
          localStorage.removeItem("accessToken");
          router.push("/login");
          return;
        }
      }

      if (res.ok) {
        const data = await res.json();
        setUser(data.data.user);
      }
      setLoading(false);
    };

    getProfile();
  }, [router]);

  if (loading) return <p className="text-white p-10">Loading...</p>;
  if (!user) return null;

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "include", // ✅ Cookie bhejne aur clear karne ke liye
      });
    } finally {
      localStorage.removeItem("accessToken");
      router.push("/login");
    }
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex items-center justify-center px-4">
      <div className="w-full max-w-md bg-zinc-900 border border-zinc-800 rounded-xl p-8">
        <h1 className="text-xl font-bold text-white">{user.userName}</h1>
        <p className="text-zinc-400 text-sm">{user.email}</p>
        <p className="text-emerald-400 text-xs mt-1 uppercase">{user.role}</p>
        <button
          onClick={handleLogout}
          className="mt-6 px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700 transition"
        >
          Logout
        </button>
      </div>
    </div>
  );
}
