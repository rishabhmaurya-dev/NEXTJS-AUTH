import { SignJWT, jwtVerify } from "jose";

export const accessKey = new TextEncoder().encode(
  process.env.ACCESS_TOKEN_SECRET,
);
export const refreshKey = new TextEncoder().encode(
  process.env.REFRESH_TOKEN_SECRET,
);

export async function signAccessToken(payload) {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("30s")
    .sign(accessKey);
}

export async function signRefreshToken(payload) {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(refreshKey);
}

export async function verifyAccessToken(token) {
  const { payload } = await jwtVerify(token, accessKey);
  return payload;
}

export async function verifyRefreshToken(token) {
  const { payload } = await jwtVerify(token, refreshKey);
  return payload;
}
